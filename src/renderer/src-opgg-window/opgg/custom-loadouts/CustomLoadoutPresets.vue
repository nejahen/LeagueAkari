<template>
  <div v-if="championId" class="custom-loadout-presets mb-1 last:mb-0 lg:col-span-2">
    <div class="custom-loadout-presets-heading">
      <span>{{ t('opgg.champion.customLoadouts.title') }}</span>
      <NButton
        size="tiny"
        secondary
        :disabled="!leagueClientStore.isConnected"
        @click="installedItemsShow = true"
      >
        {{ t('itemLoadouts.installed.manage') }}
      </NButton>
    </div>

    <div class="custom-loadout-kind-grid">
      <section class="custom-loadout-kind-card custom-loadout-kind-card-runes">
        <div class="custom-loadout-kind-toolbar">
          <h3>{{ t('opgg.champion.customLoadouts.runePresetsTitle') }}</h3>
          <NSelect
            v-if="profile.runePresets.length"
            v-model:value="selectedRunePresetId"
            class="custom-loadout-kind-select"
            size="tiny"
            :options="runePresetOptions"
            :placeholder="t('opgg.champion.customLoadouts.selectRunePreset')"
          />
          <NButton
            v-if="profile.runePresets.length"
            size="tiny"
            type="primary"
            :title="t('opgg.champion.customLoadouts.applyRunes')"
            :loading="isApplyingRunes"
            :disabled="!selectedRunePreset"
            @click="handleApplyRunes"
          >
            {{ t('opgg.champion.customLoadouts.applyRunesShort') }}
          </NButton>
          <NButton
            size="tiny"
            secondary
            :title="t('opgg.champion.customLoadouts.addRunePreset')"
            @click="handleAddRunePreset"
          >
            {{ t('opgg.champion.customLoadouts.addShort') }}
          </NButton>
          <NButton
            v-if="profile.runePresets.length"
            size="tiny"
            quaternary
            :disabled="!selectedRunePreset"
            @click="handleEditRunePreset"
          >
            {{ t('opgg.champion.customLoadouts.edit') }}
          </NButton>
          <NPopconfirm
            v-if="profile.runePresets.length"
            :positive-text="t('opgg.champion.customLoadouts.delete')"
            :negative-text="t('opgg.champion.customLoadouts.cancel')"
            @positive-click="handleDeleteRunePreset"
          >
            <template #trigger>
              <NButton size="tiny" type="error" quaternary :disabled="!selectedRunePreset">
                {{ t('opgg.champion.customLoadouts.delete') }}
              </NButton>
            </template>
            {{ t('opgg.champion.customLoadouts.deleteRuneConfirm') }}
          </NPopconfirm>
        </div>

        <div v-if="selectedRunePreset" class="custom-loadout-kind-meta">
          <div class="custom-loadout-kind-preview">
            <PerkstyleDisplay :size="20" :perkstyle-id="selectedRunePreset.runes.primaryStyleId" />
            <PerkDisplay
              v-for="perkId in selectedRunePreset.runes.selectedPerkIds"
              :key="perkId"
              :size="16"
              :perk-id="perkId"
            />
          </div>
          <div class="custom-loadout-kind-default">
            <NCheckbox
              size="small"
              :checked="isCustomDefault('runes', selectedRunePreset.id)"
              @update:checked="handleSetRuneDefault"
            >
              {{ t('opgg.champion.customLoadouts.defaultRunesShort') }}
            </NCheckbox>
          </div>
        </div>

        <div v-else class="custom-loadout-kind-empty custom-loadout-kind-empty-runes">
          <span>{{ t('opgg.champion.customLoadouts.emptyRunes') }}</span>
        </div>
      </section>

      <section class="custom-loadout-kind-card custom-loadout-kind-card-items">
        <div class="custom-loadout-kind-toolbar">
          <h3>{{ t('opgg.champion.customLoadouts.itemPresetsTitle') }}</h3>
          <NSelect
            v-if="profile.itemPresets.length"
            v-model:value="selectedItemPresetId"
            class="custom-loadout-kind-select"
            size="tiny"
            :options="itemPresetOptions"
            :placeholder="t('opgg.champion.customLoadouts.selectItemPreset')"
          />
          <NButton
            v-if="profile.itemPresets.length"
            size="tiny"
            type="primary"
            secondary
            :title="t('opgg.champion.customLoadouts.applyItems')"
            :loading="isApplyingItems"
            :disabled="!selectedItemPreset || !hasSelectedItems"
            @click="handleApplyItems"
          >
            {{ t('opgg.champion.customLoadouts.applyItemsShort') }}
          </NButton>
          <NButton
            size="tiny"
            secondary
            :title="t('opgg.champion.customLoadouts.addItemPreset')"
            @click="handleAddItemPreset"
          >
            {{ t('opgg.champion.customLoadouts.addShort') }}
          </NButton>
          <NButton
            v-if="profile.itemPresets.length"
            size="tiny"
            quaternary
            :disabled="!selectedItemPreset"
            @click="handleEditItemPreset"
          >
            {{ t('opgg.champion.customLoadouts.edit') }}
          </NButton>
          <NPopconfirm
            v-if="profile.itemPresets.length"
            :positive-text="t('opgg.champion.customLoadouts.delete')"
            :negative-text="t('opgg.champion.customLoadouts.cancel')"
            @positive-click="handleDeleteItemPreset"
          >
            <template #trigger>
              <NButton size="tiny" type="error" quaternary :disabled="!selectedItemPreset">
                {{ t('opgg.champion.customLoadouts.delete') }}
              </NButton>
            </template>
            {{ t('opgg.champion.customLoadouts.deleteItemConfirm') }}
          </NPopconfirm>
        </div>

        <div v-if="selectedItemPreset" class="custom-loadout-kind-meta">
          <div class="custom-loadout-kind-preview custom-loadout-item-preview">
            <div class="custom-loadout-item-preview-group">
              <span class="custom-loadout-preview-label">
                {{ t('opgg.champion.customLoadouts.coreItems') }}
              </span>
              <ItemDisplay
                v-for="itemId in selectedItemPreset.items.coreItems.slice(0, 4)"
                :key="`core-${itemId}`"
                :size="20"
                :item-id="itemId"
              />
              <span
                v-if="selectedItemPreset.items.coreItems.length > 4"
                class="custom-loadout-more"
              >
                +{{ selectedItemPreset.items.coreItems.length - 4 }}
              </span>
            </div>

            <div class="custom-loadout-item-preview-group">
              <span class="custom-loadout-preview-label">
                {{ t('opgg.champion.customLoadouts.situationalItems') }}
              </span>
              <ItemDisplay
                v-for="itemId in selectedItemPreset.items.situationalItems.slice(0, 4)"
                :key="`situational-${itemId}`"
                :size="20"
                :item-id="itemId"
              />
              <span
                v-if="!selectedItemPreset.items.situationalItems.length"
                class="text-black/45 dark:text-white/45"
              >
                {{ t('opgg.champion.customLoadouts.none') }}
              </span>
              <span
                v-if="selectedItemPreset.items.situationalItems.length > 4"
                class="custom-loadout-more"
              >
                +{{ selectedItemPreset.items.situationalItems.length - 4 }}
              </span>
            </div>
          </div>
          <div class="custom-loadout-kind-default">
            <NCheckbox
              size="small"
              :checked="isCustomDefault('items', selectedItemPreset.id)"
              @update:checked="handleSetItemDefault"
            >
              {{ t('opgg.champion.customLoadouts.defaultItemsShort') }}
            </NCheckbox>
          </div>
        </div>

        <div v-else class="custom-loadout-kind-empty">
          <span>{{ t('opgg.champion.customLoadouts.emptyItems') }}</span>
        </div>
      </section>
    </div>

    <div v-if="selectedRunePreset" class="custom-loadout-link-row">
      <span class="custom-loadout-link-label">
        {{ t('opgg.champion.customLoadouts.linkedItemsLabel') }}
      </span>
      <NSelect
        class="custom-loadout-link-select"
        size="tiny"
        clearable
        :value="selectedRunePreset.linkedItemPresetId ?? null"
        :options="itemPresetOptions"
        :placeholder="
          profile.itemPresets.length
            ? t('opgg.champion.customLoadouts.selectLinkedItems')
            : t('opgg.champion.customLoadouts.createItemsBeforeLink')
        "
        :disabled="!profile.itemPresets.length || isUpdatingItemLink"
        @update:value="handleLinkItemPreset"
      />
      <NButton
        size="tiny"
        type="primary"
        secondary
        :title="t('opgg.champion.customLoadouts.applyCombination')"
        :loading="isApplyingCombination"
        :disabled="!linkedItemPreset || !leagueClientStore.isConnected"
        @click="handleApplyCombination"
      >
        {{ t('opgg.champion.customLoadouts.applyCombinationShort') }}
      </NButton>
    </div>

    <CustomLoadoutPresetEditor
      v-model:show="runeEditorShow"
      kind="runes"
      :preset="editingRunePreset"
      :existing-names="profile.runePresets.map((preset) => preset.name)"
      :seed-runes="seedRunes"
      :seed-items="seedItems"
      @save-runes="handleSaveRunePreset"
    />
    <CustomLoadoutPresetEditor
      v-model:show="itemEditorShow"
      kind="items"
      :preset="editingItemPreset"
      :existing-names="profile.itemPresets.map((preset) => preset.name)"
      :seed-runes="seedRunes"
      :seed-items="seedItems"
      @save-items="handleSaveItemPreset"
    />
    <InstalledItemSetManager v-model:show="installedItemsShow" :champion-id="championId" />
  </div>
