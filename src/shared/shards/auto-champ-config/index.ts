export interface ChampionRunesConfig {
  primaryStyleId: number
  subStyleId: number
  selectedPerkIds: number[]
}

export interface ChampionItemBuildConfig {
  coreItems: number[]
  situationalItems: number[]
}

export interface ChampionLoadoutPreset {
  id: string
  name: string
  runes: ChampionRunesConfig
  items: ChampionItemBuildConfig
}

export type ChampionLoadoutDefaultSource =
  { type: 'automatic' } | { type: 'recommended' } | { type: 'custom'; presetId: string } | null

export interface ChampionLoadoutProfile {
  defaultRunesSource: ChampionLoadoutDefaultSource
  defaultItemsSource: ChampionLoadoutDefaultSource
  recommendedRunes: ChampionRunesConfig | null
  recommendedItems: ChampionItemBuildConfig
  presets: ChampionLoadoutPreset[]
}

export interface ChampionLoadoutProfiles {
  [championId: number]: ChampionLoadoutProfile | undefined
}

export function createEmptyChampionItemBuildConfig(): ChampionItemBuildConfig {
  return {
    coreItems: [],
    situationalItems: []
  }
}

export function normalizeChampionItemBuild(
  config: ChampionItemBuildConfig
): ChampionItemBuildConfig {
  const coreItems = [...new Set(config.coreItems)]
  const coreItemSet = new Set(coreItems)

  return {
    coreItems,
    situationalItems: [...new Set(config.situationalItems)].filter(
      (itemId) => !coreItemSet.has(itemId)
    )
  }
}

export function createEmptyChampionLoadoutProfile(): ChampionLoadoutProfile {
  return {
    defaultRunesSource: { type: 'automatic' },
    defaultItemsSource: { type: 'automatic' },
    recommendedRunes: null,
    recommendedItems: createEmptyChampionItemBuildConfig(),
    presets: []
  }
}

export function hasChampionItemBuild(config: ChampionItemBuildConfig | null | undefined) {
  return Boolean(config && (config.coreItems.length || config.situationalItems.length))
}

export function resolveDefaultChampionRunes(
  profile: ChampionLoadoutProfile | null | undefined
): ChampionRunesConfig | null {
  if (!profile?.defaultRunesSource) {
    return null
  }

  if (profile.defaultRunesSource.type === 'recommended') {
    return profile.recommendedRunes
  }

  if (profile.defaultRunesSource.type === 'automatic') {
    return null
  }

  const presetId = profile.defaultRunesSource.presetId
  return profile.presets.find((preset) => preset.id === presetId)?.runes ?? null
}

export function resolveDefaultChampionItems(
  profile: ChampionLoadoutProfile | null | undefined
): ChampionItemBuildConfig | null {
  if (!profile?.defaultItemsSource) {
    return null
  }

  const items = (() => {
    if (profile.defaultItemsSource.type === 'recommended') {
      return profile.recommendedItems
    }

    if (profile.defaultItemsSource.type === 'automatic') {
      return undefined
    }

    const presetId = profile.defaultItemsSource.presetId
    return profile.presets.find((preset) => preset.id === presetId)?.items
  })()

  if (!items || !hasChampionItemBuild(items)) {
    return null
  }

  return normalizeChampionItemBuild(items)
}

export function shouldUseAutomaticChampionLoadout(
  profile: ChampionLoadoutProfile | null | undefined,
  target: 'runes' | 'items'
) {
  if (!profile) {
    return true
  }

  const source = target === 'runes' ? profile.defaultRunesSource : profile.defaultItemsSource
  return source?.type === 'automatic'
}

export interface SummonerSpellsConfig {
  spell1Id: number
  spell2Id: number
}
