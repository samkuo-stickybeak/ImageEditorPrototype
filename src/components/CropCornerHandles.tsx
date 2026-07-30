import { useRef } from 'react'
import type { Point, Size } from 'react-easy-crop'
import {
  type CropCorner,
  resizeCropFromCorner,
} from '../cropResize'

type CropCornerHandlesProps = {
  cropSize: Size
  crop: Point
  containerWidth: number
  containerHeight: number
  onResize: (next: { size: Size; crop: Point }) => void
}

const CORNERS: { id: CropCorner; className: string; label: string }[] = [
  { id: 'tl', className: 'crop-handle tl', label: 'Resize crop from top-left' },
  { id: 'tr', className: 'crop-handle tr', label: 'Resize crop from top-right' },
  { id: 'bl', className: 'crop-handle bl', label: 'Resize crop from bottom-left' },
  { id: 'br', className: 'crop-handle br', label: 'Resize crop from bottom-right' },
]

/**
 * Overlay corner handles on the centered react-easy-crop window (freeform only).
 * Drags update controlled `cropSize` + pan compensation.
 */
export function CropCornerHandles({
  cropSize,
  crop,
  containerWidth,
  containerHeight,
  onResize,
}: CropCornerHandlesProps) {
  const dragRef = useRef<{
    pointerId: number
    corner: CropCorner
    startClientX: number
    startClientY: number
    startSize: Size
    startCrop: Point
  } | null>(null)

  const onPointerDown =
    (corner: CropCorner) => (event: React.PointerEvent<HTMLButtonElement>) => {
      event.preventDefault()
      event.stopPropagation()
      event.currentTarget.setPointerCapture(event.pointerId)
      dragRef.current = {
        pointerId: event.pointerId,
        corner,
        startClientX: event.clientX,
        startClientY: event.clientY,
        startSize: { ...cropSize },
        startCrop: { ...crop },
      }
    }

  const onPointerMove = (event: React.PointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    event.preventDefault()
    event.stopPropagation()

    const dx = event.clientX - drag.startClientX
    const dy = event.clientY - drag.startClientY
    onResize(
      resizeCropFromCorner({
        corner: drag.corner,
        startSize: drag.startSize,
        startCrop: drag.startCrop,
        dx,
        dy,
        containerWidth,
        containerHeight,
      }),
    )
  }

  const endDrag = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (dragRef.current?.pointerId === event.pointerId) {
      dragRef.current = null
    }
  }

  return (
    <div className="crop-handles-layer" aria-hidden={false}>
      <div
        className="crop-handles-frame"
        style={{
          width: cropSize.width,
          height: cropSize.height,
        }}
      >
        {CORNERS.map((corner) => (
          <button
            key={corner.id}
            type="button"
            className={corner.className}
            aria-label={corner.label}
            onPointerDown={onPointerDown(corner.id)}
            onPointerMove={onPointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
          />
        ))}
      </div>
    </div>
  )
}
