import type { Area } from 'react-easy-crop'

export type AspectPreset = 'freeform' | '1:1' | '4:3' | '16:9'

export type Asset = {
  src: string
  blob: Blob
  name: string
  size: number
  width: number
  height: number
}

export type OrderLabResult = {
  cropThenRotateUrl: string
  rotateThenCropUrl: string
  jointUrl: string
  cropThenRotateMs: number
  rotateThenCropMs: number
  jointMs: number
  note: string
}

export type BlurLabResult = {
  beforeUrl: string
  afterUrl: string
  afterBlob: Blob
  ms: number
  blurPx: number
  region: Area
  width: number
  height: number
  note: string
}

export type AspectOption = {
  id: AspectPreset
  label: string
  value?: number
}

export type { Area }
