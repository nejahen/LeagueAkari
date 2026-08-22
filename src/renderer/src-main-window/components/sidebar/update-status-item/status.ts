import type { SelfUpdateReleaseInfo, UpdateProgressInfo } from '@shared/shards/self-update'

export type UpdateStatusKind = 'available' | UpdateProgressInfo['phase']
export type UpdateStatusPhase = 'available' | 'downloading' | 'ready'

export interface UpdateStatusDisplay {
  kind: UpdateStatusKind
  phase: UpdateStatusPhase
  progress: number
}

export function resolveUpdateStatusDisplay(
  release: SelfUpdateReleaseInfo | null,
  _updateProgressInfo: UpdateProgressInfo | null,
  ignoreVersion: string | null
): UpdateStatusDisplay | null {
  if (release?.isNew && release.version !== ignoreVersion) {
    return {
      kind: 'available',
      phase: 'available',
      progress: 100
    }
  }

  return null
}
