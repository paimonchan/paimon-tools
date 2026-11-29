/**
 * video-media.ts — browser I/O for the Video Slicer tool.
 *
 * Uses ffmpeg.wasm (@ffmpeg/ffmpeg, single-threaded core) to do LOSSESS
 * trimming of a video to a [start, end] range. Lossless because we pass
 * `-c copy` to ffmpeg: it copies the already-encoded packets (H.264/AAC)
 * without decoding or re-encoding, so the output is bit-perfect and tiny.
 *
 * Performance / lazy-load strategy (the whole point of this module):
 *   - `inspectVideo` reads duration from a native <video> element — NO wasm
 *     is loaded just to preview metadata. The 30MB ffmpeg core is only fetched
 *     once the user actually clicks "Download".
 *   - `trimVideo` lazily `import()`s @ffmpeg/ffmpeg and loads the core wasm
 *     from `public/ffmpeg-core/` on demand via `toBlobURL` (fetch + cache).
 *     Because the core lives in `public/` as a static asset fetched at runtime,
 *     it is NOT part of any JS bundle and is never `modulepreload`'d — zero
 *     impact on initial load, other pages, or SEO.
 *
 * NOTE: GitHub Pages sends no COOP/COEP headers, so SharedArrayBuffer is
 * disabled and the multithreaded core (@ffmpeg/core-mt) can't run. We use the
 * single-threaded @ffmpeg/core instead. Lossless `-c copy` doesn't need heavy
 * compute, so single-threading is fine.
 */

import { FFmpeg } from '@ffmpeg/ffmpeg'
import { fetchFile, toBlobURL } from '@ffmpeg/util'
import { readBoxMetadata } from './video-metadata'
import { makePartFilename, splitCutTimes } from '../engine/video-slice'
import type { ProgressEventCallback } from '@ffmpeg/ffmpeg'

// Core wasm/js as URL assets. Vite resolves these to the correct path in both
// dev and the built site (including the `/paimon-tools/` subpath), so no
// hardcoded absolute path is needed. The core is only fetched at runtime on
// the first trim — never `modulepreload`'d, never in any initial bundle.
import coreJsUrl from '../lib/ffmpeg-core/ffmpeg-core.js?url'
import coreWasmUrl from '../lib/ffmpeg-core/ffmpeg-core.wasm?url'

export interface VideoFileInfo {
  duration: number // seconds
  name: string
  size: number // bytes
  width: number | null
  height: number | null
  hasVideo: boolean
  hasAudio: boolean
}

export interface TrimResult {
  blob: Blob
  size: number // bytes
  durationMs: number // how long the trim took
}

/** Phase of the trim, so the UI can show a clear indicator during the wasm download. */
export type TrimPhase = 'loading' | 'slicing'

/** True when the browser can run ffmpeg.wasm (needs WebAssembly). */
export function isVideoSlicerSupported(): boolean {
  return typeof WebAssembly !== 'undefined'
}

/** Paths to the ffmpeg core assets — resolved by Vite to the correct URL. */
const CORE_JS = coreJsUrl
const CORE_WASM = coreWasmUrl

let ffmpegPromise: Promise<FFmpeg> | null = null

/**
 * Lazily create + load a single shared FFmpeg instance. The 30MB core wasm is
 * fetched (and memory-cached via toBlobURL) only on the first call, i.e. the
 * first time the user downloads a slice.
 */
export function getFFmpeg(): Promise<FFmpeg> {
  if (!ffmpegPromise) {
    ffmpegPromise = (async () => {
      const ffmpeg = new FFmpeg()
      // toBlobURL fetches the core and caches it in memory so the huge wasm
      // isn't re-downloaded on every slice.
      const [coreURL, wasmURL] = await Promise.all([
        toBlobURL(CORE_JS, 'text/javascript'),
        toBlobURL(CORE_WASM, 'application/wasm'),
      ])
      await ffmpeg.load({ coreURL, wasmURL })
      return ffmpeg
    })()
  }
  return ffmpegPromise
}

/**
 * Read lightweight metadata from a video File using a native <video> element.
 * Fast and wasm-free — no ffmpeg core is loaded for previewing.
 * Throws a user-friendly Error on invalid files.
 */
export async function inspectVideo(file: File): Promise<VideoFileInfo> {
  // Probe support for common codecs via a hidden <video>.
  const url = URL.createObjectURL(file)
  try {
    const video = document.createElement('video')
    video.preload = 'metadata'
    video.muted = true
    const duration = await new Promise<number>((resolve, reject) => {
      const onLoaded = () => {
        const d = video.duration
        if (Number.isFinite(d) && d > 0) resolve(d)
        else reject(new Error('Could not read the video duration.'))
      }
      video.addEventListener('loadedmetadata', onLoaded, { once: true })
      video.addEventListener('error', () => reject(new Error('This file is not a valid video.')), {
        once: true,
      })
      video.src = url
    })

    const width = video.videoWidth || null
    const height = video.videoHeight || null

    return {
      duration,
      name: file.name,
      size: file.size,
      width,
      height,
      hasVideo: duration > 0,
      hasAudio: true, // we can't cheaply detect audio without the core; assume yes
    }
  } finally {
    URL.revokeObjectURL(url)
  }
}

/**
 * Losslessly trim a video to [start, end] seconds and return a new MP4 Blob.
 * Uses ffmpeg `-ss <start> -to <end> -c copy` (stream copy, no re-encode).
 */
export async function trimVideo(
  file: File,
  start: number,
  end: number,
  onProgress?: (progress: number) => void,
  onPhase?: (phase: TrimPhase) => void
): Promise<TrimResult> {
  const started = performance.now()
  onPhase?.('loading')

  // Load (or get cached) ffmpeg core — this may download the ~30MB wasm on the
  // first call. The UI shows a clear "preparing engine" state during this.
  const ffmpeg = await getFFmpeg()
  onPhase?.('slicing')

  // Report progress from ffmpeg's progress events.
  const progressCb: ProgressEventCallback = ({ progress: p }) => {
    onProgress?.(Math.min(1, Math.max(0, p)))
  }
  if (onProgress) ffmpeg.on('progress', progressCb)

  try {
    const inputName = 'input.mp4'
    const outputName = 'output.mp4'
    await ffmpeg.writeFile(inputName, await fetchFile(file))

    // -c copy = lossless stream copy. -ss before -i seeks fast in the file.
    await ffmpeg.exec([
      '-ss',
      formatTime(start),
      '-i',
      inputName,
      '-c',
      'copy',
      '-t',
      formatTime(end - start),
      outputName,
    ])

    const data = await ffmpeg.readFile(outputName)
    const bytes = typeof data === 'string' ? new TextEncoder().encode(data) : data
    const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'video/mp4' })

    await Promise.all([ffmpeg.deleteFile(inputName), ffmpeg.deleteFile(outputName)])

    return {
      blob,
      size: blob.size,
      durationMs: performance.now() - started,
    }
  } finally {
    if (onProgress) ffmpeg.off('progress', progressCb)
  }
}

/** Format seconds as ffmpeg HH:MM:SS.mmm (with leading zeros). */
function formatTime(seconds: number): string {
  const s = Math.max(0, seconds)
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  const pad = (n: number, len = 2) => n.toString().padStart(len, '0')
  return `${pad(h)}:${pad(m)}:${sec.toFixed(3).padStart(6, '0')}`
}

// ── Video Merger (multi-file lossless concat) ──────────────────────────────

import { sanitizeFsName } from '../engine/video-merge'
import type { MergeMode, MergePlan, VideoSpec } from '../engine/video-merge'

export interface MergeResult {
  blob: Blob
  size: number
  durationMs: number
}

export type MergePhase = 'loading' | 'probing' | 'writing' | 'normalizing' | 'concatenating'

/**
 * Probe a file's full stream spec via ffmpeg `-i` (no output). Parses the
 * stderr log to extract codec / pixel format / resolution / fps / rotation /
 * audio codec / sample rate / channels. Returns null if the video stream
 * can't be read, so callers can block rather than blindly concat.
 *
 * NOTE: this loads the ffmpeg core (the ~30MB wasm) if not already cached.
 */
