import type { AxiosInstance } from 'axios'
import { describe, expect, it, vi } from 'vitest'

import {
  HAIDOU_CLIENT_API_BASE_URL,
  findHaidouChampionShardId,
  loadHaidouChampionRecommendations
} from './haidou-data'

describe('Haidou champion data', () => {
  it('finds the shard containing the requested champion', () => {
    expect(
      findHaidouChampionShardId(
        {
          dataVersion: '16.16.2',
          shards: [
            { id: 0, championIds: [1, 2, 3, 4] },
            { id: 12, championIds: [54, 55, 56, 57] }
          ]
        },
        54
      )
    ).toBe(12)
  })

  it('loads the current version, shard index, and champion payload in order', async () => {
    const champion = {
      champion: { id: 54, name: '熔岩巨兽', alias: 'Malphite' },
      augments: [],
      builds: []
    }
    const get = vi
      .fn()
      .mockResolvedValueOnce({
        data: {
          dataVersion: '16.16.2',
          gamePatch: '16.16',
          generatedAt: '2026-08-17T13:21:55.197Z'
        }
      })
      .mockResolvedValueOnce({
        data: {
          dataVersion: '16.16.2',
          shards: [{ id: 12, championIds: [54, 55, 56, 57] }]
        }
      })
      .mockResolvedValueOnce({
        data: {
          dataVersion: '16.16.2',
          champions: { 54: champion }
        }
      })
    const httpClient = { get } as unknown as Pick<AxiosInstance, 'get'>
    const signal = new AbortController().signal

    await expect(loadHaidouChampionRecommendations(httpClient, 54, signal)).resolves.toEqual({
      config: {
        dataVersion: '16.16.2',
        gamePatch: '16.16',
        generatedAt: '2026-08-17T13:21:55.197Z'
      },
      champion
    })

    expect(get).toHaveBeenNthCalledWith(1, `${HAIDOU_CLIENT_API_BASE_URL}/config.json`, {
      signal
    })
    expect(get).toHaveBeenNthCalledWith(
      2,
      `${HAIDOU_CLIENT_API_BASE_URL}/data/16.16.2/champion-shards/index.json`,
      { signal }
    )
    expect(get).toHaveBeenNthCalledWith(
      3,
      `${HAIDOU_CLIENT_API_BASE_URL}/data/16.16.2/champion-shards/12.json`,
      { signal }
    )
  })
})
