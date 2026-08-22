import { describe, expect, it } from 'vitest'

import {
  type ChampionLoadoutProfile,
  type ChampionLoadoutProfiles,
  createEmptyChampionLoadoutProfile,
  createRecommendedChampionItemBuild,
  getChampionLoadoutProfileKey,
  normalizeChampionItemBuild,
  normalizeChampionLoadoutProfile,
  normalizeGlobalItemPreset,
  resolveChampionLoadoutProfile,
  resolveDefaultChampionItems,
  resolveDefaultChampionRunes,
  resolveDefaultSummonerSpells,
  shouldUseAutomaticChampionLoadout
} from '.'

const customProfile: ChampionLoadoutProfile = {
  defaultRunesSource: { type: 'custom', presetId: 'rune-1' },
  defaultItemsSource: { type: 'custom', presetId: 'item-1' },
  defaultSummonerSpells: { spell1Id: 4, spell2Id: 12 },
  recommendedRunes: {
    primaryStyleId: 8000,
    subStyleId: 8100,
    selectedPerkIds: [8005, 9111]
  },
  recommendedItems: {
    coreItems: [3078],
    situationalItems: [3053]
  },
  recommendedItemsSelected: false,
  runePresets: [
    {
      id: 'rune-1',
      name: 'Custom Runes',
      runes: {
        primaryStyleId: 8200,
        subStyleId: 8300,
        selectedPerkIds: [8214, 8236]
      }
    }
  ],
  itemPresets: [
    {
      id: 'item-1',
      name: 'Custom Items',
      items: {
        coreItems: [6655, 3089],
        situationalItems: [3135, 3157]
      }
    }
  ]
}

