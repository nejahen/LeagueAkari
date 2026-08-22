import { resolveDefaultChampionItems } from '@shared/shards/auto-champ-config'
import { describe, expect, it } from 'vitest'

import { AutoChampConfigSettings } from './state'

const createPreset = (id: string, itemId: number) => ({
  id,
  name: id,
  items: { coreItems: [itemId], situationalItems: [] },
  assignments: [{ championId: 266, mode: 'aram' as const, isDefault: true }],
  installedChampionIds: []
})

describe('AutoChampConfigSettings global item presets', () => {
  it('keeps only one default for a champion and mode', () => {
    const settings = new AutoChampConfigSettings()

    settings.upsertGlobalItemPreset(createPreset('first', 3071))
    settings.upsertGlobalItemPreset(createPreset('second', 3053))

    expect(settings.globalItemPresets.first?.assignments[0]?.isDefault).toBe(false)
    expect(settings.globalItemPresets.second?.assignments[0]?.isDefault).toBe(true)
    expect(settings.loadoutProfiles['266:aram']?.defaultItemsSource).toEqual({
      type: 'global',
      presetId: 'second'
    })
    expect(
      resolveDefaultChampionItems(settings.loadoutProfiles['266:aram'], settings.globalItemPresets)
    ).toEqual({ coreItems: [3053], situationalItems: [] })
  })

  it('updates every assignment through the shared preset and clears stale defaults on deletion', () => {
    const settings = new AutoChampConfigSettings()
    const preset = createPreset('shared', 3071)
    settings.upsertGlobalItemPreset(preset)

    settings.upsertGlobalItemPreset({
      ...preset,
      items: { coreItems: [3071, 3053], situationalItems: [6333] },
      assignments: [...preset.assignments, { championId: 86, mode: 'ranked', isDefault: true }]
    })

    expect(
      resolveDefaultChampionItems(settings.loadoutProfiles['266:aram'], settings.globalItemPresets)
    ).toEqual({ coreItems: [3071, 3053], situationalItems: [6333] })
    expect(settings.loadoutProfiles['86:ranked']?.defaultItemsSource).toEqual({
      type: 'global',
      presetId: 'shared'
    })

    settings.deleteGlobalItemPreset('shared')

    expect(settings.globalItemPresets.shared).toBeUndefined()
    expect(settings.loadoutProfiles['266:aram']?.defaultItemsSource).toEqual({
      type: 'automatic'
    })
    expect(settings.loadoutProfiles['86:ranked']?.defaultItemsSource).toEqual({
      type: 'automatic'
    })
  })

  it('clears a global default marker when a champion editor selects a local default', () => {
    const settings = new AutoChampConfigSettings()
    settings.upsertGlobalItemPreset(createPreset('shared', 3071))
    const profile = settings.loadoutProfiles['266:aram']!

    settings.updateLoadoutProfile(266, 'aram', {
      ...profile,
      defaultItemsSource: { type: 'custom', presetId: 'local' },
      itemPresets: [
        { id: 'local', name: 'Local', items: { coreItems: [3053], situationalItems: [] } }
      ]
    })

    expect(settings.globalItemPresets.shared?.assignments[0]?.isDefault).toBe(false)
    expect(settings.loadoutProfiles['266:aram']?.defaultItemsSource).toEqual({
      type: 'custom',
      presetId: 'local'
    })
  })
})
