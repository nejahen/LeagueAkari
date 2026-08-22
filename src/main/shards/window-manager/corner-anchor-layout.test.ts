import { describe, expect, it } from 'vitest'

import { getCornerAnchoredBounds } from './corner-anchor-layout'

describe('getCornerAnchoredBounds', () => {
  it('anchors a window to the top-right of the work area', () => {
    expect(
      getCornerAnchoredBounds(
        { x: 1920, y: 40, width: 1920, height: 1040 },
        { width: 1000, height: 700 },
        'top-right'
      )
    ).toEqual({ x: 2840, y: 40, width: 1000, height: 700 })
  })

  it('anchors a window to the bottom-right of a negative-coordinate display', () => {
    expect(
      getCornerAnchoredBounds(
        { x: -1280, y: 0, width: 1280, height: 1024 },
        { width: 340, height: 420 },
        'bottom-right'
      )
    ).toEqual({ x: -340, y: 604, width: 340, height: 420 })
  })

  it('shrinks a window that is larger than the current work area', () => {
    expect(
      getCornerAnchoredBounds(
        { x: 0, y: 20, width: 480, height: 300 },
        { width: 800, height: 700 },
        'bottom-right'
      )
    ).toEqual({ x: 0, y: 20, width: 480, height: 300 })
  })
})