</template>

<script setup lang="ts">
import ItemDisplay from '@renderer-shared/components/widgets/ItemDisplay.vue'
import PerkDisplay from '@renderer-shared/components/widgets/PerkDisplay.vue'
import PerkstyleDisplay from '@renderer-shared/components/widgets/PerkstyleDisplay.vue'
import { useLeagueClientStore } from '@renderer-shared/shards/league-client/store'
import type {
  ChampionItemBuildConfig,
  ChampionItemPreset,
  ChampionRunePreset,
  ChampionRunesConfig
} from '@shared/shards/auto-champ-config'
import { useTranslation } from 'i18next-vue'
import { NButton, NCheckbox, NPopconfirm, NSelect, useMessage } from 'naive-ui'
import { computed, ref, watch } from 'vue'

import { useOpgg } from '../context'
import { useLoadout } from '../utils/loadout'
import CustomLoadoutPresetEditor from './CustomLoadoutPresetEditor.vue'
import InstalledItemSetManager from '@renderer-shared/components/item-loadouts/InstalledItemSetManager.vue'
import { useChampionLoadoutProfile } from './use-champion-loadout-profile'

const { champion, championId, mode } = useOpgg()
const { setConfiguredRunes, writeConfiguredItemSet } = useLoadout()
const { t } = useTranslation()
const message = useMessage()
const leagueClientStore = useLeagueClientStore()