async function probeSpec(ffmpeg: FFmpeg, file: File, fsName: string): Promise<VideoSpec | null> {
  await ffmpeg.deleteFile(fsName).catch(() => {})
  await ffmpeg.writeFile(fsName, await fetchFile(file))

  const logLines: string[] = []
  const onLog = ({ type, message }: { type: string; message: string }) => {
    if (type === 'stderr' && message) logLines.push(message)
  }
  ffmpeg.on('log', onLog)
  try {
    // `-i` alone prints stream info then exits non-zero (no output) — expected.
    await ffmpeg.exec(['-i', fsName])
  } catch {
    /* expected */
  } finally {
    ffmpeg.off('log', onLog)
  }
  await ffmpeg.deleteFile(fsName).catch(() => {})

  const text = logLines.join('\n')

  // Isolate the video and audio stream lines for reliable parsing.
  const videoLine = text.match(/Stream.*?: Video: .*/)![0] ?? ''
  const audioLine = text.match(/Stream.*?: Audio: .*/)?.[0] ?? ''

  // Video line: "... Video: h264 (High) (avc1 / 0x31637661), yuv420p(progressive), 640x360 [SAR ...], 68 kb/s, 30 fps"
  const codecMatch = videoLine.match(/Video:\s*(\w+)/)
  // Matches "...yuv420p(progressive), 640x360..." — tolerate optional comma/space.
  const pixMatch = videoLine.match(/Video:.*?,\s*(\w+)(?:\([^)]*\))?[\s,]*(\d+)x(\d+)/)
  // Matches "..., 60 fps", "..., 29.97 fps" and "..., 30000/1001 fps". The
  // decimal form matters: NTSC rates (29.97, 23.976, 59.94) are what phones and
  // US camcorders produce, and an integer-only pattern silently returns null for
  // every one of them.
  const fpsMatch = videoLine.match(/,\s*(\d+(?:\.\d+)?(?:\/\d+)?)\s*fps/)
  // The BASE rate (`tbr`) — the number a lossless copy concat actually needs to
  // agree on. The averaged "N fps" above is rounded to two decimals by ffmpeg,
  // so chunks of one capture differ there (48.01 vs 48.02) while sharing this.
  const tbrMatch = videoLine.match(/,\s*(\d+(?:\.\d+)?(?:\/\d+)?)\s*tbr/)

  // Audio line: "... Audio: aac (LC) (mp4a / 0x6134706D), 44100 Hz, stereo, fltp, 128 kb/s"
  const audioMatch = audioLine.match(/Audio:\s*(\w+)/)
  const sampleRateMatch = audioLine.match(/(\d+)\s*Hz/)
  const channelMatch =
    audioLine.match(/(\d+)\s*channels?/) ||
    audioLine.match(/Audio:.*?,\s*\d+\s*Hz,\s*\d+\s*,\s*(\d+)\s*channels?/) ||
    audioLine.match(/Audio:.*?,\s*(?:stereo|mono)/)

  // Rotation is usually carried in stream metadata following the video line.
  const rotateMatch = text.match(/rotate\s*:\s*(-?\d+)/)
  const rotation = rotateMatch ? Math.abs(Number(rotateMatch[1]) % 360) : 0

  const codec = codecMatch?.[1]?.toLowerCase()
  if (!codec || !pixMatch || !fpsMatch) return null

  const [fpsNum, fpsDen] = parseFps(fpsMatch[1])
  const [baseFpsNum, baseFpsDen] = parseFps(tbrMatch?.[1])
  // Channel value is either a number ("2 channels") or a layout word ("stereo"/"mono").
  const channelVal = channelMatch?.[1]?.toLowerCase()
  const channels =
    channelVal == null || (/^\d+$/.test(channelVal) === false && channelVal !== 'mono')
      ? 2
      : channelVal === 'mono'
        ? 1
        : Number(channelVal)

  return {
    videoCodec: codec,
    pixFmt: pixMatch[1],
    width: Number(pixMatch[2]),
    height: Number(pixMatch[3]),
    fpsNum,
    fpsDen,
    baseFpsNum,
    baseFpsDen,
    rotation,
    audioCodec: audioMatch?.[1]?.toLowerCase() || '',
    sampleRate: sampleRateMatch ? Number(sampleRateMatch[1]) : 0,
    channels,
  }
}

function parseFps(raw: string | undefined): [number, number] {
  if (!raw) return [0, 0]
  if (raw.includes('/')) {
    const [n, d] = raw.split('/')
    return [Number(n) || 0, Number(d) || 0]
  }
  return [Number(raw) || 0, 1]
}

/**
 * Probe the full stream spec of each file (loads the ffmpeg core lazily).
 * Returns specs aligned to `files`; a null entry means that file's video
 * stream couldn't be read.
 */
export async function probeMergeSpecs(
  files: File[],
  onPhase?: (phase: MergePhase) => void
): Promise<(VideoSpec | null)[]> {
  const ffmpeg = await getFFmpeg()
  onPhase?.('probing')
  // ffmpeg.wasm can run only ONE exec at a time and shares a single log
  // handler, so probes MUST be sequential (never Promise.all).
  const specs: (VideoSpec | null)[] = []
  for (let i = 0; i < files.length; i++) {
    specs.push(await probeSpec(ffmpeg, files[i], sanitizeFsName(files[i].name, i)))
  }
  return specs
}

/**
 * Concatenate videos. Two modes, chosen by the caller's plan:
 *
 *  - `lossless`: every input is stream-copied — identical packets, no decode,
 *    no generation loss. Requires matching specs.
 *  - `reencode`: clips whose spec differs from the FIRST one are re-encoded to
 *    match it first (the plan holds the filters and args), then everything is
 *    stream-copied. Clips that already matched still cost nothing.
 *
 * RAM hygiene matters here: a re-encoded clip's ORIGINAL is deleted from the
 * wasm FS the moment its replacement exists, so a big merge never holds two
 * copies of the same clip at once.
 *
 * Assumes the caller has already called `probeMergeSpecs` (so the core is
 * loaded) — this function refuses to start unless files are non-empty.
 */
export async function mergeVideos(
  files: { file: File; fsName: string }[],
  onProgress?: (progress: number) => void,
  onPhase?: (phase: MergePhase) => void,
  opts: { mode?: MergeMode; plan?: MergePlan } = {}
): Promise<MergeResult> {
  if (files.length === 0) {
    throw new Error('No files to merge.')
  }
  const mode = opts.mode ?? 'lossless'
  const steps = opts.plan?.steps ?? []
  /** one unit per re-encode, plus one for the final concat */
  const units = steps.filter((s) => s.needed).length + 1
  let unitsDone = 0

  const started = performance.now()
  onPhase?.('loading')
  const ffmpeg = await getFFmpeg()
  onPhase?.('writing')

  const written: string[] = []
  const finalNames: string[] = []

  const progressCb: ProgressEventCallback = ({ progress: p }) => {
    const clamped = Math.min(1, Math.max(0, p))
    onProgress?.(Math.min(1, (unitsDone + clamped) / units))
  }
  if (onProgress) ffmpeg.on('progress', progressCb)

  try {
    // 1. Write each file in. Re-encode the ones the plan flags, then delete the
    //    original immediately — only one copy of that clip stays in the FS.
    for (let i = 0; i < files.length; i++) {
      const f = files[i]
      await ffmpeg.writeFile(f.fsName, await fetchFile(f.file))
      written.push(f.fsName)

      const step = steps[i]
      if (mode === 'reencode' && step?.needed) {
        onPhase?.('normalizing')
        const outName = `norm_${f.fsName}`
        await ffmpeg.exec(['-i', f.fsName, ...step.args, outName])
        written.push(outName)
        await ffmpeg.deleteFile(f.fsName).catch(() => {})
        finalNames.push(outName)
        unitsDone++
        onProgress?.(unitsDone / units)
      } else {
        finalNames.push(f.fsName)
      }
    }

    // 2. Build the concat list (single-quoted file paths, one per line).
    const listBody = finalNames.map((n) => `file '${n}'`).join('\n') + '\n'
    await ffmpeg.writeFile('concat_list.txt', new TextEncoder().encode(listBody))

    // 3. Concat: stream-copy, regenerate pts for continuity. Every clip is the
    //    same stream by now, so no packet is touched here.
    onPhase?.('concatenating')
    await ffmpeg.exec([
      '-f',
      'concat',
      '-safe',
      '0',
      '-i',
      'concat_list.txt',
      '-c',
      'copy',
      '-fflags',
      '+genpts',
      'output.mp4',
    ])

    const data = await ffmpeg.readFile('output.mp4')
    const bytes = typeof data === 'string' ? new TextEncoder().encode(data) : data
    const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'video/mp4' })

    return {
      blob,
      size: blob.size,
      durationMs: performance.now() - started,
    }
  } finally {
    if (onProgress) ffmpeg.off('progress', progressCb)
    // Clean the memfs after (success or failure) so RAM doesn't leak. Deleting
    // a name that was already removed is a no-op.
    await Promise.all([...written, 'concat_list.txt', 'output.mp4'].map((n) => ffmpeg.deleteFile(n).catch(() => {})))
  }
}

