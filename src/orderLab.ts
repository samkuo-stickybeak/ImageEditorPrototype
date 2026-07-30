import {
  blobToObjectUrl,
  dimsAfterRotation,
  getCroppedImg,
  getCropThenRotateImg,
  rotateBlob,
  topLeftSquareCrop,
} from './cropImage'
import type { Asset, OrderLabResult } from './types'

/** Lab-only fixed rotate; independent of editor rotate controls. */
const ORDER_ROTATION = 90
/** Top-left square as fraction of the shorter side. */
const ORDER_CROP_RATIO = 0.5

/**
 * Fixed geometry comparison (top-left 50% square +90°):
 * - crop→rotate vs rotate→crop — order changes which pixels you get
 * - joint — official getCroppedImg with crop rect in *rotated* space
 *   (same contract as Apply / react-easy-crop). Should match rotate→crop
 *   visually; usually faster (one pass).
 * Zoom omitted — Phase 0: zoom ⊂ crop geometry.
 */
export async function runTransformOrderLab(
  source: Asset,
): Promise<OrderLabResult> {
  const cropOnSource = topLeftSquareCrop(
    source.width,
    source.height,
    ORDER_CROP_RATIO,
  )
  const rotatedDims = dimsAfterRotation(
    source.width,
    source.height,
    ORDER_ROTATION,
  )
  const cropOnRotated = topLeftSquareCrop(
    rotatedDims.width,
    rotatedDims.height,
    ORDER_CROP_RATIO,
  )

  const tA0 = performance.now()
  const cropThenRotateBlob = await getCropThenRotateImg(
    source.src,
    cropOnSource,
    ORDER_ROTATION,
  )
  const cropThenRotateMs = Math.round(performance.now() - tA0)

  const tB0 = performance.now()
  const rotatedFull = await rotateBlob(source.blob, ORDER_ROTATION)
  const rotatedMeta = await blobToObjectUrl(rotatedFull)
  const rotateThenCropBlob = await getCroppedImg(
    rotatedMeta.url,
    topLeftSquareCrop(
      rotatedMeta.width,
      rotatedMeta.height,
      ORDER_CROP_RATIO,
    ),
    0,
  )
  const rotateThenCropMs = Math.round(performance.now() - tB0)
  URL.revokeObjectURL(rotatedMeta.url)

  const tC0 = performance.now()
  // Crop rect is in rotated media space — same contract as Apply.
  const jointBlob = await getCroppedImg(
    source.src,
    cropOnRotated,
    ORDER_ROTATION,
  )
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
      'Top-left 50% square +90°. crop→rotate ≠ rotate→crop (order changes pixels). Joint uses rotated-space crop rect (same contract as Apply) → should match rotate→crop; one-pass. Zoom not in this matrix (⊂ crop geometry).',
  }
}
