import type { ChampionItemBuildConfig } from '@shared/shards/auto-champ-config'

export type ItemBuildSection = keyof ChampionItemBuildConfig
export type ItemDragSource = ItemBuildSection | 'pool'

export interface ItemDragPayload {
  itemId: number
  source: ItemDragSource
  sourceIndex: number
}

export function moveItemInBuild(
  build: ChampionItemBuildConfig,
  payload: ItemDragPayload,
  target: ItemBuildSection,
  targetIndex?: number
): ChampionItemBuildConfig {
  const next: ChampionItemBuildConfig = {
    coreItems: [...build.coreItems],
    situationalItems: [...build.situationalItems]
  }

  const sourceItems = payload.source === 'pool' ? null : next[payload.source]
  const resolvedSourceIndex = sourceItems?.indexOf(payload.itemId) ?? -1
  let resolvedTargetIndex = targetIndex ?? next[target].length

  if (
    payload.source === target &&
    resolvedSourceIndex >= 0 &&
    resolvedSourceIndex < resolvedTargetIndex
  ) {
    resolvedTargetIndex -= 1
  }

  next.coreItems = next.coreItems.filter((itemId) => itemId !== payload.itemId)
  next.situationalItems = next.situationalItems.filter((itemId) => itemId !== payload.itemId)

  const targetItems = next[target]
  const insertionIndex = Math.max(0, Math.min(resolvedTargetIndex, targetItems.length))
  targetItems.splice(insertionIndex, 0, payload.itemId)

  return next
}

export function removeItemFromBuild(
  build: ChampionItemBuildConfig,
  section: ItemBuildSection,
  itemId: number
): ChampionItemBuildConfig {
  return {
    coreItems:
      section === 'coreItems'
        ? build.coreItems.filter((id) => id !== itemId)
        : [...build.coreItems],
    situationalItems:
      section === 'situationalItems'
        ? build.situationalItems.filter((id) => id !== itemId)
        : [...build.situationalItems]
  }
}
