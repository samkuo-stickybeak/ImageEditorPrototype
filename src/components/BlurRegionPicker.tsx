import { useCallback, useEffect, useRef, useState } from 'react'
import type { Area } from '../types'
import { BLUR_SPIKE_RADIUS_PX, centerBlurRegion } from '../regionBlur'

type BlurRegionPickerProps = {
  src: string
  naturalWidth: number
  naturalHeight: number
  region: Area
  onRegionChange: (region: Area) => void
  /** Natural-pixel blur radius; CSS preview scales by display scale. */
  blurPx?: number
}

type DisplayBox = {
  offsetX: number
  offsetY: number
  displayW: number
  displayH: number
  scale: number
}

function measureContainBox(
  container: HTMLElement,
  naturalWidth: number,
  naturalHeight: number,
): DisplayBox {
  const cw = container.clientWidth
  const ch = container.clientHeight
  const scale = Math.min(cw / naturalWidth, ch / naturalHeight)
  const displayW = naturalWidth * scale
  const displayH = naturalHeight * scale
  return {
    offsetX: (cw - displayW) / 2,
    offsetY: (ch - displayH) / 2,
    displayW,
    displayH,
    scale,
  }
}

/**
 * Minimal placement UI: drag a fixed-size square with live CSS blur preview.
 * Bake-in still uses Canvas2D (Run button) — preview is approximate / GPU-cheap.
 */
export function BlurRegionPicker({
  src,
  naturalWidth,
  naturalHeight,
  region,
  onRegionChange,
  blurPx = BLUR_SPIKE_RADIUS_PX,
}: BlurRegionPickerProps) {
  const frameRef = useRef<HTMLDivElement>(null)
  const [box, setBox] = useState<DisplayBox | null>(null)
  const dragRef = useRef<{
    pointerId: number
    startClientX: number
    startClientY: number
    originX: number
    originY: number
  } | null>(null)

  const remeasure = useCallback(() => {
    const el = frameRef.current
    if (!el) return
    setBox(measureContainBox(el, naturalWidth, naturalHeight))
  }, [naturalHeight, naturalWidth])

  useEffect(() => {
    remeasure()
    const el = frameRef.current
    if (!el) return
    const observer = new ResizeObserver(remeasure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [remeasure, src])

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!box) return
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    dragRef.current = {
      pointerId: event.pointerId,
      startClientX: event.clientX,
      startClientY: event.clientY,
      originX: region.x,
      originY: region.y,
    }
  }

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId || !box) return
    const dx = (event.clientX - drag.startClientX) / box.scale
    const dy = (event.clientY - drag.startClientY) / box.scale
    const maxX = Math.max(0, naturalWidth - region.width)
    const maxY = Math.max(0, naturalHeight - region.height)
    onRegionChange({
      ...region,
      x: Math.round(Math.min(maxX, Math.max(0, drag.originX + dx))),
      y: Math.round(Math.min(maxY, Math.max(0, drag.originY + dy))),
    })
  }

  const endDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current?.pointerId === event.pointerId) {
      dragRef.current = null
    }
  }

  const regionStyle =
    box == null
      ? undefined
      : {
          left: box.offsetX + region.x * box.scale,
          top: box.offsetY + region.y * box.scale,
          width: region.width * box.scale,
          height: region.height * box.scale,
        }

  const liveImgStyle =
    box == null
      ? undefined
      : {
          width: box.displayW,
          height: box.displayH,
          left: -region.x * box.scale,
          top: -region.y * box.scale,
          // Match canvas blur(N natural px) as seen at current display scale.
          filter: `blur(${blurPx * box.scale}px)`,
        }

  return (
    <div className="blur-picker">
      <div ref={frameRef} className="blur-picker-frame">
        <img
          src={src}
          alt="blur region placement"
          className="blur-picker-img"
          draggable={false}
          onLoad={remeasure}
        />
        {regionStyle && liveImgStyle && (
          <div
            className="blur-picker-region"
            style={regionStyle}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            role="slider"
            aria-label="Blur region"
            aria-valuetext={`${region.x}, ${region.y}`}
          >
            <img
              src={src}
              alt=""
              aria-hidden
              className="blur-picker-live"
              style={liveImgStyle}
              draggable={false}
            />
          </div>
        )}
      </div>
      <p className="hint compact">
        Drag for live CSS blur preview（approx）. Run bake-in for destructive
        Canvas2D export. Size fixed for this spike.
      </p>
    </div>
  )
}

export function initialBlurRegion(width: number, height: number): Area {
  return centerBlurRegion(width, height)
}
