<template>
  <div
    class="opgg-data-card mb-1 rounded border border-black/10 p-2 last:mb-0 dark:border-[#37373c]"
    v-if="champion && champion.data.summoner_spells && champion.data.summoner_spells.length"
  >
    <!-- title line (title + expand) -->
    <div class="mb-2 flex items-center justify-between text-[13px] font-bold">
      {{ t('opgg.champion.spells') }}
      <NCheckbox size="small" v-model:checked="isSummonerSpellsExpanded">
        {{ t('opgg.champion.showAll') }}
      </NCheckbox>
    </div>

    <!--  summoner spells -->
    <div
      class="mb-1 flex items-center gap-1 last:mb-0"
      v-for="(s, i) of champion.data.summoner_spells.slice(
        0,
        isSummonerSpellsExpanded ? Infinity : 2
      )"
    >
      <div class="min-w-4 text-[10px] text-[#666666] dark:text-[#b2b2b2]">#{{ i + 1 }}</div>
      <div class="spells flex gap-1">
        <SummonerSpellDisplay :size="28" :spell-id="spell" v-for="spell of s.ids" />
      </div>
      <div class="desc flex flex-1 items-center justify-end">
        <div class="pick flex min-w-19 flex-col items-center">
          <span
            class="pick-rate text-xs font-bold text-[#1a1a1a] dark:text-[#ebebeb]"
            :title="t('opgg.champion.pickRate')"
            >{{ (s.pick_rate * 100).toFixed(2) }}%</span
          >
          <span
            class="pick-play text-center text-xs text-[#666666] dark:text-[#bebebe]"
            :title="t('opgg.champion.plays')"
          >
            {{
              t('opgg.champion.times', {
                times: s.play.toLocaleString()
              })
            }}</span
          >
        </div>
        <div
          class="win-rate min-w-19 text-center text-xs font-bold text-[#2563eb] dark:text-[#a0c6f8]"
          :title="t('opgg.champion.winRate')"
        >
          {{ ((s.win / (s.play || 1)) * 100).toFixed(2) }}%
        </div>
        <div class="buttons flex min-w-19 justify-center">
          <NCheckbox
            class="mr-2"
            size="small"
            :checked="isDefaultSummonerSpells(toSpellsConfig(s.ids))"
            @update:checked="(checked) => handleDefaultSpells(s.ids, checked)"
          >
            {{ t('opgg.champion.customLoadouts.defaultShort') }}
          </NCheckbox>
          <NButton
            @click="setSummonerSpells(s.ids, flashPosition)"
            size="tiny"
            type="primary"
            secondary
          >
            {{ t('opgg.champion.apply') }}
          </NButton>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import SummonerSpellDisplay from '@renderer-shared/components/widgets/SummonerSpellDisplay.vue'
import type { SummonerSpellsConfig } from '@shared/shards/auto-champ-config'
import { useTranslation } from 'i18next-vue'
import { NButton, NCheckbox, useMessage } from 'naive-ui'
import { ref, watchEffect } from 'vue'

import { useOpgg } from '../context'
import { useChampionLoadoutProfile } from '../custom-loadouts/use-champion-loadout-profile'
import { useLoadout } from '../utils/loadout'

const { champion, championId, mode, flashPosition } = useOpgg()
const { setSummonerSpells } = useLoadout()
const { setDefaultSummonerSpells, isDefaultSummonerSpells } = useChampionLoadoutProfile(
  championId,
  mode
)
const { t } = useTranslation()
const message = useMessage()

const isSummonerSpellsExpanded = ref(false)

const toSpellsConfig = (ids: number[]): SummonerSpellsConfig => ({
  spell1Id: ids[0],
  spell2Id: ids[1]
})

const handleDefaultSpells = async (ids: number[], checked: boolean) => {
  try {
    const saved = await setDefaultSummonerSpells(checked ? toSpellsConfig(ids) : null)
    if (saved) {
      message.success(
        checked
          ? t('opgg.champion.customLoadouts.defaultSpellsSaved')
          : t('opgg.champion.customLoadouts.defaultSpellsCleared')
      )
    }
  } catch (error) {
    message.error((error as Error).message)
  }
}

watchEffect(() => {
  if (!champion.value) {
    isSummonerSpellsExpanded.value = false
  }
})
</script>
