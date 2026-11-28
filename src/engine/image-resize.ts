/**
 * image-resize.ts — pure logic for the Image Resizer tool.
 *
 * Zero React, zero DOM, zero browser API. Sizing maths, preset handling,
 * filename/format rules and the pre-flight guards. The canvas work (decode,
 * downscale, encode) lives in lib/image-resize.ts.
 *
 * Sizing is expressed in MEGAPIXELS first, because that is how people actually
 * decide: "this photo is 48 MP, I need 8". Dimensions are derived from it and
 * shown back exactly, since the target MP can only be hit approximately — the
 * result lands on whole pixels.
 */

/** A canvas wider or taller than this is refused by the browser (16384 measured working). */
export const MAX_CANVAS_SIDE = 16384

/**
 * Beyond this many source pixels the decoded bitmap alone is hundreds of MB and
 * the browser starts failing unpredictably, so we stop before it does.
 */
export const MAX_SOURCE_PIXELS = 300_000_000

/** One tap targets. Anything larger than the source is disabled, never upscaled. */
export const MP_PRESETS = [0.5, 1, 2, 4, 8, 12, 16, 24] as const

/** Default JPEG/WebP quality. High enough to be visually clean on photos. */
export const DEFAULT_QUALITY = 0.85

/** How the target size is expressed. */
export type SizeMode = 'mp' | 'width'

/** Which container to write. `keep` re-uses the source format where it can. */
export type FormatChoice = 'keep' | 'image/jpeg' | 'image/png' | 'image/webp' | 'image/avif'

export interface ResizePlan {
  width: number
  height: number
  megapixels: number
  /** True when the plan would make the image BIGGER — never allowed. */
  wouldUpscale: boolean
}

/** Megapixels for a pixel count, e.g. 4608×3456 → 15.9. */
export function megapixels(width: number, height: number): number {
  return (width * height) / 1_000_000
}

/** `15.94` → `'15.9 MP'`, `0.503` → `'0.5 MP'`, `2` → `'2.0 MP'`. */
export function formatMegapixels(mp: number): string {
  if (!(mp > 0)) return '0 MP'
  if (mp < 1) return `${mp.toFixed(2)} MP`
  return `${mp.toFixed(1)} MP`
}

/** `4608×3456` → `'4608×3456'` with a real multiplication sign. */
export function formatDimensions(width: number, height: number): string {
  return `${width}×${height}`
}

/**
 * Pixel dimensions for a megapixel target, keeping the aspect ratio and never
 * going past the source. `null` when the source can't be read at all.
 */
export function fitToMegapixels(
  sourceWidth: number,
  sourceHeight: number,
  targetMp: number,
): ResizePlan | null {
  if (!(sourceWidth > 0) || !(sourceHeight > 0)) return null
  const sourceMp = megapixels(sourceWidth, sourceHeight)
  if (!(targetMp > 0)) return null

  const scale = Math.sqrt((targetMp * 1_000_000) / (sourceWidth * sourceHeight))
  const width = Math.max(1, Math.round(sourceWidth * scale))
  const height = Math.max(1, Math.round(sourceHeight * scale))
  const wouldUpscale = targetMp > sourceMp
  return {
    width: wouldUpscale ? sourceWidth : width,
    height: wouldUpscale ? sourceHeight : height,
    megapixels: wouldUpscale ? sourceMp : megapixels(width, height),
    wouldUpscale,
  }
}

/** Pixel dimensions for an exact width, keeping the aspect ratio. */
export function fitToWidth(
  sourceWidth: number,
  sourceHeight: number,
  targetWidth: number,
): ResizePlan | null {
  if (!(sourceWidth > 0) || !(sourceHeight > 0)) return null
  if (!(targetWidth > 0)) return null
  const wouldUpscale = targetWidth > sourceWidth
  const width = wouldUpscale ? sourceWidth : Math.max(1, Math.round(targetWidth))
  const height = wouldUpscale
    ? sourceHeight
    : Math.max(1, Math.round((sourceHeight / sourceWidth) * width))
  return { width, height, megapixels: megapixels(width, height), wouldUpscale }
}

