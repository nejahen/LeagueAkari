import type { OpggChampionBuildResponse } from '@shared/types/opgg'
import { describe, expect, it } from 'vitest'

import { getOpggLaterItemGroups, hasItemsSets } from './loadout'

const pick = (ids: number[], pickRate = 0.25) => ({
  ids,
  win: 1,
  play: 4,
  pick_rate: pickRate
})

const championWithItems = (
  items: Partial<OpggChampionBuildResponse['data']>
): OpggChampionBuildResponse =>
  ({
    data: {
      starter_items: [],
      boots: [],
      prism_items: [],
      core_items: [],
      last_items: [],
      ...items
    },
    meta: {}
  }) as OpggChampionBuildResponse

describe('OP.GG later item groups', () => {
  it('does not create an item plan from starter items or boots alone', () => {
    const champion = championWithItems({
      starter_items: [pick([1001, 2003])],
      boots: [pick([3006])]
    })

    expect(getOpggLaterItemGroups(champion)).toEqual([])
    expect(hasItemsSets(champion)).toBe(false)
  })

  it('keeps later recommendations and removes starter items and boots if they reappear', () => {
    const champion = championWithItems({
      starter_items: [pick([1001, 2003])],
      boots: [pick([3006])],
      prism_items: [pick([447100, 3006])],
      core_items: [pick([3006, 6655, 1001], 0.4), pick([3089], 0.2)],
      last_items: [pick([3006, 3135]), pick([1001, 3089])]
    })

    expect(getOpggLaterItemGroups(champion)).toEqual([
      { kind: 'prism', items: [447100] },
      { kind: 'core', items: [6655], index: 1, pickRate: 0.4 },
      { kind: 'core', items: [3089], index: 2, pickRate: 0.2 },
      { kind: 'last', items: [3135, 3089] }
    ])
    expect(hasItemsSets(champion)).toBe(true)
  })
})
