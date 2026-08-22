<template>
  <div class="opgg-filters-shell">
    <!-- buttons + tabs -->
    <div class="opgg-filters-tabs mb-2 flex items-center gap-2">
      <a href="https://op.gg" :title="t('opgg.filters.toOpgg')" target="_blank">
        <OpggIcon class="opgg-filters-logo block size-8 text-blue-500 dark:text-white" />
      </a>

      <!-- refresh -->
      <NButton
        v-if="showSettings"
        secondary
        class="size-8!"
        :title="t('opgg.filters.refresh')"
        :loading="isLoading"
        @click="() => refresh()"
      >
        <template #icon>
          <NIcon><RefreshSharp /></NIcon>
        </template>
      </NButton>

      <!-- settings -->
      <NButton
        secondary
        class="size-8!"
        :title="t('opgg.filters.settings.button')"
        @click="isSettingsShow = true"
      >
        <template #icon>
          <NIcon><Settings /></NIcon>
        </template>
      </NButton>

      <NTabs class="tabs" :value="currentTab" type="segment" size="small" @update:value="setTab">
        <NTab name="champions" :tab="t('opgg.filters.champions')" />
        <NTab :title="t('opgg.filters.champion')" name="champion" :disabled="!championId">
          <div v-if="championId" class="flex items-center gap-2">
            <ChampionIcon round class="size-5" :champion-id="championId" />
            <span>{{ lcs.gameData.championName(championId) }}</span>
          </div>
          <div v-else>{{ t('opgg.filters.empty') }}</div>
        </NTab>
      </NTabs>
    </div>

    <!-- filters -->
    <div class="opgg-filters-controls">
      <NSelect
        size="small"
        :placeholder="t('opgg.filters.mode')"
        :options="modeOptions"
        :value="mode"
        @update:value="changeMode"
        :render-label="renderLabel"
        class="opgg-filter-select"
        data-filter="mode"
        :style="compactSelectStyle(modeOptions, mode, t('opgg.filters.mode'))"
        :consistent-menu-width="false"
        :disabled="isLoading"
      />
      <NSelect
        size="small"
        :placeholder="t('opgg.filters.region')"
        :options="regionOptions"
        :value="region"
        @update:value="changeRegion"
        :render-label="renderLabel"
        class="opgg-filter-select"
        data-filter="region"
        :style="compactSelectStyle(regionOptions, region, t('opgg.filters.region'))"
        :consistent-menu-width="false"
        :disabled="isLoading"
      />
      <NSelect
        size="small"
        :placeholder="t('opgg.filters.rankTier')"
        :options="tierOptions"
        :value="tier"
        @update:value="changeTier"
        :render-label="renderLabel"
        class="opgg-filter-select"
        data-filter="tier"
        :style="compactSelectStyle(tierOptions, tier, t('opgg.filters.rankTier'))"
        :consistent-menu-width="false"
        :disabled="isLoading || mode === 'arena'"
      />
      <NSelect
        size="small"
        :placeholder="t('opgg.filters.position')"
        :options="positionOptions"
        :value="position"
        @update:value="changePosition"
        class="opgg-filter-select"
        data-filter="position"
        :style="compactSelectStyle(positionOptions, position, t('opgg.filters.position'))"
        :render-label="renderLabel"
        :consistent-menu-width="false"
        :disabled="isLoading || mode !== 'ranked'"
      />
      <NSelect
        size="small"
        :placeholder="
          versionOptions.length ? t('opgg.filters.version') : t('opgg.filters.noVersions')
        "
        :value="version"
        :options="versionOptions"
        @update:value="changeVersion"
        :render-label="renderLabel"
        class="opgg-filter-select"
        data-filter="version"
        :style="
          compactSelectStyle(
            versionOptions,
            version,
            versionOptions.length ? t('opgg.filters.version') : t('opgg.filters.noVersions')
          )
        "
        :consistent-menu-width="false"
        :disabled="isLoading || versionOptions.length === 0"
      />
    </div>

    <!-- settings modal -->
    <NModal v-if="showSettings" v-model:show="isSettingsShow" transform-origin="center">
      <div class="w-125 max-w-[90vw]">
        <SettingsPane @close="isSettingsShow = false" />
      </div>
    </NModal>
  </div>
