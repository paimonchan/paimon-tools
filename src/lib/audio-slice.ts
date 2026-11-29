/**
 * audio-slice.ts (browser) — ffmpeg.wasm I/O and the waveform decoder.
 *
 * Reuses the video tools' shared FFmpeg instance, so the 30 MB core is loaded
 * at most once per session no matter which tool asks for it first.
 *
 * Two things this file is careful about, both learned the hard way in a spike:
 *  1. Every run must delete what it wrote. Hammering the wasm filesystem with
 *     undeleted files ends in "memory access out of bounds", not a nice error.
 *  2. A segmented lossy container carries its original timeline unless
 *     `-reset_timestamps 1` is passed: AAC parts came out reading 3.34 / 6.69 /
 *     10.01 s (cumulative, i.e. broken) without it, and 3.34 / 3.34 / 3.32 with.
 */

import { fetchFile } from '@ffmpeg/util'
import type { FFmpeg } from '@ffmpeg/ffmpeg'

import { getFFmpeg } from './video-media'
import { formatBytes } from '../engine/video-slice'
import {
  formatFfTime,
  type AudioFormat,
  type CutPlan,
} from '../engine/audio-slice'

export interface AudioInfo {
  name: string
  size: number
  /** Seconds. */
  duration: number
  codec: string | null
  sampleRate: number
  channels: number
  /** kbps, 0 when the container does not say. */
  bitrateKbps: number
  ext: string
}

export interface TrimOptions {
  start: number
  end: number
  plan: CutPlan
  /** kbps, ignored by lossless targets. */
  bitrate: number
  fadeIn: number
  fadeOut: number
}

export interface TrimOutcome {
  blob: Blob
  ext: string
  filename: string
  ms: number
}

const MIME: Record<string, string> = {
  mp3: 'audio/mpeg',
  m4a: 'audio/mp4',
  aac: 'audio/aac',
  wav: 'audio/wav',
  flac: 'audio/flac',
  opus: 'audio/ogg',
  ogg: 'audio/ogg',
  weba: 'audio/webm',
}

export function mimeForExt(ext: string): string {
  return MIME[ext] ?? 'audio/*'
}

// ── Probing ────────────────────────────────────────────────────────────────

/**
 * Read a duration from a native <audio> element — no wasm, no core download.
 * Used to size the waveform decode before ffmpeg is anywhere near loaded.
 */
export function probeDurationNative(url: string): Promise<number> {
  return new Promise((resolve) => {
    const el = document.createElement('audio')
    el.preload = 'metadata'
    const done = (v: number) => {
      el.src = ''
      resolve(v)
    }
    el.onloadedmetadata = () => done(Number.isFinite(el.duration) ? el.duration : 0)
    el.onerror = () => done(0)
    setTimeout(() => done(Number.isFinite(el.duration) ? el.duration : 0), 8000)
    el.src = url
  })
}

