/**
 * video-merge.ts - pure logic for the Video Merger tool.
 *
 * Zero React, zero DOM, zero browser API. Only pure functions for spec
 * detection, mismatch classification, filename sanitising, and concat-list
 * building. The ffmpeg.wasm integration lives in lib/video-media.ts.
 */

/** A comparable fingerprint of a media stream, captured from the browser. */
export interface VideoSpec {
  /** video codec name, lowercase (e.g. 'h264') */
  videoCodec: string
  /** pixel format (e.g. 'yuv420p') */
  pixFmt: string
  width: number
  height: number
  /** frames per second, as a fraction numerator/denominator */
  fpsNum: number
  fpsDen: number
  /**
   * The container's BASE frame rate (ffmpeg's `tbr`), when the probe could read
   * it. This is the number that actually has to agree for a lossless copy
   * merge, and it stays put across chunks of one recording.
   *
   * `fpsNum/fpsDen` is the *average* rate, which ffmpeg prints rounded to two
   * decimals. Chunks cut out of a single capture report slightly different
   * averages — 48.01 on one, 48.02 on the next — while all sharing the same 48
   * tbr base. Comparing the average rejected those merges even though the
   * frames concatenate perfectly (verified: identical duration, and a
   * frame-for-frame identical picture).
   */
  baseFpsNum?: number
  baseFpsDen?: number
  /** display orientation in degrees (0/90/180/270) */
  rotation: number
  /** audio codec name (e.g. 'aac') or '' when no audio track */
  audioCodec: string
  sampleRate: number
  channels: number
}

/** One file the user queued to merge. */
export interface MergableFile {
  /** original user-facing filename */
  name: string
  /** stream fingerprint */
  spec: VideoSpec
  /** duration in seconds */
  duration: number
  /** raw size in bytes (used for RAM estimate + guards) */
  size: number
}

/** A single field that differs between two videos, with the two values. */
export interface SpecMismatch {
  /** human label of the field, e.g. "resolution" */
  field: string
  /** value seen in the baseline (first) file */
  baseline: string
  /** value seen in this file */
  actual: string
}

/** Result of checking a set of files for lossless-concat compatibility. */
export type SpecCheck =
  | { ok: true; baseline: VideoSpec; totalDuration: number; totalSize: number }
  | { ok: false; mismatches: Record<string, SpecMismatch[]> }

/**
 * Compare all files against the first (baseline) file and report every field
 * that differs. Only fields where ANY file diverges from the baseline are
 * returned, keyed by the offending file's index.
 */
export function checkCompatibility(files: MergableFile[]): SpecCheck {
  if (files.length === 0) {
    return { ok: false, mismatches: {} }
  }
  const baseline = files[0].spec
  const totalDuration = files.reduce((s, f) => s + f.duration, 0)
  const totalSize = files.reduce((s, f) => s + f.size, 0)

  const fieldDiff = (field: string, a: string, b: string) => a !== b

  /** Gather mismatches per file index. */
  const byFile: Record<string, SpecMismatch[]> = {}
  for (let i = 1; i < files.length; i++) {
    const s = files[i].spec
    const diffs: SpecMismatch[] = []
    if (fieldDiff('video codec', baseline.videoCodec, s.videoCodec)) {
      diffs.push(compare('video codec', baseline.videoCodec, s.videoCodec))
    }
    if (fieldDiff('pixel format', baseline.pixFmt, s.pixFmt)) {
      diffs.push(compare('pixel format', baseline.pixFmt, s.pixFmt))
    }
    if (fieldDiff('resolution', res(baseline), res(s))) {
      diffs.push(compare('resolution', res(baseline), res(s)))
    }
    if (frameRateDiffers(baseline, s)) {
      diffs.push(compare('frame rate', frameRateLabel(baseline), frameRateLabel(s)))
    }
    if (fieldDiff('rotation', `${baseline.rotation}deg`, `${s.rotation}deg`)) {
      diffs.push(compare('rotation', `${baseline.rotation}deg`, `${s.rotation}deg`))
    }
    if (fieldDiff('audio codec', orNone(baseline.audioCodec), orNone(s.audioCodec))) {
      diffs.push(compare('audio codec', orNone(baseline.audioCodec), orNone(s.audioCodec)))
    }
    if (fieldDiff('sample rate', rate(baseline.sampleRate), rate(s.sampleRate))) {
      diffs.push(compare('sample rate', rate(baseline.sampleRate), rate(s.sampleRate)))
    }
    if (fieldDiff('channels', `${baseline.channels}`, `${s.channels}`)) {
      diffs.push(compare('channels', `${baseline.channels}`, `${s.channels}`))
    }
    if (diffs.length) byFile[String(i)] = diffs
  }

  return Object.keys(byFile).length
    ? { ok: false, mismatches: byFile }
    : { ok: true, baseline, totalDuration, totalSize }

  function compare(field: string, a: string, b: string): SpecMismatch {
    return { field, baseline: a, actual: b }
  }
  function res(s: VideoSpec) {
    return `${s.width}x${s.height}`
  }
  function orNone(c: string) {
    return c || 'none'
  }
  function rate(r: number) {
    return r ? `${r} Hz` : 'none'
  }
}

