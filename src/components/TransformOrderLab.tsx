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
        Fixed center 50% square +90°. Compares sequential{' '}
        <strong>crop→rotate</strong> vs <strong>rotate→crop</strong> vs{' '}
        <strong>joint</strong> official export (rotate then extract crop).{' '}
        <strong>Apply uses joint</strong> — same{' '}
        <code>getCroppedImg</code> path as the third column. No separate
        zoom-order matrix (Phase 0).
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
              joint (official = Apply) · {result.jointMs} ms
            </figcaption>
          </figure>
        </div>
      )}
      {result && <p className="hint">{result.note}</p>}
    </section>
  )
}
