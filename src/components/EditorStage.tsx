import { useCallback, useEffect, useRef, useState } from 'react'
import Cropper, { type Area, type MediaSize, type Point, type Size } from 'react-easy-crop'
import type { AspectPreset, Asset, EditorPane } from '../types'
import { fitCropSize } from '../cropResize'
import { ASPECT_OPTIONS, MAX_ZOOM, MIN_ZOOM } from '../utils'
import { CropCornerHandles } from './CropCornerHandles'
import { EditorControls } from './EditorControls'

type EditorStageProps = {
  baseline: Asset
  crop: Point
  zoom: number
  rotation: number
  aspectPreset: AspectPreset
  cropSize: Size | null
  croppedAreaPixels: Area | null
  onCropChange: (crop: Point) => void
  onZoomChange: (zoom: number) => void
  onRotationChange: (rotation: number) => void
  onCropComplete: (croppedArea: Area, pixels: Area) => void
  onAspectChange: (preset: AspectPreset) => void
  onCropSizeChange: (size: Size | null) => void
  onRotateBy: (delta: number) => void
}

export function EditorStage({
  baseline,
  crop,
  zoom,
  rotation,
  aspectPreset,
  cropSize,
  croppedAreaPixels,
  onCropChange,
  onZoomChange,
  onRotationChange,
  onCropComplete,
  onAspectChange,
  onCropSizeChange,
  onRotateBy,
}: EditorStageProps) {
  const stageRef = useRef<HTMLDivElement>(null)
  const [containerSize, setContainerSize] = useState({ width: 0, height: 0 })
  const [pane, setPane] = useState<EditorPane>('crop')
  const isFreeform = aspectPreset === 'freeform'
  const aspect = ASPECT_OPTIONS.find((o) => o.id === aspectPreset)?.value
  const zoomLocked = pane === 'crop'

  const measureContainer = useCallback(() => {
    const el = stageRef.current
    if (!el) return
    setContainerSize({ width: el.clientWidth, height: el.clientHeight })
  }, [])

  useEffect(() => {
    measureContainer()
    const el = stageRef.current
    if (!el) return
    const observer = new ResizeObserver(measureContainer)
    observer.observe(el)
    return () => observer.disconnect()
  }, [measureContainer])

  /** Seed freeform cropSize from media aspect once the container is known. */
  const seedFreeformSize = useCallback(
    (mediaAspect: number) => {
      const el = stageRef.current
      if (!el || el.clientWidth <= 0 || el.clientHeight <= 0) return
      onCropSizeChange(fitCropSize(el.clientWidth, el.clientHeight, mediaAspect))
    },
    [onCropSizeChange],
  )

  useEffect(() => {
    if (!isFreeform) {
      if (cropSize != null) onCropSizeChange(null)
      return
    }
    if (cropSize != null) return
    if (containerSize.width <= 0 || containerSize.height <= 0) return
    const mediaAspect =
      baseline.width > 0 && baseline.height > 0
        ? baseline.width / baseline.height
        : 1
    seedFreeformSize(mediaAspect)
  }, [
    baseline.height,
    baseline.width,
    containerSize.height,
    containerSize.width,
    cropSize,
    isFreeform,
    onCropSizeChange,
    seedFreeformSize,
  ])

  const onMediaLoaded = useCallback(
    (mediaSize: MediaSize) => {
      if (!isFreeform || cropSize != null) return
      const mediaAspect =
        mediaSize.width > 0 && mediaSize.height > 0
          ? mediaSize.width / mediaSize.height
          : 1
      seedFreeformSize(mediaAspect)
    },
    [cropSize, isFreeform, seedFreeformSize],
  )

  const handleAspectChange = useCallback(
    (preset: AspectPreset) => {
      if (preset !== 'freeform') onCropSizeChange(null)
      onAspectChange(preset)
    },
    [onAspectChange, onCropSizeChange],
  )

  const handleCornerResize = useCallback(
    (next: { size: Size; crop: Point }) => {
      onCropSizeChange(next.size)
      onCropChange(next.crop)
    },
    [onCropChange, onCropSizeChange],
  )

  const handleZoomChange = useCallback(
    (next: number) => {
      if (zoomLocked) return
      onZoomChange(next)
    },
    [onZoomChange, zoomLocked],
  )

  return (
    <>
      <div className="crop-stage" ref={stageRef}>
        <Cropper
          image={baseline.src}
          crop={crop}
          zoom={zoom}
          rotation={rotation}
          aspect={
            isFreeform
              ? cropSize
                ? cropSize.width / cropSize.height
                : 1
              : (aspect ?? 1)
          }
          cropSize={isFreeform && cropSize ? cropSize : undefined}
          minZoom={zoomLocked ? zoom : MIN_ZOOM}
          maxZoom={zoomLocked ? zoom : MAX_ZOOM}
          zoomWithScroll={!zoomLocked}
          showGrid
          onCropChange={onCropChange}
          onZoomChange={handleZoomChange}
          onRotationChange={onRotationChange}
          onCropComplete={onCropComplete}
          onMediaLoaded={onMediaLoaded}
        />
        {pane === 'crop' &&
          isFreeform &&
          cropSize &&
          containerSize.width > 0 &&
          containerSize.height > 0 && (
            <CropCornerHandles
              cropSize={cropSize}
              crop={crop}
              containerWidth={containerSize.width}
              containerHeight={containerSize.height}
              onResize={handleCornerResize}
            />
          )}
      </div>

      <EditorControls
        pane={pane}
        aspectPreset={aspectPreset}
        rotation={rotation}
        zoom={zoom}
        croppedAreaPixels={croppedAreaPixels}
        onPaneChange={setPane}
        onAspectChange={handleAspectChange}
        onRotateBy={onRotateBy}
        onZoomChange={onZoomChange}
        freeformHint={isFreeform}
      />
    </>
  )
}
