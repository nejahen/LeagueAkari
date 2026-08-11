<template>
  <div
    v-if="championId"
    class="mb-1 rounded border border-black/10 p-2 last:mb-0 lg:col-span-2 dark:border-white/10"
  >
    <div class="mb-2 flex items-center justify-between gap-2 text-[13px] font-bold">
      <span>{{ t('opgg.champion.customLoadouts.title') }}</span>
      <NButton size="tiny" secondary type="primary" @click="handleAdd">
        {{ t('opgg.champion.customLoadouts.addPreset') }}
      </NButton>
    </div>

    <div v-if="profile.presets.length" class="flex flex-col gap-3">
      <div class="flex items-center gap-2">
        <NSelect
          v-model:value="selectedPresetId"
          size="small"
          class="min-w-48 flex-1"
          :options="presetOptions"
          :placeholder="t('opgg.champion.customLoadouts.selectPreset')"
        />
        <NButton
          size="small"
          type="primary"
          :loading="isApplying"
          :disabled="!selectedPreset || !leagueClientStore.isConnected"
          @click="handleApply"
        >
          {{ t('opgg.champion.customLoadouts.apply') }}
        </NButton>
        <NButton size="small" :disabled="!selectedPreset" @click="handleEdit">
          {{ t('opgg.champion.customLoadouts.edit') }}
        </NButton>
        <NPopconfirm
          :positive-text="t('opgg.champion.customLoadouts.delete')"
          :negative-text="t('opgg.champion.customLoadouts.cancel')"
          @positive-click="handleDelete"
        >
          <template #trigger>
            <NButton size="small" type="error" secondary :disabled="!selectedPreset">
              {{ t('opgg.champion.customLoadouts.delete') }}
            </NButton>
          </template>
          {{ t('opgg.champion.customLoadouts.deleteConfirm') }}
        </NPopconfirm>
      </div>

      <div v-if="selectedPreset" class="grid grid-cols-[auto_1fr] gap-x-3 gap-y-2 text-xs">
        <span class="text-black/60 dark:text-white/60">
          {{ t('opgg.champion.customLoadouts.runes') }}
        </span>
        <div class="flex flex-wrap items-center gap-1">
          <PerkstyleDisplay :size="22" :perkstyle-id="selectedPreset.runes.primaryStyleId" />
          <PerkDisplay
            v-for="perkId in selectedPreset.runes.selectedPerkIds"
            :key="perkId"
            :size="18"
            :perk-id="perkId"
          />
        </div>

        <span class="text-black/60 dark:text-white/60">
          {{ t('opgg.champion.customLoadouts.coreItems') }}
        </span>
        <div class="flex flex-wrap items-center gap-1">
          <ItemDisplay
            v-for="itemId in selectedPreset.items.coreItems"
            :key="`core-${itemId}`"
            :size="22"
            :item-id="itemId"
          />
        </div>

        <span class="text-black/60 dark:text-white/60">
          {{ t('opgg.champion.customLoadouts.situationalItems') }}
        </span>
        <div class="flex flex-wrap items-center gap-1">
          <ItemDisplay
            v-for="itemId in selectedPreset.items.situationalItems"
            :key="`situational-${itemId}`"
            :size="22"
            :item-id="itemId"
          />
          <span
            v-if="!selectedPreset.items.situationalItems.length"
            class="text-black/45 dark:text-white/45"
          >
            {{ t('opgg.champion.customLoadouts.none') }}
          </span>
        </div>
      </div>

      <div
        v-if="selectedPreset"
        class="flex flex-wrap items-center gap-4 border-t border-black/10 pt-2 dark:border-white/10"
      >
        <NCheckbox
          size="small"
          :checked="isCustomDefault('runes', selectedPreset.id)"
          @update:checked="(checked) => handleSetDefault('runes', checked)"
        >
          {{ t('opgg.champion.customLoadouts.defaultRunes') }}
        </NCheckbox>
        <NCheckbox
          size="small"
          :checked="isCustomDefault('items', selectedPreset.id)"
          @update:checked="(checked) => handleSetDefault('items', checked)"
        >
          {{ t('opgg.champion.customLoadouts.defaultItems') }}
        </NCheckbox>
      </div>
    </div>

    <div
      v-else
      class="flex items-center justify-between rounded bg-black/5 px-3 py-4 text-xs dark:bg-white/5"
    >
      <span class="text-black/60 dark:text-white/60">
        {{ t('opgg.champion.customLoadouts.empty') }}
      </span>
      <NButton size="small" type="primary" secondary @click="handleAdd">
        {{ t('opgg.champion.customLoadouts.createFirst') }}
      </NButton>
    </div>

    <CustomLoadoutPresetEditor
      v-model:show="editorShow"
      :preset="editingPreset"
      :existing-names="profile.presets.map((preset) => preset.name)"
      :seed-runes="seedRunes"
      :seed-items="seedItems"
      @save="handleSave"
    />
  </div>
</template>

