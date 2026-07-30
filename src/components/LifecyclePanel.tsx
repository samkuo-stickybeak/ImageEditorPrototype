type LifecyclePanelProps = {
  editorOpen: boolean
  hasBaseline: boolean
  hasCroppedArea: boolean
  hasCurrentAsset: boolean
  applyBusy: boolean
  isDirty: boolean
  onReset: () => void
  onApply: () => void
  onCancel: () => void
  onReEdit: () => void
}

export function LifecyclePanel({
  editorOpen,
  hasBaseline,
  hasCroppedArea,
  hasCurrentAsset,
  applyBusy,
  isDirty,
  onReset,
  onApply,
  onCancel,
  onReEdit,
}: LifecyclePanelProps) {
  return (
    <section className="panel lifecycle">
      <span className="control-label">Session / asset lifecycle</span>
      <div className="button-row">
        <button type="button" disabled={!editorOpen || !hasBaseline} onClick={onReset}>
          Reset
        </button>
        <button
          type="button"
          disabled={!editorOpen || !hasCroppedArea || applyBusy}
          onClick={onApply}
        >
          {applyBusy ? 'Applying…' : 'Apply'}
        </button>
        <button type="button" disabled={!editorOpen} onClick={onCancel}>
          Cancel
        </button>
        <button
          type="button"
          disabled={!hasCurrentAsset || editorOpen}
          onClick={onReEdit}
        >
          Re-edit current asset
        </button>
      </div>
      <ul className="lifecycle-notes">
        <li>
          <strong>Reset</strong> — back to this session’s entry baseline (original
          for this open), not an edit stack.
        </li>
        <li>
          <strong>Apply</strong> — <strong>joint</strong> official export (
          <code>getCroppedImg</code>: rotate then extract{' '}
          <code>croppedAreaPixels</code> in one pass). Destructive bake-in
          (PNG or JPEG matching source); becomes new media asset. Next re-edit
          baseline = that asset. Not sequential crop→rotate / rotate→crop.
        </li>
        <li>
          <strong>Cancel</strong> — discard unapplied changes (no modal here).
          Media asset unchanged.
        </li>
        <li>
          <strong>Re-edit</strong> — opens from <em>current</em> asset; session
          Reset still returns to that entry, not the first-ever upload.
        </li>
      </ul>
      {isDirty && <p className="dirty">Unapplied changes in editor.</p>}
    </section>
  )
}
