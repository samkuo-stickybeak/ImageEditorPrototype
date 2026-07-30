import { useCallback, useEffect, useRef, useState } from 'react'
import type { Area, Point, Size } from 'react-easy-crop'
import { AssetPreview } from './components/AssetPreview'
import { BlurLab } from './components/BlurLab'
import { EditorStage } from './components/EditorStage'
import { LifecyclePanel } from './components/LifecyclePanel'
import { TransformOrderLab } from './components/TransformOrderLab'
import { UploadPanel } from './components/UploadPanel'
import { blobToObjectUrl, getCroppedImg } from './cropImage'
import { runTransformOrderLab } from './orderLab'
import { runBlurLab } from './regionBlur'
import type {
  AspectPreset,
  Asset,
  BlurLabResult,
  OrderLabResult,
} from './types'
import {
  defaultEditState,
  editedAssetName,
  exportMimeFromSource,
  formatBytes,
} from './utils'
import './App.css'

export default function App() {
  /** Media-field stand-in: last Apply result (or null). */
  const [currentAsset, setCurrentAsset] = useState<Asset | null>(null)
  /** Session entry image — Reset target. */
  const [baseline, setBaseline] = useState<Asset | null>(null)
  const [editorOpen, setEditorOpen] = useState(false)

  const [crop, setCrop] = useState<Point>({ x: 0, y: 0 })
  const [zoom, setZoom] = useState(1)
  const [rotation, setRotation] = useState(0)
  const [aspectPreset, setAspectPreset] = useState<AspectPreset>('freeform')
  /** Controlled only in freeform; null lets presets use library aspect sizing. */
  const [cropSize, setCropSize] = useState<Size | null>(null)
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null)

  const [applyBusy, setApplyBusy] = useState(false)
  const [lastExportMs, setLastExportMs] = useState<number | null>(null)
  const [statusNote, setStatusNote] = useState<string | null>(null)

  const [orderBusy, setOrderBusy] = useState(false)
  const [orderResult, setOrderResult] = useState<OrderLabResult | null>(null)
  const [blurBusy, setBlurBusy] = useState(false)
  const [blurResult, setBlurResult] = useState<BlurLabResult | null>(null)

  const orderUrlsRef = useRef<string[]>([])
  const blurAfterUrlRef = useRef<string | null>(null)
  const currentAssetRef = useRef<Asset | null>(null)
  const baselineRef = useRef<Asset | null>(null)
  currentAssetRef.current = currentAsset
  baselineRef.current = baseline

  const isDirty =
    editorOpen &&
    baseline != null &&
    (zoom !== 1 || rotation !== 0 || aspectPreset !== 'freeform')

  useEffect(() => {
    return () => {
      const current = currentAssetRef.current
      const base = baselineRef.current
      if (current) URL.revokeObjectURL(current.src)
      if (base && base.src !== current?.src) URL.revokeObjectURL(base.src)
      for (const url of orderUrlsRef.current) URL.revokeObjectURL(url)
      if (blurAfterUrlRef.current) URL.revokeObjectURL(blurAfterUrlRef.current)
    }
  }, [])

  const resetDraftControls = useCallback(() => {
    const defaults = defaultEditState()
    setCrop(defaults.crop)
    setZoom(defaults.zoom)
    setRotation(defaults.rotation)
    setAspectPreset(defaults.aspectPreset)
    setCropSize(null)
    setCroppedAreaPixels(null)
  }, [])

  const openEditorWithBaseline = useCallback(
    (asset: Asset, note: string) => {
      setBaseline((prev) => {
        const current = currentAssetRef.current
        if (prev && prev.src !== asset.src && prev.src !== current?.src) {
          URL.revokeObjectURL(prev.src)
        }
        return {
          src: asset.src,
          blob: asset.blob,
          name: asset.name,
          size: asset.size,
          width: asset.width,
          height: asset.height,
        }
      })
      resetDraftControls()
      setEditorOpen(true)
      setStatusNote(note)
    },
    [resetDraftControls],
  )

  const onFileChange = useCallback(
    async (event: React.ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0]
      if (!file) return
      event.target.value = ''

      const objectUrl = URL.createObjectURL(file)
      try {
        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
          const image = new Image()
          image.onload = () => resolve(image)
          image.onerror = () => reject(new Error('load failed'))
          image.src = objectUrl
        })

        const asset: Asset = {
          src: objectUrl,
          blob: file,
          name: file.name,
          size: file.size,
          width: img.naturalWidth,
          height: img.naturalHeight,
        }

        setCurrentAsset((prev) => {
          if (prev) URL.revokeObjectURL(prev.src)
          return null
        })
        setLastExportMs(null)
        openEditorWithBaseline(
          asset,
          'New upload — session baseline is this original file.',
        )
      } catch {
        URL.revokeObjectURL(objectUrl)
        alert('Could not load image. Use PNG or JPG.')
      }
    },
    [openEditorWithBaseline],
  )

  const onCropComplete = useCallback((_croppedArea: Area, pixels: Area) => {
    setCroppedAreaPixels(pixels)
  }, [])

  const rotateBy = useCallback((delta: number) => {
    setRotation((prev) => {
      const next = prev + delta
      if (next > 180) return next - 360
      if (next <= -180) return next + 360
      return next
    })
  }, [])

  const handleReset = useCallback(() => {
    if (!baseline) return
    resetDraftControls()
    setStatusNote(
      'Reset: discarded in-progress edits; image is still the session baseline (original for this open).',
    )
  }, [baseline, resetDraftControls])

  /** Cancel = discard unapplied changes (no confirm modal). */
  const handleCancel = useCallback(() => {
    const current = currentAssetRef.current
    setEditorOpen(false)
    resetDraftControls()
    setBaseline((prev) => {
      if (prev && prev.src !== current?.src) URL.revokeObjectURL(prev.src)
      return null
    })
    setStatusNote(
      'Cancel: discarded unapplied changes. Media asset unchanged.',
    )
  }, [resetDraftControls])

  const handleApply = useCallback(async () => {
    if (!baseline || !croppedAreaPixels) return
    setApplyBusy(true)
    try {
      const mimeType = exportMimeFromSource(baseline)
      const formatLabel = mimeType === 'image/png' ? 'PNG' : 'JPEG'
      const t0 = performance.now()
      const blob = await getCroppedImg(
        baseline.src,
        croppedAreaPixels,
        rotation,
        mimeType,
      )
      const ms = Math.round(performance.now() - t0)
      const { url, width, height } = await blobToObjectUrl(blob)
      const next: Asset = {
        src: url,
        blob,
        name: editedAssetName(baseline.name, mimeType),
        size: blob.size,
        width,
        height,
      }

      const prevCurrent = currentAssetRef.current
      const prevBaseline = baseline
      if (prevCurrent) URL.revokeObjectURL(prevCurrent.src)
      if (prevBaseline && prevBaseline.src !== prevCurrent?.src) {
        URL.revokeObjectURL(prevBaseline.src)
      }

      setCurrentAsset(next)
      setBaseline(null)
      setLastExportMs(ms)
      setEditorOpen(false)
      resetDraftControls()
      setStatusNote(
        `Apply (joint): baked crop+rotate via getCroppedImg into new ${formatLabel} (${formatBytes(blob.size)}, ${width}×${height}, ${ms} ms). Re-edit will start from this version.`,
      )
    } catch (error) {
      console.error(error)
      alert('Export failed. See console.')
    } finally {
      setApplyBusy(false)
    }
  }, [baseline, croppedAreaPixels, resetDraftControls, rotation])

  const handleReEdit = useCallback(() => {
    if (!currentAsset) return
    openEditorWithBaseline(
      currentAsset,
      'Re-edit: session baseline is the current asset (last Apply), not the first-ever upload.',
    )
  }, [currentAsset, openEditorWithBaseline])

  const handleOrderLab = useCallback(async () => {
    const source = currentAsset ?? baseline
    if (!source) {
      alert('Upload an image first.')
      return
    }
    setOrderBusy(true)
    try {
      for (const url of orderUrlsRef.current) URL.revokeObjectURL(url)
      orderUrlsRef.current = []

      const result = await runTransformOrderLab(source)
      orderUrlsRef.current = [
        result.cropThenRotateUrl,
        result.rotateThenCropUrl,
        result.jointUrl,
      ]
      setOrderResult(result)
      setStatusNote(
        'Transform-order lab finished — crop→rotate should differ from rotate→crop; joint should match rotate→crop.',
      )
    } catch (error) {
      console.error(error)
      alert('Order lab failed. See console.')
    } finally {
      setOrderBusy(false)
    }
  }, [baseline, currentAsset])

  const handleBlurLab = useCallback(
    async (region: Area) => {
      const source = currentAsset ?? baseline
      if (!source) {
        alert('Upload an image first.')
        return
      }
      setBlurBusy(true)
      try {
        if (blurAfterUrlRef.current) {
          URL.revokeObjectURL(blurAfterUrlRef.current)
          blurAfterUrlRef.current = null
        }
        const result = await runBlurLab(source, region)
        blurAfterUrlRef.current = result.afterUrl
        setBlurResult(result)
        setStatusNote(
          `Blur spike (A): region bake-in in ${result.ms} ms (${formatBytes(result.afterBlob.size)}).`,
        )
      } catch (error) {
        console.error(error)
        alert('Blur spike failed. See console.')
      } finally {
        setBlurBusy(false)
      }
    },
    [baseline, currentAsset],
  )

  return (
    <div className="app">
      <header className="header">
        <h1>SB-496 image editor prototype</h1>
        <p className="subtitle">
          Approach A · <code>react-easy-crop</code> · Phase 2: lifecycle +
          crop↔rotate + blur spike
        </p>
      </header>

      <UploadPanel
        displayMeta={baseline ?? currentAsset}
        statusNote={statusNote}
        onFileChange={onFileChange}
      />

      <LifecyclePanel
        editorOpen={editorOpen}
        hasBaseline={baseline != null}
        hasCroppedArea={croppedAreaPixels != null}
        hasCurrentAsset={currentAsset != null}
        applyBusy={applyBusy}
        isDirty={isDirty}
        onReset={handleReset}
        onApply={handleApply}
        onCancel={handleCancel}
        onReEdit={handleReEdit}
      />

      {currentAsset && !editorOpen && (
        <AssetPreview asset={currentAsset} exportMs={lastExportMs} />
      )}

      {editorOpen && baseline ? (
        <EditorStage
          baseline={baseline}
          crop={crop}
          zoom={zoom}
          rotation={rotation}
          aspectPreset={aspectPreset}
          cropSize={cropSize}
          croppedAreaPixels={croppedAreaPixels}
          onCropChange={setCrop}
          onZoomChange={setZoom}
          onRotationChange={setRotation}
          onCropComplete={onCropComplete}
          onAspectChange={setAspectPreset}
          onCropSizeChange={setCropSize}
          onRotateBy={rotateBy}
        />
      ) : (
        !currentAsset && (
          <div className="empty">Upload an image to start cropping.</div>
        )
      )}

      <TransformOrderLab
        canRun={currentAsset != null || baseline != null}
        busy={orderBusy}
        result={orderResult}
        onRun={handleOrderLab}
      />

      <BlurLab
        source={currentAsset ?? baseline}
        busy={blurBusy}
        result={blurResult}
        onRun={handleBlurLab}
      />

      <footer className="footer">
        Phase 2 complete for A path. Cancel = discard unapplied changes (no
        modal). Fabric blur spike only if A fails on ~6000².
      </footer>
    </div>
  )
}
