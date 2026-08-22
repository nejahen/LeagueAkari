import { describe, expect, it } from 'vitest'

import { resolveAkariAssetUrl, resolveCommunityDragonAssetUrl } from './asset-resolver'

describe('Akari resource asset resolver', () => {
  it('uses the League client protocol while the client is connected', () => {
    expect(resolveAkariAssetUrl('/lol-game-data/assets/ASSETS/Items/test.png', true)).toBe(
      'akari://league-client/lol-game-data/assets/ASSETS/Items/test.png'
    )
  })

  it('does not duplicate an existing League client protocol URL', () => {
    expect(
      resolveAkariAssetUrl(
        'akari://league-client/lol-game-data/assets/v1/champion-icons/56.png',
        true
      )
    ).toBe('akari://league-client/lol-game-data/assets/v1/champion-icons/56.png')
  })

  it('uses Community Dragon for LCU assets while the client is disconnected', () => {
    expect(resolveAkariAssetUrl('/lol-game-data/assets/ASSETS/Items/test.png', false)).toBe(
      'https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default/assets/items/test.png'
    )
  })

  it('converts League client protocol URLs to Community Dragon when disconnected', () => {
    expect(
      resolveAkariAssetUrl(
        'akari://league-client/lol-game-data/assets/v1/perk-images/test.svg',
        false
      )
    ).toBe(
      'https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default/v1/perk-images/test.svg'
    )
  })

  it('keeps independent URLs and data URLs unchanged', () => {
    expect(resolveAkariAssetUrl('https://example.com/icon.png', false)).toBe(
      'https://example.com/icon.png'
    )
    expect(resolveAkariAssetUrl('data:image/png;base64,abc', false)).toBe(
      'data:image/png;base64,abc'
    )
  })

  it('rejects unsupported Akari protocol hosts and empty values', () => {
    expect(resolveAkariAssetUrl('akari://unknown/path.png', false)).toBeNull()
    expect(resolveAkariAssetUrl('   ', false)).toBeNull()
  })

  it('removes query data from Community Dragon asset paths', () => {
    expect(resolveCommunityDragonAssetUrl('/lol-game-data/assets/v1/test.png?cache=1#icon')).toBe(
      'https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default/v1/test.png'
    )
  })
})
