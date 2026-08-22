export interface ChampionRunesConfig {
  primaryStyleId: number
  subStyleId: number
  selectedPerkIds: number[]
}

export interface ChampionItemBuildConfig {
  coreItems: number[]
  situationalItems: number[]
}

export interface ChampionRunePreset {
  id: string
  name: string
  runes: ChampionRunesConfig
  /** Explicit user-defined association. OP.GG recommendation rows do not provide this relation. */
  linkedItemPresetId?: string | null
}

export interface ChampionItemPreset {
  id: string
  name: string
  items: ChampionItemBuildConfig
}

export const GLOBAL_ITEM_PRESET_MODES = ['ranked', 'aram', 'urf'] as const

export type GlobalItemPresetMode = (typeof GLOBAL_ITEM_PRESET_MODES)[number]

export interface GlobalItemPresetAssignment {
  championId: number
  mode: GlobalItemPresetMode
  isDefault: boolean
}

export interface GlobalItemPreset {
  id: string
  name: string
  items: ChampionItemBuildConfig
  assignments: GlobalItemPresetAssignment[]
  installedChampionIds: number[]
}

export interface GlobalItemPresets {
  [presetId: string]: GlobalItemPreset | undefined
}

/** Legacy combined preset kept for migrating settings saved by earlier builds. */
export interface ChampionLoadoutPreset extends ChampionRunePreset, ChampionItemPreset {}

export type ChampionLoadoutDefaultSource =
  | { type: 'automatic' }
  | { type: 'recommended' }
  | { type: 'custom'; presetId: string }
  | { type: 'global'; presetId: string }
  | null

export interface ChampionLoadoutProfile {
  defaultRunesSource: ChampionLoadoutDefaultSource
  defaultItemsSource: ChampionLoadoutDefaultSource
  defaultSummonerSpells: SummonerSpellsConfig | null
  recommendedRunes: ChampionRunesConfig | null
  recommendedItems: ChampionItemBuildConfig
  recommendedItemsSelected: boolean
  runePresets: ChampionRunePreset[]
  itemPresets: ChampionItemPreset[]
}

export type LegacyChampionLoadoutProfile = Omit<
  ChampionLoadoutProfile,
  'runePresets' | 'itemPresets' | 'recommendedItemsSelected'
> & {
  recommendedItemsSelected?: boolean
  runePresets?: ChampionRunePreset[]
  itemPresets?: ChampionItemPreset[]
  presets?: ChampionLoadoutPreset[]
}

export interface ChampionLoadoutProfiles {
  [profileKey: string]: ChampionLoadoutProfile | undefined
}

export function getChampionLoadoutProfileKey(championId: number, mode: string) {
  return `${championId}:${mode}`
}

export function resolveChampionLoadoutProfile(
  profiles: ChampionLoadoutProfiles,
  championId: number,
  mode: string
) {
  const profile =
    profiles[getChampionLoadoutProfileKey(championId, mode)] ?? profiles[String(championId)]

  return profile ? normalizeChampionLoadoutProfile(profile) : undefined
}

