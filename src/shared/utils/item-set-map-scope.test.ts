import { describe, expect, it } from 'vitest'

import { getItemSetModeUidSuffix, resolveItemSetMapScope } from './item-set-map-scope'

describe('item set map scope', () => {
  it.each(['aram', 'ARAM', 'aram-mayhem', 'hextech_aram'])('maps %s to Howling Abyss', (mode) => {
    expect(resolveItemSetMapScope(mode)).toEqual({ map: 'HA', associatedMaps: [12] })
  })

  it.each(['ranked', 'normal', 'CLASSIC', 'urf'])('maps %s to Summoner Rift', (mode) => {
    expect(resolveItemSetMapScope(mode)).toEqual({ map: 'SR', associatedMaps: [11] })
  })

  it('keeps unknown modes unrestricted', () => {
    expect(resolveItemSetMapScope('arena')).toEqual({ map: 'any', associatedMaps: [] })
  })

  it('creates a stable mode suffix for generated file IDs', () => {
    expect(getItemSetModeUidSuffix('ARAM-Mayhem')).toBe('aram_mayhem')
    expect(getItemSetModeUidSuffix()).toBeNull()
  })
})