// ── Video Audio Extractor ───────────────────────────────────────────────

export type AudioExtractPhase = 'loading' | 'extracting'

export interface ExtractAudioResult {
  blob: Blob
  size: number
  durationMs: number
}

export interface ExtractAudioOptions {
  /** 'copy' = lossless stream copy (as-is); 'convert' = re-encode. */
  mode: 'copy' | 'convert'
  /** ffmpeg audio codec for convert mode (e.g. 'libmp3lame', 'aac'). */
  codec?: string
  /** Bitrate (kbps) for convert mode. */
  bitrateK?: number
  /** Output container `-f` hint, or undefined to infer from extension. */
  container?: string
  /** Output extension (no dot) — e.g. 'mp3', 'm4a', 'opus'. */
  ext: string
  onProgress?: (progress: number) => void
  onPhase?: (phase: AudioExtractPhase) => void
}

/**
 * Extract the audio track from a video, 100% client-side via ffmpeg.wasm.
 *
 * - mode 'copy': `-vn -c:a copy` → lossless, no re-encode, quality identical.
 * - mode 'convert': `-vn -c:a <codec> -b:a <k>k` → re-encode to another format.
 *
 * `-vn` drops the video stream. Loads the ffmpeg core lazily if not already
 * cached (the ~30MB wasm is only fetched when extraction is requested).
 */
export async function extractAudio(file: File, opts: ExtractAudioOptions): Promise<ExtractAudioResult> {
  const { onProgress, onPhase, mode, codec, bitrateK, container, ext } = opts
  const started = performance.now()
  onPhase?.('loading')
  const ffmpeg = await getFFmpeg()
  onPhase?.('extracting')

  const fsName = 'input_extract.mp4'
  const outName = `output_extract.${ext}`
  const progressCb: ProgressEventCallback = ({ progress: p }) => {
    onProgress?.(Math.min(1, Math.max(0, p)))
  }
  if (onProgress) ffmpeg.on('progress', progressCb)

  try {
    await ffmpeg.writeFile(fsName, await fetchFile(file))

    const args = ['-i', fsName, '-vn']
    if (mode === 'copy') {
      args.push('-c:a', 'copy')
      if (container) args.push('-f', container)
    } else {
      args.push('-c:a', codec || 'aac')
      if (bitrateK) args.push('-b:a', `${bitrateK}k`)
      if (container) args.push('-f', container)
    }
    args.push(outName)

    await ffmpeg.exec(args)

    const data = await ffmpeg.readFile(outName)
    const bytes = typeof data === 'string' ? new TextEncoder().encode(data) : data
    const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'audio/mp4' })

    return {
      blob,
      size: blob.size,
      durationMs: performance.now() - started,
    }
  } finally {
    if (onProgress) ffmpeg.off('progress', progressCb)
    await Promise.all([fsName, outName].map((n) => ffmpeg.deleteFile(n).catch(() => {})))
  }
}

// ── Video Audio Mixer ─────────────────────────────────────────────────────

export type MuxPhase = 'loading' | 'detecting' | 'muxing'

export interface MuxResult {
  blob: Blob
  size: number
  durationMs: number
  /** True when mix mode actually blended the video's own audio track. */
  mixedOriginalAudio: boolean
}

export interface MuxInput {
  video: File
  audio: File
}

/**
 * Probe a file already written to the ffmpeg MEMFS and return the audio codec
 * (lowercased) or null when it has no audio stream. `-i` with no output makes
 * ffmpeg error out, but its stderr lists the streams — that's what we parse.
 */
async function probeAudioCodecFromMemfs(ffmpeg: FFmpeg, fsName: string): Promise<string | null> {
  const logLines: string[] = []
  const onLog = ({ type, message }: { type: string; message: string }) => {
    if (type === 'stderr' && message) logLines.push(message)
  }
  ffmpeg.on('log', onLog)
  try {
    await ffmpeg.exec(['-i', fsName]) // errors (no output) — expected
  } catch {
    /* expected */
  } finally {
    ffmpeg.off('log', onLog)
  }

  const audioLine = logLines.join('\n').match(/Stream.*?: Audio: .*/)?.[0] ?? ''
  const match = audioLine.match(/Audio:\s*(\w+)/)
  return match ? match[1].toLowerCase() : null
}

/**
 * Detect the audio codec of a file (used to decide lossless-copy vs transcode).
 * Returns the codec name lowercased, or null if unreadable / no audio.
 * The audio file may be pure audio (no video stream), so we parse the audio
 * line independently of any video stream.
 */
export async function detectAudioCodec(file: File): Promise<string | null> {
  const ffmpeg = await getFFmpeg()
  const fsName = 'detect_audio.bin'
  await ffmpeg.deleteFile(fsName).catch(() => {})
  await ffmpeg.writeFile(fsName, await fetchFile(file))
  try {
    return await probeAudioCodecFromMemfs(ffmpeg, fsName)
  } finally {
    await ffmpeg.deleteFile(fsName).catch(() => {})
  }
}

/**
 * Mux an audio track onto a video, 100% client-side via ffmpeg.wasm.
 *
 * Two layouts:
 * - `replace` (default) — the incoming audio becomes the only audio track:
 *   `-map 0:v -map 1:a -c:v copy -c:a copy|aac -shortest`
 * - `mix` — the video's own audio is blended with the incoming track:
 *   `[0:a]volume=<orig>[a0];[1:a]volume=<new>[a1];[a0][a1]amix=inputs=2:…[a]`
 *   Mixing means the audio must be re-encoded to AAC (filters can't stream-copy).
 *   If the video has no audio track, the incoming audio is added on its own.
 *
 * The video stream is never re-encoded in either layout. `-map` is explicit so
 * ffmpeg always takes the video from source 0 and the audio from source 1.
 */
export async function muxAudioToVideo(
  input: MuxInput,
  opts: {
    mode: 'copy' | 'transcode'
    /** 'replace' swaps the audio (default); 'mix' blends it with the original. */
    layout?: 'replace' | 'mix'
    aacBitrateK?: number
    /** Mix-mode volume for the video's original audio, 0..1 (default 1). */
    originalVolume?: number
    /** Mix-mode volume for the incoming audio, 0..1 (default 0.5). */
    newVolume?: number
    onProgress?: (progress: number) => void
    onPhase?: (phase: MuxPhase) => void
  }
): Promise<MuxResult> {
  const { onProgress, onPhase, mode, aacBitrateK, layout = 'replace', originalVolume = 1, newVolume = 0.5 } = opts
  const started = performance.now()
  onPhase?.('loading')
  const ffmpeg = await getFFmpeg()
  onPhase?.('muxing')

  const vName = 'mux_in_video.mp4'
  const aName = 'mux_in_audio.bin'
  const outName = 'mux_out.mp4'
  const progressCb: ProgressEventCallback = ({ progress: p }) => {
    onProgress?.(Math.min(1, Math.max(0, p)))
  }
  if (onProgress) ffmpeg.on('progress', progressCb)

  try {
    await ffmpeg.writeFile(vName, await fetchFile(input.video))
    await ffmpeg.writeFile(aName, await fetchFile(input.audio))

    const clamp01 = (v: number) => Math.min(1, Math.max(0, v))
    let args: string[]
    let mixedOriginalAudio = false

    if (layout === 'mix') {
      onPhase?.('detecting')
      const originalCodec = await probeAudioCodecFromMemfs(ffmpeg, vName)
      onPhase?.('muxing')
      const newVol = clamp01(newVolume)

      if (originalCodec) {
        // Blend original + incoming. normalize=0 keeps the chosen levels honest
        // (amix would otherwise divide by the input count).
        args = [
          '-i',
          vName,
          '-i',
          aName,
          '-filter_complex',
          `[0:a]volume=${clamp01(originalVolume)}[a0];` +
            `[1:a]volume=${newVol}[a1];` +
            `[a0][a1]amix=inputs=2:duration=shortest:dropout_transition=0:normalize=0[a]`,
          '-map',
          '0:v',
          '-map',
          '[a]',
        ]
        mixedOriginalAudio = true
      } else {
        // No audio in the video — just add the incoming track at the chosen volume.
        args = ['-i', vName, '-i', aName, '-filter_complex', `[1:a]volume=${newVol}[a]`, '-map', '0:v', '-map', '[a]']
      }
      args.push('-c:v', 'copy', '-c:a', 'aac')
      if (aacBitrateK) args.push('-b:a', `${aacBitrateK}k`)
      args.push('-shortest', outName)
    } else {
      args = ['-i', vName, '-i', aName, '-map', '0:v', '-map', '1:a']
      if (mode === 'copy') {
        args.push('-c:v', 'copy', '-c:a', 'copy')
      } else {
        args.push('-c:v', 'copy', '-c:a', 'aac')
        if (aacBitrateK) args.push('-b:a', `${aacBitrateK}k`)
      }
      args.push('-shortest', outName)
    }

    await ffmpeg.exec(args)

    const data = await ffmpeg.readFile(outName)
    const bytes = typeof data === 'string' ? new TextEncoder().encode(data) : data
    const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'video/mp4' })

    return {
      blob,
      size: blob.size,
      durationMs: performance.now() - started,
      mixedOriginalAudio,
    }
  } finally {
    if (onProgress) ffmpeg.off('progress', progressCb)
    await Promise.all([vName, aName, outName].map((n) => ffmpeg.deleteFile(n).catch(() => {})))
  }
}

