import type { OpggHttpApiAxiosHelper } from '@shared/http-api-axios-helper/opgg'
import type { OpggChampionItem } from '@shared/types/opgg'
import { describe, expect, it, vi } from 'vitest'

import {
  collectOpggChampionTiers,
  formatOpggChampionTier,
  loadCurrentModeOpggChampionTiers,
  resolveOpggBenchTierSource
} from './opgg-bench-tiers'

const championItem = (id: number, tier: number, rank: number): OpggChampionItem =>
  ({
    id,
    average_stats: {
      tier,
      rank,
      tier_data: { tier, rank }
    }
  }) as OpggChampionItem

describe('resolveOpggBenchTierSource', () => {
  it.each([
    ['ARAM', { kind: 'champions', mode: 'aram' }],
    ['KIWI', { kind: 'aram-mayhem' }],
    ['CHERRY', { kind: 'champions', mode: 'arena' }],
    ['NEXUSBLITZ', { kind: 'champions', mode: 'nexus_blitz' }],
    ['URF', { kind: 'champions', mode: 'urf' }],
    ['ARURF', { kind: 'champions', mode: 'urf' }],
    ['SNOWURF', { kind: 'champions', mode: 'urf' }]
  ])('maps %s to the matching OP.GG source', (gameMode, expected) => {
    expect(resolveOpggBenchTierSource(gameMode)).toEqual(expected)
  })

  it('returns null for unsupported modes', () => {
    expect(resolveOpggBenchTierSource('CLASSIC')).toBeNull()
    expect(resolveOpggBenchTierSource('ULTBOOK')).toBeNull()
    expect(resolveOpggBenchTierSource(null)).toBeNull()
  })
})

describe('collectOpggChampionTiers', () => {
  it('keeps valid OP and numbered tiers with their ranks', () => {
    const tiers = collectOpggChampionTiers([championItem(1, 0, 2), championItem(2, 3, 48)])

    expect([...tiers.entries()]).toEqual([
      [1, { tier: 0, rank: 2 }],
      [2, { tier: 3, rank: 48 }]
    ])
  })
})

describe('loadCurrentModeOpggChampionTiers', () => {
  it('loads the current standard mode using its newest version', async () => {
    const api = {
      getVersions: vi.fn().mockResolvedValue({ data: { data: ['16.16', '16.15'] } }),
      getChampions: vi.fn().mockResolvedValue({
        data: { data: [championItem(22, 1, 4)] }
      }),
      getAramMayhemTiers: vi.fn()
    } as unknown as OpggHttpApiAxiosHelper

    const tiers = await loadCurrentModeOpggChampionTiers(api, 'ARAM')

    expect(api.getVersions).toHaveBeenCalledWith('global', 'aram', { signal: undefined })
    expect(api.getChampions).toHaveBeenCalledWith('global', 'aram', {
      tier: 'all',
      version: '16.16',
      signal: undefined
    })
    expect(tiers.get(22)).toEqual({ tier: 1, rank: 4 })
  })

  it('uses the dedicated current-mode tier list for KIWI', async () => {
    const api = {
      getVersions: vi.fn(),
      getChampions: vi.fn(),
      getAramMayhemTiers: vi.fn().mockResolvedValue({
        data: {
          data: [{ champion_id: 67, id: 67, tier: 1, rank: 1 }]
        }
      })
    } as unknown as OpggHttpApiAxiosHelper

    const tiers = await loadCurrentModeOpggChampionTiers(api, 'KIWI')

    expect(api.getAramMayhemTiers).toHaveBeenCalledWith({ signal: undefined })
    expect(api.getVersions).not.toHaveBeenCalled()
    expect(tiers.get(67)).toEqual({ tier: 1, rank: 1 })
  })

  it('does not request data for an unsupported current mode', async () => {
    const api = {
      getVersions: vi.fn(),
      getChampions: vi.fn(),
      getAramMayhemTiers: vi.fn()
    } as unknown as OpggHttpApiAxiosHelper

    const tiers = await loadCurrentModeOpggChampionTiers(api, 'CLASSIC')

    expect(tiers.size).toBe(0)
    expect(api.getVersions).not.toHaveBeenCalled()
  })
})

describe('formatOpggChampionTier', () => {
  it('uses OP for tier zero and T prefixes for numbered tiers', () => {
    expect(formatOpggChampionTier(0)).toBe('OP')
    expect(formatOpggChampionTier(1)).toBe('T1')
    expect(formatOpggChampionTier(5)).toBe('T5')
  })
})