<script setup lang="ts">
import ItemDisplay from '@renderer-shared/components/widgets/ItemDisplay.vue'
import PerkDisplay from '@renderer-shared/components/widgets/PerkDisplay.vue'
import PerkstyleDisplay from '@renderer-shared/components/widgets/PerkstyleDisplay.vue'
import { useLeagueClientStore } from '@renderer-shared/shards/league-client/store'
import type {
  ChampionItemBuildConfig,
  ChampionLoadoutPreset,
  ChampionRunesConfig
} from '@shared/shards/auto-champ-config'
import { useTranslation } from 'i18next-vue'
import { NButton, NCheckbox, NPopconfirm, NSelect, useMessage } from 'naive-ui'
import { computed, ref, watch } from 'vue'

import { useOpgg } from '../context'
import { useLoadout } from '../utils/loadout'
import CustomLoadoutPresetEditor from './CustomLoadoutPresetEditor.vue'
import { useChampionLoadoutProfile } from './use-champion-loadout-profile'

const { champion, championId } = useOpgg()
const { setConfiguredRunes, writeConfiguredItemSet } = useLoadout()
const { t } = useTranslation()
const message = useMessage()
const leagueClientStore = useLeagueClientStore()

const { profile, upsertPreset, deletePreset, setCustomDefault, isCustomDefault } =
  useChampionLoadoutProfile(championId)

const selectedPresetId = ref<string | null>(null)
const editorShow = ref(false)
const editingPreset = ref<ChampionLoadoutPreset | null>(null)
const isApplying = ref(false)

const presetOptions = computed(() => {
  return profile.value.presets.map((preset) => ({
    label: preset.name,
    value: preset.id
  }))
})

const selectedPreset = computed(() => {
  return profile.value.presets.find((preset) => preset.id === selectedPresetId.value) ?? null
})

const defaultCustomPresetId = computed(() => {
  const runesSource = profile.value.defaultRunesSource
  if (runesSource?.type === 'custom') {
    return runesSource.presetId
  }

  const itemsSource = profile.value.defaultItemsSource
  return itemsSource?.type === 'custom' ? itemsSource.presetId : null
})

watch(
  [championId, () => profile.value.presets, defaultCustomPresetId],
  () => {
    if (selectedPreset.value) {
      return
    }

    selectedPresetId.value = defaultCustomPresetId.value ?? profile.value.presets[0]?.id ?? null
  },
  { immediate: true }
)

const seedRunes = computed<ChampionRunesConfig | null>(() => {
  const runes = champion.value?.data.runes?.[0]
  if (!runes) {
    return null
  }

  return {
    primaryStyleId: runes.primary_page_id,
    subStyleId: runes.secondary_page_id,
    selectedPerkIds: [...runes.primary_rune_ids, ...runes.secondary_rune_ids, ...runes.stat_mod_ids]
  }
})

const seedItems = computed<ChampionItemBuildConfig>(() => {
  const coreItems = champion.value?.data.core_items?.[0]?.ids ?? []
  const coreItemSet = new Set(coreItems)
  const situationalItems = champion.value?.data.last_items?.flatMap((item) => item.ids) ?? []

  return {
    coreItems: [...coreItems],
    situationalItems: [...new Set(situationalItems)].filter((itemId) => !coreItemSet.has(itemId))
  }
})

const handleAdd = () => {
  editingPreset.value = null
  editorShow.value = true
}

const handleEdit = () => {
  if (!selectedPreset.value) {
    return
  }

  editingPreset.value = selectedPreset.value
  editorShow.value = true
}

const handleSave = async (preset: ChampionLoadoutPreset) => {
  try {
    await upsertPreset(preset)
    selectedPresetId.value = preset.id
    editorShow.value = false
    message.success(t('opgg.champion.customLoadouts.saved'))
  } catch (error) {
    message.error((error as Error).message)
  }
}

const handleDelete = async () => {
  if (!selectedPreset.value) {
    return
  }

  try {
    const deletedId = selectedPreset.value.id
    await deletePreset(deletedId)
    selectedPresetId.value =
      profile.value.presets.find((preset) => preset.id !== deletedId)?.id ?? null
    message.success(t('opgg.champion.customLoadouts.deleted'))
  } catch (error) {
    message.error((error as Error).message)
  }
}

const handleSetDefault = async (target: 'runes' | 'items', checked: boolean) => {
  if (!selectedPreset.value) {
    return
  }

  try {
    await setCustomDefault(target, selectedPreset.value.id, checked)
  } catch (error) {
    message.error((error as Error).message)
  }
}

const handleApply = async () => {
  if (!championId.value || !selectedPreset.value) {
    return
  }

  isApplying.value = true
  try {
    await setConfiguredRunes(selectedPreset.value.runes, {
      championId: championId.value,
      name: selectedPreset.value.name
    })
    await writeConfiguredItemSet(selectedPreset.value.items, {
      championId: championId.value,
      id: selectedPreset.value.id,
      name: selectedPreset.value.name
    })
  } finally {
    isApplying.value = false
  }
}
</script>