/**
 * Compare the frame rates the way a lossless copy merge actually cares about.
 *
 * The probe reads ffmpeg's `tbr` (base rate) and its averaged `fps`, and the
 * averaged one is printed rounded to two decimals. Chunks cut from one capture
 * report 48.01 on one file and 48.02 on the next while sharing the same 48 tbr —
 * comparing the average (which is what this used to do) rejects a merge whose
 * frames concatenate perfectly. So:
 *
 *   - same base rate on both sides  -> fine, however the averages read
 *   - base rates differ             -> only fine when the averages agree to
 *                                      within half a percent (a variable-rate
 *                                      file can move its base rate around while
 *                                      staying the same recording)
 *   - nothing to compare            -> fall back to the averages themselves
 */
function frameRateDiffers(a: VideoSpec, b: VideoSpec): boolean {
  const aBase = baseRate(a)
  const bBase = baseRate(b)
  if (aBase != null && bBase != null && aBase === bBase) return false

  const af = averageRate(a)
  const bf = averageRate(b)
  if (af == null || bf == null) return (af ?? 0) !== (bf ?? 0)
  return Math.abs(af - bf) > Math.max(0.05, bf * 0.005)
}

/** Base rate as a comparable number, or null when the probe didn't find one. */
function baseRate(s: VideoSpec): number | null {
  const n = s.baseFpsNum ?? 0
  const d = s.baseFpsDen ?? 0
  if (!(n > 0) || !(d > 0)) return null
  return n / d
}

/** Averaged rate as a number, or null when it is variable/unknown. */
function averageRate(s: VideoSpec): number | null {
  if (!(s.fpsNum > 0) || !(s.fpsDen > 0)) return null
  return s.fpsNum / s.fpsDen
}

/** Human label for the frame rate we judge on: the base rate when we have it. */
function frameRateLabel(s: VideoSpec): string {
  const base = baseRate(s)
  if (base != null) return Number.isInteger(base) ? `${base}` : base.toFixed(2)
  return s.fpsDen === 0 ? '(variable)' : `${s.fpsNum}/${s.fpsDen}`
}

/**
 * True when the clips are mergeable but their AVERAGED frame rates read
 * differently — a variable-frame-rate capture. The merge is still an exact
 * copy, so the UI says so instead of leaving the differing numbers unexplained.
 */
export function averageRatesDiffer(files: MergableFile[]): boolean {
  if (files.length < 2) return false
  const first = averageRate(files[0].spec)
  if (first == null) return false
  return files.slice(1).some((f) => {
    const r = averageRate(f.spec)
    return r != null && Math.abs(r - first) > 0.005
  })
}

