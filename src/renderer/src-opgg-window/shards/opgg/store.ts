import { ModeType, PositionType, RegionType, TierType } from '@shared/types/opgg'
import { defineStore } from 'pinia'
import { shallowReactive } from 'vue'

import type { OpggAutoApplyItemsMode } from './context'

export const useOpggStore = defineStore('shard:opgg-renderer', () => {
  const frontendSettings = shallowReactive({
    autoApplyRunes: false,
    autoApplyItems: false,
    autoApplyItemsMode: 'default-or-opgg' as OpggAutoApplyItemsMode,
    autoApplySpells: false
  })

  const savedPreferences = shallowReactive<{
    flashPosition: 'auto' | 'd' | 'f'
    mode: ModeType
    position: PositionType
    region: RegionType
    tier: TierType
  }>({
    flashPosition: 'auto',
    mode: 'ranked',
    position: 'top',
    region: 'global',
    tier: 'all'
  })

  return {
    frontendSettings,
    savedPreferences
  }
})
