import type { ChampionLoadoutProfile, GlobalItemPreset } from '@shared/shards/auto-champ-config'

import type { AutoChampionConfigMainContext } from './context'
import type { AutoChampionConfigMain } from './index'
import type { ChampionRunesConfig, SummonerSpellsConfig } from './state'

export class AutoChampConfigIpcHandlers {
  constructor(
    private readonly context: AutoChampionConfigMainContext,
    private readonly autoChampionConfig: AutoChampionConfigMain
  ) {}

  register() {
    const { ipc, namespace } = this.context

    ipc.onCall(
      namespace,
      'updateRunes',
      async (_, championId: number, key: string, runes: ChampionRunesConfig | null) => {
        await this.autoChampionConfig.updateRunes(championId, key, runes)
      }
    )

    ipc.onCall(
      namespace,
      'updateSummonerSpells',
      async (_, championId: number, key: string, spells: SummonerSpellsConfig | null) => {
        await this.autoChampionConfig.updateSummonerSpells(championId, key, spells)
      }
    )

    ipc.onCall(
      namespace,
      'updateLoadoutProfile',
      async (_, championId: number, mode: string, profile: ChampionLoadoutProfile | null) => {
        await this.autoChampionConfig.updateLoadoutProfile(championId, mode, profile)
      }
    )

    ipc.onCall(namespace, 'upsertGlobalItemPreset', async (_, preset: GlobalItemPreset) => {
      await this.autoChampionConfig.upsertGlobalItemPreset(preset)
    })

    ipc.onCall(namespace, 'deleteGlobalItemPreset', async (_, presetId: string) => {
      await this.autoChampionConfig.deleteGlobalItemPreset(presetId)
    })
  }
}
