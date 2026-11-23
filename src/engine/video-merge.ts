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
  const safe = (firstInputName || '').replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9._-]+/g, '_').trim()
  const base = safe || 'merged'
  const suffix = count > 2 ? `-${count}` : ''
  return `${base}-merged${suffix}.mp4`
}