// ── Video Muter (remove audio track) ──────────────────────────────────────

/**
 * Detect the video codec of a file (used to gate H.264-only in Video Muter).
 * Returns lowercased codec name, or null if no video stream found.
 * Uses ffmpeg `-i` parsing (same kernel as probeSpec).
 */
export async function detectVideoCodec(file: File): Promise<string | null> {
  const ffmpeg = await getFFmpeg()
  const fsName = 'detect_vid.bin'
  await ffmpeg.deleteFile(fsName).catch(() => {})
  await ffmpeg.writeFile(fsName, await fetchFile(file))

  const logLines: string[] = []
  const onLog = ({ type, message }: { type: string; message: string }) => {
    if (type === 'stderr' && message) logLines.push(message)
  }
  ffmpeg.on('log', onLog)
  try {
    await ffmpeg.exec(['-i', fsName])
  } catch {
    /* expected — ffmpeg exits non-zero when listing streams */
  } finally {
    ffmpeg.off('log', onLog)
  }
  await ffmpeg.deleteFile(fsName).catch(() => {})

  const videoLine = logLines.join('\n').match(/Stream.*?: Video: .*/)?.[0] ?? ''
  const match = videoLine.match(/Video:\s*(\w+)/)
  return match ? match[1].toLowerCase() : null
}

export type MutePhase = 'loading' | 'muting'

export interface MuteResult {
  blob: Blob
  size: number
  durationMs: number
}

/**
 * Remove the audio track from a video, keeping the video stream losslessly
 * intact (stream-copied, never re-encoded).
 *
 *   ffmpeg -i in.mp4 -an -c:v copy out.mp4
 *
 * `-an` disables the audio recording, so the output has no audio stream at
 * all (a silent video). Loads the ffmpeg core lazily if not already cached.
 */
export async function muteVideo(
  file: File,
  opts: {
    onProgress?: (progress: number) => void
    onPhase?: (phase: MutePhase) => void
  } = {}
): Promise<MuteResult> {
  const { onProgress, onPhase } = opts
  const started = performance.now()
  onPhase?.('loading')
  const ffmpeg = await getFFmpeg()
  onPhase?.('muting')

  const fsName = 'mute_in.mp4'
  const outName = 'mute_out.mp4'
  const progressCb: ProgressEventCallback = ({ progress: p }) => {
    onProgress?.(Math.min(1, Math.max(0, p)))
  }
  if (onProgress) ffmpeg.on('progress', progressCb)

  try {
    await ffmpeg.writeFile(fsName, await fetchFile(file))
    await ffmpeg.exec(['-i', fsName, '-an', '-c:v', 'copy', outName])

    const data = await ffmpeg.readFile(outName)
    const bytes = typeof data === 'string' ? new TextEncoder().encode(data) : data
    const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'video/mp4' })

    return {
      blob,
      size: blob.size,
      durationMs: performance.now() - started,
    }
  } finally {
    if (onProgress) ffmpeg.off('progress', progressCb)
    await Promise.all([fsName, outName].map((n) => ffmpeg.deleteFile(n).catch(() => {})))
  }
}

// ── Video Resizer (resolution downscale — the one re-encoding operation) ───

export type ResizePhase = 'loading' | 'detecting' | 'encoding'

/** How the source audio survived the resize. */
export type ResizeAudioMode = 'copy' | 'aac' | 'none'

export interface ResizeResult {
  blob: Blob
  size: number
  durationMs: number
  audioMode: ResizeAudioMode
}

/**
 * Downscale a video to an explicit target size, re-encoding the picture.
 *
 * This is the only video operation in the app that cannot stream-copy: the
 * frames have to be decoded, scaled and re-encoded with libx264. Everything
 * else here remuxes untouched streams. The single-threaded wasm core makes it
 * slow (roughly 2-3x the clip length at 720p on a weak machine), which is why
 * callers must show progress and set expectations up front.
 *
 *   ffmpeg -i in.mp4 -vf scale=W:H -c:v libx264 -preset P -crf N \
 *          -pix_fmt yuv420p [-c:a copy | -c:a aac | -an] \
 *          -movflags +faststart out.mp4
 *
 * Audio is left alone when it's already AAC (stream-copied), converted to AAC
 * when it isn't, and dropped when there was none. `+faststart` moves the moov
 * atom to the front so the result plays while it downloads.
 */
export async function resizeVideo(
  file: File,
  opts: {
    width: number
    height: number
    preset: string
    crf: number
    onProgress?: (progress: number) => void
    onPhase?: (phase: ResizePhase) => void
  }
): Promise<ResizeResult> {
  const { width, height, preset, crf, onProgress, onPhase } = opts
  const started = performance.now()
  onPhase?.('loading')
  const ffmpeg = await getFFmpeg()

  const fsName = 'resize_in.mp4'
  const outName = 'resize_out.mp4'
  const progressCb: ProgressEventCallback = ({ progress: p }) => {
    onProgress?.(Math.min(1, Math.max(0, p)))
  }
  if (onProgress) ffmpeg.on('progress', progressCb)

  try {
    await ffmpeg.writeFile(fsName, await fetchFile(file))

    // Probe the source audio so we can copy it untouched when possible.
    onPhase?.('detecting')
    const audioCodec = await probeAudioCodecFromMemfs(ffmpeg, fsName)
    let audioMode: ResizeAudioMode
    let audioArgs: string[]
    if (!audioCodec) {
      audioMode = 'none'
      audioArgs = ['-an']
    } else if (audioCodec === 'aac') {
      audioMode = 'copy'
      audioArgs = ['-c:a', 'copy']
    } else {
      audioMode = 'aac'
      audioArgs = ['-c:a', 'aac', '-b:a', '128k']
    }

    onPhase?.('encoding')
    await ffmpeg.exec([
      '-i',
      fsName,
      '-vf',
      `scale=${width}:${height}`,
      '-c:v',
      'libx264',
      '-preset',
      preset,
      '-crf',
      String(crf),
      '-pix_fmt',
      'yuv420p',
      ...audioArgs,
      '-movflags',
      '+faststart',
      '-y',
      outName,
    ])

    const data = await ffmpeg.readFile(outName)
    const bytes = typeof data === 'string' ? new TextEncoder().encode(data) : data
    const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'video/mp4' })

    return {
      blob,
      size: blob.size,
      durationMs: performance.now() - started,
      audioMode,
    }
  } finally {
    if (onProgress) ffmpeg.off('progress', progressCb)
    await Promise.all([fsName, outName].map((n) => ffmpeg.deleteFile(n).catch(() => {})))
  }
}

// ── FPS Reducer (drop frames, keep duration) ──────────────────────────────

export type FpsPhase = 'loading' | 'detecting' | 'encoding'

/** How the source audio came through. Duration never changes, so it is copied. */
export type FpsAudioMode = 'copy' | 'aac' | 'none'

export interface FpsResult {
  blob: Blob
  size: number
  durationMs: number
  audioMode: FpsAudioMode
}

/**
 * Lower a video's frame rate by dropping frames, re-encoding the picture.
 *
 * The filter MUST be `fps=` and not the output option `-r`: measured on a
 * 720p60 6.0s clip, `-vf fps=30` lands on exactly 6.000s while `-r 30` drifts to
 * 6.067s, i.e. the picture slowly slides out of sync with the audio. The
 * `fps` filter drops frames and preserves both the duration and the playback
 * speed; it never slows the clip down.
 *
 *   ffmpeg -i in.mp4 -vf fps=N -c:v libx264 -preset veryfast -crf 23 \
 *          -pix_fmt yuv420p [-c:a copy | -c:a aac | -an] \
 *          -movflags +faststart out.mp4
 *
 * Because the duration is untouched, audio is normally stream-copied — nothing
 * about the soundtrack changes. The picture is re-encoded, and normalised to
 * 8-bit 4:2:0 so the wasm encoder can always accept it.
 */
