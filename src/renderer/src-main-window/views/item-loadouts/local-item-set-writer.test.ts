import { describe, expect, it } from 'vitest'

import { createLocalItemSetPayload } from './local-item-set-writer'

describe('local item set writer', () => {
  it('creates a champion item file without transforming imported item IDs', () => {
    expect(
      createLocalItemSetPayload(
        {
          coreItems: [3032, 126697, 3032],
          situationalItems: [3135, 126697]
        },
        {
          championId: 22,
          championName: '艾希',
          id: 'local plan/1',
          name: '大乱斗',
          scope: 'global',
          gameMode: 'aram',
          gameModeName: '大乱斗与海克斯大乱斗',
          coreTitle: '核心装备',
          situationalTitle: '备选装备'
        }
      )
    ).toEqual({
      uid: 'akari1-global-22-local_plan_1-aram',
      title: '[Akari] 艾希 - 大乱斗 - 大乱斗与海克斯大乱斗',
      sortrank: 0,
      type: 'global',
      map: 'HA',
      mode: 'any',
      blocks: [
        {
          type: '核心装备',
          items: [
            { id: '3032', count: 1 },
            { id: '126697', count: 1 }
          ]
        },
        {
          type: '备选装备',
          items: [{ id: '3135', count: 1 }]
        }
      ],
      associatedChampions: [22],
      associatedMaps: [12],
      preferredItemSlots: []
    })
  })

  it('keeps Summoner Rift and Howling Abyss files separate', () => {
    const items = { coreItems: [3071], situationalItems: [3053] }
    const baseMeta = {
      championId: 266,
      championName: '亚托克斯',
      id: 'bruiser',
      name: '战士装',
      scope: 'global' as const,
      coreTitle: '核心装备',
      situationalTitle: '备选装备'
    }

    const ranked = createLocalItemSetPayload(items, {
      ...baseMeta,
      gameMode: 'ranked',
      gameModeName: '召唤师峡谷'
    })
    const aram = createLocalItemSetPayload(items, {
      ...baseMeta,
      gameMode: 'aram',
      gameModeName: '大乱斗'
    })

    expect(ranked).toMatchObject({
      uid: 'akari1-global-266-bruiser-ranked',
      map: 'SR',
      associatedMaps: [11]
    })
    expect(aram).toMatchObject({
      uid: 'akari1-global-266-bruiser-aram',
      map: 'HA',
      associatedMaps: [12]
    })
  })

  it('returns null when no item blocks are available', () => {
    expect(
      createLocalItemSetPayload(
        { coreItems: [], situationalItems: [] },
        {
          championId: 22,
          championName: '艾希',
          id: 'empty',
          name: '空方案',
          coreTitle: '核心装备',
          situationalTitle: '备选装备'
        }
      )
    ).toBeNull()
  })
})