describe('champion loadout defaults', () => {
  it('keeps the existing OP.GG automatic behavior before a default is configured', () => {
    const profile = createEmptyChampionLoadoutProfile()

    expect(profile.defaultRunesSource).toEqual({ type: 'automatic' })
    expect(profile.defaultItemsSource).toEqual({ type: 'automatic' })
    expect(profile.recommendedItemsSelected).toBe(false)
    expect(shouldUseAutomaticChampionLoadout(undefined, 'runes')).toBe(true)
    expect(shouldUseAutomaticChampionLoadout(profile, 'items')).toBe(true)
  })

  it('resolves rune and item defaults from the selected custom preset', () => {
    expect(resolveDefaultChampionRunes(customProfile)).toEqual(customProfile.runePresets[0]?.runes)
    expect(resolveDefaultChampionItems(customProfile)).toEqual(customProfile.itemPresets[0]?.items)
  })

  it('prefers a checked custom item preset and falls back to the checked recommended row', () => {
    const bothSelected: ChampionLoadoutProfile = {
      ...customProfile,
      recommendedItemsSelected: true
    }
    const missingCustom: ChampionLoadoutProfile = {
      ...bothSelected,
      defaultItemsSource: { type: 'custom', presetId: 'missing' }
    }

    expect(resolveDefaultChampionItems(bothSelected)).toEqual(customProfile.itemPresets[0]?.items)
    expect(resolveDefaultChampionItems(missingCustom)).toEqual(customProfile.recommendedItems)
  })

  it('splits legacy combined presets while preserving ids and default references', () => {
    const profile = normalizeChampionLoadoutProfile({
      ...customProfile,
      defaultRunesSource: { type: 'custom', presetId: 'legacy-1' },
      defaultItemsSource: { type: 'custom', presetId: 'legacy-1' },
      runePresets: undefined,
      itemPresets: undefined,
      presets: [
        {
          id: 'legacy-1',
          name: 'Legacy',
          runes: customProfile.runePresets[0]!.runes,
          items: customProfile.itemPresets[0]!.items
        }
      ]
    })

    expect(profile.runePresets).toEqual([
      {
        id: 'legacy-1',
        name: 'Legacy',
        runes: customProfile.runePresets[0]!.runes,
        linkedItemPresetId: 'legacy-1'
      }
    ])
    expect(profile.itemPresets).toEqual([
      { id: 'legacy-1', name: 'Legacy', items: customProfile.itemPresets[0]!.items }
    ])
    expect(resolveDefaultChampionRunes(profile)).toEqual(customProfile.runePresets[0]!.runes)
    expect(resolveDefaultChampionItems(profile)).toEqual(customProfile.itemPresets[0]!.items)
  })

  it('links older split rune and item presets when they retained the same id', () => {
    const profile = normalizeChampionLoadoutProfile({
      ...customProfile,
      runePresets: [
        {
          id: 'combined-1',
          name: 'Combined',
          runes: customProfile.runePresets[0]!.runes
        }
      ],
      itemPresets: [
        {
          id: 'combined-1',
          name: 'Combined',
          items: customProfile.itemPresets[0]!.items
        }
      ]
    })

    expect(profile.runePresets[0]?.linkedItemPresetId).toBe('combined-1')
  })

  it('resolves summoner spell defaults independently for each loadout profile', () => {
    expect(resolveDefaultSummonerSpells(customProfile)).toEqual({ spell1Id: 4, spell2Id: 12 })
    expect(resolveDefaultSummonerSpells(createEmptyChampionLoadoutProfile())).toBeNull()
  })

  it('resolves recommended rune and item snapshots independently', () => {
    const profile: ChampionLoadoutProfile = {
      ...customProfile,
      defaultRunesSource: { type: 'recommended' },
      defaultItemsSource: { type: 'recommended' }
    }

    expect(resolveDefaultChampionRunes(profile)).toEqual(profile.recommendedRunes)
    expect(resolveDefaultChampionItems(profile)).toEqual(profile.recommendedItems)
  })

  it('does not silently fall back after a default is explicitly cleared or becomes stale', () => {
    const cleared: ChampionLoadoutProfile = {
      ...customProfile,
      defaultRunesSource: null,
      defaultItemsSource: null
    }
    const stale: ChampionLoadoutProfile = {
      ...customProfile,
      defaultRunesSource: { type: 'custom', presetId: 'missing' },
      defaultItemsSource: { type: 'custom', presetId: 'missing' }
    }

    expect(resolveDefaultChampionRunes(cleared)).toBeNull()
    expect(resolveDefaultChampionItems(cleared)).toBeNull()
    expect(shouldUseAutomaticChampionLoadout(cleared, 'runes')).toBe(false)
    expect(resolveDefaultChampionRunes(stale)).toBeNull()
    expect(resolveDefaultChampionItems(stale)).toBeNull()
  })

  it('ignores an empty recommended item snapshot', () => {
    const profile: ChampionLoadoutProfile = {
      ...customProfile,
      defaultItemsSource: { type: 'recommended' },
      recommendedItems: { coreItems: [], situationalItems: [] }
    }

    expect(resolveDefaultChampionItems(profile)).toBeNull()
  })

  it('deduplicates item groups and keeps core items out of the situational group', () => {
    expect(
      normalizeChampionItemBuild({
        coreItems: [6676, 3748, 6676],
        situationalItems: [6676, 3036, 3036, 3748, 3053]
      })
    ).toEqual({
      coreItems: [6676, 3748],
      situationalItems: [3036, 3053]
    })
  })

  it('resolves a default item build from the shared global library', () => {
    const profile: ChampionLoadoutProfile = {
      ...customProfile,
      defaultItemsSource: { type: 'global', presetId: 'shared-bruiser' }
    }
    const items = { coreItems: [3071, 3053], situationalItems: [6333] }

    expect(
      resolveDefaultChampionItems(profile, {
        'shared-bruiser': {
          id: 'shared-bruiser',
          name: 'Bruiser',
          items,
          assignments: [],
          installedChampionIds: []
        }
      })
    ).toEqual(items)
  })

  it('normalizes global assignments and installed champion ids', () => {
    expect(
      normalizeGlobalItemPreset({
        id: 'global-1',
        name: '  Shared  ',
        items: { coreItems: [3071, 3071], situationalItems: [3071, 6333] },
        assignments: [
          { championId: 266, mode: 'aram', isDefault: false },
          { championId: 266, mode: 'aram', isDefault: true }
        ],
        installedChampionIds: [266, 266, 0]
      })
    ).toEqual({
      id: 'global-1',
      name: 'Shared',
      items: { coreItems: [3071], situationalItems: [6333] },
      assignments: [{ championId: 266, mode: 'aram', isDefault: true }],
      installedChampionIds: [266]
    })
  })

  it('builds a recommended item profile from the selected core row and all alternative rows', () => {
    expect(
      createRecommendedChampionItemBuild(
        [6655, 3089],
        [
          [6655, 3135],
          [3157, 3135]
        ]
      )
    ).toEqual({
      coreItems: [6655, 3089],
      situationalItems: [3135, 3157]
    })
  })
})

describe('champion loadout profile modes', () => {
  it('keeps separate profiles for each champion and game mode', () => {
    const rankedProfile = customProfile
    const aramProfile = createEmptyChampionLoadoutProfile()
    const profiles: ChampionLoadoutProfiles = {
      [getChampionLoadoutProfileKey(266, 'ranked')]: rankedProfile,
      [getChampionLoadoutProfileKey(266, 'aram')]: aramProfile
    }

    expect(resolveChampionLoadoutProfile(profiles, 266, 'ranked')).toBe(rankedProfile)
    expect(resolveChampionLoadoutProfile(profiles, 266, 'aram')).toBe(aramProfile)
  })

  it('uses an existing champion-only profile until a mode-specific profile is saved', () => {
    const profiles: ChampionLoadoutProfiles = { 266: customProfile }

    expect(resolveChampionLoadoutProfile(profiles, 266, 'aram')).toBe(customProfile)
  })
})
