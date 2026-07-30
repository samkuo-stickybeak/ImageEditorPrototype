import type { Asset } from '../types'
import { formatBytes, isStressFixture } from '../utils'

type UploadPanelProps = {
  displayMeta: Asset | null
  statusNote: string | null
  onFileChange: (event: React.ChangeEvent<HTMLInputElement>) => void
}

export function UploadPanel({
  displayMeta,
  statusNote,
  onFileChange,
}: UploadPanelProps) {
  const large = displayMeta != null && isStressFixture(displayMeta)

  return (
    <section className="panel upload-panel">
      <label className="file-label">
        <span>Upload PNG / JPG</span>
        <input
          type="file"
          accept="image/png,image/jpeg,image/jpg"
          onChange={onFileChange}
        />
      </label>
      <p className="hint">
        Stress fixture: ~4MB / ~6000×6000. Generate with{' '}
        <code>npm run fixture</code>, then upload{' '}
        <code>public/fixtures/stress-6000.png</code>.
      </p>
      {displayMeta && (
        <p className={`meta ${large ? 'meta-ok' : ''}`}>
          {displayMeta.name} · {formatBytes(displayMeta.size)} ·{' '}
          {displayMeta.width}×{displayMeta.height}
          {large ? ' · stress fixture range' : ''}
        </p>
      )}
      {statusNote && <p className="status">{statusNote}</p>}
    </section>
  )
}
