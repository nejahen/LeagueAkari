import { describe, expect, it } from 'vitest'

import { normalizeUiScale } from './ui-scale'

describe('normalizeUiScale', () => {
  it.each([
    [0.75, 0.75],
    [1, 1],
    [1.25, 1.25],
    [1.333, 1.33],
    [2, 2]
  ])('accepts and rounds a supported scale (%s)', (value, expected) => {
    expect(normalizeUiScale(value)).toBe(expected)
  })

  it.each([null, undefined, '1.25', Number.NaN, 0.5, 2.5])(
    'rejects an unsupported scale (%s)',
    (value) => {
      expect(normalizeUiScale(value)).toBeNull()
    }
  )
})