</template>

<script setup lang="tsx">
import {
  useModeOptions,
  usePositionOptions,
  useRegionOptions,
  useTierOptions
} from '@opgg-window/opgg/utils/options'
import OpggIcon from '@renderer-shared/assets/icon/OpggIcon.vue'
import ChampionIcon from '@renderer-shared/components/widgets/ChampionIcon.vue'
import { useLeagueClientStore } from '@renderer-shared/shards/league-client/store'
import { RefreshSharp, Settings } from '@vicons/ionicons5'
import { useTranslation } from 'i18next-vue'
import { NButton, NIcon, NModal, NSelect, NTab, NTabs, SelectRenderLabel } from 'naive-ui'
import { computed, ref } from 'vue'

import { useOpgg } from './context'
import SettingsPane from './widgets/Settings.vue'

const { t } = useTranslation()
const lcs = useLeagueClientStore()

const { showSettings = true } = defineProps<{
  showSettings?: boolean
}>()

const {
  currentTab,
  mode,
  versions,
  version,
  tier,
  position,
  region,
  isLoading,
  championId,
  changeMode,
  changePosition,
  changeRegion,
  changeTier,
  changeVersion,
  refresh,
  setTab
} = useOpgg()

const isSettingsShow = ref(false)

const { modeOptions } = useModeOptions()
const { regionOptions } = useRegionOptions()
const { tierOptions } = useTierOptions()
const { positionOptions } = usePositionOptions(mode)

const versionOptions = computed(() =>
  versions.value.map((version) => ({ label: version, value: version }))
)

type CompactSelectOption = {
  label?: unknown
  value?: unknown
}

const compactSelectStyle = (
  options: readonly CompactSelectOption[],
  value: unknown,
  placeholder: string
) => {
  const selectedLabel = options.find((option) => option.value === value)?.label
  const label =
    typeof selectedLabel === 'string' || typeof selectedLabel === 'number'
      ? String(selectedLabel)
      : placeholder

  const visualUnits = Array.from(label).reduce((total, character) => {
    const codePoint = character.codePointAt(0) ?? 0

    if (codePoint > 0xff) {
      return total + 1
    }

    if (character === ' ') {
      return total + 0.32
    }

    if (/[,.:;|!ilI1]/.test(character)) {
      return total + 0.38
    }

    if (/[A-ZMW@#]/.test(character)) {
      return total + 0.72
    }

    return total + 0.56
  }, 0)

  const width = Math.min(156, Math.max(74, Math.ceil(visualUnits * 13 + 42)))

  return { width: `${width}px` }
}

const renderLabel: SelectRenderLabel = (option) => {
  return <span class="text-xs">{option.label as string}</span>
}
</script>

<style scoped>
.opgg-filters-shell {
  border: 1px solid rgb(15 23 42 / 7%);
  border-radius: 14px;
  background: rgb(255 255 255 / 68%);
  box-shadow: 0 8px 24px rgb(15 23 42 / 5%);
  padding: 9px 6px;
}

.opgg-filters-logo {
  filter: drop-shadow(0 6px 10px rgb(37 99 235 / 20%));
}

.opgg-filters-tabs .tabs {
  min-width: 0;
  flex: 1;
}

.opgg-filters-controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.opgg-filter-select {
  min-width: 0;
  max-width: 100%;
  flex: 0 0 auto;
}

:global(.dark) .opgg-filters-shell {
  border-color: rgb(255 255 255 / 8%);
  background: rgb(39 39 42 / 68%);
  box-shadow: 0 8px 24px rgb(0 0 0 / 20%);
}
</style>
