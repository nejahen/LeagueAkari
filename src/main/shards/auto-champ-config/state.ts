import {
  type ChampionLoadoutProfile,
  type ChampionLoadoutProfiles,
  GLOBAL_ITEM_PRESET_MODES,
  type GlobalItemPreset,
  type GlobalItemPresets,
  createEmptyChampionLoadoutProfile,
  getChampionLoadoutProfileKey,
  normalizeChampionLoadoutProfile,
  normalizeGlobalItemPreset
} from '@shared/shards/auto-champ-config'
import { makeAutoObservable, observableRef } from 'mobx'

export interface ChampionRunesConfig {
  primaryStyleId: number
  subStyleId: number
  selectedPerkIds: number[]
}

export interface SummonerSpellsConfig {
  spell1Id: number
  spell2Id: number
}

interface ChampionRunesV2Preset {
  [key: number]: Record<string, ChampionRunesConfig | null>
}

interface SummonerSpellsPreset {
  // 英雄 - 唯一 ID
  [key: number]: Record<string, SummonerSpellsConfig | null>
}

export class AutoChampConfigSettings {
  enabled = false

  /**
   * 对应 LCU 数据 schemaVersion: 2
   */
  runesV2: ChampionRunesV2Preset = {}

  summonerSpells: SummonerSpellsPreset = {}

  loadoutProfiles: ChampionLoadoutProfiles = {}

  globalItemPresets: GlobalItemPresets = {}

  setEnabled(enabled: boolean) {
    this.enabled = enabled
  }

  replaceRunes(championPresets: ChampionRunesV2Preset) {
    this.runesV2 = championPresets
  }

  updateRunes(championId: number, key: string, runeConfig: ChampionRunesConfig | null) {
    const newObj = { ...this.runesV2[championId], [key]: runeConfig }
    this.runesV2 = { ...this.runesV2, [championId]: newObj }
  }

  replaceSummonerSpells(SummonerSpellsPresets: SummonerSpellsPreset) {
    this.summonerSpells = SummonerSpellsPresets
  }

  updateSummonerSpells(championId: number, key: string, spellConfig: SummonerSpellsConfig | null) {
    const newObj = { ...this.summonerSpells[championId], [key]: spellConfig }
    this.summonerSpells = { ...this.summonerSpells, [championId]: newObj }
  }

  updateLoadoutProfile(championId: number, mode: string, profile: ChampionLoadoutProfile | null) {
    const nextProfiles = { ...this.loadoutProfiles }
    const profileKey = getChampionLoadoutProfileKey(championId, mode)

    if (profile) {
      nextProfiles[profileKey] = profile
    } else {
      delete nextProfiles[profileKey]
    }

    this.loadoutProfiles = nextProfiles

    const globalMode = GLOBAL_ITEM_PRESET_MODES.includes(
      mode as GlobalItemPreset['assignments'][number]['mode']
    )
      ? (mode as GlobalItemPreset['assignments'][number]['mode'])
      : null
    const selectedGlobalPresetId =
      globalMode && profile?.defaultItemsSource?.type === 'global'
        ? profile.defaultItemsSource.presetId
        : null
    this.globalItemPresets = Object.fromEntries(
      Object.entries(this.globalItemPresets).map(([presetId, preset]) => {
        if (!preset) {
          return [presetId, preset]
        }

        const assignmentIndex = preset.assignments.findIndex(
          (assignment) => assignment.championId === championId && assignment.mode === mode
        )
        if (assignmentIndex < 0) {
          if (selectedGlobalPresetId === presetId) {
            return [
              presetId,
              {
                ...preset,
                assignments: [
                  ...preset.assignments,
                  { championId, mode: globalMode!, isDefault: true }
                ]
              }
            ]
          }
          return [presetId, preset]
        }

        const shouldBeDefault = selectedGlobalPresetId === presetId
        if (preset.assignments[assignmentIndex]?.isDefault === shouldBeDefault) {
          return [presetId, preset]
        }

        return [
          presetId,
          {
            ...preset,
            assignments: preset.assignments.map((assignment, index) =>
              index === assignmentIndex ? { ...assignment, isDefault: shouldBeDefault } : assignment
            )
          }
        ]
      })
    )
  }

  upsertGlobalItemPreset(preset: GlobalItemPreset) {
    const normalizedPreset = normalizeGlobalItemPreset(preset)
    const previousPreset = this.globalItemPresets[normalizedPreset.id]
    const nextPresets: GlobalItemPresets = {
      ...this.globalItemPresets,
      [normalizedPreset.id]: normalizedPreset
    }
    const nextProfiles = { ...this.loadoutProfiles }
    const defaultTargets = new Set(
      normalizedPreset.assignments
        .filter((assignment) => assignment.isDefault)
        .map((assignment) => getChampionLoadoutProfileKey(assignment.championId, assignment.mode))
    )

    for (const [presetId, candidate] of Object.entries(nextPresets)) {
      if (!candidate || presetId === normalizedPreset.id) {
        continue
      }

      let changed = false
      const assignments = candidate.assignments.map((assignment) => {
        const target = getChampionLoadoutProfileKey(assignment.championId, assignment.mode)
        if (assignment.isDefault && defaultTargets.has(target)) {
          changed = true
          return { ...assignment, isDefault: false }
        }
        return assignment
      })

      if (changed) {
        nextPresets[presetId] = { ...candidate, assignments }
      }
    }

    const touchedTargets = new Set(
      [...(previousPreset?.assignments ?? []), ...normalizedPreset.assignments].map((assignment) =>
        getChampionLoadoutProfileKey(assignment.championId, assignment.mode)
      )
    )

    for (const target of touchedTargets) {
      const [championIdText] = target.split(':')
      const championId = Number(championIdText)
      const assignment = normalizedPreset.assignments.find(
        (candidate) =>
          candidate.championId === championId &&
          getChampionLoadoutProfileKey(candidate.championId, candidate.mode) === target
      )
      const existing =
        nextProfiles[target] ??
        nextProfiles[String(championId)] ??
        createEmptyChampionLoadoutProfile()
      const profile = normalizeChampionLoadoutProfile(existing)

      if (assignment?.isDefault) {
        nextProfiles[target] = {
          ...profile,
          defaultItemsSource: { type: 'global', presetId: normalizedPreset.id }
        }
      } else if (
        profile.defaultItemsSource?.type === 'global' &&
        profile.defaultItemsSource.presetId === normalizedPreset.id
      ) {
        nextProfiles[target] = {
          ...profile,
          defaultItemsSource: { type: 'automatic' }
        }
      }
    }

    this.globalItemPresets = nextPresets
    this.loadoutProfiles = nextProfiles
  }

  deleteGlobalItemPreset(presetId: string) {
    const nextPresets = { ...this.globalItemPresets }
    delete nextPresets[presetId]

    const nextProfiles = Object.fromEntries(
      Object.entries(this.loadoutProfiles).map(([key, profile]) => {
        if (
          profile?.defaultItemsSource?.type === 'global' &&
          profile.defaultItemsSource.presetId === presetId
        ) {
          return [key, { ...profile, defaultItemsSource: { type: 'automatic' as const } }]
        }
        return [key, profile]
      })
    )

    this.globalItemPresets = nextPresets
    this.loadoutProfiles = nextProfiles
  }

  constructor() {
    makeAutoObservable(this, {
      runesV2: observableRef,
      summonerSpells: observableRef,
      loadoutProfiles: observableRef,
      globalItemPresets: observableRef
    })
  }
}
