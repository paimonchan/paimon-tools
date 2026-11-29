/**
 * audio-slice.ts — pure logic for the Audio Slicer tool.
 *
 * Zero React, zero DOM, zero ffmpeg. Only the decisions: which format writes
 * what, when a cut has to be re-encoded, how accurate each path is, and what
 * the output files are called.
 *
 * The numbers in here are measured against @ffmpeg/core 0.12.10 in a browser,
 * not copied from documentation — see DEC-026 / proposal 025.
 */

// ── Output formats ─────────────────────────────────────────────────────────
// Every codec below was verified present in the shipped wasm core
// (`ffmpeg -encoders` inside the browser), not assumed from a build config.

export type AudioFormatId = 'same' | 'mp3' | 'm4a' | 'wav' | 'flac' | 'opus' | 'ogg'

export interface AudioFormat {
  id: AudioFormatId
  label: string
  /** Output extension, empty for "same as the source". */
  ext: string
  /** ffmpeg encoder, null for "same as the source". */
  codec: string | null
  /**
   * The codec name this encoder writes INTO the stream (`libmp3lame` writes
   * `mp3`). A stream copy is only the same stream when the source codec equals
   * this — comparing the encoder name to the codec name never matches.
   */
  streamCodec: string
  /** `-f` container, or null to let ffmpeg pick from the extension. */
  container: string | null
  /** True when this output loses nothing: a re-encode here is free of damage. */
  lossless: boolean
  /** Bitrate presets (kbps) — empty for formats that have no bitrate dial. */
  bitrates: number[]
  defaultBitrate: number
}

export const AUDIO_FORMATS: AudioFormat[] = [
  {
    id: 'same',
    label: 'Same as the source',
    ext: '',
    codec: null,
    streamCodec: '',
    container: null,
    lossless: false,
    bitrates: [],
    defaultBitrate: 0,
  },
  { id: 'mp3', label: 'MP3', ext: 'mp3', codec: 'libmp3lame', streamCodec: 'mp3', container: null, lossless: false, bitrates: [128, 192, 256, 320], defaultBitrate: 192 },
  { id: 'm4a', label: 'M4A (AAC)', ext: 'm4a', codec: 'aac', streamCodec: 'aac', container: 'ipod', lossless: false, bitrates: [128, 192, 256], defaultBitrate: 192 },
  { id: 'wav', label: 'WAV (PCM)', ext: 'wav', codec: 'pcm_s16le', streamCodec: 'pcm_s16le', container: 'wav', lossless: true, bitrates: [], defaultBitrate: 0 },
  { id: 'flac', label: 'FLAC (lossless)', ext: 'flac', codec: 'flac', streamCodec: 'flac', container: null, lossless: true, bitrates: [], defaultBitrate: 0 },
  { id: 'opus', label: 'Opus', ext: 'opus', codec: 'libopus', streamCodec: 'opus', container: null, lossless: false, bitrates: [96, 128, 192], defaultBitrate: 128 },
  { id: 'ogg', label: 'Vorbis (Ogg)', ext: 'ogg', codec: 'libvorbis', streamCodec: 'vorbis', container: 'ogg', lossless: false, bitrates: [96, 128, 192], defaultBitrate: 128 },
]

/** The "same as the source" format, resolved against a probed source. */
export function sameAsSource(sourceCodec: string | null, sourceExt: string): AudioFormat {
  return {
    id: 'same',
    label: 'Same as the source',
    ext: sourceExt,
    codec: sourceCodec,
    streamCodec: sourceCodec ?? '',
    container: null,
    lossless: isLosslessCodec(sourceCodec),
    bitrates: [],
    defaultBitrate: 0,
  }
}

export function formatById(id: AudioFormatId): AudioFormat {
  return AUDIO_FORMATS.find((f) => f.id === id) ?? AUDIO_FORMATS[0]
}

/** Formats a person can choose as an output (everything except "same"). */
export const EXPLICIT_FORMATS = AUDIO_FORMATS.filter((f) => f.id !== 'same')

// ── Sources ────────────────────────────────────────────────────────────────

/** Codecs that carry the samples themselves: a re-encode costs nothing. */
const LOSSLESS_CODECS = new Set(['flac', 'alac', 'wavpack', 'pcm_s16le', 'pcm_s24le', 'pcm_s32le', 'pcm_u8', 'pcm_f32le', 'pcm_s16be'])

export function isLosslessCodec(codec: string | null | undefined): boolean {
  return !!codec && LOSSLESS_CODECS.has(codec)
}

/** Extensions we hand to ffmpeg. Anything else gets rejected with a reason. */
export const ACCEPTED_EXT = ['mp3', 'wav', 'm4a', 'aac', 'flac', 'ogg', 'oga', 'opus', 'wma', 'aiff', 'aif', 'alac', 'mka', 'weba']

// ── How accurate is a lossless cut? ────────────────────────────────────────
// Audio has no keyframes, so a `-c copy` cut only has to respect the codec's
// own frame size. Measured on a 10 s chirp: an MP3 copy cut asked to start at
// 2.000 s starts at 2.0245 s — one frame late — while its samples are
// bit-identical to the source.

