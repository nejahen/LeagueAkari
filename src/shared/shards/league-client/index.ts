export type LcConnectionStateType = 'connecting' | 'connected' | 'disconnected'

export interface InitializationProgress {
  currentId: string | null
  finished: string[]
  all: string[]
}

export interface InstalledItemSetFileSummary {
  fileName: string
  uid: string
  title: string
  championId: number
  modifiedAt: number
  readable: boolean
  blocks: Array<{
    title: string
    itemIds: number[]
  }>
}

export interface LocalItemSetFileSummary {
  fileName: string
  uid: string
  title: string
  associatedChampionIds: number[]
  associatedMapIds: number[]
  map: string | null
  mode: string | null
  type: string | null
  modifiedAt: number
  managedByAkari: boolean
  readable: boolean
  blocks: Array<{
    title: string
    itemIds: number[]
  }>
}

export interface LocalItemSetScanResult {
  targetPath: string
  files: LocalItemSetFileSummary[]
}
