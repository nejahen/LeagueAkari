import { useInstance } from '@renderer-shared/shards'
import { AutoChampConfigRenderer } from '@renderer-shared/shards/auto-champ-config'
import { useAutoChampConfigStore } from '@renderer-shared/shards/auto-champ-config/store'
import {
  type ChampionItemBuildConfig,
  type ChampionItemPreset,
  type ChampionLoadoutDefaultSource,
  type ChampionLoadoutProfile,
  type ChampionRunePreset,
  type ChampionRunesConfig,
  type SummonerSpellsConfig,
  createEmptyChampionItemBuildConfig,
  createEmptyChampionLoadoutProfile,
  getChampionLoadoutProfileKey,
  normalizeChampionItemBuild,
  resolveChampionLoadoutProfile
} from '@shared/shards/auto-champ-config'
import type { ModeType } from '@shared/types/opgg'
import { type MaybeRefOrGetter, computed, toValue } from 'vue'

function cloneRunes(runes: ChampionRunesConfig): ChampionRunesConfig {
  return {
    primaryStyleId: runes.primaryStyleId,
    subStyleId: runes.subStyleId,
    selectedPerkIds: [...runes.selectedPerkIds]
  }
}

function cloneItems(items: ChampionItemBuildConfig): ChampionItemBuildConfig {
  return normalizeChampionItemBuild(items)
}

function cloneSource(source: ChampionLoadoutDefaultSource): ChampionLoadoutDefaultSource {
  return source ? { ...source } : null
}

function cloneRunePreset(preset: ChampionRunePreset): ChampionRunePreset {
  return {
    id: preset.id,
    name: preset.name,
    runes: cloneRunes(preset.runes),
    linkedItemPresetId: preset.linkedItemPresetId ?? null
  }
}

function cloneItemPreset(preset: ChampionItemPreset): ChampionItemPreset {
  return {
    id: preset.id,
    name: preset.name,
    items: cloneItems(preset.items)
  }
}

function cloneProfile(profile: ChampionLoadoutProfile): ChampionLoadoutProfile {
  return {
    defaultRunesSource: cloneSource(profile.defaultRunesSource),
    defaultItemsSource: cloneSource(profile.defaultItemsSource),
    defaultSummonerSpells: profile.defaultSummonerSpells
      ? { ...profile.defaultSummonerSpells }
      : null,
    recommendedRunes: profile.recommendedRunes ? cloneRunes(profile.recommendedRunes) : null,
    recommendedItems: cloneItems(profile.recommendedItems),
    recommendedItemsSelected: profile.recommendedItemsSelected,
    runePresets: profile.runePresets.map(cloneRunePreset),
    itemPresets: profile.itemPresets.map(cloneItemPreset)
  }
}

function sameNumbers(left: number[], right: number[]) {
  return left.length === right.length && left.every((value, index) => value === right[index])
}

function sameRunes(left: ChampionRunesConfig | null, right: ChampionRunesConfig) {
  return Boolean(
    left &&
    left.primaryStyleId === right.primaryStyleId &&
    left.subStyleId === right.subStyleId &&
    sameNumbers(left.selectedPerkIds, right.selectedPerkIds)
  )
}