const {
  profile,
  upsertRunePreset,
  upsertItemPreset,
  deleteRunePreset,
  deleteItemPreset,
  setRunePresetItemLink,
  setCustomDefault,
  isCustomDefault
} = useChampionLoadoutProfile(championId, mode)

const selectedRunePresetId = ref<string | null>(null)
const selectedItemPresetId = ref<string | null>(null)
const runeEditorShow = ref(false)
const itemEditorShow = ref(false)
const installedItemsShow = ref(false)
const editingRunePreset = ref<ChampionRunePreset | null>(null)
const editingItemPreset = ref<ChampionItemPreset | null>(null)
const isApplyingRunes = ref(false)
const isApplyingItems = ref(false)
const isApplyingCombination = ref(false)
const isUpdatingItemLink = ref(false)

const runePresetOptions = computed(() =>
  profile.value.runePresets.map((preset) => ({
    label: preset.name,
    value: preset.id
  }))
)

const itemPresetOptions = computed(() =>
  profile.value.itemPresets.map((preset) => ({
    label: preset.name,
    value: preset.id
  }))
)

const selectedRunePreset = computed(
  () => profile.value.runePresets.find((preset) => preset.id === selectedRunePresetId.value) ?? null
)

const selectedItemPreset = computed(
  () => profile.value.itemPresets.find((preset) => preset.id === selectedItemPresetId.value) ?? null
)

