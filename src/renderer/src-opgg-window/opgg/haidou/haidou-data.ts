import type { AxiosInstance } from 'axios'

export const HAIDOU_CLIENT_API_BASE_URL = 'https://data.dtodo.cn/api/client/v1'
export const HAIDOU_SITE_BASE_URL = 'https://haidou.pro'

export interface HaidouClientConfig {
  dataVersion: string
  gamePatch: string
  generatedAt: string
}

interface HaidouChampionShardIndex {
  dataVersion: string
  shards: HaidouChampionShardEntry[]
}

interface HaidouChampionShardEntry {
  id: number
  championIds: number[]
}

interface HaidouChampionShardPayload {
  dataVersion: string
  champions: Record<string, HaidouChampionRecommendations>
}

export interface HaidouAugmentStats {
  tier: number
  games: number | null
  winRate: number | null
  pickRate: number
  rank: number
  total: number
}

export interface HaidouAugmentRecommendation {
  id: number
  name: string
  rarity: number
  rarityName: string
  rarityDisplayName: string
  iconUrl: string
  stats: HaidouAugmentStats
}

export interface HaidouItemSequence {
  itemIds: number[]
  games: number
  wins: number
  pickRate: number
  winRate: number
}

export interface HaidouItemExtension {
  coreItemIds: number[]
  step: number
  itemIds: number[]
  games: number
  wins: number
  winRate: number
}

export interface HaidouSituationalItem {
  id: number
  games: number
  pickRate: number
}

export interface HaidouItemBuild {
  patch: string
  queueId: number
  role: string
  tags: {
    primary_tags_f3pie?: string
  }
  stats: {
    games: number
    wins: number
    pickRate: number
    winRate: number
  }
  coreItems: HaidouItemSequence[]
  itemExtensions: HaidouItemExtension[]
  situationalItems: HaidouSituationalItem[]
}

export interface HaidouChampionRecommendations {
  champion: {
    id: number
    name: string
    alias: string
  }
  augments: HaidouAugmentRecommendation[]
  builds: HaidouItemBuild[]
}

export interface HaidouChampionRecommendationsResult {
  config: HaidouClientConfig
  champion: HaidouChampionRecommendations
}

export function findHaidouChampionShardId(
  index: HaidouChampionShardIndex,
  championId: number
): number | null {
  return index.shards.find((shard) => shard.championIds.includes(championId))?.id ?? null
}

function ensureDataVersion(dataVersion: string) {
  if (!/^\d+\.\d+(?:\.\d+)?$/.test(dataVersion)) {
    throw new Error('Invalid Haidou data version')
  }

  return dataVersion
}

export async function loadHaidouChampionRecommendations(
  httpClient: Pick<AxiosInstance, 'get'>,
  championId: number,
  signal?: AbortSignal
): Promise<HaidouChampionRecommendationsResult> {
  const { data: config } = await httpClient.get<HaidouClientConfig>(
    `${HAIDOU_CLIENT_API_BASE_URL}/config.json`,
    { signal }
  )
  const dataVersion = ensureDataVersion(config.dataVersion)
  const dataRoot = `${HAIDOU_CLIENT_API_BASE_URL}/data/${dataVersion}`
  const { data: index } = await httpClient.get<HaidouChampionShardIndex>(
    `${dataRoot}/champion-shards/index.json`,
    { signal }
  )
  const shardId = findHaidouChampionShardId(index, championId)

  if (shardId === null) {
    throw new Error(`Haidou has no shard for champion ${championId}`)
  }

  const { data: shard } = await httpClient.get<HaidouChampionShardPayload>(
    `${dataRoot}/champion-shards/${shardId}.json`,
    { signal }
  )
  const champion = shard.champions[String(championId)]

  if (!champion) {
    throw new Error(`Haidou has no data for champion ${championId}`)
  }

  return {
    config,
    champion
  }
}
