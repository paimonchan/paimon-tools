/**
 * image-resize.ts (lib) — the browser half of the Image Resizer tool.
 *
 * Everything here runs on the user's device: `createImageBitmap` decodes,
 * a canvas scales, `toBlob` encodes. No wasm, no upload, no network. The pure
 * sizing rules live in engine/image-resize.ts.
 */

import { MAX_CANVAS_SIDE } from '../engine/image-resize'

/** What we can actually write in THIS browser (AVIF is often missing). */
export interface EncodeSupport {
  'image/png': boolean
  'image/jpeg': boolean
  'image/webp': boolean
  'image/avif': boolean
}

/** True when the browser can decode this file at all (HEIC on desktop: no). */
export interface DecodedInfo {
  width: number
  height: number
  /** False when the browser ignored the EXIF-rotation request. */
  orientationHonoured: boolean
}

type AnyCanvas = OffscreenCanvas | HTMLCanvasElement

function makeCanvas(width: number, height: number): AnyCanvas {
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(width, height)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return canvas
}

function context2d(canvas: AnyCanvas): CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D {
  const ctx = canvas.getContext('2d') as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null
  if (!ctx) throw new Error('This browser would not give us a 2D canvas context.')
  return ctx
}

/**
 * Decode a file to a bitmap with its EXIF orientation applied, so a phone photo
 * taken sideways comes out upright. Browsers that don't know the
 * `imageOrientation` option fall back to a plain decode.
 */
export async function decodeImage(file: File): Promise<{ bitmap: ImageBitmap; info: DecodedInfo }> {
  let bitmap: ImageBitmap
  let orientationHonoured = true
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  } catch {
    try {
      bitmap = await createImageBitmap(file)
      orientationHonoured = false
    } catch {
      throw new Error(
        `${file.name}: this browser can't decode that image — either it is damaged, or it is a format the browser has no decoder for (HEIC from an iPhone opens in Safari only).`,
      )
    }
  }
  return { bitmap, info: { width: bitmap.width, height: bitmap.height, orientationHonoured } }
}

/** Size only — decodes and immediately releases, for the file list. */
export async function readImageSize(file: File): Promise<DecodedInfo> {
  const { bitmap, info } = await decodeImage(file)
  bitmap.close()
  return info
}

/**
 * Scale a bitmap down to an exact size.
 *
 * Reductions are done by halving repeatedly instead of one big `drawImage`:
 * a single 8× jump samples every eighth pixel and drops the rest, which is what
 * makes resized photos look jagged. Halving keeps every source pixel's weight.
 */
function drawScaled(bitmap: ImageBitmap, targetWidth: number, targetHeight: number, flatten: boolean): AnyCanvas {
  let source: CanvasImageSource = bitmap
  let currentWidth = bitmap.width
  let currentHeight = bitmap.height

  while (currentWidth / 2 >= targetWidth && currentHeight / 2 >= targetHeight) {
    const nextWidth = Math.max(targetWidth, Math.floor(currentWidth / 2))
    const nextHeight = Math.max(targetHeight, Math.floor(currentHeight / 2))
    const step = makeCanvas(nextWidth, nextHeight)
    const stepCtx = context2d(step)
    stepCtx.imageSmoothingEnabled = true
    stepCtx.imageSmoothingQuality = 'high'
    stepCtx.drawImage(source, 0, 0, nextWidth, nextHeight)
    source = step
    currentWidth = nextWidth
    currentHeight = nextHeight
  }

  const out = makeCanvas(targetWidth, targetHeight)
  const ctx = context2d(out)
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  // JPEG has no alpha: without a background, transparent pixels turn black.
  if (flatten) {
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, targetWidth, targetHeight)
  }
  ctx.drawImage(source, 0, 0, targetWidth, targetHeight)
  return out
}

async function encode(canvas: AnyCanvas, mime: string, quality: number): Promise<Blob> {
  if ('convertToBlob' in canvas) {
    return canvas.convertToBlob({ type: mime, quality })
  }
  return new Promise<Blob>((resolve, reject) => {
    ;(canvas as HTMLCanvasElement).toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('The browser refused to encode this image.'))),
      mime,
      quality,
    )
  })
}

/**
 * Which formats this browser can actually write.
 *
 * Asked, not assumed: Chrome happily accepts `image/avif` and silently hands
 * back a PNG, so the only trustworthy answer is the blob's own type.
 */
export async function detectEncodeSupport(): Promise<EncodeSupport> {
  const probe = makeCanvas(4, 4)
  context2d(probe).fillRect(0, 0, 4, 4)
  const can = async (mime: string) => {
    try {
      const blob = await encode(probe, mime, 0.9)
      return blob.type === mime
    } catch {
      return false
    }
  }
  const [png, jpeg, webp, avif] = await Promise.all([
    can('image/png'),
    can('image/jpeg'),
    can('image/webp'),
    can('image/avif'),
  ])
  return { 'image/png': png, 'image/jpeg': jpeg, 'image/webp': webp, 'image/avif': avif }
}

export interface ResizeResult {
  blob: Blob
  width: number
  height: number
  mime: string
  /** Set when the browser silently substituted another format. */
  substituted: string | null
}

/** Decode → scale → encode, once. The bitmap is released before returning. */
export async function resizeImage(
  file: File,
  targetWidth: number,
  targetHeight: number,
  mime: string,
  quality: number,
): Promise<ResizeResult> {
  if (targetWidth > MAX_CANVAS_SIDE || targetHeight > MAX_CANVAS_SIDE) {
    throw new Error(`That size is past what a browser canvas can hold (${MAX_CANVAS_SIDE}px a side).`)
  }
  const { bitmap } = await decodeImage(file)
  try {
    const canvas = drawScaled(bitmap, targetWidth, targetHeight, mime === 'image/jpeg')
    const blob = await encode(canvas, mime, quality)
    return {
      blob,
      width: targetWidth,
      height: targetHeight,
      mime: blob.type || mime,
      substituted: blob.type && blob.type !== mime ? mime : null,
    }
  } finally {
    bitmap.close()
  }
}