const linkedItemPreset = computed(() => {
  const linkedItemPresetId = selectedRunePreset.value?.linkedItemPresetId
  return profile.value.itemPresets.find((preset) => preset.id === linkedItemPresetId) ?? null
})

const hasSelectedItems = computed(() => {
  const items = selectedItemPreset.value?.items
  return Boolean(items && (items.coreItems.length || items.situationalItems.length))
})

const defaultRunePresetId = computed(() => {
  const source = profile.value.defaultRunesSource
  return source?.type === 'custom' ? source.presetId : null
})

const defaultItemPresetId = computed(() => {
  const source = profile.value.defaultItemsSource
  return source?.type === 'custom' ? source.presetId : null
})

watch(
  [championId, mode, () => profile.value.runePresets, defaultRunePresetId],
  () => {
    if (selectedRunePreset.value) {
      return
    }

    const defaultId = defaultRunePresetId.value
    selectedRunePresetId.value =
      profile.value.runePresets.find((preset) => preset.id === defaultId)?.id ??
      profile.value.runePresets[0]?.id ??
      null
  },
  { immediate: true }
)

watch(
  [championId, mode, () => profile.value.itemPresets, defaultItemPresetId],
  () => {
    if (selectedItemPreset.value) {
      return
    }

    const defaultId = defaultItemPresetId.value
    selectedItemPresetId.value =
      profile.value.itemPresets.find((preset) => preset.id === defaultId)?.id ??
      profile.value.itemPresets[0]?.id ??
      null
  },
  { immediate: true }
)

