import { describe, expect, it } from 'vitest'

import { championLoadoutProfilesSchema, globalItemPresetsSchema } from './setting-schemas'

const runes = {
  primaryStyleId: 8000,
  subStyleId: 8100,
  selectedPerkIds: [8005, 9111, 9104]
}

const items = {
  coreItems: [3078, 3053],
  situationalItems: [6333]
}

describe('championLoadoutProfilesSchema', () => {
  it('migrates each legacy combined preset into independent rune and item presets', () => {
    const profiles = championLoadoutProfilesSchema.parse({
      '56:ranked': {
        defaultRunesSource: { type: 'custom', presetId: 'legacy-1' },
        defaultItemsSource: { type: 'custom', presetId: 'legacy-1' },
        defaultSummonerSpells: null,
        recommendedRunes: null,
        recommendedItems: { coreItems: [], situationalItems: [] },
        presets: [{ id: 'legacy-1', name: 'Legacy', runes, items }]
      }
    })

    expect(profiles['56:ranked']).toEqual({
      defaultRunesSource: { type: 'custom', presetId: 'legacy-1' },
      defaultItemsSource: { type: 'custom', presetId: 'legacy-1' },
      defaultSummonerSpells: null,
      recommendedRunes: null,
      recommendedItems: { coreItems: [], situationalItems: [] },
      recommendedItemsSelected: false,
      runePresets: [{ id: 'legacy-1', name: 'Legacy', runes, linkedItemPresetId: 'legacy-1' }],
      itemPresets: [{ id: 'legacy-1', name: 'Legacy', items }]
    })
  })

  it('preserves a legacy checked recommended item row as an independent selection', () => {
    const profiles = championLoadoutProfilesSchema.parse({
      '57:ranked': {
        defaultRunesSource: { type: 'automatic' },
        defaultItemsSource: { type: 'recommended' },
        defaultSummonerSpells: null,
        recommendedRunes: null,
        recommendedItems: items,
        runePresets: [],
        itemPresets: []
      }
    })

    expect(profiles['57:ranked']?.recommendedItemsSelected).toBe(true)
  })

  it('keeps independently saved presets independent', () => {
    const profiles = championLoadoutProfilesSchema.parse({
      '56:aram': {
        defaultRunesSource: { type: 'custom', presetId: 'rune-1' },
        defaultItemsSource: { type: 'custom', presetId: 'item-1' },
        defaultSummonerSpells: null,
        recommendedRunes: null,
        recommendedItems: { coreItems: [], situationalItems: [] },
        runePresets: [{ id: 'rune-1', name: 'Runes', runes }],
        itemPresets: [{ id: 'item-1', name: 'Items', items }]
      }
    })

    expect(profiles['56:aram']?.runePresets.map((preset) => preset.id)).toEqual(['rune-1'])
    expect(profiles['56:aram']?.runePresets[0]?.linkedItemPresetId).toBeNull()
    expect(profiles['56:aram']?.itemPresets.map((preset) => preset.id)).toEqual(['item-1'])
  })

  it('preserves an explicit rune to item preset link', () => {
    const profiles = championLoadoutProfilesSchema.parse({
      '56:ranked': {
        defaultRunesSource: null,
        defaultItemsSource: null,
        defaultSummonerSpells: null,
        recommendedRunes: null,
        recommendedItems: { coreItems: [], situationalItems: [] },
        runePresets: [
          {
            id: 'rune-1',
            name: 'Runes',
            runes,
            linkedItemPresetId: 'item-1'
          }
        ],
        itemPresets: [{ id: 'item-1', name: 'Items', items }]
      }
    })

    expect(profiles['56:ranked']?.runePresets[0]?.linkedItemPresetId).toBe('item-1')
  })

  it('restores the association for older split presets that retained the same id', () => {
    const profiles = championLoadoutProfilesSchema.parse({
      '56:ranked': {
        defaultRunesSource: null,
        defaultItemsSource: null,
        defaultSummonerSpells: null,
        recommendedRunes: null,
        recommendedItems: { coreItems: [], situationalItems: [] },
        runePresets: [{ id: 'combined-1', name: 'Combined', runes }],
        itemPresets: [{ id: 'combined-1', name: 'Combined', items }]
      }
    })

    expect(profiles['56:ranked']?.runePresets[0]?.linkedItemPresetId).toBe('combined-1')
  })

  it('keeps an explicitly cleared association cleared', () => {
    const profiles = championLoadoutProfilesSchema.parse({
      '56:ranked': {
        defaultRunesSource: null,
        defaultItemsSource: null,
        defaultSummonerSpells: null,
        recommendedRunes: null,
        recommendedItems: { coreItems: [], situationalItems: [] },
        runePresets: [{ id: 'combined-1', name: 'Combined', runes, linkedItemPresetId: null }],
        itemPresets: [{ id: 'combined-1', name: 'Combined', items }]
      }
    })

    expect(profiles['56:ranked']?.runePresets[0]?.linkedItemPresetId).toBeNull()
  })
})

describe('globalItemPresetsSchema', () => {
  it('accepts supported modes and supplies the installed champion list for older data', () => {
    expect(
      globalItemPresetsSchema.parse({
        shared: {
          id: 'shared',
          name: 'Shared Items',
          items,
          assignments: [{ championId: 56, mode: 'urf', isDefault: true }]
        }
      })
    ).toEqual({
      shared: {
        id: 'shared',
        name: 'Shared Items',
        items,
        assignments: [{ championId: 56, mode: 'urf', isDefault: true }],
        installedChampionIds: []
      }
    })
  })

  it('rejects unsupported modes', () => {
    expect(() =>
      globalItemPresetsSchema.parse({
        shared: {
          id: 'shared',
          name: 'Shared Items',
          items,
          assignments: [{ championId: 56, mode: 'normal', isDefault: false }],
          installedChampionIds: []
        }
      })
    ).toThrow()
  })
})
