import { describe, expect, it } from 'vitest'

import { getDefaultOpggWindowBounds } from './layout'

describe('getDefaultOpggWindowBounds', () => {
  it('uses two thirds of the current display and aligns to its top-right work area', () => {
    expect(
      getDefaultOpggWindowBounds(
        { x: 1920, y: 40, width: 1920, height: 1040 },
        { minimumWidth: 440, minimumHeight: 530, preferredHeight: 720 }
      )
    ).toEqual({ x: 2560, y: 40, width: 1280, height: 720 })
  })

  it('stays inside a small display work area', () => {
    expect(
      getDefaultOpggWindowBounds(
        { x: 0, y: 0, width: 720, height: 500 },
        { minimumWidth: 440, minimumHeight: 530, preferredHeight: 720 }
      )
    ).toEqual({ x: 240, y: 0, width: 480, height: 500 })
  })
})
