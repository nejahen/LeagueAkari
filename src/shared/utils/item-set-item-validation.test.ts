import { describe, expect, it } from 'vitest'

import {
  type ItemSetCandidateItem,
  isSelectableItemForItemSet,
  sanitizeItemBuildForItemSet,
  sanitizeItemSetForDisk
} from './item-set-item-validation'

const item = (id: number, overrides: Partial<ItemSetCandidateItem> = {}): ItemSetCandidateItem => ({
  id,
  active: true,
  inStore: true,
  isEnchantment: false,
  displayInItemSets: true,
  ...overrides
})

const catalog = {
  6631: item(6631),
  3073: item(3073),
  3068: item(3068, { active: false }),
  3084: item(3084, { active: false }),
  6665: item(6665, { active: false }),
  771039: item(771039, { active: false, displayInItemSets: false }),
  900001: item(900001, { displayInItemSets: false }),
  900002: item(900002, { inStore: false }),
  900003: item(900003, { isEnchantment: true })
}

describe('item set item validation', () => {
  it('accepts items that can appear in item sets regardless of an active-use effect', () => {
    expect(isSelectableItemForItemSet(catalog[6631])).toBe(true)
    expect(isSelectableItemForItemSet(catalog[3084])).toBe(true)
    expect(isSelectableItemForItemSet(catalog[771039])).toBe(false)
    expect(isSelectableItemForItemSet(catalog[900001])).toBe(false)
    expect(isSelectableItemForItemSet(catalog[900002])).toBe(false)
    expect(isSelectableItemForItemSet(catalog[900003])).toBe(false)
    expect(isSelectableItemForItemSet(undefined)).toBe(false)
  })

  it('removes an unavailable first item while preserving the remaining build order', () => {
    expect(
      sanitizeItemBuildForItemSet(
        {
          coreItems: [771039, 6631, 3073, 6631],
          situationalItems: [900001, 3073]
        },
        catalog
      )
    ).toEqual({
      coreItems: [6631, 3073],
      situationalItems: []
    })
  })

  it('preserves a core block made of items without active-use effects', () => {
    const source = {
      uid: 'akari1-113-aram-example',
      blocks: [
        {
          type: '核心装备',
          items: [
            { id: '3084', count: 1 },
            { id: '3068', count: 1 },
            { id: '6665', count: 1 }
          ]
        }
      ]
    }

    expect(sanitizeItemSetForDisk(source, catalog)).toEqual({
      itemSet: source,
      removedItemIds: []
    })
  })

  it('filters unavailable entries before writing and removes empty blocks', () => {
    const source = {
      uid: 'akari1-custom-56-example-ranked',
      blocks: [
        {
          type: '核心装备',
          items: [
            { id: '771039', count: 1 },
            { id: '6631', count: 1 },
            { id: '3073', count: 1 }
          ]
        },
        { type: '备选装备', items: [{ id: '900001', count: 1 }] }
      ]
    }

    expect(sanitizeItemSetForDisk(source, catalog)).toEqual({
      itemSet: {
        uid: source.uid,
        blocks: [
          {
            type: '核心装备',
            items: [
              { id: '6631', count: 1 },
              { id: '3073', count: 1 }
            ]
          }
        ]
      },
      removedItemIds: [771039, 900001]
    })

    expect(source.blocks[0]?.items[0]?.id).toBe('771039')
  })
})