/** True when every field we can read is populated (enough to judge compat). */
export function isSpecUsable(s: VideoSpec | undefined): boolean {
  if (!s) return false
  return s.width > 0 && s.height > 0 && !!s.videoCodec
}

/**
 * Build a safe, ASCII, flat filename for writing a user file into the wasm FS.
 * Strips path separators, quotes and spaces so the concat demuxer can parse
 * the list file without escaping surprises. Deterministic + run-unique via idx.
 */
export function sanitizeFsName(original: string, idx: number): string {
  const base = (original || '').replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9_-]+/g, '_') || 'clip'
  return `clip_${String(idx).padStart(2, '0')}_${base}.mp4`
}

/**
 * Default output filename for a merge. Derives from the FIRST input clip's base
 * name (much more useful than the old generic `merged-<timestamp>.mp4`, and it
 * stays stable across the Merger->Mixer chain). Falls back to `merged.mp4`.
 */
export function makeMergedFilename(firstInputName: string, count: number): string {
  const safe = (firstInputName || '')
    .replace(/\.[^.]+$/, '')
    .replace(/[^a-zA-Z0-9._-]+/g, '_')
    .trim()
  const base = safe || 'merged'
  const suffix = count > 2 ? `-${count}` : ''
  return `${base}-merged${suffix}.mp4`
}

// ── Two merge modes: copy, or normalise-then-copy ─────────────────────────

/**
 * How a merge is executed.
 *
 *  - `lossless` — every clip is stream-copied. Any spec difference blocks the
 *    merge, because a copy cannot change a spec. Costs nothing, always exact.
 *  - `reencode` — clips that differ from the FIRST clip are re-encoded to match
 *    it, then everything is concatenated with the same stream copy. The clips
 *    that already match still cost nothing; only the odd ones lose a generation.
 *
 * The re-encode mode exists because two clips with different specs are two
 * different decode configurations, and a player gets exactly one. Verified by
 * measurement: a copy concat of 3440x1920 + 3456x1920 produced a file whose
 * container declared the first size while the second clip's frames came out at
 * the other, some of them failing to decode at all (see DEC-027). Redrawing the
 * odd side is the only way to make one consistent stream — no shortcut exists.
 */
export type MergeMode = 'lossless' | 'reencode'

/** Presets offered for the re-encode leg (measured ~3x apart on 3440x1920). */
export type ReencodePreset = 'ultrafast' | 'veryfast'

/**
 * Encoders that exist in the ffmpeg.wasm core, keyed by the codec name the
 * probe reports (verified against the shipped core: libx264, aac, libmp3lame,
 * libopus, libvorbis, flac, ac3, eac3, pcm_s16le).
 *
 * A codec with no entry here cannot be matched, and the re-encode path must
 * refuse instead of emitting a stream that won't concatenate.
 */
const VIDEO_ENCODER_FOR: Record<string, string> = { h264: 'libx264' }
const AUDIO_ENCODER_FOR: Record<string, string> = {
  aac: 'aac',
  mp3: 'libmp3lame',
  opus: 'libopus',
  vorbis: 'libvorbis',
  flac: 'flac',
  ac3: 'ac3',
  eac3: 'eac3',
}

/** One clip's re-encode decision (what to change, and the args that change it). */
export interface NormalizeStep {
  index: number
  /** true when this clip has to be re-encoded before the concat */
  needed: boolean
  /** human reasons, e.g. "resolution 3456×1920 → 3440×1920" */
  reasons: string[]
  /** the video filter chain (joined with ',' into -vf) */
  videoFilters: string[]
  /** true = the clip's audio already matches the baseline and is stream-copied */
  audioCopy: boolean
  /** true = the baseline is silent and this clip's audio is dropped */
  dropAudio: boolean
  /** ffmpeg args for the re-encode, input/output names excluded */
  args: string[]
}

export interface MergePlan {
  mode: MergeMode
  /** true when every clip already matches — nothing to re-encode */
  allMatch: boolean
  preset: ReencodePreset
  steps: NormalizeStep[]
  /** how many clips will be re-encoded */
  reencodeCount: number
  /** non-null = the re-encode path cannot run (the copy path always can) */
  blocked: string | null
}