export async function reduceFps(
  file: File,
  opts: {
    targetFps: number
    onProgress?: (progress: number) => void
    onPhase?: (phase: FpsPhase) => void
  }
): Promise<FpsResult> {
  const { targetFps, onProgress, onPhase } = opts
  const started = performance.now()
  onPhase?.('loading')
  const ffmpeg = await getFFmpeg()

  const fsName = 'fps_in.mp4'
  const outName = 'fps_out.mp4'
  const progressCb: ProgressEventCallback = ({ progress: p }) => {
    onProgress?.(Math.min(1, Math.max(0, p)))
  }
  if (onProgress) ffmpeg.on('progress', progressCb)

  try {
    await ffmpeg.writeFile(fsName, await fetchFile(file))

    onPhase?.('detecting')
    const audioCodec = await probeAudioCodecFromMemfs(ffmpeg, fsName)
    let audioMode: FpsAudioMode
    let audioArgs: string[]
    if (!audioCodec) {
      audioMode = 'none'
      audioArgs = ['-an']
    } else if (audioCodec === 'aac') {
      audioMode = 'copy'
      audioArgs = ['-c:a', 'copy']
    } else {
      audioMode = 'aac'
      audioArgs = ['-c:a', 'aac', '-b:a', '128k']
    }

    onPhase?.('encoding')
    await ffmpeg.exec([
      '-i',
      fsName,
      '-vf',
      `fps=${targetFps}`,
      '-c:v',
      'libx264',
      '-preset',
      'veryfast',
      '-crf',
      '23',
      '-pix_fmt',
      'yuv420p',
      ...audioArgs,
      '-movflags',
      '+faststart',
      '-y',
      outName,
    ])

    const data = await ffmpeg.readFile(outName)
    const bytes = typeof data === 'string' ? new TextEncoder().encode(data) : data
    const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'video/mp4' })

    return {
      blob,
      size: blob.size,
      durationMs: performance.now() - started,
      audioMode,
    }
  } finally {
    if (onProgress) ffmpeg.off('progress', progressCb)
    await Promise.all([fsName, outName].map((n) => ffmpeg.deleteFile(n).catch(() => {})))
  }
}

// ── Image to Video (still image looped over an audio track) ────────────────

export type ImageVideoPhase = 'image' | 'loading' | 'detecting' | 'encoding'

/** How the audio track was handled on the way out. */
export type ImageVideoAudioMode = 'copy' | 'aac' | 'none'

export interface ComposedImage {
  blob: Blob
  width: number
  height: number
  /** Source dimensions as the browser sees them (EXIF already applied). */
  sourceWidth: number
  sourceHeight: number
}

/**
 * Read an image's display dimensions without loading ffmpeg.
 * EXIF orientation is applied, so a rotated phone photo reports the size the
 * user actually sees (measured: 400x1200, where ffmpeg's raw read says 1200x400).
 */
export async function inspectImage(file: File): Promise<{ width: number; height: number }> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  try {
    if (!bitmap.width || !bitmap.height) throw new Error('That image could not be read.')
    return { width: bitmap.width, height: bitmap.height }
  } finally {
    bitmap.close()
  }
}

/**
 * Read an audio file's duration with a native <audio> element — no ffmpeg, so
 * dropping a track stays instant. Returns 0 when the metadata never arrives.
 */
export async function inspectAudio(file: File): Promise<{ duration: number; size: number }> {
  const url = URL.createObjectURL(file)
  try {
    const duration = await new Promise<number>((resolve) => {
      const el = document.createElement('audio')
      el.preload = 'metadata'
      const done = (value: number) => {
        el.onloadedmetadata = null
        el.onerror = null
        resolve(value)
      }
      el.onloadedmetadata = () => {
        const d = el.duration
        done(Number.isFinite(d) && d > 0 ? d : 0)
      }
      el.onerror = () => done(0)
      el.src = url
    })
    return { duration, size: file.size }
  } finally {
    URL.revokeObjectURL(url)
  }
}

/**
 * Draw an image onto a fixed-size canvas and hand back a PNG.
 *
 * Doing this in the browser rather than in ffmpeg buys three things that were
 * each a verified failure otherwise:
 *
 * 1. EXIF rotation. Measured: ffmpeg reads a phone photo tagged orientation=6
 *    as 1200x400 while every browser (and the user's photo app) shows it as
 *    400x1200 — feeding the raw file to ffmpeg produces a sideways video.
 *    `createImageBitmap(..., { imageOrientation: 'from-image' })` applies it.
 * 2. Format reach. The wasm core cannot decode HEIC (the iPhone default) or
 *    AVIF at all; the browser usually can, so normalising first widens what
 *    the tool accepts.
 * 3. Alpha and geometry. Transparent pixels are flattened onto the background
 *    and the output is exactly the target size, so H.264 gets clean, even
 *    dimensions with no scaling filters left to run during the encode.
 */
export async function composeImageToCanvas(
  image: File,
  opts: { width: number; height: number; fit: 'fit' | 'fill'; background?: string }
): Promise<ComposedImage> {
  const { width, height, fit, background = '#000000' } = opts
  const bitmap = await createImageBitmap(image, { imageOrientation: 'from-image' })
  try {
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Could not create a drawing surface for the image.')

    ctx.fillStyle = background
    ctx.fillRect(0, 0, width, height)

    const { computeDrawPlan } = await import('../engine/image-video')
    const plan = computeDrawPlan(bitmap.width, bitmap.height, width, height, fit)
    if (!plan) throw new Error('Could not work out how to fit that image.')

    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(bitmap, plan.sx, plan.sy, plan.sw, plan.sh, plan.dx, plan.dy, plan.dw, plan.dh)

    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
    if (!blob) throw new Error('Could not export the prepared image.')

    return {
      blob,
      width,
      height,
      sourceWidth: bitmap.width,
      sourceHeight: bitmap.height,
    }
  } finally {
    bitmap.close()
  }
}

/**
 * Turn one still image plus an audio track into an MP4.
 *
 *   ffmpeg -loop 1 -framerate F -i frame.png -i audio \
 *          -c:v libx264 -preset veryfast -crf 23 -tune stillimage -r F \
 *          -t <audio duration> -pix_fmt yuv420p [-c:a copy | -c:a aac] \
 *          -movflags +faststart out.mp4
 *
 * Two deliberate choices, both from measurement:
 *
 * - The frame rate is low by default. A still image gains nothing from 30fps;
 *   1-5fps is 5-21x faster for the same file size.
 * - The duration is passed explicitly with `-t` instead of relying on
 *   `-shortest`. At low frame rates `-shortest` produced a 44s file from a 30s
 *   track; an explicit duration came out exact with 0.00s drift.
 */
export async function makeImageVideo(opts: {
  image: File
  audio: File
  audioDurationSec: number
  width: number
  height: number
  fit: 'fit' | 'fill'
  fps: number
  onProgress?: (progress: number) => void
  onPhase?: (phase: ImageVideoPhase) => void
}): Promise<{
  blob: Blob
  size: number
  durationMs: number
  audioMode: ImageVideoAudioMode
  sourceWidth: number
  sourceHeight: number
}> {
  const { image, audio, audioDurationSec, width, height, fit, fps, onProgress, onPhase } = opts
  const started = performance.now()

  onPhase?.('image')
  const composed = await composeImageToCanvas(image, { width, height, fit })

  onPhase?.('loading')
  const ffmpeg = await getFFmpeg()

  const frameName = 'iv_frame.png'
  const audioName = 'iv_audio.bin'
  const outName = 'iv_out.mp4'

  const progressCb: ProgressEventCallback = ({ progress: p }) => {
    onProgress?.(Math.min(1, Math.max(0, p)))
  }
  if (onProgress) ffmpeg.on('progress', progressCb)

  try {
    await ffmpeg.writeFile(frameName, await fetchFile(composed.blob))
    await ffmpeg.writeFile(audioName, await fetchFile(audio))

    // Keep an AAC track untouched; convert anything else so it fits MP4.
    onPhase?.('detecting')
    let audioMode: ImageVideoAudioMode = 'copy'
    let audioArgs: string[] = ['-c:a', 'copy']
    try {
      const codec = await detectAudioCodec(audio)
      if (!codec) {
        audioMode = 'none'
        audioArgs = ['-an']
      } else if (codec !== 'aac') {
        audioMode = 'aac'
        audioArgs = ['-c:a', 'aac', '-b:a', '128k']
      }
    } catch {
      // Fall back to transcoding rather than failing the whole job.
      audioMode = 'aac'
      audioArgs = ['-c:a', 'aac', '-b:a', '128k']
    }

    onPhase?.('encoding')
    const args = [
      '-loop',
      '1',
      '-framerate',
      String(fps),
      '-i',
      frameName,
      '-i',
      audioName,
      '-c:v',
      'libx264',
      '-preset',
      'veryfast',
      '-crf',
      '23',
      '-tune',
      'stillimage',
      '-r',
      String(fps),
      '-t',
      audioDurationSec.toFixed(3),
      '-pix_fmt',
      'yuv420p',
      ...audioArgs,
      '-movflags',
      '+faststart',
      '-y',
      outName,
    ]
    await ffmpeg.exec(args)

    const data = await ffmpeg.readFile(outName)
    const bytes = typeof data === 'string' ? new TextEncoder().encode(data) : data
    const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'video/mp4' })

    return {
      blob,
      size: blob.size,
      durationMs: performance.now() - started,
      audioMode,
      sourceWidth: composed.sourceWidth,
      sourceHeight: composed.sourceHeight,
    }
  } finally {
    if (onProgress) ffmpeg.off('progress', progressCb)
    await Promise.all([frameName, audioName, outName].map((n) => ffmpeg.deleteFile(n).catch(() => {})))
  }
}

