import { blobToObjectUrl } from './cropImage'
import type { Area, Asset, BlurLabResult } from './types'
import { exportMimeFromSource } from './utils'

/** Fixed blur radius for the discovery spike (px). */
export const BLUR_SPIKE_RADIUS_PX = 64
/** Center rect as fraction of the shorter side (square). */
const BLUR_REGION_RATIO = 0.4

function createImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.addEventListener('load', () => resolve(image))
    image.addEventListener('error', (error) => reject(error))
    image.crossOrigin = 'anonymous'
    image.src = url
  })
}

function canvasToBlob(canvas: HTMLCanvasElement, mimeType: string): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) reject(new Error('toBlob failed'))
        else resolve(blob)
      },
      mimeType,
      0.92,
    )
  })
}

/** Center square covering `ratio` of the shorter side. */
export function centerBlurRegion(
  width: number,
  height: number,
  ratio = BLUR_REGION_RATIO,
): Area {
  const side = Math.min(width, height) * ratio
  return {
    x: Math.round((width - side) / 2),
    y: Math.round((height - side) / 2),
    width: Math.round(side),
    height: Math.round(side),
  }
}

/**
 * Destructive region blur (Approach A path):
 * Canvas 2D `filter: blur()` on a padded sub-rect, clip-composite back, toBlob.
 * No live overlay UI — bake-in only.
 */
export async function applyRegionBlur(
  imageSrc: string,
  region: Area,
  blurPx: number,
  mimeType: string = 'image/png',
): Promise<Blob> {
  const image = await createImage(imageSrc)
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas 2D unavailable')

  canvas.width = image.width
  canvas.height = image.height
  ctx.drawImage(image, 0, 0)

  const x = Math.max(0, Math.min(region.x, image.width - 1))
  const y = Math.max(0, Math.min(region.y, image.height - 1))
  const w = Math.max(1, Math.min(region.width, image.width - x))
  const h = Math.max(1, Math.min(region.height, image.height - y))

  // Padding so the blur kernel has source pixels at region edges.
  const pad = Math.ceil(blurPx * 3)
  const sx = Math.max(0, x - pad)
  const sy = Math.max(0, y - pad)
  const sw = Math.min(image.width - sx, w + (x - sx) + pad)
  const sh = Math.min(image.height - sy, h + (y - sy) + pad)

  const temp = document.createElement('canvas')
  temp.width = sw
  temp.height = sh
  const tctx = temp.getContext('2d')
  if (!tctx) throw new Error('Canvas 2D unavailable')

  tctx.filter = `blur(${blurPx}px)`
  tctx.drawImage(image, sx, sy, sw, sh, 0, 0, sw, sh)
  tctx.filter = 'none'

  ctx.save()
  ctx.beginPath()
  ctx.rect(x, y, w, h)
  ctx.clip()
  ctx.drawImage(temp, sx, sy)
  ctx.restore()

  return canvasToBlob(canvas, mimeType)
}

/**
 * Minimal A blur spike: movable fixed-size square + fixed radius → bake-in
 * PNG or JPEG matching the source. Region defaults to center if omitted.
 */
export async function runBlurLab(
  source: Asset,
  region: Area = centerBlurRegion(source.width, source.height),
): Promise<BlurLabResult> {
  const mimeType = exportMimeFromSource(source)
  const t0 = performance.now()
  const blob = await applyRegionBlur(
    source.src,
    region,
    BLUR_SPIKE_RADIUS_PX,
    mimeType,
  )
  const ms = Math.round(performance.now() - t0)
  const { url, width, height } = await blobToObjectUrl(blob)
  const formatLabel = mimeType === 'image/png' ? 'PNG' : 'JPEG'

  return {
    beforeUrl: source.src,
    afterUrl: url,
    afterBlob: blob,
    ms,
    blurPx: BLUR_SPIKE_RADIUS_PX,
    region,
    width,
    height,
    note: `Approach A spike: movable square + Canvas2D blur → ${formatLabel} (matches source). Placement only (no resize / full blur pane). B deferred unless A fails on ~6000².`,
  }
}
