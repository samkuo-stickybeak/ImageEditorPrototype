import type { Area } from 'react-easy-crop'
import type { AspectPreset, EditorPane } from '../types'
import { ASPECT_OPTIONS, MAX_ZOOM, MIN_ZOOM, ZOOM_STEP } from '../utils'

type EditorControlsProps = {
  pane: EditorPane
  aspectPreset: AspectPreset
  rotation: number
  zoom: number
  croppedAreaPixels: Area | null
  onPaneChange: (pane: EditorPane) => void
  onAspectChange: (preset: AspectPreset) => void
  onRotateBy: (delta: number) => void
  onZoomChange: (zoom: number) => void
  freeformHint?: boolean
}

export function EditorControls({
  pane,
  aspectPreset,
  rotation,
  zoom,
  croppedAreaPixels,
  onPaneChange,
  onAspectChange,
  onRotateBy,
  onZoomChange,
  freeformHint = false,
}: EditorControlsProps) {
  return (
    <section className="panel controls">
      <div className="control-group">
        <span className="control-label">Edit pane</span>
        <div className="editor-tabs" role="tablist" aria-label="Edit panes">
          <button
            type="button"
            role="tab"
            aria-selected={pane === 'crop'}
            className={pane === 'crop' ? 'active' : ''}
            onClick={() => onPaneChange('crop')}
          >
            Crop
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={pane === 'zoomRotate'}
            className={pane === 'zoomRotate' ? 'active' : ''}
            onClick={() => onPaneChange('zoomRotate')}
          >
            Zoom &amp; rotate
          </button>
        </div>
        <p className="hint compact">
          Shared draft state across tabs. Crop pane locks zoom (scroll, pinch,
          slider).
        </p>
      </div>

      {pane === 'crop' && (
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
          <p className="hint compact">
            Zoom is locked on this pane — switch to Zoom &amp; rotate to change
            it.
          </p>
        </div>
      )}

      {pane === 'zoomRotate' && (
        <>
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
              scale. Wheel / pinch enabled on this pane.
            </p>
          </div>
        </>
      )}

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
