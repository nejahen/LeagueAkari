import { describe, expect, it } from 'vitest'

import {
  getManagedItemSetChampionId,
  isLocalItemSetFileName,
  isManagedItemSetFileName,
  parseLocalItemSetFile,
  parseManagedItemSetFile
} from './item-set-files'

describe('managed item set files', () => {
  it.each([
    ['akari1-custom-266-top.json', 266],
    ['akari1-global-266-bruiser.json', 266],
    ['akari1-103-ranked-global-platinum-top-16.16.json', 103]
  ])('identifies the champion from %s', (fileName, championId) => {
    expect(isManagedItemSetFileName(fileName)).toBe(true)
    expect(getManagedItemSetChampionId(fileName.slice(0, -5))).toBe(championId)
  })

  it('rejects unmanaged or path-like names', () => {
    expect(isManagedItemSetFileName('RecommendedItems.json')).toBe(false)
    expect(isManagedItemSetFileName('../akari1-266-test.json')).toBe(false)
    expect(isManagedItemSetFileName('akari1-266-test.txt')).toBe(false)
  })

  it('parses a managed item set summary', () => {
    expect(
      parseManagedItemSetFile(
        'akari1-custom-266-preset.json',
        JSON.stringify({
          title: '[Akari] Aatrox - Bruiser',
          associatedChampions: [266],
          blocks: [
            {
              type: 'Core',
              items: [
                { id: '3071', count: 1 },
                { id: '3053', count: 1 }
              ]
            }
          ]
        }),
        1234
      )
    ).toEqual({
      fileName: 'akari1-custom-266-preset.json',
      uid: 'akari1-custom-266-preset',
      title: '[Akari] Aatrox - Bruiser',
      championId: 266,
      modifiedAt: 1234,
      readable: true,
      blocks: [{ title: 'Core', itemIds: [3071, 3053] }]
    })
  })

  it('keeps a malformed managed file deletable', () => {
    expect(parseManagedItemSetFile('akari1-custom-266-broken.json', '{', 1234)).toMatchObject({
      championId: 266,
      readable: false,
      blocks: []
    })
  })
})

describe('local item set files', () => {
  it('accepts safe JSON file names and rejects path-like names', () => {
    expect(isLocalItemSetFileName('RIOT_ItemSet_10.json')).toBe(true)
    expect(isLocalItemSetFileName('自定义装备.JSON')).toBe(true)
    expect(isLocalItemSetFileName('../RIOT_ItemSet_10.json')).toBe(false)
    expect(isLocalItemSetFileName('folder\\RIOT_ItemSet_10.json')).toBe(false)
    expect(isLocalItemSetFileName('RIOT_ItemSet_10.txt')).toBe(false)
  })

  it('parses a multi-block Riot item set without merging its builds', () => {
    expect(
      parseLocalItemSetFile(
        'RIOT_ItemSet_10.json',
        JSON.stringify({
          associatedChampions: [22, '103', 22, -1],
          associatedMaps: [12],
          blocks: [
            {
              type: 'ADC',
              items: [{ id: '3032' }, { id: '3153' }, { id: '3032' }]
            },
            {
              type: 'AP',
              items: [{ id: '6653' }, { id: '3135' }]
            }
          ],
          map: 'HA',
          mode: 'any',
          title: '大乱斗',
          type: 'global',
          uid: 'riot-local-uid'
        }),
        5678
      )
    ).toEqual({
      fileName: 'RIOT_ItemSet_10.json',
      uid: 'riot-local-uid',
      title: '大乱斗',
      associatedChampionIds: [22, 103],
      associatedMapIds: [12],
      map: 'HA',
      mode: 'any',
      type: 'global',
      modifiedAt: 5678,
      managedByAkari: false,
      readable: true,
      blocks: [
        { title: 'ADC', itemIds: [3032, 3153] },
        { title: 'AP', itemIds: [6653, 3135] }
      ]
    })
  })

  it('keeps an invalid JSON file visible but unavailable for import', () => {
    expect(parseLocalItemSetFile('RIOT_ItemSet_broken.json', '{', 42)).toMatchObject({
      title: 'RIOT_ItemSet_broken',
      readable: false,
      blocks: []
    })
  })
})
