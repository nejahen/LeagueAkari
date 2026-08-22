import type { OpggAutoApplyItemsMode } from '@opgg-window/shards/opgg/context'

export type AutoApplyItemsAction = 'default-items' | 'opgg-items' | 'clear-items'

export function resolveAutoApplyItemsAction(
  mode: OpggAutoApplyItemsMode,
  hasDefaultItems: boolean,
  canUseOpggItems: boolean
): AutoApplyItemsAction {
  if (hasDefaultItems) {
    return 'default-items'
  }

  if (mode === 'default-or-opgg' && canUseOpggItems) {
    return 'opgg-items'
  }

  return 'clear-items'
}

export function resolveCurrentChampionId(currentChampionId: number, pickActionChampionId?: number) {
  return currentChampionId || pickActionChampionId || 0
}

export function createAutoApplySelectionGuard() {
  let lastSelectionKey: string | null = null

  return {
    shouldApply(selectionKey: string) {
      if (lastSelectionKey === selectionKey) {
        return false
      }

      lastSelectionKey = selectionKey
      return true
    },
    reset() {
      lastSelectionKey = null
    }
  }
}