export const FRAME_GRANULARITY_MS: Record<string, number> = {
  mp3: 26.1,
  aac: 21.3,
  opus: 20,
  vorbis: 0, // variable frame size; the container reports what it likes
  pcm_s16le: 0,
  pcm_s24le: 0,
  flac: 0,
}

export function frameGranularityMs(codec: string | null | undefined): number {
  return (codec && FRAME_GRANULARITY_MS[codec]) || 0
}

// ── The cut plan ───────────────────────────────────────────────────────────

export type CutMode = 'copy' | 'exact'

export interface CutPlan {
  /** True when samples have to be re-encoded. */
  reencode: boolean
  codec: string | null
  ext: string
  container: string | null
  /** True when the output loses nothing, either way. */
  lossless: boolean
  /** One line the UI can show about what this choice costs. */
  note: string
}

export interface PlanInput {
  sourceCodec: string | null
  sourceExt: string
  format: AudioFormat
  mode: CutMode
  /** Fades are filters, so they can never be stream-copied. */
  fades: boolean
}

/**
 * Decide how to produce the output.
 *
 * Stream copy is only possible when nothing about the stream changes: same
 * codec, same container, no filters. Everything else re-encodes — and when the
 * target is lossless (or the source already was), a re-encode is not a
 * compromise at all: it is the accurate path.
 */
export function planCut({ sourceCodec, sourceExt, format, mode, fades }: PlanInput): CutPlan {
  const sameTarget = format.id === 'same'
  const codec = sameTarget ? sourceCodec : format.codec
  const ext = sameTarget ? sourceExt : format.ext
  const container = sameTarget ? null : format.container
  const lossless = sameTarget ? isLosslessCodec(sourceCodec) : format.lossless

  // A lossless target (WAV/FLAC) is always re-encoded: a copy of FLAC leaves a
  // stale STREAMINFO header (measured: parts reported 10 s for 3.34 s of
  // audio) and a copy of WAV still comes out a few ms short. Re-encoding them
  // costs nothing and lands exactly — verified bit-identical samples.
  if (lossless) {
    return {
      reencode: true,
      codec,
      ext,
      container,
      lossless: true,
      note: 'Lossless re-encode — exact length, correct header, samples unchanged.',
    }
  }

  if (fades) {
    return {
      reencode: true,
      codec,
      ext,
      container,
      lossless: false,
      note: 'A fade is a filter, so the audio is re-encoded.',
    }
  }

  // A stream copy is only legal when the target IS the source stream. The
  // encoder name is not the codec name: `libmp3lame` writes `mp3`, so comparing
  // them directly would silently refuse the lossless path on MP3/Opus/Vorbis.
  const targetStream = sameTarget ? sourceCodec : format.streamCodec
  const canCopy = mode === 'copy' && !!sourceCodec && targetStream === sourceCodec
  if (canCopy) {
    const g = frameGranularityMs(targetStream)
    return {
      reencode: false,
      codec,
      ext,
      container,
      lossless: true,
      note: g
        ? `Lossless cut — samples are copied untouched, so the cut point lands on a ${g.toFixed(0)} ms frame boundary.`
        : 'Lossless cut — samples are copied untouched.',
    }
  }

  return {
    reencode: true,
    codec,
    ext,
    container,
    lossless: false,
    note: sameTarget
      ? 'Re-encoded to the source format so it can be cut exactly.'
      : `Re-encoded to ${format.label} — exact cut, one more generation for a lossy source.`,
  }
}

/**
 * The default cut mode for a given source: lossless sources ask for an exact
 * cut because it costs them nothing.
 */
export function defaultCutMode(sourceCodec: string | null): CutMode {
  return isLosslessCodec(sourceCodec) ? 'exact' : 'copy'
}

/** What the copy mode cannot do, phrased for the UI. */
export function copyModeHint(sourceCodec: string | null): string {
  const g = frameGranularityMs(sourceCodec)
  if (!sourceCodec) return 'Copy the audio without re-encoding it.'
  if (isLosslessCodec(sourceCodec)) return 'This source is already lossless — an exact cut here loses nothing.'
  return `None of the audio is re-encoded, so the cut snaps to a ${g.toFixed(0)} ms frame boundary. Everything else is bit-identical.`
}

/**
 * Parse a typed time. Accepts bare seconds ("90", "12.5"), M:SS ("1:30") and
 * H:MM:SS ("1:02:03.5"), with a comma as the decimal mark too, and tolerates a
 * loose seconds field ("1:75" is 2:15). Returns null when it is not a time.
 */
export function parseClock(text: string): number | null {
  const t = text.trim().replace(',', '.')
  if (!t) return null
  const parts = t.split(':')
  if (parts.length > 3) return null
  let total = 0
  for (const part of parts) {
    const p = part.trim()
    if (!/^\d+(\.\d*)?$/.test(p)) return null
    total = total * 60 + Number(p)
  }
  return Number.isFinite(total) ? total : null
}