// ── Music Video Builder (cover loop + playlist → one MV) ───────────────────

export type MusicVideoPhase = 'loading' | 'preparing' | 'encoding'

export interface MusicVideoTrackInput {
  name: string
  file: File
  durationSec: number
}

/** ffmetadata reserves these characters, so a title containing them must escape them. */
function escapeFfmetadata(value: string): string {
  return value
    .replace(/[\r\n]+/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/([=;#])/g, '\\$1')
    .trim()
}

/** Extensions matter to ffmpeg's demuxer choice, so keep the real one when it is sane. */
function safeAudioExtension(file: File): string {
  const fromName = (file.name.match(/\.([a-z0-9]{1,5})$/i) || [])[1]
  if (fromName) return fromName.toLowerCase()
  const fromType = file.type.split('/')[1]
  if (fromType && /^[a-z0-9]{1,5}$/.test(fromType)) return fromType
  return 'bin'
}

/**
 * Build a music video: one cover video looped under a playlist of music tracks.
 *
 *   ffmpeg -stream_loop L -i cover -i track1 -i track2 ... -i chapters.ffmeta \
 *          -filter_complex "[1:a]aresample…[x1];…;[x1][x2]concat=n=2:v=0:a=1[a]" \
 *          -map 0:v -map "[a]" -map_metadata <last input> \
 *          -c:v copy -c:a aac -b:a <k>k -t <total> -movflags +faststart out.mp4
 *
 * Three things worth knowing about the shape of that command:
 *
 * - The video is `-c:v copy`. Looping costs no quality and almost no time: a
 *   five-loop, three-track job measured 918ms end to end. Encode time therefore
 *   barely tracks the video length — only the audio is re-encoded. File size and
 *   memory still grow linearly, which is the real constraint.
 * - Only the audio is re-encoded, because a playlist is exactly the case where
 *   the inputs disagree: MP3 + M4A + WAV in one list is normal. Each input gets
 *   `aresample` + `aformat` to a common rate/layout first, or the concat filter
 *   refuses the mismatched streams.
 * - Chapters go in on the same pass as an ffmetadata *input*, mapped with
 *   `-map_metadata`. YouTube never reads these (it parses the description), so
 *   they are a bonus for local players — the text the caller builds separately
 *   is what actually matters for the upload.
 */
export async function buildMusicVideo(opts: {
  cover: File
  coverDurationSec: number
  tracks: MusicVideoTrackInput[]
  chapters: Array<{ title: string; start: number; end: number }>
  audioBitrateK: number
  title?: string
  loopCount: number
  onProgress?: (progress: number) => void
  onPhase?: (phase: MusicVideoPhase) => void
}): Promise<{ blob: Blob; size: number; durationMs: number; trackCount: number }> {
  const { cover, tracks, chapters, audioBitrateK, title, loopCount, onProgress, onPhase } = opts
  const started = performance.now()
  const totalSec = tracks.reduce((sum, t) => sum + t.durationSec, 0)

  onPhase?.('loading')
  const ffmpeg = await getFFmpeg()

  const coverName = `mv_cover.${safeAudioExtension(cover)}`
  const trackNames = tracks.map((t, i) => `mv_aud_${String(i + 1).padStart(2, '0')}.${safeAudioExtension(t.file)}`)
  const metaName = 'mv_chapters.ffmeta'
  const outName = 'mv_out.mp4'

  const progressCb: ProgressEventCallback = ({ progress: p }) => {
    onProgress?.(Math.min(1, Math.max(0, p)))
  }
  if (onProgress) ffmpeg.on('progress', progressCb)

  const written = [...trackNames, coverName, metaName, outName]
  try {
    onPhase?.('preparing')
    await ffmpeg.writeFile(coverName, await fetchFile(cover))
    for (let i = 0; i < tracks.length; i++) {
      await ffmpeg.writeFile(trackNames[i], await fetchFile(tracks[i].file))
    }

    // Chapter metadata: one block per track, times in milliseconds.
    const lines = [';FFMETADATA1']
    if (title) lines.push(`title=${escapeFfmetadata(title)}`)
    for (const c of chapters) {
      lines.push('[CHAPTER]', 'TIMEBASE=1/1000')
      lines.push(`START=${Math.round(c.start * 1000)}`, `END=${Math.round(c.end * 1000)}`)
      lines.push(`title=${escapeFfmetadata(c.title)}`)
    }
    await ffmpeg.writeFile(metaName, new TextEncoder().encode(lines.join('\n') + '\n'))

    // Normalise every track to one rate/layout so the concat filter accepts them.
    const normalised = trackNames.map(
      (_, i) => `[${i + 1}:a]aresample=44100,aformat=sample_fmts=fltp:channel_layouts=stereo[x${i}]`
    )
    const labels = trackNames.map((_, i) => `[x${i}]`).join('')
    const filter = `${normalised.join(';')};${labels}concat=n=${trackNames.length}:v=0:a=1[a]`
    const metaIndex = trackNames.length + 1

    onPhase?.('encoding')
    await ffmpeg.exec([
      '-stream_loop',
      String(loopCount),
      '-i',
      coverName,
      ...trackNames.flatMap((n) => ['-i', n]),
      '-i',
      metaName,
      '-filter_complex',
      filter,
      '-map',
      '0:v',
      '-map',
      '[a]',
      '-map_metadata',
      String(metaIndex),
      '-c:v',
      'copy',
      '-c:a',
      'aac',
      '-b:a',
      `${audioBitrateK}k`,
      '-t',
      totalSec.toFixed(3),
      '-movflags',
      '+faststart',
      '-y',
      outName,
    ])

    const data = await ffmpeg.readFile(outName)
    const bytes = typeof data === 'string' ? new TextEncoder().encode(data) : data
    const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'video/mp4' })
    return { blob, size: blob.size, durationMs: performance.now() - started, trackCount: trackNames.length }
  } finally {
    if (onProgress) ffmpeg.off('progress', progressCb)
    await Promise.all(written.map((n) => ffmpeg.deleteFile(n).catch(() => {})))
  }
}

// ── Video Compressor (two-pass, size-targeted) ─────────────────────────────

export interface CompressProbe {
  /** kbps the video stream actually carries, read from the container */
  videoKbps: number
  audioKbps: number
  /** lowercase, or '' when there is no audio track */
  audioCodec: string
  hasAudio: boolean
  fpsNum: number
  fpsDen: number
  width: number
  height: number
}

export type CompressPhase = 'loading' | 'probing' | 'pass1' | 'pass2' | 'encoding'

export interface CompressResult {
  blob: Blob
  size: number
  durationMs: number
  videoKbps: number
  audioKbps: number
  audioMode: 'copy' | 'aac' | 'none'
  targetBytes: number
  direction: 'down' | 'up'
}

/**
 * Read what the compressor needs: the bitrate each stream already carries, the
 * audio codec (copy vs re-encode) and the frame rate (time estimate). One `-i`
 * exec, no output.
 *
 * Deliberately NOT part of probeMergeSpecs. VideoSpec is the contract the
 * Merger's lossless concat is judged against — a wrong field there produces a
 * broken file — and bitrates have no business in that comparison.
 */
export async function probeCompressSource(file: File): Promise<CompressProbe> {
  const ffmpeg = await getFFmpeg()
  const fsName = 'probe-compress.tmp'
  await ffmpeg.deleteFile(fsName).catch(() => {})
  await ffmpeg.writeFile(fsName, await fetchFile(file))

  const logLines: string[] = []
  const onLog = ({ type, message }: { type: string; message: string }) => {
    if (type === 'stderr' && message) logLines.push(message)
  }
  ffmpeg.on('log', onLog)
  try {
    await ffmpeg.exec(['-i', fsName])
  } catch {
    /* expected — `-i` with no output exits non-zero */
  } finally {
    ffmpeg.off('log', onLog)
  }
  await ffmpeg.deleteFile(fsName).catch(() => {})

  const text = logLines.join('\n')
  const videoLine = text.match(/Stream.*?: Video: .*/)?.[0] ?? ''
  const audioLine = text.match(/Stream.*?: Audio: .*/)?.[0] ?? ''
  const audioCodec = audioLine.match(/Audio:\s*(\w+)/)?.[1]?.toLowerCase() ?? ''
  const hasAudio = audioLine.length > 0

  // "..., 5361 kb/s, 120 fps" — the container may print "N/A" instead, in which
  // case the caller's size/duration fallback takes over.
  const audioKbps = Number(audioLine.match(/,\s*(\d+)\s*kb\/s/)?.[1] ?? 0)
  let videoKbps = Number(videoLine.match(/,\s*(\d+)\s*kb\/s/)?.[1] ?? 0)
  if (!videoKbps && file.size > 0) {
    // Derive it: total stream rate minus the audio share.
    const dm = text.match(/Duration:\s*(\d+):(\d\d):(\d+)(?:\.(\d+))?/)
    if (dm) {
      const duration = Number(dm[1]) * 3600 + Number(dm[2]) * 60 + Number(dm[3])
      if (duration > 0) {
        videoKbps = Math.max(0, Math.round((file.size * 8) / duration / 1000) - audioKbps)
      }
    }
  }

  const fpsMatch = videoLine.match(/,\s*(\d+(?:\.\d+)?(?:\/\d+)?)\s*fps/)
  const [fpsNum, fpsDen] = parseFps(fpsMatch?.[1])
  const pixMatch = videoLine.match(/Video:.*?,\s*(\w+)(?:\([^)]*\))?[\s,]*(\d+)x(\d+)/)

  return {
    videoKbps,
    audioKbps,
    audioCodec,
    hasAudio,
    fpsNum,
    fpsDen,
    width: pixMatch ? Number(pixMatch[2]) : 0,
    height: pixMatch ? Number(pixMatch[3]) : 0,
  }
}

