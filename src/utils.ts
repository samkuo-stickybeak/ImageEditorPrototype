import type { Point } from 'react-easy-crop'
import type { AspectOption, AspectPreset, Asset } from './types'

export const ASPECT_OPTIONS: AspectOption[] = [
  { id: 'freeform', label: 'Freeform' },
  { id: '1:1', label: '1:1', value: 1 },
  { id: '4:3', label: '4:3', value: 4 / 3 },
  { id: '16:9', label: '16:9', value: 16 / 9 },
]

export const MIN_ZOOM = 1
export const MAX_ZOOM = 3
export const ZOOM_STEP = 0.05

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

/**
 * Prefer source mime: PNG stays PNG, JPEG/others → JPEG.
 * Falls back to filename extension when blob.type is empty.
 */
export function exportMimeFromSource(source: Asset): 'image/png' | 'image/jpeg' {
  const type = source.blob.type.toLowerCase()
  if (type === 'image/png') return 'image/png'
  if (type === 'image/jpeg' || type === 'image/jpg') return 'image/jpeg'

  const name = source.name.toLowerCase()
  if (name.endsWith('.png')) return 'image/png'
  if (name.endsWith('.jpg') || name.endsWith('.jpeg')) return 'image/jpeg'

  return 'image/jpeg'
}

export function exportExtFromMime(mimeType: 'image/png' | 'image/jpeg'): string {
  return mimeType === 'image/png' ? 'png' : 'jpg'
}

export function editedAssetName(
  sourceName: string,
  mimeType: 'image/png' | 'image/jpeg',
): string {
  const ext = exportExtFromMime(mimeType)
  return sourceName.replace(/(\.\w+)?$/, `-edited.${ext}`)
}

export function defaultEditState() {
  return {
    crop: { x: 0, y: 0 } as Point,
    zoom: 1,
    rotation: 0,
    aspectPreset: 'freeform' as AspectPreset,
  }
}

export function isStressFixture(meta: {
  size: number
  width: number
  height: number
}): boolean {
  return (
    meta.size >= 3.5 * 1024 * 1024 &&
    meta.width >= 5500 &&
    meta.height >= 5500
  )
}
