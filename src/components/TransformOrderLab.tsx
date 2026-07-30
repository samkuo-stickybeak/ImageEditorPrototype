import type { OrderLabResult } from '../types'

type TransformOrderLabProps = {
  canRun: boolean
  busy: boolean
  result: OrderLabResult | null
  onRun: () => void
}

export function TransformOrderLab({
  canRun,
  busy,
  result,
  onRun,
}: TransformOrderLabProps) {
  return (
    <section className="panel order-lab">
      <span className="control-label">Transform order lab</span>
      <p className="hint">
        Fixed <strong>top-left</strong> 50% square +90° (not the live crop
        box). Two lessons:{' '}
        <strong>crop→rotate</strong> vs <strong>rotate→crop</strong> pick
        different pixels; <strong>joint</strong> is the official{' '}
        <code>getCroppedImg</code> path with a crop rect in{' '}
        <em>rotated</em> space (same contract as Apply) — expect it to match
        rotate→crop, usually faster. No separate zoom-order matrix.
      </p>
      <div className="button-row">
        <button type="button" disabled={busy || !canRun} onClick={onRun}>
          {busy ? 'Running…' : 'Run crop↔rotate comparison'}
        </button>
      </div>
      {result && (
        <div className="order-grid">
          <figure>
            <img src={result.cropThenRotateUrl} alt="crop then rotate" />
            <figcaption>
              crop→rotate · {result.cropThenRotateMs} ms
            </figcaption>
          </figure>
          <figure>
            <img src={result.rotateThenCropUrl} alt="rotate then crop" />
            <figcaption>
              rotate→crop · {result.rotateThenCropMs} ms
            </figcaption>
          </figure>
          <figure>
            <img src={result.jointUrl} alt="joint official export" />
            <figcaption>
              joint (= Apply helper) · {result.jointMs} ms
            </figcaption>
          </figure>
        </div>
      )}
      {result && <p className="hint">{result.note}</p>}
    </section>
  )
}