/** The plan for whatever mode the user is in. */
export function planResize(
  sourceWidth: number,
  sourceHeight: number,
  mode: SizeMode,
  megapixelTarget: number,
  widthTarget: number,
): ResizePlan | null {
  return mode === 'mp'
    ? fitToMegapixels(sourceWidth, sourceHeight, megapixelTarget)
    : fitToWidth(sourceWidth, sourceHeight, widthTarget)
}

/** True when the plan asks for nothing: same size in, same size out. */
export function isNoopPlan(plan: ResizePlan | null, sourceWidth: number, sourceHeight: number): boolean {
  if (!plan) return false
  return plan.width === sourceWidth && plan.height === sourceHeight
}

/** The format a file will actually be written in. */
export function resolveFormat(choice: FormatChoice, sourceMime: string): string {
  if (choice !== 'keep') return choice
  const mime = (sourceMime || '').toLowerCase()
  if (mime === 'image/png' || mime === 'image/jpeg' || mime === 'image/webp' || mime === 'image/avif') {
    return mime
  }
  // Anything else (gif, bmp, heic, unknown) becomes JPEG — the one every
  // browser can both write and read back.
  return 'image/jpeg'
}

/** File extension for an output mime type. */
export function extensionFor(mime: string): string {
  switch (mime) {
    case 'image/jpeg':
      return 'jpg'
    case 'image/png':
      return 'png'
    case 'image/webp':
      return 'webp'
    case 'image/avif':
      return 'avif'
    default:
      return 'jpg'
  }
}

/**
 * `holiday.jpg` + 2048×1536 + jpeg → `holiday-2048x1536.jpg`.
 *
 * The size goes in the name because a folder full of resized images otherwise
 * gives you no way to tell which one is which.
 */
export function outputFilename(sourceName: string, width: number, height: number, mime: string): string {
  const base = (sourceName || 'image').replace(/\.[^.]+$/, '').replace(/[^\w.-]+/g, '-') || 'image'
  return `${base}-${width}x${height}.${extensionFor(mime)}`
}

/**
 * True when a source is too big for a canvas. Checked before any work starts so
 * the answer is a plain sentence rather than a browser exception.
 */
export function oversizeReason(width: number, height: number): string | null {
  if (width > MAX_CANVAS_SIDE || height > MAX_CANVAS_SIDE) {
    return `${formatDimensions(width, height)} is past the ${MAX_CANVAS_SIDE}px limit a browser canvas can hold`
  }
  if (width * height > MAX_SOURCE_PIXELS) {
    return `${formatMegapixels(megapixels(width, height))} is too many pixels to decode safely in a browser tab`
  }
  return null
}

/**
 * Rough peak memory for a batch: every source gets decoded (4 bytes a pixel)
 * plus the encoded results sitting in memory until they are saved. Sequential
 * processing means only one decode is live at a time, so the decode term is the
 * LARGEST source, not the sum.
 */
export function estimateMemoryBytes(sources: { width: number; height: number; bytes: number }[]): number {
  if (sources.length === 0) return 0
  const biggestDecode = Math.max(...sources.map((s) => s.width * s.height * 4))
  const encodedOutputs = sources.reduce((sum, s) => sum + s.bytes, 0)
  return biggestDecode + encodedOutputs
}

/** `keep` on a transparent PNG stays lossless; JPEG/WebP re-encode. Honest label. */
export function qualityApplies(mime: string): boolean {
  return mime === 'image/jpeg' || mime === 'image/webp' || mime === 'image/avif'
}

/** Human note for what the chosen format does to the picture. */
export function formatNote(mime: string, sourceMime: string): string {
  if (mime === 'image/png') {
    return sourceMime === 'image/png' || sourceMime === ''
      ? 'PNG — lossless, keeps transparency. Bigger files than JPEG.'
      : 'PNG — lossless going forward, keeps transparency. Bigger files than JPEG.'
  }
  if (mime === 'image/jpeg') {
    return 'JPEG — no transparency (filled white), and lossy at any quality below 100%.'
  }
  if (mime === 'image/webp') {
    return 'WebP — smaller than JPEG at the same quality; keeps transparency.'
  }
  return 'AVIF — smallest files, but browser support for writing it is uneven.'
}
