import { useInstance } from '@renderer-shared/shards'
import { AutoChampConfigRenderer } from '@renderer-shared/shards/auto-champ-config'
import { useAutoChampConfigStore } from '@renderer-shared/shards/auto-champ-config/store'
import {
  type ChampionItemBuildConfig,
  type ChampionLoadoutDefaultSource,
  type ChampionLoadoutPreset,
  type ChampionLoadoutProfile,
  type ChampionRunesConfig,
  createEmptyChampionLoadoutProfile,
  normalizeChampionItemBuild
} from '@shared/shards/auto-champ-config'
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

function clonePreset(preset: ChampionLoadoutPreset): ChampionLoadoutPreset {
  return {
    id: preset.id,
    name: preset.name,
    runes: cloneRunes(preset.runes),
    items: cloneItems(preset.items)
  }
}

function cloneProfile(profile: ChampionLoadoutProfile): ChampionLoadoutProfile {
  return {
    defaultRunesSource: cloneSource(profile.defaultRunesSource),
    defaultItemsSource: cloneSource(profile.defaultItemsSource),
    recommendedRunes: profile.recommendedRunes ? cloneRunes(profile.recommendedRunes) : null,
    recommendedItems: cloneItems(profile.recommendedItems),
    presets: profile.presets.map(clonePreset)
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

export function useChampionLoadoutProfile(championId: MaybeRefOrGetter<number | null>) {
  const autoChampConfig = useInstance(AutoChampConfigRenderer)
  const store = useAutoChampConfigStore()

  const profile = computed(() => {
    const id = toValue(championId)
    return (id && store.settings.loadoutProfiles[id]) || createEmptyChampionLoadoutProfile()
  })

  const commit = async (update: (next: ChampionLoadoutProfile) => void) => {
    const id = toValue(championId)
    if (!id) {
      return
    }

    const previousProfiles = store.settings.loadoutProfiles
    const nextProfile = cloneProfile(profile.value)
    update(nextProfile)

    store.settings.loadoutProfiles = {
      ...previousProfiles,
      [id]: nextProfile
    }

    try {
      await autoChampConfig.updateLoadoutProfile(id, nextProfile)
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

  const setRecommendedCoreItems = (items: number[] | null) => {
    return commit((next) => {
      next.recommendedItems.coreItems = items ? [...items] : []
      const coreItemSet = new Set(next.recommendedItems.coreItems)
      next.recommendedItems.situationalItems = next.recommendedItems.situationalItems.filter(
        (itemId) => !coreItemSet.has(itemId)
      )

      if (items?.length) {
        next.defaultItemsSource = { type: 'recommended' }
      } else if (
        next.recommendedItems.situationalItems.length === 0 &&
        next.defaultItemsSource?.type === 'recommended'
      ) {
        next.defaultItemsSource = null
      }
    })
  }

  const toggleRecommendedSituationalItems = (items: number[]) => {
    return commit((next) => {
      const coreItems = new Set(next.recommendedItems.coreItems)
      const eligibleItems = items.filter((itemId) => !coreItems.has(itemId))
      const current = new Set(next.recommendedItems.situationalItems)
      const isSelected =
        eligibleItems.length > 0 && eligibleItems.every((item) => current.has(item))

      eligibleItems.forEach((item) => {
        if (isSelected) {
          current.delete(item)
        } else {
          current.add(item)
        }
      })

      next.recommendedItems.situationalItems = [...current]

      if (current.size) {
        next.defaultItemsSource = { type: 'recommended' }
      } else if (
        next.recommendedItems.coreItems.length === 0 &&
        next.defaultItemsSource?.type === 'recommended'
      ) {
        next.defaultItemsSource = null
      }
    })
  }

  const upsertPreset = (preset: ChampionLoadoutPreset) => {
    return commit((next) => {
      const index = next.presets.findIndex((item) => item.id === preset.id)
      const savedPreset = clonePreset(preset)

      if (index === -1) {
        next.presets.push(savedPreset)
      } else {
        next.presets[index] = savedPreset
      }
    })
  }

  const deletePreset = (presetId: string) => {
    return commit((next) => {
      next.presets = next.presets.filter((preset) => preset.id !== presetId)

      if (
        next.defaultRunesSource?.type === 'custom' &&
        next.defaultRunesSource.presetId === presetId
      ) {
        next.defaultRunesSource = null
      }

      if (
        next.defaultItemsSource?.type === 'custom' &&
        next.defaultItemsSource.presetId === presetId
      ) {
        next.defaultItemsSource = null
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
      profile.value.defaultItemsSource?.type === 'recommended' &&
      sameNumbers(profile.value.recommendedItems.coreItems, items)
    )
  }

  const isRecommendedSituationalItems = (items: number[]) => {
    const coreItems = new Set(profile.value.recommendedItems.coreItems)
    const eligibleItems = items.filter((itemId) => !coreItems.has(itemId))
    const selectedItems = new Set(profile.value.recommendedItems.situationalItems)
    return (
      profile.value.defaultItemsSource?.type === 'recommended' &&
      eligibleItems.length > 0 &&
      eligibleItems.every((item) => selectedItems.has(item))
    )
  }

  const canSelectRecommendedSituationalItems = (items: number[]) => {
    const coreItems = new Set(profile.value.recommendedItems.coreItems)
    return items.some((itemId) => !coreItems.has(itemId))
  }

  const isCustomDefault = (target: 'runes' | 'items', presetId: string) => {
    const source =
      target === 'runes' ? profile.value.defaultRunesSource : profile.value.defaultItemsSource
    return source?.type === 'custom' && source.presetId === presetId
  }

  return {
    profile,
    setRecommendedRunes,
    setRecommendedCoreItems,
    toggleRecommendedSituationalItems,
    upsertPreset,
    deletePreset,
    setCustomDefault,
    isRecommendedRunes,
    isRecommendedCoreItems,
    isRecommendedSituationalItems,
    canSelectRecommendedSituationalItems,
    isCustomDefault
  }
}
