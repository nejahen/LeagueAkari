<template>
  <div class="opgg-view relative flex flex-col px-1 pt-1 pb-2">
    <OpggTabAndFilters class="mb-1" :show-settings="showSettings" />

    <KeepAlive>
      <OpggChampionTable class="min-h-0 flex-1" v-if="currentTab === 'champions'" />
      <OpggChampion class="min-h-0 flex-1" v-else-if="currentTab === 'champion'" />
    </KeepAlive>

    <SessionChampions />
  </div>
</template>

<script setup lang="ts">
import OpggChampion from './OpggChampion.vue'
import OpggChampionTable from './OpggChampionTable.vue'
import OpggTabAndFilters from './OpggTabAndFilters.vue'
import { useOpgg } from './context'
import SessionChampions from './widgets/SessionChampions.vue'

const { showSettings = true } = defineProps<{
  showSettings?: boolean
}>()

const { currentTab } = useOpgg()
</script>
