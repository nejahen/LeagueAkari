<template>
  <div
    class="opgg-data-card mb-1 rounded border border-black/10 p-2 last:mb-0 dark:border-[#37373c]"
    v-if="champion && canAddItemSet"
  >
    <div class="mb-2 flex items-center justify-between text-[13px] font-bold">
      {{ t('opgg.champion.applyRunesText') }}
    </div>
    <div class="card-content">
      <div class="flex h-10 items-center justify-between">
        <span class="text-[13px]">{{ t('opgg.champion.applyRunes') }}</span>
        <div class="flex min-w-19 justify-center">
          <NButton size="tiny" type="primary" secondary :loading="isApplying" @click="handleApply">
            {{ t('opgg.champion.reimportItems') }}
          </NButton>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useAutoChampConfigStore } from '@renderer-shared/shards/auto-champ-config/store'
import { resolveDefaultChampionItemsSelection } from '@shared/shards/auto-champ-config'
import { useTranslation } from 'i18next-vue'
import { NButton } from 'naive-ui'
import { computed, ref } from 'vue'

import { resolveDefaultLoadoutMeta, useOpgg } from '../context'
import { useChampionLoadoutProfile } from '../custom-loadouts/use-champion-loadout-profile'
import { hasItemsSets, useLoadout } from '../utils/loadout'

const { champion, championId, mode, tier, region, position } = useOpgg()
const { profile } = useChampionLoadoutProfile(championId, mode)
const { writeItemSets, writeConfiguredItemSet } = useLoadout()
const autoChampConfigStore = useAutoChampConfigStore()
const { t } = useTranslation()
const isApplying = ref(false)

const configuredItemsSelection = computed(() =>
  resolveDefaultChampionItemsSelection(
    profile.value,
    autoChampConfigStore.settings.globalItemPresets
  )
)

const canAddItemSet = computed(() => {
  return Boolean(champion.value && (configuredItemsSelection.value || hasItemsSets(champion.value)))
})

const handleApply = async () => {
  if (!champion.value) {
    return
  }

  isApplying.value = true
  try {
    const configuredItems = configuredItemsSelection.value

    if (configuredItems) {
      const meta = resolveDefaultLoadoutMeta(
        profile.value,
        configuredItems.source,
        t('opgg.champion.customLoadouts.recommendedDefaultName'),
        'items',
        autoChampConfigStore.settings.globalItemPresets
      )

      return await writeConfiguredItemSet(configuredItems.items, {
        championId: champion.value.data.summary.id,
        id: meta.id,
        name: meta.name,
        scope: meta.scope,
        gameMode: mode.value,
        replaceManagedItemSets: true
      })
    }

    return await writeItemSets(champion.value, {
      position: position.value,
      mode: mode.value,
      region: region.value,
      tier: tier.value
    })
  } finally {
    isApplying.value = false
  }
}
</script>
