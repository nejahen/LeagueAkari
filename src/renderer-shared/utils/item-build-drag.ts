import type { ChampionItemBuildConfig } from '@shared/shards/auto-champ-config'

export type ItemBuildSection = keyof ChampionItemBuildConfig
export type ItemDragSource = ItemBuildSection | 'pool'

export const ITEM_BUILD_DRAG_MIME = 'application/x-league-akari-item-build'

export interface ItemDragPayload {
  itemId: number
  source: ItemDragSource
  sourceIndex: number
}

export function serializeItemDragPayload(payload: ItemDragPayload): string {
  return JSON.stringify(payload)
}

export function parseItemDragPayload(value: string | null | undefined): ItemDragPayload | null {
  if (!value) {
    return null
  }

  try {
    const payload = JSON.parse(value) as Partial<ItemDragPayload>

    if (
      !Number.isInteger(payload.itemId) ||
      Number(payload.itemId) <= 0 ||
      (payload.source !== 'pool' &&
        payload.source !== 'coreItems' &&
        payload.source !== 'situationalItems') ||
      !Number.isInteger(payload.sourceIndex)
    ) {
      return null
    }

    return {
      itemId: Number(payload.itemId),
      source: payload.source,
      sourceIndex: Number(payload.sourceIndex)
    }
  } catch {
    return null
  }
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
