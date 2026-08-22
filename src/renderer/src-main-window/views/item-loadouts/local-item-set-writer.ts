import { useInstance } from '@renderer-shared/shards'
import { LeagueClientRenderer } from '@renderer-shared/shards/league-client'
import { useLeagueClientStore } from '@renderer-shared/shards/league-client/store'
import {
  type ChampionItemBuildConfig,
  normalizeChampionItemBuild
} from '@shared/shards/auto-champ-config'
import { getItemSetModeUidSuffix, resolveItemSetMapScope } from '@shared/utils/item-set-map-scope'
import { useTranslation } from 'i18next-vue'

export interface LocalItemSetPayload {
  uid: string
  title: string
  sortrank: number
  type: string
  map: string
  mode: string
  blocks: Array<{
    type: string
    items: Array<{ id: string; count: number }>
  }>
  associatedChampions: number[]
  associatedMaps: number[]
  preferredItemSlots: Array<{ itemId: string; preferredItemSlot: number }>
}

export function createLocalItemSetPayload(
  items: ChampionItemBuildConfig,
  meta: {
    championId: number
    championName: string
    id: string
    name: string
    scope?: 'custom' | 'global'
    gameMode?: string
    gameModeName?: string
    coreTitle: string
    situationalTitle: string
  }
): LocalItemSetPayload | null {
  const normalizedItems = normalizeChampionItemBuild(items)
  const blocks: LocalItemSetPayload['blocks'] = []

  if (normalizedItems.coreItems.length) {
    blocks.push({
      type: meta.coreTitle,
      items: normalizedItems.coreItems.map((itemId) => ({
        id: itemId.toString(),
        count: 1
      }))
    })
  }

  if (normalizedItems.situationalItems.length) {
    blocks.push({
      type: meta.situationalTitle,
      items: normalizedItems.situationalItems.map((itemId) => ({
        id: itemId.toString(),
        count: 1
      }))
    })
  }

  if (!blocks.length) {
    return null
  }

  const safeId = meta.id.replace(/[^a-zA-Z0-9_-]/g, '_')
  const modeSuffix = getItemSetModeUidSuffix(meta.gameMode)
  const mapScope = resolveItemSetMapScope(meta.gameMode)
  const titleSuffix = meta.gameModeName ? ` - ${meta.gameModeName}` : ''
  return {
    uid: `akari1-${meta.scope ?? 'custom'}-${meta.championId}-${safeId}${modeSuffix ? `-${modeSuffix}` : ''}`,
    title: `[Akari] ${meta.championName} - ${meta.name}${titleSuffix}`,
    sortrank: 0,
    type: 'global',
    map: mapScope.map,
    mode: 'any',
    blocks,
    associatedChampions: [meta.championId],
    associatedMaps: mapScope.associatedMaps,
    preferredItemSlots: []
  }
}

export function useLocalItemSetWriter() {
  const leagueClient = useInstance(LeagueClientRenderer)
  const leagueClientStore = useLeagueClientStore()
  const { t } = useTranslation()

  const writeConfiguredItemSet = async (
    items: ChampionItemBuildConfig,
    meta: {
      championId: number
      id: string
      name: string
      scope?: 'custom' | 'global'
      gameMode?: string
      gameModeName?: string
      silent?: boolean
    }
  ) => {
    if (!leagueClientStore.isConnected) {
      return false
    }

    const itemSet = createLocalItemSetPayload(items, {
      championId: meta.championId,
      championName:
        leagueClientStore.gameData.championName(meta.championId) || meta.championId.toString(),
      id: meta.id,
      name: meta.name,
      scope: meta.scope,
      gameMode: meta.gameMode,
      gameModeName: meta.gameModeName,
      coreTitle: t('itemLoadouts.coreItems'),
      situationalTitle: t('itemLoadouts.situationalItems')
    })
    if (!itemSet) {
      return false
    }

    await leagueClient.writeItemSetsToDisk([itemSet], false)
    return true
  }

  return { writeConfiguredItemSet }
}