// ── Filenames ──────────────────────────────────────────────────────────────

/** Strip a trailing media extension: `track.mp3` → `track`. */
export function baseName(name: string): string {
  return name.replace(/\.[a-z0-9]{1,5}$/i, '')
}

/** `track.mp3` 2.000→5.000 → `track-clip-0m02s000-0m05s000.mp3` */
export function makeAudioSliceFilename(sourceName: string, start: number, end: number, ext: string): string {
  const stamp = (t: number) => {
    const m = Math.floor(Math.max(0, t) / 60)
    const s = Math.max(0, t) - m * 60
    return `${m}m${s.toFixed(3).padStart(6, '0')}s`
  }
  return `${baseName(sourceName)}-clip-${stamp(start)}-${stamp(end)}.${ext}`
}

/** `track.mp3` → `track-part-3-of-5.mp3`. Numbering is 1-based: it is for humans. */
export function makeAudioPartFilename(sourceName: string, index: number, total: number, ext: string): string {
  return `${baseName(sourceName)}-part-${index + 1}-of-${total}.${ext}`
}

// ── Splitting ──────────────────────────────────────────────────────────────

export const MIN_SPLIT_PARTS = 2
export const MAX_SPLIT_PARTS = 30

/** Where to cut an even split into `parts` pieces, in seconds. */
export function splitTimes(duration: number, parts: number): number[] {
  const n = Math.min(MAX_SPLIT_PARTS, Math.max(MIN_SPLIT_PARTS, Math.round(parts)))
  const times: number[] = []
  for (let i = 1; i < n; i++) times.push((duration * i) / n)
  return times
}

/** The [start, end] of each part of an even split. */
export function splitRanges(duration: number, parts: number): { start: number; end: number }[] {
  const n = Math.min(MAX_SPLIT_PARTS, Math.max(MIN_SPLIT_PARTS, Math.round(parts)))
  const out: { start: number; end: number }[] = []
  for (let i = 0; i < n; i++) {
    const start = (duration * i) / n
    const end = i === n - 1 ? duration : (duration * (i + 1)) / n
    out.push({ start, end })
  }
  return out
}

/**
 * How far an even split can drift from exactly `duration / parts`: a lossless
 * cut lands on a codec frame, so a part is only as even as that frame allows.
 */
export function splitAccuracyHint(duration: number, parts: number, codec: string | null): string {
  const each = duration / parts
  const g = frameGranularityMs(codec)
  const total = g ? `±${((g * parts) / 1000).toFixed(2)} s across all ${parts} parts` : 'sample-exact'
  return `Each part lands within one ${g ? `${g.toFixed(0)} ms` : 'sample'} frame of ${each.toFixed(2)} s — ${total} in total.`
}

/** Peak memory while splitting: the source plus every part sits in the wasm filesystem. */
export function estimateSplitPeakBytes(sourceBytes: number): number {
  // Source in MEMFS + all parts written before the user saves them, plus the
  // wasm heap's own copy on read.
  return Math.round(sourceBytes * 2.6)
}

// ── Sizes ──────────────────────────────────────────────────────────────────

/** Rough output size in bytes for a cut of `seconds`. */
export function estimateAudioBytes(
  seconds: number,
  format: AudioFormat,
  bitrateKbps: number,
  sampleRate = 44100,
  channels = 2,
): number {
  if (format.codec === 'pcm_s16le') return Math.round(seconds * sampleRate * channels * 2)
  if (format.codec === 'flac') return Math.round(seconds * sampleRate * channels * 2 * 0.62)
  const kbps = bitrateKbps || format.defaultBitrate || 128
  return Math.round((kbps * 1000 * seconds) / 8)
}

// ── Time display ───────────────────────────────────────────────────────────

/** `m:ss.mmm` for humans (the video tools use the same shape). */
export function formatClock(seconds: number): string {
  const s = Math.max(0, seconds)
  const m = Math.floor(s / 60)
  const rest = s - m * 60
  return `${m}:${rest.toFixed(3).padStart(6, '0')}`
}

/** `HH:MM:SS.mmm` for ffmpeg arguments. */
export function formatFfTime(seconds: number): string {
  const s = Math.max(0, seconds)
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const rest = s % 60
  const pad = (n: number, len = 2) => n.toString().padStart(len, '0')
  return `${pad(h)}:${pad(m)}:${rest.toFixed(3).padStart(6, '0')}`
}

/** Friendly label for a codec name. */
export function codecLabel(codec: string | null): string {
  if (!codec) return 'unknown'
  const map: Record<string, string> = {
    mp3: 'MP3',
    aac: 'AAC',
    opus: 'Opus',
    vorbis: 'Vorbis',
    flac: 'FLAC',
    pcm_s16le: 'PCM (WAV)',
    pcm_s24le: 'PCM 24-bit',
    alac: 'ALAC',
  }
  return map[codec] ?? codec.toUpperCase()
}

/** Fade length choices, in seconds. */
export const FADE_CHOICES = [0, 0.25, 0.5, 1, 2, 3]
