import type { Item, Perk, Style } from '@shared/types/league-client/game-data'
import { describe, expect, it } from 'vitest'

import {
  type CommunityDragonEditorGameData,
  type CommunityDragonEditorGameDataTarget,
  applyCommunityDragonEditorGameData
} from './community-dragon-editor-data'

const item = (id: number) => ({ id }) as Item
const perk = (id: number) => ({ id }) as Perk
const style = (id: number) => ({ id }) as Style

const fallback = (): CommunityDragonEditorGameData => ({
  items: { 1001: item(1001) },
  perks: { 8005: perk(8005) },
  perkstyles: {
    schemaVersion: 2,
    styles: { 8000: style(8000) }
  }
})

describe('applyCommunityDragonEditorGameData', () => {
  it('fills editor game data when the League client is disconnected', () => {
    const target: CommunityDragonEditorGameDataTarget = {
      items: {},
      perks: {},
      perkstyles: { schemaVersion: 0, styles: {} }
    }

    applyCommunityDragonEditorGameData(target, fallback())

    expect(target.items[1001]?.id).toBe(1001)
    expect(target.perks[8005]?.id).toBe(8005)
    expect(target.perkstyles.schemaVersion).toBe(2)
    expect(target.perkstyles.styles[8000]?.id).toBe(8000)
  })

  it('preserves live League client data', () => {
    const target: CommunityDragonEditorGameDataTarget = {
      items: { 2003: item(2003) },
      perks: { 8112: perk(8112) },
      perkstyles: {
        schemaVersion: 2,
        styles: { 8100: style(8100) }
      }
    }

    applyCommunityDragonEditorGameData(target, fallback())

    expect(Object.keys(target.items)).toEqual(['2003'])
    expect(Object.keys(target.perks)).toEqual(['8112'])
    expect(Object.keys(target.perkstyles.styles)).toEqual(['8100'])
  })
})