watch(
  [selectedRunePreset, () => profile.value.itemPresets],
  () => {
    if (linkedItemPreset.value) {
      selectedItemPresetId.value = linkedItemPreset.value.id
    }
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

const handleAddRunePreset = () => {
  editingRunePreset.value = null
  runeEditorShow.value = true
}

const handleEditRunePreset = () => {
  if (!selectedRunePreset.value) {
    return
  }

  editingRunePreset.value = selectedRunePreset.value
  runeEditorShow.value = true
}

const handleAddItemPreset = () => {
  editingItemPreset.value = null
  itemEditorShow.value = true
}

const handleEditItemPreset = () => {
  if (!selectedItemPreset.value) {
    return
  }

  editingItemPreset.value = selectedItemPreset.value
  itemEditorShow.value = true
}

const handleSaveRunePreset = async (preset: ChampionRunePreset) => {
  try {
    await upsertRunePreset(preset)
    selectedRunePresetId.value = preset.id
    runeEditorShow.value = false
    message.success(t('opgg.champion.customLoadouts.runePresetSaved'))
  } catch (error) {
    message.error((error as Error).message)
  }
}

const handleSaveItemPreset = async (preset: ChampionItemPreset) => {
  try {
    await upsertItemPreset(preset)
    selectedItemPresetId.value = preset.id
    itemEditorShow.value = false
    message.success(t('opgg.champion.customLoadouts.itemPresetSaved'))
  } catch (error) {
    message.error((error as Error).message)
  }
}

const handleDeleteRunePreset = async () => {
  if (!selectedRunePreset.value) {
    return
  }

  try {
    const deletedId = selectedRunePreset.value.id
    await deleteRunePreset(deletedId)
    selectedRunePresetId.value =
      profile.value.runePresets.find((preset) => preset.id !== deletedId)?.id ?? null
    message.success(t('opgg.champion.customLoadouts.runePresetDeleted'))
  } catch (error) {
    message.error((error as Error).message)
  }
}

const handleDeleteItemPreset = async () => {
  if (!selectedItemPreset.value) {
    return
  }

  try {
    const deletedId = selectedItemPreset.value.id
    await deleteItemPreset(deletedId)
    selectedItemPresetId.value =
      profile.value.itemPresets.find((preset) => preset.id !== deletedId)?.id ?? null
    message.success(t('opgg.champion.customLoadouts.itemPresetDeleted'))
  } catch (error) {
    message.error((error as Error).message)
  }
}

const handleSetDefault = async (target: 'runes' | 'items', presetId: string, checked: boolean) => {
  try {
    const saved = await setCustomDefault(target, presetId, checked)
    if (saved) {
      message.success(
        checked
          ? t(
              target === 'runes'
                ? 'opgg.champion.customLoadouts.defaultRunesSaved'
                : 'opgg.champion.customLoadouts.defaultItemsSaved'
            )
          : t(
              target === 'runes'
                ? 'opgg.champion.customLoadouts.defaultRunesCleared'
                : 'opgg.champion.customLoadouts.defaultItemsCleared'
            )
      )
    }
  } catch (error) {
    message.error((error as Error).message)
  }
}

const handleSetRuneDefault = async (checked: boolean) => {
  if (!selectedRunePreset.value) {
    return
  }

  await handleSetDefault('runes', selectedRunePreset.value.id, checked)
}

const handleSetItemDefault = async (checked: boolean) => {
  if (!selectedItemPreset.value) {
    return
  }

  await handleSetDefault('items', selectedItemPreset.value.id, checked)
}

const handleLinkItemPreset = async (itemPresetId: string | null) => {
  if (!selectedRunePreset.value) {
    return
  }

  isUpdatingItemLink.value = true
  try {
    const saved = await setRunePresetItemLink(selectedRunePreset.value.id, itemPresetId)
    if (saved) {
      if (itemPresetId) {
        selectedItemPresetId.value = itemPresetId
      }
      message.success(
        itemPresetId
          ? t('opgg.champion.customLoadouts.linkedItemsSaved')
          : t('opgg.champion.customLoadouts.linkedItemsCleared')
      )
    }
  } catch (error) {
    message.error((error as Error).message)
  } finally {
    isUpdatingItemLink.value = false
  }
}

const handleApplyRunes = async () => {
  if (!championId.value || !selectedRunePreset.value) {
    return
  }

  isApplyingRunes.value = true
  try {
    await setConfiguredRunes(selectedRunePreset.value.runes, {
      championId: championId.value,
      name: selectedRunePreset.value.name
    })
  } finally {
    isApplyingRunes.value = false
  }
}

const handleApplyItems = async () => {
  if (!championId.value || !selectedItemPreset.value || !hasSelectedItems.value) {
    return
  }

  isApplyingItems.value = true
  try {
    await writeConfiguredItemSet(selectedItemPreset.value.items, {
      championId: championId.value,
      id: selectedItemPreset.value.id,
      name: selectedItemPreset.value.name,
      gameMode: mode.value,
      replaceManagedItemSets: true
    })
  } finally {
    isApplyingItems.value = false
  }
}

const handleApplyCombination = async () => {
  if (!championId.value || !selectedRunePreset.value || !linkedItemPreset.value) {
    return
  }

  isApplyingCombination.value = true
  try {
    await setConfiguredRunes(selectedRunePreset.value.runes, {
      championId: championId.value,
      name: selectedRunePreset.value.name
    })
    await writeConfiguredItemSet(linkedItemPreset.value.items, {
      championId: championId.value,
      id: linkedItemPreset.value.id,
      name: linkedItemPreset.value.name,
      gameMode: mode.value,
      replaceManagedItemSets: true
    })
    message.success(t('opgg.champion.customLoadouts.combinationApplied'))
  } catch (error) {
    message.error((error as Error).message)
  } finally {
    isApplyingCombination.value = false
  }
}
</script>

<style scoped>
.custom-loadout-presets {
  border: 1px solid rgb(99 102 241 / 16%);
  border-radius: 11px;
  background:
    radial-gradient(circle at 100% 0, rgb(99 102 241 / 8%), transparent 28%), rgb(255 255 255 / 72%);
  box-shadow: 0 6px 16px rgb(15 23 42 / 4%);
  padding: 8px;
}

.custom-loadout-presets-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 6px;
  font-size: 12px;
  font-weight: 700;
}

.custom-loadout-kind-grid {
  display: grid;
  gap: 6px;
}

.custom-loadout-kind-card {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 5px;
  border: 1px solid rgb(15 23 42 / 8%);
  border-radius: 9px;
  background: rgb(248 250 252 / 68%);
  padding: 6px 7px;
}

.custom-loadout-kind-card-items {
  background:
    radial-gradient(circle at 100% 0, rgb(14 165 233 / 7%), transparent 38%), rgb(248 250 252 / 68%);
}

.custom-loadout-kind-toolbar,
.custom-loadout-kind-meta,
.custom-loadout-kind-preview,
.custom-loadout-item-preview-group,
.custom-loadout-kind-default {
  display: flex;
  align-items: center;
}

.custom-loadout-kind-toolbar {
  min-width: 0;
  flex-wrap: wrap;
  gap: 4px;
}

.custom-loadout-kind-toolbar h3 {
  min-width: 48px;
  margin: 0;
  color: #4f46e5;
  font-size: 11px;
  font-weight: 750;
}

.custom-loadout-kind-card-items .custom-loadout-kind-toolbar h3 {
  color: #0284c7;
}

.custom-loadout-kind-select {
  min-width: 116px;
  flex: 1 1 150px;
}

.custom-loadout-kind-meta {
  min-height: 25px;
  justify-content: space-between;
  gap: 6px;
  border-top: 1px solid rgb(15 23 42 / 7%);
  padding-top: 4px;
}

.custom-loadout-kind-preview {
  min-width: 0;
  flex: 1 1 auto;
  flex-wrap: wrap;
  gap: 3px;
}

.custom-loadout-preview-label {
  color: rgb(15 23 42 / 58%);
  font-size: 10px;
  white-space: nowrap;
}

.custom-loadout-item-preview {
  gap: 4px 9px;
}

.custom-loadout-item-preview-group {
  gap: 3px;
}

.custom-loadout-more {
  color: rgb(15 23 42 / 52%);
  font-size: 10px;
  font-variant-numeric: tabular-nums;
}

.custom-loadout-kind-default {
  flex: 0 0 auto;
  white-space: nowrap;
}

.custom-loadout-kind-empty {
  min-height: 24px;
  border-top: 1px dashed rgb(99 102 241 / 18%);
  color: rgb(15 23 42 / 58%);
  font-size: 10px;
  padding: 5px 2px 0;
}

.custom-loadout-link-row {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 6px;
  border-top: 1px solid rgb(99 102 241 / 13%);
  margin-top: 6px;
  padding-top: 6px;
}

.custom-loadout-link-label {
  flex: 0 0 auto;
  color: rgb(15 23 42 / 62%);
  font-size: 10px;
  font-weight: 700;
  white-space: nowrap;
}

.custom-loadout-link-select {
  min-width: 112px;
  flex: 1 1 180px;
}

:global([data-theme='dark']) .custom-loadout-presets {
  border-color: rgb(129 140 248 / 18%);
  background:
    radial-gradient(circle at 100% 0, rgb(99 102 241 / 16%), transparent 35%), rgb(39 39 42 / 72%);
  box-shadow: 0 10px 28px rgb(0 0 0 / 22%);
}

:global([data-theme='dark']) .custom-loadout-kind-card {
  border-color: rgb(255 255 255 / 8%);
  background: rgb(255 255 255 / 4%);
}

:global([data-theme='dark']) .custom-loadout-kind-card-items {
  background:
    radial-gradient(circle at 100% 0, rgb(14 165 233 / 10%), transparent 38%), rgb(255 255 255 / 4%);
}

:global([data-theme='dark']) .custom-loadout-kind-preview {
  color: rgb(255 255 255 / 80%);
}

:global([data-theme='dark']) .custom-loadout-preview-label,
:global([data-theme='dark']) .custom-loadout-more,
:global([data-theme='dark']) .custom-loadout-kind-empty,
:global([data-theme='dark']) .custom-loadout-link-label {
  color: rgb(255 255 255 / 55%);
}

:global([data-theme='dark']) .custom-loadout-kind-meta,
:global([data-theme='dark']) .custom-loadout-kind-default {
  border-color: rgb(255 255 255 / 8%);
}

:global([data-theme='dark']) .custom-loadout-kind-empty {
  border-color: rgb(129 140 248 / 25%);
}

@media (max-width: 460px) {
  .custom-loadout-presets-heading {
    flex-wrap: wrap;
  }

  .custom-loadout-kind-meta {
    flex-wrap: wrap;
  }

  .custom-loadout-link-row {
    flex-wrap: wrap;
  }

  .custom-loadout-link-select {
    flex-basis: calc(100% - 74px);
  }
}
</style>
