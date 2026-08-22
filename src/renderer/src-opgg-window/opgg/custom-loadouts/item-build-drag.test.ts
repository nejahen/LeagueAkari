import {
  moveItemInBuild,
  parseItemDragPayload,
  removeItemFromBuild,
  serializeItemDragPayload
} from '@renderer-shared/utils/item-build-drag'
import { describe, expect, it } from 'vitest'

describe('item build drag operations', () => {
  it('adds an item from the pool to the requested section', () => {
    expect(
      moveItemInBuild(
        { coreItems: [1001], situationalItems: [2001] },
        { itemId: 3001, source: 'pool', sourceIndex: -1 },
        'coreItems'
      )
    ).toEqual({ coreItems: [1001, 3001], situationalItems: [2001] })
  })

  it('moves an item between core and situational sections', () => {
    expect(
      moveItemInBuild(
        { coreItems: [1001, 1002], situationalItems: [2001] },
        { itemId: 1002, source: 'coreItems', sourceIndex: 1 },
        'situationalItems',
        0
      )
    ).toEqual({ coreItems: [1001], situationalItems: [1002, 2001] })
  })

  it('reorders items without duplicating the dragged item', () => {
    expect(
      moveItemInBuild(
        { coreItems: [1001, 1002, 1003], situationalItems: [] },
        { itemId: 1001, source: 'coreItems', sourceIndex: 0 },
        'coreItems',
        3
      )
    ).toEqual({ coreItems: [1002, 1003, 1001], situationalItems: [] })
  })

  it('moves an existing item when it is added to another section from the pool', () => {
    expect(
      moveItemInBuild(
        { coreItems: [1001], situationalItems: [2001] },
        { itemId: 2001, source: 'pool', sourceIndex: -1 },
        'coreItems',
        0
      )
    ).toEqual({ coreItems: [2001, 1001], situationalItems: [] })
  })

  it('removes only the selected item and section', () => {
    expect(
      removeItemFromBuild({ coreItems: [1001, 1002], situationalItems: [2001] }, 'coreItems', 1001)
    ).toEqual({ coreItems: [1002], situationalItems: [2001] })
  })

  it('round trips a pool drag payload', () => {
    const payload = { itemId: 3001, source: 'pool' as const, sourceIndex: -1 }

    expect(parseItemDragPayload(serializeItemDragPayload(payload))).toEqual(payload)
  })

  it('rejects malformed or unsafe drag payloads', () => {
    expect(parseItemDragPayload('{bad json')).toBeNull()
    expect(
      parseItemDragPayload(JSON.stringify({ itemId: 0, source: 'pool', sourceIndex: -1 }))
    ).toBeNull()
    expect(
      parseItemDragPayload(JSON.stringify({ itemId: 3001, source: 'unknown', sourceIndex: -1 }))
    ).toBeNull()
  })
})
