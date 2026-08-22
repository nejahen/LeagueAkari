import type { GameflowPhase } from '@shared/types/league-client/gameflow'

export type AuxWindowAutoVisibility = 'ignore' | 'show' | 'hide'

export interface AuxWindowAutoVisibilityInput {
  autoShow: boolean
  ready: boolean
  phase: GameflowPhase | null
  hasChampSelectSession: boolean
  isSpectating: boolean
}

export function getAuxWindowAutoVisibility({
  autoShow,
  ready,
  phase,
  hasChampSelectSession,
  isSpectating
}: AuxWindowAutoVisibilityInput): AuxWindowAutoVisibility {
  if (!autoShow || !ready) {
    return 'ignore'
  }

  if (phase === 'ChampSelect') {
    if (!hasChampSelectSession || isSpectating) {
      return 'hide'
    }

    return 'show'
  }

  switch (phase) {
    case 'Lobby':
    case 'Matchmaking':
    case 'ReadyCheck':
      return 'show'
    default:
      return 'hide'
  }
}