/** Read duration / codec / rate / channels straight from ffmpeg's own report. */
export async function probeAudio(file: File): Promise<AudioInfo> {
  const ffmpeg = await getFFmpeg()
  const name = 'probe' + (file.name.match(/\.[a-z0-9]+$/i)?.[0] ?? '.bin')
  await ffmpeg.writeFile(name, await fetchFile(file))
  const lines: string[] = []
  const onLog = ({ message }: { message: string }) => lines.push(message)
  ffmpeg.on('log', onLog)
  try {
    await ffmpeg.exec(['-hide_banner', '-i', name])
  } catch {
    /* ffmpeg exits non-zero for a bare probe; the log is the payload */
  } finally {
    ffmpeg.off('log', onLog)
    await ffmpeg.deleteFile(name).catch(() => undefined)
  }

  const text = lines.join('\n')
  const dur = /Duration:\s*(\d+):(\d+):(\d+\.\d+)/.exec(text)
  if (!dur) throw new Error('That file has no readable audio stream in it.')

  const line = text.split('\n').find((l) => /Audio:/.test(l))
  const codec = line && /Audio:\s*([a-z0-9_]+)/i.exec(line)?.[1]
  const rate = line && /(\d+)\s*Hz/.exec(line)?.[1]
  if (!line || !codec || !rate) throw new Error('That file has no readable audio stream in it.')

  // `stereo, fltp, 192 kb/s` — the layout and the bitrate are not adjacent.
  const layout = /(\d+)\s*channels?/i.exec(line)?.[1]
  const channels = /stereo/i.test(line)
    ? 2
    : /mono/i.test(line)
      ? 1
      : layout
        ? Number(layout)
        : 2
  const kbps = /(\d+)\s*kb\/s/i.exec(line)?.[1]

  return {
    name: file.name,
    size: file.size,
    duration: +dur[1] * 3600 + +dur[2] * 60 + +dur[3],
    codec: codec.toLowerCase(),
    sampleRate: +rate,
    channels,
    bitrateKbps: kbps ? +kbps : 0,
    ext: (file.name.match(/\.([a-z0-9]+)$/i)?.[1] ?? 'bin').toLowerCase(),
  }
}

// ── Cut argument builders ──────────────────────────────────────────────────

function outputArgs(plan: CutPlan, bitrate: number): string[] {
  if (!plan.reencode) return ['-c', 'copy']
  const args: string[] = ['-c:a', plan.codec ?? 'aac']
  if (plan.codec && !['pcm_s16le', 'flac'].includes(plan.codec)) args.push('-b:a', `${bitrate || 192}k`)
  return args
}

function filterArgs(fadeIn: number, fadeOut: number, duration: number): string[] {
  const filters: string[] = []
  if (fadeIn > 0) filters.push(`afade=t=in:st=0:d=${fadeIn}`)
  if (fadeOut > 0) filters.push(`afade=t=out:st=${Math.max(0, duration - fadeOut).toFixed(3)}:d=${fadeOut}`)
  return filters.length ? ['-af', filters.join(',')] : []
}

function containerArgs(plan: CutPlan, ext: string): string[] {
  // Let ffmpeg pick from the extension unless the format needs a specific muxer.
  if (plan.container) return ['-f', plan.container]
  if (ext === 'm4a') return ['-f', 'ipod']
  return []
}

async function readBlob(ffmpeg: FFmpeg, name: string, ext: string): Promise<Blob> {
  const data = await ffmpeg.readFile(name)
  const bytes = typeof data === 'string' ? new TextEncoder().encode(data) : data
  return new Blob([bytes.slice().buffer as ArrayBuffer], { type: mimeForExt(ext) })
}

// ── Trim ───────────────────────────────────────────────────────────────────

export async function trimAudio(
  file: File,
  info: AudioInfo,
  opts: TrimOptions,
  onProgress?: (p: number) => void,
  onPhase?: (phase: 'loading' | 'cutting') => void,
): Promise<TrimOutcome> {
  const started = performance.now()
  onPhase?.('loading')
  const ffmpeg = await getFFmpeg()
  onPhase?.('cutting')

  const progress = ({ progress: p }: { progress: number }) => onProgress?.(Math.min(1, Math.max(0, p)))
  if (onProgress) ffmpeg.on('progress', progress)

  const input = `in.${info.ext}`
  const output = `out.${opts.plan.ext}`
  const seconds = Math.max(0, opts.end - opts.start)

  try {
    await ffmpeg.writeFile(input, await fetchFile(file))
    const args = [
      '-hide_banner',
      '-i', input,
      // Accurate seek: -ss/-to after -i cut on packet boundaries and the copied
      // samples match the source exactly (verified bit-identical for MP3/WAV).
      '-ss', formatFfTime(opts.start),
      '-to', formatFfTime(opts.end),
      '-vn',
      ...filterArgs(opts.fadeIn, opts.fadeOut, seconds),
      ...outputArgs(opts.plan, opts.bitrate),
      ...containerArgs(opts.plan, opts.plan.ext),
      '-y', output,
    ]
    await ffmpeg.exec(args)

    const blob = await readBlob(ffmpeg, output, opts.plan.ext)
    if (!blob.size) throw new Error('ffmpeg produced an empty file — that range may be past the end of the audio.')

    return {
      blob,
      ext: opts.plan.ext,
      filename: '',
      ms: performance.now() - started,
    }
  } finally {
    if (onProgress) ffmpeg.off('progress', progress)
    await Promise.all([
      ffmpeg.deleteFile(input).catch(() => undefined),
      ffmpeg.deleteFile(output).catch(() => undefined),
    ])
  }
}

