import { describe, expect, it } from 'vitest'

import {
  DEFAULT_ORDERED_CHAMPION_MODAL_SIZE,
  normalizeOrderedChampionModalSize
} from './ordered-champion-modal-size'

describe('normalizeOrderedChampionModalSize', () => {
  it('uses the default size for invalid persisted data', () => {
    expect(normalizeOrderedChampionModalSize(null)).toEqual(DEFAULT_ORDERED_CHAMPION_MODAL_SIZE)
    expect(normalizeOrderedChampionModalSize({ width: 'wide', height: Number.NaN })).toEqual(
      DEFAULT_ORDERED_CHAMPION_MODAL_SIZE
    )
  })

  it('rounds and bounds persisted dimensions', () => {
    expect(normalizeOrderedChampionModalSize({ width: 931.6, height: 541.2 })).toEqual({
      width: 932,
      height: 541
    })
    expect(normalizeOrderedChampionModalSize({ width: 100, height: 9000 })).toEqual({
      width: 240,
      height: 8192
    })
  })
})
