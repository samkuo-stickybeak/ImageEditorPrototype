import type { Asset } from '../types'
import { formatBytes } from '../utils'

type AssetPreviewProps = {
  asset: Asset
  exportMs: number | null
}

export function AssetPreview({ asset, exportMs }: AssetPreviewProps) {
  return (
    <section className="panel preview-panel">
      <span className="control-label">Current media asset (after Apply)</span>
      <img className="preview-img" src={asset.src} alt="Applied result" />
      <p className="meta">
        {asset.name} · {formatBytes(asset.size)} · {asset.width}×{asset.height}
        {exportMs != null ? ` · export ${exportMs} ms` : ''}
      </p>
    </section>
  )
}
