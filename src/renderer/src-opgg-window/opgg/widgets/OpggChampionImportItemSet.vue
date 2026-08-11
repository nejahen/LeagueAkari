<template>
  <div
    class="mb-1 rounded border border-black/10 p-2 last:mb-0 dark:border-[#37373c]"
    v-if="champion && canAddItemSet"
  >
    <div class="mb-2 flex items-center justify-between text-[13px] font-bold">
      {{ t('opgg.champion.applyRunesText') }}
    </div>
    <div class="card-content">
      <div class="flex h-10 items-center justify-between">
        <span class="text-[13px]">{{ t('opgg.champion.applyRunes') }}</span>
        <div class="flex min-w-19 justify-center">
          <NButton
            size="tiny"
            type="primary"
            secondary
            @click="handleApply"
            :disabled="!lcs.isConnected"
          >
            {{ t('opgg.champion.apply') }}
          </NButton>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useLeagueClientStore } from '@renderer-shared/shards/league-client/store'
import { resolveDefaultChampionItems } from '@shared/shards/auto-champ-config'
import { useTranslation } from 'i18next-vue'
import { NButton } from 'naive-ui'
import { computed } from 'vue'

import { useOpgg } from '../context'
import { useChampionLoadoutProfile } from '../custom-loadouts/use-champion-loadout-profile'
import { hasItemsSets, useLoadout } from '../utils/loadout'

const { champion, championId, mode, tier, region, position } = useOpgg()
const { profile } = useChampionLoadoutProfile(championId)
const { writeItemSets, writeConfiguredItemSet } = useLoadout()
const { t } = useTranslation()
const lcs = useLeagueClientStore()

const canAddItemSet = computed(() => {
  return champion.value && hasItemsSets(champion.value)
})

const handleApply = () => {
  if (!champion.value) {
    return
  }

  const configuredItems =
    profile.value.defaultItemsSource?.type === 'recommended'
      ? resolveDefaultChampionItems(profile.value)
      : null

  if (configuredItems) {
    return writeConfiguredItemSet(configuredItems, {
      championId: champion.value.data.summary.id,
      id: 'recommended',
      name: t('opgg.champion.customLoadouts.recommendedDefaultName')
    })
  }

  return writeItemSets(champion.value, {
    position: position.value,
    mode: mode.value,
    region: region.value,
    tier: tier.value
  })
}
</script>