// ── Split ──────────────────────────────────────────────────────────────────

export interface SplitOutcome {
  parts: { blob: Blob; ext: string; duration: number; index: number }[]
  ms: number
  /** True when the parts came from one segment pass (true tiling) rather than N separate cuts. */
  tiled: boolean
}

/**
 * Split into N parts.
 *
 * Lossless: one `-f segment` pass so the parts tile the source exactly (no
 * frame is dropped or repeated at a join), then each part is remuxed to its
 * exact length, which is what removes the residual tail frame the segmenter
 * leaves behind. Without `-reset_timestamps 1` an AAC part reports a cumulative
 * timeline (3.34 / 6.69 / 10.01 s) and is broken for seeking.
 *
 * Re-encode: N independent exact cuts. Simpler, and a rebuild of the stream is
 * happening anyway.
 */
export async function splitAudio(
  file: File,
  info: AudioInfo,
  ranges: { start: number; end: number }[],
  plan: CutPlan,
  opts: { bitrate: number },
  onProgress?: (done: number, total: number) => void,
  onPhase?: (phase: 'loading' | 'splitting' | 'packing') => void,
): Promise<SplitOutcome> {
  const started = performance.now()
  onPhase?.('loading')
  const ffmpeg = await getFFmpeg()
  onPhase?.('splitting')

  const input = `in.${info.ext}`
  const ext = plan.ext
  const total = ranges.length
  const written: string[] = [input]

  try {
    await ffmpeg.writeFile(input, await fetchFile(file))

    if (!plan.reencode) {
      const pattern = `seg_%03d.${ext}`
      await ffmpeg.exec([
        '-hide_banner', '-i', input,
        '-f', 'segment',
        '-segment_time', (info.duration / total).toFixed(6),
        '-c', 'copy',
        '-reset_timestamps', '1',
        '-y', pattern,
      ])
      written.push(pattern)

      const per = info.duration / total
      const parts: SplitOutcome['parts'] = []
      for (let i = 0; i < total + 2; i++) {
        const seg = `seg_${String(i).padStart(3, '0')}.${ext}`
        let exists = true
        try {
          await ffmpeg.readFile(seg)
        } catch {
          exists = false
        }
        if (!exists) break

        // What is genuinely left for this index. The segmenter writes one extra
        // part when a frame boundary leaves a tail behind — measured on an AAC
        // file as a 1.1 KB "part" — so anything under a fifth of a second is
        // not a part, it is the residue of the one before it.
        const remaining = info.duration - i * per
        if (remaining < 0.05) break

        written.push(seg)
        const wanted = Math.min(per, remaining)
        const out = `fixed_${String(i).padStart(3, '0')}.${ext}`
        await ffmpeg.exec([
          '-hide_banner', '-i', seg,
          '-c', 'copy',
          '-to', formatFfTime(wanted),
          ...containerArgs(plan, ext),
          '-y', out,
        ])
        written.push(out)

        const blob = await readBlob(ffmpeg, out, ext)
        if (blob.size < 1024) continue
        parts.push({ blob, ext, duration: wanted, index: parts.length })
        onProgress?.(parts.length, total)
      }

      // Renumber in case a residual part was dropped.
      parts.forEach((p, i) => (p.index = i))
      return { parts, ms: performance.now() - started, tiled: true }
    }

    // Re-encode path: one exact cut per part.
    const parts: SplitOutcome['parts'] = []
    for (let i = 0; i < ranges.length; i++) {
      const { start, end } = ranges[i]
      const out = `part_${String(i).padStart(3, '0')}.${ext}`
      await ffmpeg.exec([
        '-hide_banner', '-i', input,
        '-ss', formatFfTime(start),
        '-to', formatFfTime(end),
        '-vn',
        ...outputArgs(plan, opts.bitrate),
        ...containerArgs(plan, ext),
        '-y', out,
      ])
      written.push(out)
      const blob = await readBlob(ffmpeg, out, ext)
      if (blob.size < 1024) continue
      parts.push({ blob, ext, duration: Math.max(0, end - start), index: parts.length })
      onProgress?.(parts.length, total)
    }
    return { parts, ms: performance.now() - started, tiled: false }
  } finally {
    await Promise.all(written.map((n) => ffmpeg.deleteFile(n).catch(() => undefined)))
  }
}