/** Rotation filters that bring a clip's pixels to the baseline's orientation. */
function rotationFilters(from: number, to: number): string[] {
  const delta = (((from - to) % 360) + 360) % 360
  if (delta === 90) return ['transpose=1']
  if (delta === 180) return ['hflip', 'vflip']
  if (delta === 270) return ['transpose=2']
  return []
}

/** The frame rate to target: the base rate when known, else the average. */
function fpsFraction(s: VideoSpec): { num: number; den: number } {
  if ((s.baseFpsNum ?? 0) > 0 && (s.baseFpsDen ?? 0) > 0) {
    return { num: s.baseFpsNum as number, den: s.baseFpsDen as number }
  }
  return { num: s.fpsNum || 30, den: s.fpsDen || 1 }
}

/**
 * Work out, per clip, whether a re-encode is needed and exactly what it must
 * do. In `lossless` mode this only reports `allMatch`; in `reencode` mode it
 * builds the filter chain and args that make every clip match the first one.
 */
export function planMerge(files: MergableFile[], mode: MergeMode, opts: { preset?: ReencodePreset } = {}): MergePlan {
  const preset: ReencodePreset = opts.preset ?? 'ultrafast'
  const steps: NormalizeStep[] = files.map((_, i) => ({
    index: i,
    needed: false,
    reasons: [],
    videoFilters: [],
    audioCopy: true,
    dropAudio: false,
    args: [],
  }))
  const plan: MergePlan = { mode, allMatch: true, preset, steps, reencodeCount: 0, blocked: null }
  if (files.length < 2) return plan

  if (mode === 'lossless') {
    plan.allMatch = checkCompatibility(files).ok === true
    return plan
  }

  const base = files[0].spec
  const vEnc = VIDEO_ENCODER_FOR[base.videoCodec]
  if (!vEnc) {
    plan.blocked =
      `The first clip is ${base.videoCodec.toUpperCase()} and this tool re-encodes to H.264 only, ` +
      `so it can't build a matching ${base.videoCodec.toUpperCase()} track. Normalise that clip first.`
    return plan
  }
  if (base.audioCodec && !AUDIO_ENCODER_FOR[base.audioCodec]) {
    plan.blocked =
      `The first clip's audio is ${base.audioCodec}, which nothing in this tool can encode. ` +
      `Normalise that clip first.`
    return plan
  }
  const baseHasAudio = !!base.audioCodec
  const targetFps = fpsFraction(base)

  for (let i = 1; i < files.length; i++) {
    const s = files[i].spec
    const step = steps[i]
    const filters: string[] = []
    const reasons: string[] = []

    // 1. Rotation first: it changes which pixels end up where, so it must run
    //    before the scale into the baseline's frame.
    const rot = rotationFilters(s.rotation, base.rotation)
    if (rot.length) {
      filters.push(...rot)
      reasons.push(`rotation ${s.rotation}° → ${base.rotation}°`)
    }
    if (s.width !== base.width || s.height !== base.height) {
      filters.push(`scale=${base.width}:${base.height}:flags=bicubic`)
      reasons.push(`resolution ${s.width}×${s.height} → ${base.width}×${base.height}`)
    }
    if (frameRateDiffers(base, s)) {
      filters.push(`fps=${targetFps.num}/${targetFps.den}`)
      reasons.push(`frame rate ${frameRateLabel(s)} → ${frameRateLabel(base)} fps`)
    }
    if (s.pixFmt !== base.pixFmt) reasons.push(`pixel format ${s.pixFmt} → ${base.pixFmt}`)
    if (s.videoCodec !== base.videoCodec) reasons.push(`video codec ${s.videoCodec} → ${base.videoCodec}`)

    // 2. Audio: copy only when every audio field matches, otherwise rebuild it
    //    in the baseline's shape (a half-matching track breaks the concat).
    const hasAudio = !!s.audioCodec
    let audioCopy =
      hasAudio &&
      baseHasAudio &&
      s.audioCodec === base.audioCodec &&
      s.sampleRate === base.sampleRate &&
      s.channels === base.channels
    let dropAudio = false
    if (!baseHasAudio && hasAudio) {
      dropAudio = true
      reasons.push('audio dropped (the first clip is silent)')
    } else if (baseHasAudio && !hasAudio) {
      plan.blocked =
        `Clip #${i + 1} has no audio track while the first clip does — this path can't invent ` +
        `one. Add audio to that clip (or remove it from the first) and try again.`
      return plan
    } else if (hasAudio && !audioCopy) {
      reasons.push(
        `audio ${s.audioCodec} ${s.sampleRate} Hz ${s.channels}ch → ` +
          `${base.audioCodec} ${base.sampleRate} Hz ${base.channels}ch`
      )
    }

    if (!filters.length && !reasons.length) continue

    const args: string[] = []
    if (filters.length) args.push('-vf', filters.join(','))
    args.push('-c:v', vEnc, '-preset', preset, '-crf', '18', '-pix_fmt', base.pixFmt)
    if (dropAudio) {
      args.push('-an')
      audioCopy = false
    } else if (audioCopy) {
      args.push('-c:a', 'copy')
    } else if (baseHasAudio) {
      args.push('-c:a', AUDIO_ENCODER_FOR[base.audioCodec], '-ar', String(base.sampleRate || 48000))
      if (base.channels > 0) args.push('-ac', String(base.channels))
    }

    step.needed = true
    step.reasons = reasons
    step.videoFilters = filters
    step.audioCopy = audioCopy
    step.dropAudio = dropAudio
    step.args = args
    plan.reencodeCount++
  }

  plan.allMatch = plan.reencodeCount === 0
  return plan
}

