import { useEffect, useState } from 'react'
import type { Area, Asset, BlurLabResult } from '../types'
import { formatBytes } from '../utils'
import { BlurRegionPicker, initialBlurRegion } from './BlurRegionPicker'

type BlurLabProps = {
  source: Asset | null
  busy: boolean
  result: BlurLabResult | null
  onRun: (region: Area) => void
}

export function BlurLab({ source, busy, result, onRun }: BlurLabProps) {
  const [region, setRegion] = useState<Area | null>(null)

  useEffect(() => {
    if (!source) {
      setRegion(null)
      return
    }
    setRegion(initialBlurRegion(source.width, source.height))
  }, [source])

  const canRun = source != null && region != null

  return (
    <section className="panel order-lab">
      <span className="control-label">Blur spike (Approach A)</span>
      <p className="hint">
        Minimal destructive region blur — drag for <strong>live CSS preview</strong>,
        then bake in with Canvas2D <code>ctx.filter</code>. Not a full blur pane.
      </p>

      {source && region ? (
        <BlurRegionPicker
          src={source.src}
          naturalWidth={source.width}
          naturalHeight={source.height}
          region={region}
          onRegionChange={setRegion}
        />
      ) : (
        <p className="hint">Upload an image to place a blur region.</p>
      )}

      <div className="button-row">
        <button
          type="button"
          disabled={busy || !canRun}
          onClick={() => region && onRun(region)}
        >
          {busy ? 'Blurring…' : 'Run region blur bake-in'}
        </button>
        {region && source && (
          <span className="readout">
            {Math.round(region.x)},{Math.round(region.y)} ·{' '}
            {Math.round(region.width)}×{Math.round(region.height)}
          </span>
        )}
      </div>

      {result && (
        <div className="order-grid">
          <figure>
            <img src={result.beforeUrl} alt="before blur" />
            <figcaption>before (source)</figcaption>
          </figure>
          <figure>
            <img src={result.afterUrl} alt="after region blur" />
            <figcaption>
              after bake-in · {result.ms} ms ·{' '}
              {formatBytes(result.afterBlob.size)} · {result.width}×
              {result.height}
              {result.afterBlob.type
                ? ` · ${result.afterBlob.type === 'image/png' ? 'PNG' : 'JPEG'}`
                : ''}
            </figcaption>
          </figure>
        </div>
      )}
      {result && (
        <p className="hint">
          Baked region{' '}
          <code>
            {Math.round(result.region.x)},{Math.round(result.region.y)}{' '}
            {Math.round(result.region.width)}×
            {Math.round(result.region.height)}
          </code>{' '}
          · blur {result.blurPx}px. {result.note}
        </p>
      )}
    </section>
  )
}
