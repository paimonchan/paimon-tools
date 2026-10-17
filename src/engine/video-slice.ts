/**
 * video-slice.ts — pure logic for the Video Slicer tool.
 *
 * Zero React, zero DOM, zero browser API. Only pure functions for time
 * formatting, range validation, and filename derivation. The ffmpeg.wasm
 * integration lives in lib/video-media.ts (browser I/O).
 */

/** A validated trim range in seconds. start < end, all >= 0. */
export interface TrimRange {
  start: number
  end: number
}

/** Result of validating a proposed trim range against a duration. */
export type RangeValidation =
  | { ok: true; range: TrimRange }
  | { ok: false; error: string }

/**
 * Validate a [start, end] range (seconds) against a known duration.
 * Returns ok:true with a clamped range, or a human-readable error.
 */
export function validateRange(start: number, end: number, duration: number): RangeValidation {
  if (!Number.isFinite(start) || !Number.isFinite(end) || !Number.isFinite(duration) || duration <= 0) {
    return { ok: false, error: 'Missing or invalid video duration.' }
  }
  if (start < 0) return { ok: false, error: 'Start time cannot be negative.' }
  if (end <= start) return { ok: false, error: 'End time must be after start time.' }
  if (start >= duration) return { ok: false, error: 'Start time is beyond the video end.' }
  // Clamp end to duration so the UI can't request past the end.
  const clampedEnd = Math.min(end, duration)
  return { ok: true, range: { start, end: clampedEnd } }
}

/** Format seconds as HH:MM:SS (or MM:SS when < 1 hour). */
export function formatTime(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  const pad = (n: number) => String(n).padStart(2, '0')
  return h > 0 ? `${pad(h)}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`
}

/**
 * Format seconds as HH:MM:SS.mmm — preserves millisecond precision for ffmpeg.
 * Negative/clamped to 0. Only adds time units that are non-zero (ffmpeg accepts
 * partial forms like `SS.mmm` and `MM:SS.mmm` as well as full `HH:MM:SS.mmm`).
 */
export function formatTimeMs(seconds: number): string {
  const total = Math.max(0, seconds)
  const ms = Math.round((total % 1) * 1000)
  const s = Math.floor(total)
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  const pad = (n: number) => String(n).padStart(2, '0')
  const msPart = ms > 0 ? `.${String(ms).padStart(3, '0')}` : ''
  if (h > 0) return `${pad(h)}:${pad(m)}:${pad(sec)}${msPart}`
  if (m > 0) return `${pad(m)}:${pad(sec)}${msPart}`
  return `${sec}${msPart}`
}

/** Parse "MM:SS", "HH:MM:SS", or "123.5" (seconds) into seconds. Returns NaN on garbage. */
export function parseTime(text: string): number {
  const t = text.trim()
  if (!t) return NaN
  // Plain seconds, e.g. "12.5" or "90"
  if (/^\d+(\.\d+)?$/.test(t)) return Number(t)
  // Colon-separated MM:SS or HH:MM:SS
  const parts = t.split(':')
  if (parts.length === 2 && parts.every((p) => /^\d+(\.\d+)?$/.test(p))) {
    return Number(parts[0]) * 60 + Number(parts[1])
  }
  if (parts.length === 3 && parts.every((p) => /^\d+(\.\d+)?$/.test(p))) {
    return Number(parts[0]) * 3600 + Number(parts[1]) * 60 + Number(parts[2])
  }
  return NaN
}

/** Derive an output filename for a trimmed clip. */
export function makeSliceFilename(sourceName: string, start: number, end: number): string {
  const base = (sourceName || 'video').replace(/\.[^.]+$/, '') || 'video'
  const a = formatTime(start).replace(/:/g, '-') || '0'
  const b = formatTime(end).replace(/:/g, '-') || 'end'
  return `${base}-slice-${a}-${b}.mp4`
}

/** Human-readable file size. */
export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 B'
  if (bytes < 1024) return `${bytes} B`
  const units = ['KB', 'MB', 'GB']
  let v = bytes
  let i = -1
  do {
    v /= 1024
    i++
  } while (v >= 1024 && i < units.length - 1)
  return `${v.toFixed(1)} ${units[i]}`
}

// ── Split mode ──────────────────────────────────────────────────────────────

/** Fewer than two parts is not a split; more than this is a folder, not a cut. */
export const MIN_SPLIT_PARTS = 2
export const MAX_SPLIT_PARTS = 30

/**
 * Where to cut an even split into `parts` pieces, in seconds.
 *
 * Only the interior cut points — ffmpeg's segmenter always starts at 0 and ends
 * at the file's end, so asking it for N pieces needs N-1 times. Kept as exact
 * fractions of the duration rather than rounded seconds: the segmenter snaps
 * each cut to the nearest keyframe anyway, and rounding twice would only add
 * error on top of that.
 */
export function splitCutTimes(duration: number, parts: number): number[] {
  if (!Number.isFinite(duration) || duration <= 0) return []
  const n = Math.round(parts)
  if (n < MIN_SPLIT_PARTS) return []
  const out: number[] = []
  for (let i = 1; i < n; i++) out.push((duration * i) / n)
  return out
}

/** `clip.mp4` → `clip-part-3-of-5.mp4`. Numbering is 1-based: it is for humans. */
export function makePartFilename(sourceName: string, index: number, total: number): string {
  const base = sourceName.replace(/\.[a-z0-9]{1,5}$/i, '')
  return `${base}-part-${index + 1}-of-${total}.mp4`
}

/**
 * Peak memory while splitting: the source sits in MEMFS while every part is
 * built, so the worst case is both copies at once — roughly twice the file.
 * Parts are stream copies, so the output total is the source size, not more.
 */
export function estimateSplitPeakBytes(sourceBytes: number): number {
  return sourceBytes * 2
}

/**
 * How far an even split can drift. Cuts land on keyframes, so a part is only as
 * close to `duration / parts` as the file's keyframe spacing allows. Returned
 * in seconds for the honest "≈" shown before the split runs.
 */
export function splitAccuracyHint(duration: number, parts: number): string {
  const each = duration / parts
  return `≈ ${formatTime(each)} each — exact boundaries land on the nearest keyframe`
}