/**
 * Rough in-browser memory the merge will need, derived from the input total.
 *
 *  - lossless: every input plus the concatenated output sit in the wasm FS at
 *    once -> 2x.
 *  - reencode: the same, plus one extra copy per re-encoded clip, plus the
 *    transient of re-encoding that clip (its source and its result) -> 3x.
 *
 * Peak RSS runs about 2.4x the output on top of this (measured; see DEC-015),
 * so the guard thresholds stay where they are and the number shown is honest.
 */
export function mergeMemoryEstimate(totalInputBytes: number, mode: MergeMode): number {
  return mode === 'reencode' ? totalInputBytes * 3 : totalInputBytes * 2
}

/**
 * The same job as a copy-pasteable shell recipe, for clips too big for a tab.
 * Mirrors exactly what the in-browser path does — normalise the odd clips,
 * then stream-copy concatenate — with a desktop-friendly preset.
 */
export function buildFfmpegRecipe(files: MergableFile[], plan: MergePlan): string {
  const normalise: string[] = []
  const names: string[] = []

  files.forEach((f, i) => {
    const step = plan.steps[i]
    if (step?.needed) {
      const out = `${f.name.replace(/\.[^.]+$/, '')}-norm.mp4`
      const args = step.args
        .map((a) => (/[\s']/.test(a) ? `"${a}"` : a))
        .join(' ')
        .replace('ultrafast', 'fast')
      normalise.push(`ffmpeg -i "${f.name}" ${args} "${out}"`)
      names.push(out)
    } else {
      names.push(f.name)
    }
  })

  const listBody = names.map((n) => `file '${n}'`).join('\\n')
  const out = makeMergedFilename(files[0]?.name ?? '', files.length)

  return [
    normalise.length
      ? `# 1. normalise the clips that differ (only these lose a generation)\n${normalise.join('\n')}`
      : '# 1. nothing to normalise — every clip already matches',
    `# 2. merge them without re-encoding\nprintf "${listBody}\\n" > concat_list.txt\n` +
      `ffmpeg -f concat -safe 0 -i concat_list.txt -c copy -fflags +genpts "${out}"`,
  ].join('\n\n')
}
