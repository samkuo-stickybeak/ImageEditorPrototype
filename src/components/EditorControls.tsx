import type { Area } from 'react-easy-crop'
import type { AspectPreset } from '../types'
import { ASPECT_OPTIONS, MAX_ZOOM, MIN_ZOOM, ZOOM_STEP } from '../utils'

type EditorControlsProps = {
  aspectPreset: AspectPreset
  rotation: number
  zoom: number
  croppedAreaPixels: Area | null
  onAspectChange: (preset: AspectPreset) => void
  onRotateBy: (delta: number) => void
  onZoomChange: (zoom: number) => void
  freeformHint?: boolean
}

export function EditorControls({
  aspectPreset,
  rotation,
  zoom,
  croppedAreaPixels,
  onAspectChange,
  onRotateBy,
  onZoomChange,
  freeformHint = false,
}: EditorControlsProps) {
  return (
    <section className="panel controls">
      <div className="control-group">
        <span className="control-label">Crop aspect</span>
        <div className="button-row">
          {ASPECT_OPTIONS.map((option) => (
            <button
              key={option.id}
              type="button"
              className={aspectPreset === option.id ? 'active' : ''}
              onClick={() => onAspectChange(option.id)}
            >
              {option.label}
            </button>
          ))}
        </div>
        {freeformHint && (
          <p className="hint compact">
            Freeform: drag the four corner handles to resize the crop window
            (opposite corner stays put via pan compensation).
          </p>
        )}
      </div>

      <div className="control-group">
        <span className="control-label">Rotate</span>
        <div className="button-row">
          <button type="button" onClick={() => onRotateBy(-90)}>
            −90°
          </button>
          <button type="button" onClick={() => onRotateBy(90)}>
            +90°
          </button>
          <span className="readout">{rotation}°</span>
        </div>
      </div>

      <div className="control-group">
        <label className="control-label" htmlFor="zoom-slider">
          Zoom (crop-internal)
        </label>
        <div className="zoom-row">
          <input
            id="zoom-slider"
            type="range"
            min={MIN_ZOOM}
            max={MAX_ZOOM}
            step={ZOOM_STEP}
            value={zoom}
            onChange={(e) => onZoomChange(Number(e.target.value))}
          />
          <span className="readout">{zoom.toFixed(2)}×</span>
        </div>
        <p className="hint compact">
          Zoom feeds <code>croppedAreaPixels</code> — not a separate export
          scale.
        </p>
      </div>

      {croppedAreaPixels && (
        <div className="debug">
          <span className="control-label">croppedAreaPixels</span>
          <code>
            x={Math.round(croppedAreaPixels.x)}, y=
            {Math.round(croppedAreaPixels.y)}, w=
            {Math.round(croppedAreaPixels.width)}, h=
            {Math.round(croppedAreaPixels.height)}
          </code>
        </div>
      )}
    </section>
  )
}
