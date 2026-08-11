import { describe, expect, it } from 'vitest'

import {
  type ChampionLoadoutProfile,
  createEmptyChampionLoadoutProfile,
  normalizeChampionItemBuild,
  resolveDefaultChampionItems,
  resolveDefaultChampionRunes,
  shouldUseAutomaticChampionLoadout
} from '.'

const customProfile: ChampionLoadoutProfile = {
  defaultRunesSource: { type: 'custom', presetId: 'preset-1' },
  defaultItemsSource: { type: 'custom', presetId: 'preset-1' },
  recommendedRunes: {
    primaryStyleId: 8000,
    subStyleId: 8100,
    selectedPerkIds: [8005, 9111]
  },
  recommendedItems: {
    coreItems: [3078],
    situationalItems: [3053]
  },
  presets: [
    {
      id: 'preset-1',
      name: 'Custom 1',
      runes: {
        primaryStyleId: 8200,
        subStyleId: 8300,
        selectedPerkIds: [8214, 8236]
      },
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
    expect(shouldUseAutomaticChampionLoadout(undefined, 'runes')).toBe(true)
    expect(shouldUseAutomaticChampionLoadout(profile, 'items')).toBe(true)
  })

  it('resolves rune and item defaults from the selected custom preset', () => {
    expect(resolveDefaultChampionRunes(customProfile)).toEqual(customProfile.presets[0]?.runes)
    expect(resolveDefaultChampionItems(customProfile)).toEqual(customProfile.presets[0]?.items)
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
})
