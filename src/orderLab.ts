import {
  blobToObjectUrl,
  centerSquareCrop,
  getCroppedImg,
  getCropThenRotateImg,
  rotateBlob,
} from './cropImage'
import type { Asset, OrderLabResult } from './types'

/** Lab-only fixed rotate; independent of editor rotate controls. */
const ORDER_ROTATION = 90
/** Center square as fraction of the shorter side. */
const ORDER_CROP_RATIO = 0.5

/**
 * Fixed geometry comparison:
 * crop→rotate vs rotate→crop vs joint official export.
 * Zoom omitted — Phase 0: zoom ⊂ crop geometry.
 */
export async function runTransformOrderLab(
  source: Asset,
): Promise<OrderLabResult> {
  const crop0 = centerSquareCrop(source.width, source.height, ORDER_CROP_RATIO)

  const tA0 = performance.now()
  const cropThenRotateBlob = await getCropThenRotateImg(
    source.src,
    crop0,
    ORDER_ROTATION,
  )
  const cropThenRotateMs = Math.round(performance.now() - tA0)

  const tB0 = performance.now()
  const rotatedFull = await rotateBlob(source.blob, ORDER_ROTATION)
  const rotatedMeta = await blobToObjectUrl(rotatedFull)
  const cropOnRotated = centerSquareCrop(
    rotatedMeta.width,
    rotatedMeta.height,
    ORDER_CROP_RATIO,
  )
  const rotateThenCropBlob = await getCroppedImg(
    rotatedMeta.url,
    cropOnRotated,
    0,
  )
  const rotateThenCropMs = Math.round(performance.now() - tB0)
  URL.revokeObjectURL(rotatedMeta.url)

  const tC0 = performance.now()
  const jointBlob = await getCroppedImg(source.src, crop0, ORDER_ROTATION)
  const jointMs = Math.round(performance.now() - tC0)

  const a = await blobToObjectUrl(cropThenRotateBlob)
  const b = await blobToObjectUrl(rotateThenCropBlob)
  const c = await blobToObjectUrl(jointBlob)

  return {
    cropThenRotateUrl: a.url,
    rotateThenCropUrl: b.url,
    jointUrl: c.url,
    cropThenRotateMs,
    rotateThenCropMs,
    jointMs,
    note:
      'Center 50% square +90°. crop→rotate vs rotate→crop differ (content / dimensions). Joint = official getCroppedImg one pass (rotate then extract crop) — same path as Apply. Zoom not in this matrix (⊂ crop geometry).',
  }
}