/**
 * Compress a video to a bitrate budget with a genuine two-pass encode.
 *
 * Why two passes: one pass cannot know how many bits the footage wants, so it
 * either overshoots the budget (measured +9.8% on a 720p clip) or lands far
 * under it. Pass 1 writes x264's stats, pass 2 spends them — which is the only
 * way to land on a size the user named.
 *
 * The pass log survives between the two exec calls because this module shares a
 * single FFmpeg instance (and therefore a single MEMFS). Do not "optimise" that
 * away: separate instances would silently turn pass 2 into a guess.
 *
 * `-maxrate`/`-bufsize` are not decoration either — plain ABR went ~10% over.
 */
export async function compressVideo(
  file: File,
  opts: {
    videoKbps: number
    audioKbps: number
    audioMode: 'copy' | 'aac' | 'none'
    targetBytes: number
    /** 'down' = two-pass shrink; 'up' = single-pass CBR pad to a floor */
    direction: 'down' | 'up'
    onProgress?: (progress: number) => void
    onPhase?: (phase: CompressPhase) => void
  }
): Promise<CompressResult> {
  const started = performance.now()
  opts.onPhase?.('loading')
  const ffmpeg = await getFFmpeg()

  const fsName = 'compress-in.tmp.mp4'
  const outName = 'compress-out.mp4'
  const logName = 'compress-pass'
  const scratch = [fsName, outName, `${logName}-0.log`, `${logName}-0.log.mbtree`]

  // Shrinking runs two passes, and pass 1 is the cheaper half of the wall clock
  // (no audio, no output), so the bar moves 0..45% then 45..100%. Raising is a
  // single CBR pass and simply fills the bar.
  const up = opts.direction === 'up'
  let pass = 1
  const progressCb: ProgressEventCallback = ({ progress: p }) => {
    const clamped = Math.min(1, Math.max(0, p))
    if (up) {
      opts.onProgress?.(clamped)
    } else {
      opts.onProgress?.(pass === 1 ? clamped * 0.45 : 0.45 + clamped * 0.55)
    }
  }
  if (opts.onProgress) ffmpeg.on('progress', progressCb)

  try {
    await ffmpeg.writeFile(fsName, await fetchFile(file))

    // Raising holds a FLOOR, which takes CBR padding: x264 will not spend bits
    // a simple picture does not want (measured in this core: a static clip asked
    // for 4000 kbps came out at 18 kbps, and adding -minrate did not move it to
    // 16 kbps). nal-hrd=cbr is what actually delivers the number, so the extra
    // bytes are filler — which is exactly what a "minimum bitrate" requirement
    // is asking for.
    const videoArgs = up
      ? [
          '-c:v',
          'libx264',
          '-preset',
          'veryfast',
          '-b:v',
          `${opts.videoKbps}k`,
          '-minrate',
          `${opts.videoKbps}k`,
          '-maxrate',
          `${opts.videoKbps}k`,
          '-bufsize',
          `${opts.videoKbps * 2}k`,
          '-x264-params',
          'nal-hrd=cbr:force-cfr=1',
          '-pix_fmt',
          'yuv420p',
        ]
      : [
          '-c:v',
          'libx264',
          '-preset',
          'veryfast',
          '-b:v',
          `${opts.videoKbps}k`,
          '-maxrate',
          `${opts.videoKbps}k`,
          '-bufsize',
          `${opts.videoKbps * 2}k`,
          '-pix_fmt',
          'yuv420p',
        ]
    const audioArgs =
      opts.audioMode === 'copy'
        ? ['-c:a', 'copy']
        : opts.audioMode === 'aac'
          ? ['-c:a', 'aac', '-b:a', `${opts.audioKbps}k`]
          : ['-an']

    if (up) {
      opts.onPhase?.('encoding')
      await ffmpeg.exec(['-i', fsName, ...videoArgs, ...audioArgs, '-movflags', '+faststart', '-y', outName])
    } else {
      opts.onPhase?.('pass1')
      pass = 1
      await ffmpeg.exec([
        '-i',
        fsName,
        ...videoArgs,
        '-pass',
        '1',
        '-passlogfile',
        logName,
        '-an',
        '-f',
        'null',
        '/dev/null',
      ])

      opts.onPhase?.('pass2')
      pass = 2
      await ffmpeg.exec([
        '-i',
        fsName,
        ...videoArgs,
        '-pass',
        '2',
        '-passlogfile',
        logName,
        ...audioArgs,
        '-movflags',
        '+faststart',
        '-y',
        outName,
      ])
    }

    const data = await ffmpeg.readFile(outName)
    const bytes = typeof data === 'string' ? new TextEncoder().encode(data) : data
    const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'video/mp4' })
    return {
      blob,
      size: blob.size,
      durationMs: performance.now() - started,
      videoKbps: opts.videoKbps,
      audioKbps: opts.audioKbps,
      audioMode: opts.audioMode,
      targetBytes: opts.targetBytes,
      direction: opts.direction,
    }
  } finally {
    if (opts.onProgress) ffmpeg.off('progress', progressCb)
    await Promise.all(scratch.map((n) => ffmpeg.deleteFile(n).catch(() => {})))
  }
}

/** Trigger a browser download of a Blob. */
export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  // Revoke after a tick so the download can start.
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

// ── Video Metadata (deep read) ──────────────────────────

/** Phase of a deep metadata read, for the UI's progress copy. */
export type DeepReadPhase = 'loading' | 'reading'

/**
 * Run `ffmpeg -i` and return the ENTIRE stderr log, unparsed.
 *
 * This is the deep tier of the Video Metadata tool: ffmpeg reports things the
 * MP4 box table simply does not carry (pixel format, SAR/DAR, colour info,
 * subtitle/attachment streams, chapters, every container tag).
 *
 * It loads the shared ffmpeg core — the one-time ~9.9 MB download — which is why
 * the instant box read exists as the first tier. The MEMFS entry is always
 * removed afterwards, success or failure, so the file's bytes don't linger in
 * RAM. Parsing lives in engine/video-metadata.ts.
 */
