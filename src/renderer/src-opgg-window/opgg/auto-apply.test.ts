import { describe, expect, it } from 'vitest'

import {
  createAutoApplySelectionGuard,
  resolveAutoApplyItemsAction,
  resolveCurrentChampionId
} from './auto-apply'

describe('OP.GG item auto apply mode', () => {
  it('uses any explicitly selected default in checked-default-only mode', () => {
    expect(resolveAutoApplyItemsAction('custom-default-only', true, true)).toBe('default-items')
    expect(resolveAutoApplyItemsAction('custom-default-only', false, true)).toBe('clear-items')
  })

  it('keeps the existing default-first and OP.GG fallback behavior', () => {
    expect(resolveAutoApplyItemsAction('default-or-opgg', true, false)).toBe('default-items')
    expect(resolveAutoApplyItemsAction('default-or-opgg', false, true)).toBe('opgg-items')
  })

  it('clears a stale managed build when the selected source has no usable items', () => {
    expect(resolveAutoApplyItemsAction('custom-default-only', false, true)).toBe('clear-items')
    expect(resolveAutoApplyItemsAction('default-or-opgg', false, false)).toBe('clear-items')
  })
})

describe('current champion resolution', () => {
  it('prefers the current roster champion after a pick change or trade', () => {
    expect(resolveCurrentChampionId(57, 56)).toBe(57)
  })

  it('uses the pick action while the roster champion has not updated yet', () => {
    expect(resolveCurrentChampionId(0, 56)).toBe(56)
  })
})

describe('OP.GG auto apply selection guard', () => {
  it('applies once for the same champion, mode, and champion-select session', () => {
    const guard = createAutoApplySelectionGuard()

    expect(guard.shouldApply('session-1:266:ranked')).toBe(true)
    expect(guard.shouldApply('session-1:266:ranked')).toBe(false)
  })

  it('allows a new champion, mode, or champion-select session', () => {
    const guard = createAutoApplySelectionGuard()

    expect(guard.shouldApply('session-1:266:ranked')).toBe(true)
    expect(guard.shouldApply('session-1:103:ranked')).toBe(true)
    expect(guard.shouldApply('session-1:103:aram')).toBe(true)
    expect(guard.shouldApply('session-2:103:aram')).toBe(true)
  })

  it('can reset after champion select ends', () => {
    const guard = createAutoApplySelectionGuard()

    expect(guard.shouldApply('session-1:266:ranked')).toBe(true)
    guard.reset()
    expect(guard.shouldApply('session-1:266:ranked')).toBe(true)
  })
})