// ── Waveform ───────────────────────────────────────────────────────────────

export interface Waveform {
  /** Peak per bucket, 0..1. */
  peaks: Float32Array
  bucketCount: number
  /** Bytes the decode occupied while it ran (the buffer is released after). */
  decodedBytes: number
  /** Sample rate the decode used — chosen from the length, not the file. */
  sampleRate: number
  channels: number
  seconds: number
}

/** Float32 PCM we are willing to hold while drawing the waveform. */
const DECODE_BUDGET_BYTES = 96 * 1024 * 1024
const BUCKETS = 4096

/**
 * Decode enough audio to draw a waveform, then let the buffer go.
 *
 * `decodeAudioData` resamples to its context's rate, so a low rate is a free
 * downscale: 10 s decoded at 8 kHz costs 0.64 MB against 3.53 MB at 44.1 kHz
 * (measured). The rate is picked from the length so a long file cannot blow the
 * tab up — the buffer is dropped as soon as the peaks are out.
 */
export async function decodeWaveform(file: File, durationHint: number): Promise<Waveform> {
  const buf = await file.arrayBuffer()
  const channelsGuess = 2
  const ideal = Math.floor(DECODE_BUDGET_BYTES / Math.max(1, durationHint * channelsGuess * 4))
  // 3000 Hz is the Web Audio floor; 8000 is plenty for a display.
  const rate = Math.max(3000, Math.min(8000, ideal || 8000))

  const ctx = new OfflineAudioContext(1, 1, rate)
  const audio = await ctx.decodeAudioData(buf)

  const channels = audio.numberOfChannels
  const samples = audio.length
  const chans: Float32Array[] = []
  for (let c = 0; c < channels; c++) chans.push(audio.getChannelData(c))

  const bucketCount = Math.min(BUCKETS, Math.max(1, samples))
  const peaks = new Float32Array(bucketCount)
  const per = samples / bucketCount
  for (let b = 0; b < bucketCount; b++) {
    const from = Math.floor(b * per)
    const to = Math.min(samples, Math.floor((b + 1) * per))
    let peak = 0
    for (let i = from; i < to; i++) {
      for (let c = 0; c < channels; c++) {
        const v = Math.abs(chans[c][i])
        if (v > peak) peak = v
      }
    }
    peaks[b] = peak
  }

  return {
    peaks,
    bucketCount,
    decodedBytes: samples * channels * 4,
    sampleRate: audio.sampleRate,
    channels,
    seconds: audio.duration,
  }
}

/** A one-line cost report for the UI. */
export function waveCostLine(w: Waveform): string {
  return `${formatBytes(w.decodedBytes)} decoded at ${(w.sampleRate / 1000).toFixed(1)} kHz, then released`
}
