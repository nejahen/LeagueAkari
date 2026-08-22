export interface ItemSetCandidateItem {
  id: number
  active?: boolean
  inStore: boolean
  isEnchantment: boolean
  displayInItemSets?: boolean
}

export type ItemSetItemCatalog = Readonly<Record<number, ItemSetCandidateItem | null | undefined>>

export interface ItemBuildForValidation {
  coreItems: number[]
  situationalItems: number[]
}

export function isSelectableItemForItemSet(
  item: ItemSetCandidateItem | null | undefined
): item is ItemSetCandidateItem {
  return Boolean(
    item &&
    Number.isInteger(item.id) &&
    item.id > 0 &&
    item.inStore &&
    !item.isEnchantment &&
    item.displayInItemSets !== false
  )
}

export function sanitizeItemBuildForItemSet(
  build: ItemBuildForValidation,
  itemCatalog: ItemSetItemCatalog
): ItemBuildForValidation {
  const coreItems = [...new Set(build.coreItems)].filter((itemId) =>
    isSelectableItemForItemSet(itemCatalog[itemId])
  )
  const coreItemSet = new Set(coreItems)
  const situationalItems = [...new Set(build.situationalItems)].filter(
    (itemId) => !coreItemSet.has(itemId) && isSelectableItemForItemSet(itemCatalog[itemId])
  )

  return { coreItems, situationalItems }
}

export function sanitizeItemSetForDisk<T extends { blocks?: unknown }>(
  itemSet: T,
  itemCatalog: ItemSetItemCatalog
): { itemSet: T | null; removedItemIds: number[] } {
  const removedItemIds = new Set<number>()
  const blocks = Array.isArray(itemSet.blocks) ? itemSet.blocks : []

  const sanitizedBlocks = blocks.flatMap((block) => {
    if (!block || typeof block !== 'object' || Array.isArray(block)) {
      return []
    }

    const blockRecord = block as Record<string, unknown>
    const items = Array.isArray(blockRecord.items) ? blockRecord.items : []
    const sanitizedItems = items.filter((entry) => {
      if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
        return false
      }

      const rawItemId = (entry as Record<string, unknown>).id
      const itemId = typeof rawItemId === 'string' ? Number(rawItemId) : rawItemId
      if (!Number.isInteger(itemId) || Number(itemId) <= 0) {
        return false
      }

      if (!isSelectableItemForItemSet(itemCatalog[Number(itemId)])) {
        removedItemIds.add(Number(itemId))
        return false
      }

      return true
    })

    if (!sanitizedItems.length) {
      return []
    }

    return [{ ...blockRecord, items: sanitizedItems }]
  })

  return {
    itemSet: sanitizedBlocks.length ? ({ ...itemSet, blocks: sanitizedBlocks } as T) : null,
    removedItemIds: [...removedItemIds]
  }
}