export function useChampionLoadoutProfile(
  championId: MaybeRefOrGetter<number | null>,
  mode: MaybeRefOrGetter<ModeType>
) {
  const autoChampConfig = useInstance(AutoChampConfigRenderer)
  const store = useAutoChampConfigStore()

  const profile = computed(() => {
    const id = toValue(championId)
    const resolved =
      (id && resolveChampionLoadoutProfile(store.settings.loadoutProfiles, id, toValue(mode))) ||
      createEmptyChampionLoadoutProfile()

    return {
      ...resolved,
      defaultSummonerSpells: resolved.defaultSummonerSpells ?? null
    }
  })

  const commit = async (update: (next: ChampionLoadoutProfile) => void): Promise<boolean> => {
    const id = toValue(championId)
    if (!id) {
      return false
    }

    const previousProfiles = store.settings.loadoutProfiles
    const mode0 = toValue(mode)
    const profileKey = getChampionLoadoutProfileKey(id, mode0)
    const nextProfile = cloneProfile(profile.value)
    update(nextProfile)

    store.settings.loadoutProfiles = {
      ...previousProfiles,
      [profileKey]: nextProfile
    }

    try {
      await autoChampConfig.updateLoadoutProfile(id, mode0, nextProfile)
      return true
    } catch (error) {
      store.settings.loadoutProfiles = previousProfiles
      throw error
    }
  }

  const setRecommendedRunes = (runes: ChampionRunesConfig | null) => {
    return commit((next) => {
      next.recommendedRunes = runes ? cloneRunes(runes) : null

      if (runes) {
        next.defaultRunesSource = { type: 'recommended' }
      } else if (next.defaultRunesSource?.type === 'recommended') {
        next.defaultRunesSource = null
      }
    })
  }

  const setRecommendedItems = (items: ChampionItemBuildConfig | null) => {
    return commit((next) => {
      next.recommendedItems = items ? cloneItems(items) : createEmptyChampionItemBuildConfig()
      next.recommendedItemsSelected = Boolean(items && next.recommendedItems.coreItems.length)

      if (
        next.recommendedItemsSelected &&
        next.defaultItemsSource?.type !== 'custom' &&
        next.defaultItemsSource?.type !== 'global'
      ) {
        next.defaultItemsSource = { type: 'recommended' }
      } else if (next.defaultItemsSource?.type === 'recommended') {
        next.defaultItemsSource = null
      }
    })
  }

  const setDefaultSummonerSpells = (spells: SummonerSpellsConfig | null) => {
    return commit((next) => {
      next.defaultSummonerSpells = spells ? { ...spells } : null
    })
  }

  const isDefaultSummonerSpells = (spells: SummonerSpellsConfig) => {
    return (
      profile.value.defaultSummonerSpells?.spell1Id === spells.spell1Id &&
      profile.value.defaultSummonerSpells?.spell2Id === spells.spell2Id
    )
  }

  const upsertRunePreset = (preset: ChampionRunePreset) => {
    return commit((next) => {
      const index = next.runePresets.findIndex((item) => item.id === preset.id)
      const savedPreset = cloneRunePreset(preset)

      if (index === -1) {
        next.runePresets.push(savedPreset)
      } else {
        next.runePresets[index] = savedPreset
      }
    })
  }

  const upsertItemPreset = (preset: ChampionItemPreset) => {
    return commit((next) => {
      const index = next.itemPresets.findIndex((item) => item.id === preset.id)
      const savedPreset = cloneItemPreset(preset)

      if (index === -1) {
        next.itemPresets.push(savedPreset)
      } else {
        next.itemPresets[index] = savedPreset
      }
    })
  }

  const deleteRunePreset = (presetId: string) => {
    return commit((next) => {
      next.runePresets = next.runePresets.filter((preset) => preset.id !== presetId)

      if (
        next.defaultRunesSource?.type === 'custom' &&
        next.defaultRunesSource.presetId === presetId
      ) {
        next.defaultRunesSource = null
      }
    })
  }

  const deleteItemPreset = (presetId: string) => {
    return commit((next) => {
      next.itemPresets = next.itemPresets.filter((preset) => preset.id !== presetId)
      next.runePresets = next.runePresets.map((preset) =>
        preset.linkedItemPresetId === presetId ? { ...preset, linkedItemPresetId: null } : preset
      )

      if (
        next.defaultItemsSource?.type === 'custom' &&
        next.defaultItemsSource.presetId === presetId
      ) {
        next.defaultItemsSource = null
      }
    })
  }

  const setRunePresetItemLink = (runePresetId: string, itemPresetId: string | null) => {
    return commit((next) => {
      const runePresetIndex = next.runePresets.findIndex((preset) => preset.id === runePresetId)
      if (runePresetIndex < 0) {
        return
      }

      const linkedItemPresetId = next.itemPresets.some((preset) => preset.id === itemPresetId)
        ? itemPresetId
        : null
      next.runePresets[runePresetIndex] = {
        ...next.runePresets[runePresetIndex]!,
        linkedItemPresetId
      }
    })
  }

  const setCustomDefault = (target: 'runes' | 'items', presetId: string, enabled: boolean) => {
    return commit((next) => {
      const key = target === 'runes' ? 'defaultRunesSource' : 'defaultItemsSource'
      const current = next[key]

      if (enabled) {
        next[key] = { type: 'custom', presetId }
      } else if (current?.type === 'custom' && current.presetId === presetId) {
        next[key] = null
      }
    })
  }

  const isRecommendedRunes = (runes: ChampionRunesConfig) => {
    return (
      profile.value.defaultRunesSource?.type === 'recommended' &&
      sameRunes(profile.value.recommendedRunes, runes)
    )
  }

  const isRecommendedCoreItems = (items: number[]) => {
    return (
      profile.value.recommendedItemsSelected &&
      sameNumbers(profile.value.recommendedItems.coreItems, items)
    )
  }

  const isCustomDefault = (target: 'runes' | 'items', presetId: string) => {
    const source =
      target === 'runes' ? profile.value.defaultRunesSource : profile.value.defaultItemsSource
    return source?.type === 'custom' && source.presetId === presetId
  }

  return {
    profile,
    setRecommendedRunes,
    setRecommendedItems,
    setDefaultSummonerSpells,
    upsertRunePreset,
    upsertItemPreset,
    deleteRunePreset,
    deleteItemPreset,
    setRunePresetItemLink,
    setCustomDefault,
    isRecommendedRunes,
    isRecommendedCoreItems,
    isDefaultSummonerSpells,
    isCustomDefault
  }
}
