import type { Point, Size } from 'react-easy-crop'

export type CropCorner = 'tl' | 'tr' | 'bl' | 'br'

export const MIN_CROP_SIZE_PX = 48

/** Fit a crop window into the container using the given aspect (media or preset). */
export function fitCropSize(
  containerWidth: number,
  containerHeight: number,
  aspect: number,
): Size {
  const fittingWidth = Math.max(1, containerWidth)
  const fittingHeight = Math.max(1, containerHeight)

  if (fittingWidth > fittingHeight * aspect) {
    return {
      width: fittingHeight * aspect,
      height: fittingHeight,
    }
  }

  return {
    width: fittingWidth,
    height: fittingWidth / aspect,
  }
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

/**
 * Resize a centered crop window from one corner.
 * Compensates `crop` pan so the opposite corner stays fixed in the media
 * (react-easy-crop always keeps the crop area centered in the container).
 */
export function resizeCropFromCorner(args: {
  corner: CropCorner
  startSize: Size
  startCrop: Point
  dx: number
  dy: number
  containerWidth: number
  containerHeight: number
  minSize?: number
}): { size: Size; crop: Point } {
  const {
    corner,
    startSize,
    startCrop,
    dx,
    dy,
    containerWidth,
    containerHeight,
    minSize = MIN_CROP_SIZE_PX,
  } = args

  let nextWidth = startSize.width
  let nextHeight = startSize.height

  switch (corner) {
    case 'br':
      nextWidth = startSize.width + dx
      nextHeight = startSize.height + dy
      break
    case 'bl':
      nextWidth = startSize.width - dx
      nextHeight = startSize.height + dy
      break
    case 'tr':
      nextWidth = startSize.width + dx
      nextHeight = startSize.height - dy
      break
    case 'tl':
      nextWidth = startSize.width - dx
      nextHeight = startSize.height - dy
      break
  }

  const maxW = Math.max(minSize, containerWidth)
  const maxH = Math.max(minSize, containerHeight)
  nextWidth = clamp(nextWidth, minSize, maxW)
  nextHeight = clamp(nextHeight, minSize, maxH)

  const dW = nextWidth - startSize.width
  const dH = nextHeight - startSize.height

  // Opposite-corner lock: pan media against the centered window shift.
  let cropX = startCrop.x
  let cropY = startCrop.y
  switch (corner) {
    case 'br':
      cropX = startCrop.x - dW / 2
      cropY = startCrop.y - dH / 2
      break
    case 'bl':
      cropX = startCrop.x + dW / 2
      cropY = startCrop.y - dH / 2
      break
    case 'tr':
      cropX = startCrop.x - dW / 2
      cropY = startCrop.y + dH / 2
      break
    case 'tl':
      cropX = startCrop.x + dW / 2
      cropY = startCrop.y + dH / 2
      break
  }

  return {
    size: { width: nextWidth, height: nextHeight },
    crop: { x: cropX, y: cropY },
  }
}