export function normalizeChampionLoadoutProfile(
  profile: ChampionLoadoutProfile | LegacyChampionLoadoutProfile
): ChampionLoadoutProfile {
  const legacyPresets = 'presets' in profile ? (profile.presets ?? []) : []
  const itemPresets =
    profile.itemPresets ??
    legacyPresets.map((preset) => ({
      id: preset.id,
      name: preset.name,
      items: preset.items
    }))
  const itemPresetIds = new Set(itemPresets.map((preset) => preset.id))
  const originalRunePresets = profile.runePresets
  const runePresets = (
    originalRunePresets ??
    legacyPresets.map((preset) => ({
      id: preset.id,
      name: preset.name,
      runes: preset.runes,
      linkedItemPresetId: preset.id
    }))
  ).map((preset) =>
    preset.linkedItemPresetId === undefined && itemPresetIds.has(preset.id)
      ? { ...preset, linkedItemPresetId: preset.id }
      : preset
  )

  if (
    Array.isArray(profile.runePresets) &&
    Array.isArray(profile.itemPresets) &&
    typeof profile.recommendedItemsSelected === 'boolean' &&
    runePresets.every((preset, index) => preset === originalRunePresets?.[index])
  ) {
    return profile as ChampionLoadoutProfile
  }

  return {
    defaultRunesSource: profile.defaultRunesSource,
    defaultItemsSource: profile.defaultItemsSource,
    defaultSummonerSpells: profile.defaultSummonerSpells ?? null,
    recommendedRunes: profile.recommendedRunes,
    recommendedItems: profile.recommendedItems,
    recommendedItemsSelected:
      profile.recommendedItemsSelected ?? profile.defaultItemsSource?.type === 'recommended',
    runePresets,
    itemPresets
  }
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

export function normalizeGlobalItemPreset(preset: GlobalItemPreset): GlobalItemPreset {
  const assignments = new Map<string, GlobalItemPresetAssignment>()

  for (const assignment of preset.assignments) {
    if (
      Number.isInteger(assignment.championId) &&
      assignment.championId > 0 &&
      GLOBAL_ITEM_PRESET_MODES.includes(assignment.mode)
    ) {
      assignments.set(`${assignment.championId}:${assignment.mode}`, { ...assignment })
    }
  }

  return {
    id: preset.id,
    name: preset.name.trim(),
    items: normalizeChampionItemBuild(preset.items),
    assignments: [...assignments.values()],
    installedChampionIds: [
      ...new Set(
        preset.installedChampionIds.filter(
          (championId) => Number.isInteger(championId) && championId > 0
        )
      )
    ]
  }
}

export function createRecommendedChampionItemBuild(
  coreItems: number[],
  situationalItemGroups: number[][]
) {
  return normalizeChampionItemBuild({
    coreItems,
    situationalItems: situationalItemGroups.flat()
  })
}

export function createEmptyChampionLoadoutProfile(): ChampionLoadoutProfile {
  return {
    defaultRunesSource: { type: 'automatic' },
    defaultItemsSource: { type: 'automatic' },
    defaultSummonerSpells: null,
    recommendedRunes: null,
    recommendedItems: createEmptyChampionItemBuildConfig(),
    recommendedItemsSelected: false,
    runePresets: [],
    itemPresets: []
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

  const normalizedProfile = normalizeChampionLoadoutProfile(profile)
  const presetId = profile.defaultRunesSource.presetId
  return normalizedProfile.runePresets.find((preset) => preset.id === presetId)?.runes ?? null
}

export function resolveDefaultSummonerSpells(
  profile: ChampionLoadoutProfile | null | undefined
): SummonerSpellsConfig | null {
  return profile?.defaultSummonerSpells ?? null
}

export function resolveDefaultChampionItems(
  profile: ChampionLoadoutProfile | null | undefined,
  globalItemPresets: GlobalItemPresets = {}
): ChampionItemBuildConfig | null {
  return resolveDefaultChampionItemsSelection(profile, globalItemPresets)?.items ?? null
}

export interface ResolvedChampionItemsSelection {
  items: ChampionItemBuildConfig
  source: Exclude<ChampionLoadoutDefaultSource, { type: 'automatic' } | null>
}

export function resolveDefaultChampionItemsSelection(
  profile: ChampionLoadoutProfile | null | undefined,
  globalItemPresets: GlobalItemPresets = {}
): ResolvedChampionItemsSelection | null {
  if (!profile) {
    return null
  }

  const normalizedProfile = normalizeChampionLoadoutProfile(profile)
  const source = normalizedProfile.defaultItemsSource

  if (source?.type === 'custom' || source?.type === 'global') {
    const customItems =
      source.type === 'global'
        ? globalItemPresets[source.presetId]?.items
        : normalizedProfile.itemPresets.find((preset) => preset.id === source.presetId)?.items

    if (customItems && hasChampionItemBuild(customItems)) {
      return {
        items: normalizeChampionItemBuild(customItems),
        source
      }
    }
  }

  if (
    (normalizedProfile.recommendedItemsSelected || source?.type === 'recommended') &&
    hasChampionItemBuild(normalizedProfile.recommendedItems)
  ) {
    return {
      items: normalizeChampionItemBuild(normalizedProfile.recommendedItems),
      source: { type: 'recommended' }
    }
  }

  return null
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