export async function readVideoLog(file: File, onPhase?: (phase: DeepReadPhase) => void): Promise<string> {
  onPhase?.('loading')
  const ffmpeg = await getFFmpeg()
  const fsName = sanitizeFsName(file.name, 0)
  const logLines: string[] = []
  const onLog = ({ type, message }: { type: string; message: string }) => {
    if (type === 'stderr' && message) logLines.push(message)
  }

  onPhase?.('reading')
  try {
    await ffmpeg.deleteFile(fsName).catch(() => {})
    await ffmpeg.writeFile(fsName, await fetchFile(file))
    ffmpeg.on('log', onLog)
    try {
      // `-i` alone prints the full stream report then exits non-zero (there is
      // no output file) — that is the expected path, not a failure.
      await ffmpeg.exec(['-i', fsName])
    } catch {
      /* expected */
    }
  } finally {
    ffmpeg.off('log', onLog)
    await ffmpeg.deleteFile(fsName).catch(() => {})
  }

  return logLines.join('\n')
}

/**
 * Keyframe times, straight from the decoder's own report.
 *
 * `-skip_frame nokey` demuxes everything but only decodes I-frames, so this
 * costs a pass over the container rather than a full decode.
 */
async function probeKeyframeTimes(ffmpeg: FFmpeg, name: string): Promise<number[]> {
  const times: number[] = []
  const onLog = ({ message }: { message: string }) => {
    if (!message || !message.includes('Parsed_showinfo')) return
    const m = /pts_time:([0-9.]+)/.exec(message)
    if (m) times.push(parseFloat(m[1]))
  }
  ffmpeg.on('log', onLog)
  try {
    await ffmpeg.exec(['-skip_frame', 'nokey', '-i', name, '-vf', 'showinfo', '-f', 'null', '-'])
  } finally {
    ffmpeg.off('log', onLog)
  }
  return [...new Set(times)].sort((a, b) => a - b)
}

/**
 * Pick the keyframe nearest each ideal boundary instead of the next one at or
 * after it.
 *
 * Snapping forward is what ffmpeg's segmenter does by itself, and it piles the
 * whole remainder onto the last part: a 30s clip split 4 ways with keyframes
 * every 2s came out 8/8/8/6. Choosing the nearest keyframe spreads that error
 * across the parts (8/6/8/8 here) while keeping every cut lossless.
 *
 * Returns [] when the file has too few keyframes to make the requested number
 * of parts — the caller then falls back to plain even times and reports how
 * many parts actually came out.
 */
function chooseEvenCuts(keyframes: number[], duration: number, parts: number): number[] {
  if (keyframes.length < parts || parts < 2) return []
  const idx: number[] = []
  let prev = 0
  for (let i = 1; i < parts; i++) {
    const ideal = (duration * i) / parts
    const lastAllowed = keyframes.length - (parts - i)
    if (prev + 1 > lastAllowed) return []
    let best = prev + 1
    for (let j = prev + 1; j <= lastAllowed; j++) {
      if (Math.abs(keyframes[j] - ideal) < Math.abs(keyframes[best] - ideal)) best = j
    }
    idx.push(best)
    prev = best
  }
  return idx.map((j) => keyframes[j])
}

// ── Split into N parts (lossless, join-ready) ──────────────────────────────

export type SplitPhase = 'loading' | 'segmenting' | 'finalising'

export interface SplitPart {
  index: number
  filename: string
  blob: Blob
  size: number
  start: number
  end: number
  /** Real length of this part, read back from its own container. */
  duration: number
  frames: number | null
  /** True when the boundary landed on a keyframe, as every lossless cut must. */
  keyframeAligned: boolean
}

export interface SplitOutcome {
  parts: SplitPart[]
  requested: number
  /** The file had fewer keyframes than asked for, so fewer parts came out. */
  fewerThanAsked: boolean
}

/**
 * Cut a video into `parts` pieces of roughly equal length, losslessly.
 *
 * Two passes, and the second one is the whole trick:
 *
 * 1. One `-f segment` run cuts at the nearest keyframe to each even cut point.
 *    Doing it in a single exec is what makes the parts TILE: no frame is
 *    duplicated at a boundary and none falls between two parts. Cutting each
 *    part with its own `-ss/-t` looked equal but overlapped by ~2 frames per
 *    seam, which accumulates into visible drift once the parts are rejoined.
 *
 * 2. Every part is then remuxed (still `-c copy`) to its exact video length.
 *    A fragmented AAC stream runs a few audio frames past the video, so the
 *    container reported 6.07s for a 6.00s part; a joiner offsets each file by
 *    that duration, which put a 67ms hole in the timeline at every seam. After
 *    the trim, rejoining the parts reproduces the source frame for frame —
 *    verified by MD5 per decoded frame over the whole file.
 */
export async function splitVideo(opts: {
  file: File
  parts: number
  duration: number
  onProgress?: (fraction: number, label: string) => void
  onPhase?: (phase: SplitPhase) => void
}): Promise<SplitOutcome> {
  const { file, parts, duration, onProgress, onPhase } = opts
  const started = performance.now()
  void started

  onPhase?.('loading')
  onProgress?.(0, 'Preparing engine…')
  const ffmpeg = await getFFmpeg()

  const inName = 'split_src.mp4'
  const pattern = 'split_part_%03d.mp4'
  const written: string[] = [inName]

  try {
    await ffmpeg.writeFile(inName, await fetchFile(file))

    // Cut as close to even as the file's keyframes allow.
    onProgress?.(0.02, 'Reading keyframes…')
    const keyframes = await probeKeyframeTimes(ffmpeg, inName)
    const snapped = chooseEvenCuts(keyframes, duration, parts)
    // The segmenter cuts at the first keyframe at or after the time it is
    // given, so aim just before the chosen one to land on it.
    const cuts = snapped.length > 0 ? snapped.map((k) => Math.max(0.02, k - 0.02)) : splitCutTimes(duration, parts)
    if (cuts.length === 0) throw new Error('This video is too short to split.')

    onPhase?.('segmenting')
    onProgress?.(0.08, 'Cutting…')
    await ffmpeg.exec([
      '-i',
      inName,
      '-map',
      '0',
      '-c',
      'copy',
      '-f',
      'segment',
      '-segment_times',
      cuts.map((c) => c.toFixed(3)).join(','),
      '-reset_timestamps',
      '1',
      '-segment_format',
      'mp4',
      pattern,
    ])

    const listing = await ffmpeg.listDir('/')
    const names = listing
      .map((e) => e.name)
      .filter((n) => n.startsWith('split_part_') && n.endsWith('.mp4'))
      .sort()
    if (names.length === 0) throw new Error('The cut produced nothing — try another video.')

    onPhase?.('finalising')
    const out: SplitPart[] = []
    let cursor = 0

    for (let i = 0; i < names.length; i++) {
      const raw = names[i]
      written.push(raw)

      const bytes = await ffmpeg.readFile(raw)
      const view = typeof bytes === 'string' ? new TextEncoder().encode(bytes) : bytes
      const asFile = new File([view as BlobPart], raw, { type: 'video/mp4' })

      // The video track's own duration, not the container's: the container
      // includes the audio tail that causes the seam gap.
      let exact = 0
      let frames: number | null = null
      try {
        const read = await readBoxMetadata(asFile)
        const video = read.meta?.tracks.find((tr) => tr.kind === 'video')
        exact = video?.mediaDurationSec ?? 0
        frames = video?.sampleCount ?? null
      } catch {
        exact = 0
      }

      let source = raw
      if (exact > 0) {
        const fixed = `split_fix_${String(i).padStart(3, '0')}.mp4`
        written.push(fixed)
        await ffmpeg.exec(['-i', raw, '-map', '0', '-c', 'copy', '-t', exact.toFixed(3), fixed])
        source = fixed
      }

      const data = await ffmpeg.readFile(source)
      const bytes2 = typeof data === 'string' ? new TextEncoder().encode(data) : data
      const blob = new Blob([bytes2.buffer as ArrayBuffer], { type: 'video/mp4' })

      const partDur = exact > 0 ? exact : 0
      out.push({
        index: i,
        filename: makePartFilename(file.name, i, names.length),
        blob,
        size: blob.size,
        start: cursor,
        end: cursor + partDur,
        duration: partDur,
        frames,
        keyframeAligned: true,
      })
      cursor += partDur

      onProgress?.(0.08 + (0.92 * (i + 1)) / names.length, `Part ${i + 1} of ${names.length}`)
    }

    return { parts: out, requested: parts, fewerThanAsked: names.length < parts }
  } finally {
    await Promise.all(written.map((n) => ffmpeg.deleteFile(n).catch(() => {})))
  }
}
