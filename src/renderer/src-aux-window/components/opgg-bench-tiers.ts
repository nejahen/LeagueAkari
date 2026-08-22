import type { OpggHttpApiAxiosHelper } from '@shared/http-api-axios-helper/opgg'
import type { ModeType, OpggChampionItem } from '@shared/types/opgg'

export interface OpggBenchChampionTier {
  tier: number
  rank: number | null
}

export type OpggBenchTierSource =
  | {
      kind: 'champions'
      mode: ModeType
    }
  | {
      kind: 'aram-mayhem'
    }

type OpggBenchTierApi = Pick<
  OpggHttpApiAxiosHelper,
  'getVersions' | 'getChampions' | 'getAramMayhemTiers'
>

export function resolveOpggBenchTierSource(
  gameMode: string | null | undefined
): OpggBenchTierSource | null {
  switch (gameMode) {
    case 'ARAM':
      return { kind: 'champions', mode: 'aram' }
    case 'KIWI':
      return { kind: 'aram-mayhem' }
    case 'CHERRY':
      return { kind: 'champions', mode: 'arena' }
    case 'NEXUSBLITZ':
      return { kind: 'champions', mode: 'nexus_blitz' }
    case 'URF':
    case 'ARURF':
    case 'SNOWURF':
      return { kind: 'champions', mode: 'urf' }
    default:
      return null
  }
}

function normalizeInteger(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? Math.trunc(value) : null
}

export function collectOpggChampionTiers(
  champions: OpggChampionItem[]
): Map<number, OpggBenchChampionTier> {
  const result = new Map<number, OpggBenchChampionTier>()

  for (const champion of champions) {
    const tier = normalizeInteger(
      champion.average_stats?.tier ?? champion.average_stats?.tier_data?.tier
    )

    if (tier === null || tier < 0) {
      continue
    }

    const rank = normalizeInteger(
      champion.average_stats?.rank ?? champion.average_stats?.tier_data?.rank
    )

    result.set(champion.id, {
      tier,
      rank: rank !== null && rank > 0 ? rank : null
    })
  }

  return result
}

export async function loadCurrentModeOpggChampionTiers(
  api: OpggBenchTierApi,
  gameMode: string | null | undefined,
  signal?: AbortSignal
): Promise<Map<number, OpggBenchChampionTier>> {
  const source = resolveOpggBenchTierSource(gameMode)

  if (!source) {
    return new Map()
  }

  if (source.kind === 'aram-mayhem') {
    const { data: response } = await api.getAramMayhemTiers({ signal })

    return new Map(
      response.data
        .map((item) => {
          const tier = normalizeInteger(item.tier)
          const rank = normalizeInteger(item.rank)

          if (tier === null || tier < 0) {
            return null
          }

          return [
            item.champion_id,
            {
              tier,
              rank: rank !== null && rank > 0 ? rank : null
            }
          ] as const
        })
        .filter((item): item is readonly [number, OpggBenchChampionTier] => item !== null)
    )
  }

  const {
    data: { data: versions }
  } = await api.getVersions('global', source.mode, { signal })
  const version = versions[0]

  if (!version) {
    return new Map()
  }

  const { data: response } = await api.getChampions('global', source.mode, {
    tier: source.mode === 'arena' ? undefined : 'all',
    version,
    signal
  })

  return collectOpggChampionTiers(response.data)
}

export function formatOpggChampionTier(tier: number): string {
  return tier === 0 ? 'OP' : `T${tier}`
}

export function getOpggChampionTierBadgeClass(tier: number): string {
  switch (tier) {
    case 0:
      return 'bg-[#ff7300] text-white'
    case 1:
      return 'bg-[#007bd8] text-white'
    case 2:
      return 'bg-[#008f7e] text-white'
    case 3:
      return 'bg-[#d99d00] text-white'
    case 4:
      return 'bg-[#727d89] text-white'
    case 5:
      return 'bg-[#80664b] text-white'
    case 6:
      return 'bg-[#552253] text-white'
    default:
      return 'bg-neutral-600 text-white'
  }
}
