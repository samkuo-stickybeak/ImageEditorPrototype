import type { Area } from 'react-easy-crop'

function createImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.addEventListener('load', () => resolve(image))
    image.addEventListener('error', (error) => reject(error))
    image.crossOrigin = 'anonymous'
    image.src = url
  })
}

function getRadianAngle(degreeValue: number): number {
  return (degreeValue * Math.PI) / 180
}

function rotateSize(width: number, height: number, rotation: number) {
  const rotRad = getRadianAngle(rotation)
  return {
    width: Math.abs(Math.cos(rotRad) * width) + Math.abs(Math.sin(rotRad) * height),
    height: Math.abs(Math.sin(rotRad) * width) + Math.abs(Math.cos(rotRad) * height),
  }
}

/**
 * Official react-easy-crop output pattern: rotate full image, then extract crop.
 * croppedAreaPixels are in the rotated media coordinate space.
 * Prototype Apply uses this joint path (same helper as Transform order lab “joint”).
 */
export async function getCroppedImg(
  imageSrc: string,
  pixelCrop: Area,
  rotation = 0,
  mimeType: string = 'image/png',
): Promise<Blob> {
  const image = await createImage(imageSrc)
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas 2D unavailable')

  const rotRad = getRadianAngle(rotation)
  const { width: bBoxWidth, height: bBoxHeight } = rotateSize(
    image.width,
    image.height,
    rotation,
  )

  canvas.width = bBoxWidth
  canvas.height = bBoxHeight

  ctx.translate(bBoxWidth / 2, bBoxHeight / 2)
  ctx.rotate(rotRad)
  ctx.translate(-image.width / 2, -image.height / 2)
  ctx.drawImage(image, 0, 0)

  const croppedCanvas = document.createElement('canvas')
  const croppedCtx = croppedCanvas.getContext('2d')
  if (!croppedCtx) throw new Error('Canvas 2D unavailable')

  croppedCanvas.width = pixelCrop.width
  croppedCanvas.height = pixelCrop.height

  croppedCtx.drawImage(
    canvas,
    pixelCrop.x,
    pixelCrop.y,
    pixelCrop.width,
    pixelCrop.height,
    0,
    0,
    pixelCrop.width,
    pixelCrop.height,
  )

  return canvasToBlob(croppedCanvas, mimeType)
}

/** Crop from source with rotation=0, then rotate the cropped patch. */
export async function getCropThenRotateImg(
  imageSrc: string,
  pixelCrop: Area,
  rotation: number,
  mimeType: string = 'image/png',
): Promise<Blob> {
  const cropped = await getCroppedImg(imageSrc, pixelCrop, 0, mimeType)
  if (rotation === 0) return cropped
  return rotateBlob(cropped, rotation, mimeType)
}

/** Rotate an image/blob by multiples of 90° (destructive bake-in). */
export async function rotateBlob(
  source: string | Blob,
  rotation: number,
  mimeType: string = 'image/png',
): Promise<Blob> {
  const url = typeof source === 'string' ? source : URL.createObjectURL(source)
  try {
    const image = await createImage(url)
    const canvas = document.createElement('canvas')
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas 2D unavailable')

    const normalized = ((rotation % 360) + 360) % 360
    const swap = normalized === 90 || normalized === 270
    canvas.width = swap ? image.height : image.width
    canvas.height = swap ? image.width : image.height

    ctx.translate(canvas.width / 2, canvas.height / 2)
    ctx.rotate(getRadianAngle(normalized))
    ctx.drawImage(image, -image.width / 2, -image.height / 2)

    return canvasToBlob(canvas, mimeType)
  } finally {
    if (typeof source !== 'string') URL.revokeObjectURL(url)
  }
}

/** Center crop covering `ratio` of the shorter side (square), rotation 0. */
export function centerSquareCrop(width: number, height: number, ratio = 0.5): Area {
  const side = Math.min(width, height) * ratio
  return {
    x: (width - side) / 2,
    y: (height - side) / 2,
    width: side,
    height: side,
  }
}

/** Top-left square covering `ratio` of the shorter side (order-lab fixed geometry). */
export function topLeftSquareCrop(
  width: number,
  height: number,
  ratio = 0.5,
): Area {
  const side = Math.min(width, height) * ratio
  return { x: 0, y: 0, width: side, height: side }
}

/** Canvas size after ±90° / 180° bake-in (multiples of 90). */
export function dimsAfterRotation(
  width: number,
  height: number,
  rotation: number,
): { width: number; height: number } {
  const normalized = ((rotation % 360) + 360) % 360
  const swap = normalized === 90 || normalized === 270
  return swap ? { width: height, height: width } : { width, height }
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

export async function blobToObjectUrl(blob: Blob): Promise<{
  url: string
  width: number
  height: number
}> {
  const url = URL.createObjectURL(blob)
  const image = await createImage(url)
  return { url, width: image.naturalWidth, height: image.naturalHeight }
}
