import { describe, expect, test } from 'vitest'

import { getAuxWindowAutoVisibility } from './auto-visibility'

const visibleChampSelect = {
  autoShow: true,
  ready: true,
  phase: 'ChampSelect' as const,
  hasChampSelectSession: true,
  isSpectating: false
}

describe('getAuxWindowAutoVisibility', () => {
  test('ignores automatic visibility while auto show is disabled', () => {
    expect(getAuxWindowAutoVisibility({ ...visibleChampSelect, autoShow: false })).toBe('ignore')
  })

  test('ignores automatic visibility before the renderer is ready', () => {
    expect(getAuxWindowAutoVisibility({ ...visibleChampSelect, ready: false })).toBe('ignore')
  })

  test('waits for the champion select session before showing', () => {
    expect(
      getAuxWindowAutoVisibility({ ...visibleChampSelect, hasChampSelectSession: false })
    ).toBe('hide')
  })

  test('hides while spectating', () => {
    expect(getAuxWindowAutoVisibility({ ...visibleChampSelect, isSpectating: true })).toBe('hide')
  })

  test('shows after the champion select session is ready', () => {
    expect(getAuxWindowAutoVisibility(visibleChampSelect)).toBe('show')
  })

  test.each(['Lobby', 'Matchmaking', 'ReadyCheck'] as const)('shows during %s', (phase) => {
    expect(getAuxWindowAutoVisibility({ ...visibleChampSelect, phase })).toBe('show')
  })

  test.each(['InProgress', 'EndOfGame', null] as const)('hides during %s', (phase) => {
    expect(getAuxWindowAutoVisibility({ ...visibleChampSelect, phase })).toBe('hide')
  })
})
