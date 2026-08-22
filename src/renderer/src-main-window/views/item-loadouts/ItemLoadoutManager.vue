<template>
  <div class="item-loadout-page">
    <header class="item-loadout-header">
      <div class="item-loadout-header-icon">
        <NIcon><BackpackIcon /></NIcon>
      </div>
      <div class="min-w-0 flex-1">
        <div class="item-loadout-eyebrow">{{ t('itemLoadouts.eyebrow') }}</div>
        <h1>{{ t('itemLoadouts.title') }}</h1>
        <p>{{ t('itemLoadouts.description') }}</p>
      </div>
      <div class="item-loadout-header-actions">
        <div class="item-loadout-status">
          <span :class="['item-loadout-status-dot', { connected: leagueClient.isConnected }]" />
          {{
            leagueClient.isConnected
              ? t('itemLoadouts.clientConnected')
              : t('itemLoadouts.clientDisconnected')
          }}
        </div>
        <NButton secondary size="small" @click="showInstalledFiles = true">
          <template #icon
            ><NIcon><FolderOpenIcon /></NIcon
          ></template>
          {{ t('itemLoadouts.systemFiles') }}
        </NButton>
        <NButton secondary size="small" @click="showLocalImporter = true">
          <template #icon
            ><NIcon><ImportIcon /></NIcon
          ></template>
          {{ t('itemLoadouts.importLocal') }}
        </NButton>
        <NButton type="primary" size="small" @click="openNewPreset">
          <template #icon
            ><NIcon><AddIcon /></NIcon
          ></template>
          {{ t('itemLoadouts.addPreset') }}
        </NButton>
      </div>
    </header>

    <main class="item-loadout-workspace">
      <aside class="item-loadout-library">
        <div class="item-loadout-library-heading">
          <div>
            <strong>{{ t('itemLoadouts.library') }}</strong>
            <span>{{ t('itemLoadouts.presetCount', { count: presets.length }) }}</span>
          </div>
          <NInput
            v-model:value="presetSearch"
            size="small"
            clearable
            :placeholder="t('itemLoadouts.searchPreset')"
          >
            <template #prefix
              ><NIcon><SearchIcon /></NIcon
            ></template>
          </NInput>
        </div>

        <div v-if="filteredPresets.length" class="item-loadout-preset-list">
          <button
            v-for="preset in filteredPresets"
            :key="preset.id"
            type="button"
            :class="['item-loadout-preset-card', { active: preset.id === selectedPresetId }]"
            @click="selectedPresetId = preset.id"
          >
            <div class="item-loadout-preset-card-title">
              <span>{{ preset.name }}</span>
              <NTag
                v-if="preset.assignments.some((item) => item.isDefault)"
                size="tiny"
                type="success"
              >
                {{ t('itemLoadouts.hasDefault') }}
              </NTag>
            </div>
            <div class="item-loadout-preset-icons">
              <ItemDisplay
                v-for="itemId in preset.items.coreItems.slice(0, 5)"
                :key="itemId"
                :item-id="itemId"
                :size="28"
              />
              <span v-if="preset.items.coreItems.length > 5" class="item-loadout-more">
                +{{ preset.items.coreItems.length - 5 }}
              </span>
            </div>
            <div class="item-loadout-preset-meta">
              <span>{{
                t('itemLoadouts.assignmentCount', { count: preset.assignments.length })
              }}</span>
              <span>{{
                t('itemLoadouts.installedCount', { count: preset.installedChampionIds.length })
              }}</span>
            </div>
          </button>
        </div>

        <div v-else class="item-loadout-empty-library">
          <NIcon><BackpackIcon /></NIcon>
          <span>{{
            presetSearch ? t('itemLoadouts.noSearchResult') : t('itemLoadouts.empty')
          }}</span>
          <NButton v-if="!presetSearch" text type="primary" @click="openNewPreset">
            {{ t('itemLoadouts.createFirst') }}
          </NButton>
        </div>
      </aside>

      <section v-if="selectedPreset" class="item-loadout-detail">
        <div class="item-loadout-detail-heading">
          <div class="min-w-0 flex-1">
            <div class="item-loadout-detail-title-row">
              <h2>{{ selectedPreset.name }}</h2>
              <NTag size="small" :bordered="false">
                {{ selectedPreset.id.slice(0, 8) }}
              </NTag>
            </div>
            <p>{{ t('itemLoadouts.syncHint') }}</p>
          </div>
          <div class="item-loadout-detail-actions">
            <NButton size="small" secondary @click="openEditPreset">
              <template #icon
                ><NIcon><EditIcon /></NIcon
              ></template>
              {{ t('itemLoadouts.editItems') }}
            </NButton>
            <NPopconfirm
              :positive-text="t('itemLoadouts.confirmDelete')"
              :negative-text="t('itemLoadouts.cancel')"
              @positive-click="deleteSelectedPreset"
            >
              <template #trigger>
                <NButton size="small" secondary type="error" :loading="isDeleting">
                  <template #icon
                    ><NIcon><TrashIcon /></NIcon
                  ></template>
                  {{ t('itemLoadouts.deletePreset') }}
                </NButton>
              </template>
              {{
                t('itemLoadouts.deleteConfirm', {
                  assignments: selectedPreset.assignments.length,
                  files: selectedPreset.installedChampionIds.length
                })
              }}
            </NPopconfirm>
          </div>
        </div>

        <section class="item-loadout-panel visual-build-panel">
          <div class="item-loadout-panel-heading responsive-heading visual-build-heading">
            <div>
              <span>{{ t('itemLoadouts.visual.itemsTitle') }}</span>
              <small>{{ t('itemLoadouts.visual.dragHint') }}</small>
            </div>
            <div class="visual-build-actions">
              <NButton
                v-if="isVisualItemsDirty"
                size="tiny"
                secondary
                :disabled="isSaving"
                @click="resetVisualItems"
              >
                {{ t('itemLoadouts.visual.resetItems') }}
              </NButton>
              <NButton
                size="tiny"
                type="primary"
                :disabled="!isVisualItemsDirty || !visualItems.coreItems.length"
                :loading="isSaving"
                @click="saveVisualItems"
              >
                {{ t('itemLoadouts.visual.saveItems') }}
              </NButton>
            </div>
          </div>
          <VisualItemBuildEditor v-model="visualItems" />
          <div v-if="!visualItems.coreItems.length" class="visual-build-error">
            {{ t('itemLoadouts.visual.coreRequired') }}
          </div>
        </section>

        <div class="item-loadout-lower-grid">
          <section class="item-loadout-panel assignment-panel">
            <div class="item-loadout-panel-heading responsive-heading">
              <div>
                <span>{{ t('itemLoadouts.assignments') }}</span>
                <small>{{ t('itemLoadouts.assignmentsHint') }}</small>
              </div>
            </div>

            <div class="item-loadout-assignment-form">
              <VisualChampionPicker
                v-model="newAssignmentChampionIds"
                :title="t('itemLoadouts.championPicker.assignmentTitle')"
                :placeholder="t('itemLoadouts.selectChampions')"
              />
              <NSelect
                v-model:value="newAssignmentModes"
                multiple
                :options="modeOptions"
                :placeholder="t('itemLoadouts.selectModes')"
              />
              <NCheckbox v-model:checked="newAssignmentsAreDefault">
                {{ t('itemLoadouts.makeDefault') }}
              </NCheckbox>
              <NButton
                type="primary"
                secondary
                :disabled="!newAssignmentChampionIds.length || !newAssignmentModes.length"
                :loading="isSaving"
                @click="addAssignments"
              >
                {{ t('itemLoadouts.addAssignments') }}
              </NButton>
            </div>

            <div class="item-loadout-mode-grid">
              <section
                v-for="group in assignmentGroups"
                :key="group.mode"
                :class="['item-loadout-mode-card', `mode-${group.mode}`]"
              >
                <header>
                  <div>
                    <span class="item-loadout-mode-dot" />
                    <strong>{{ group.label }}</strong>
                  </div>
                  <NTag size="tiny" round>{{ group.assignments.length }}</NTag>
                </header>

                <div v-if="group.assignments.length" class="item-loadout-champion-grid">
                  <article
                    v-for="assignment in group.assignments"
                    :key="`${assignment.championId}:${assignment.mode}`"
                    :class="['item-loadout-champion-tile', { default: assignment.isDefault }]"
                  >
                    <div class="item-loadout-champion-avatar">
                      <ChampionIcon
                        :champion-id="assignment.championId"
                        class="size-11 rounded-xl"
                      />
                      <span v-if="assignment.isDefault" class="item-loadout-default-badge">
                        {{ t('itemLoadouts.makeDefaultShort') }}
                      </span>
                      <span
                        v-if="selectedPreset.installedChampionIds.includes(assignment.championId)"
                        class="item-loadout-written-dot"
                        :title="t('itemLoadouts.written')"
                      />
                    </div>
                    <strong :title="championName(assignment.championId)">
                      {{ championName(assignment.championId) }}
                    </strong>
                    <div class="item-loadout-champion-actions">
                      <NCheckbox
                        :checked="assignment.isDefault"
                        :disabled="isSaving"
                        @update:checked="(checked) => toggleAssignmentDefault(assignment, checked)"
                      >
                        {{ t('itemLoadouts.makeDefaultShort') }}
                      </NCheckbox>
                      <NButton
                        quaternary
                        circle
                        size="tiny"
                        type="error"
                        :title="t('itemLoadouts.removeAssignment')"
                        :disabled="isSaving"
                        @click="removeAssignment(assignment)"
                      >
                        <template #icon
                          ><NIcon><CloseIcon /></NIcon
                        ></template>
                      </NButton>
                    </div>
                  </article>
                </div>
                <div v-else class="item-loadout-mode-empty">
                  {{ t('itemLoadouts.visual.noChampionsForMode') }}
                </div>
              </section>
            </div>
          </section>

          <section class="item-loadout-panel write-panel">
            <div class="item-loadout-panel-heading responsive-heading">
              <div>
                <span>{{ t('itemLoadouts.writeNow') }}</span>
                <small>{{ t('itemLoadouts.writeHint') }}</small>
              </div>
            </div>
            <VisualChampionPicker
              v-model="writeChampionIds"
              :title="t('itemLoadouts.championPicker.writeTitle')"
              :placeholder="t('itemLoadouts.selectWriteChampions')"
            />
            <NSelect
              v-model:value="writeModes"
              multiple
              :options="modeOptions"
              :placeholder="t('itemLoadouts.selectWriteModes')"
            />
            <NButton
              type="primary"
              block
              :disabled="
                !writeChampionIds.length || !writeModes.length || !leagueClient.isConnected
              "
              :loading="isWriting"
              @click="writeSelectedPreset"
            >
              <template #icon
                ><NIcon><DownloadIcon /></NIcon
              ></template>
              {{ t('itemLoadouts.writeButton', { count: writeChampionIds.length }) }}
            </NButton>
            <div class="item-loadout-write-note">
              <NIcon><InformationIcon /></NIcon>
              <span>{{ t('itemLoadouts.writeFileNote') }}</span>
            </div>
          </section>
        </div>
      </section>

      <section v-else class="item-loadout-no-selection">
        <NIcon><BackpackIcon /></NIcon>
        <h2>{{ t('itemLoadouts.noSelectionTitle') }}</h2>
        <p>{{ t('itemLoadouts.noSelectionDescription') }}</p>
        <NButton type="primary" @click="openNewPreset">
          {{ t('itemLoadouts.addPreset') }}
        </NButton>
      </section>
    </main>

    <LocalItemPresetEditor
      v-model:show="showEditor"
      :preset="editorPreset"
      :creating-from-preset="editorCreatingFromPreset"
      :existing-names="existingPresetNames"
      :seed-items="editorSeedItems"
      @save="saveEditorPreset"
    />
    <LocalItemSetImporter v-model:show="showLocalImporter" @import-plan="openImportedPreset" />
    <InstalledItemSetManager v-model:show="showInstalledFiles" :champion-id="null" />
  </div>
</template>

<script setup lang="tsx">
import ChampionIcon from '@renderer-shared/components/widgets/ChampionIcon.vue'
import ItemDisplay from '@renderer-shared/components/widgets/ItemDisplay.vue'
import InstalledItemSetManager from '@renderer-shared/components/item-loadouts/InstalledItemSetManager.vue'
import { useAkariResourceProvider } from '@renderer-shared/providers/akari-resource'
import { useInstance } from '@renderer-shared/shards'
import { AutoChampConfigRenderer } from '@renderer-shared/shards/auto-champ-config'
import { useAutoChampConfigStore } from '@renderer-shared/shards/auto-champ-config/store'
import { LeagueClientRenderer } from '@renderer-shared/shards/league-client'
import { useLeagueClientStore } from '@renderer-shared/shards/league-client/store'
import {
  GLOBAL_ITEM_PRESET_MODES,
  createEmptyChampionItemBuildConfig,
  normalizeChampionItemBuild,
  type ChampionItemBuildConfig,
  type ChampionItemPreset,
  type GlobalItemPreset,
  type GlobalItemPresetAssignment,
  type GlobalItemPresetMode
} from '@shared/shards/auto-champ-config'
import { BackpackOutlined as BackpackIcon, EditOutlined as EditIcon } from '@vicons/material'
import {
  Add as AddIcon,
  Close as CloseIcon,
  DownloadOutline as DownloadIcon,
  FolderOpenOutline as FolderOpenIcon,
  LogInOutline as ImportIcon,
  InformationCircleOutline as InformationIcon,
  Search as SearchIcon,
  TrashOutline as TrashIcon
} from '@vicons/ionicons5'
import { useTranslation } from 'i18next-vue'
import {
  NButton,
  NCheckbox,
  NIcon,
  NInput,
  NPopconfirm,
  NSelect,
  NTag,
  type SelectOption,
  useMessage
} from 'naive-ui'
import { computed, ref, watch } from 'vue'

import LocalItemPresetEditor from './LocalItemPresetEditor.vue'
import LocalItemSetImporter from './LocalItemSetImporter.vue'
import VisualChampionPicker from './VisualChampionPicker.vue'
import VisualItemBuildEditor from './VisualItemBuildEditor.vue'
import { useLocalItemSetWriter } from './local-item-set-writer'

const { t } = useTranslation()
const message = useMessage()
const leagueClient = useLeagueClientStore()
const autoChampConfigStore = useAutoChampConfigStore()
const autoChampConfig = useInstance(AutoChampConfigRenderer)
const leagueClientApi = useInstance(LeagueClientRenderer)

const resources = useAkariResourceProvider()
const { writeConfiguredItemSet } = useLocalItemSetWriter()

const presetSearch = ref('')
const selectedPresetId = ref<string | null>(null)
const showEditor = ref(false)
const showInstalledFiles = ref(false)
const showLocalImporter = ref(false)
const editorPreset = ref<ChampionItemPreset | null>(null)
const editorCreatingFromPreset = ref(false)
const editingPresetId = ref<string | null>(null)
const editorSeedItems = ref(createEmptyChampionItemBuildConfig())
const visualItems = ref<ChampionItemBuildConfig>(createEmptyChampionItemBuildConfig())
const visualPresetId = ref<string | null>(null)
const newAssignmentChampionIds = ref<number[]>([])
const newAssignmentModes = ref<GlobalItemPresetMode[]>(['ranked'])
const newAssignmentsAreDefault = ref(false)
const writeChampionIds = ref<number[]>([])
const writeModes = ref<GlobalItemPresetMode[]>(['ranked'])
const isSaving = ref(false)
const isWriting = ref(false)
const isDeleting = ref(false)

const presets = computed(() =>
  Object.values(autoChampConfigStore.settings.globalItemPresets)
    .filter((preset): preset is GlobalItemPreset => Boolean(preset))
    .toSorted((left, right) => left.name.localeCompare(right.name))
)

const filteredPresets = computed(() => {
  const query = presetSearch.value.trim().toLocaleLowerCase()
  return query
    ? presets.value.filter((preset) => preset.name.toLocaleLowerCase().includes(query))
    : presets.value
})

const selectedPreset = computed(
  () =>
    (selectedPresetId.value &&
      autoChampConfigStore.settings.globalItemPresets[selectedPresetId.value]) ||
    null
)

const existingPresetNames = computed(() => presets.value.map((preset) => preset.name))

const modeOptions = computed<SelectOption[]>(() => [
  { label: t('itemLoadouts.modes.ranked'), value: 'ranked' },
  { label: t('itemLoadouts.modes.aram'), value: 'aram' },
  { label: t('itemLoadouts.modes.urf'), value: 'urf' }
])

const championName = (championId: number) => resources.champions.name(championId)

const assignmentGroups = computed(() =>
  (['ranked', 'aram', 'urf'] as GlobalItemPresetMode[]).map((mode) => ({
    mode,
    label: String(modeOptions.value.find((option) => option.value === mode)?.label ?? mode),
    assignments: [...(selectedPreset.value?.assignments ?? [])]
      .filter((assignment) => assignment.mode === mode)
      .toSorted((left, right) =>
        championName(left.championId).localeCompare(championName(right.championId))
      )
  }))
)

const isVisualItemsDirty = computed(() => {
  const preset = selectedPreset.value
  if (!preset || visualPresetId.value !== preset.id) {
    return false
  }

  return (
    preset.items.coreItems.join(',') !== visualItems.value.coreItems.join(',') ||
    preset.items.situationalItems.join(',') !== visualItems.value.situationalItems.join(',')
  )
})

const resetVisualItems = () => {
  const preset = selectedPreset.value
  visualPresetId.value = preset?.id ?? null
  visualItems.value = preset
    ? {
        coreItems: [...preset.items.coreItems],
        situationalItems: [...preset.items.situationalItems]
      }
    : createEmptyChampionItemBuildConfig()
}

const clonePreset = (preset: GlobalItemPreset): GlobalItemPreset => ({
  id: preset.id,
  name: preset.name,
  items: {
    coreItems: [...preset.items.coreItems],
    situationalItems: [...preset.items.situationalItems]
  },
  assignments: preset.assignments.map((assignment) => ({ ...assignment })),
  installedChampionIds: [...preset.installedChampionIds]
})

const persistPreset = async (preset: GlobalItemPreset) => {
  isSaving.value = true
  try {
    await autoChampConfig.upsertGlobalItemPreset(preset)
    return true
  } catch (error) {
    message.error(t('itemLoadouts.saveFailed', { reason: (error as Error).message }))
    return false
  } finally {
    isSaving.value = false
  }
}

const openNewPreset = () => {
  editingPresetId.value = null
  editorPreset.value = null
  editorCreatingFromPreset.value = false
  editorSeedItems.value = createEmptyChampionItemBuildConfig()
  showEditor.value = true
}

const createPresetId = () =>
  globalThis.crypto?.randomUUID?.() ??
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`

const openImportedPreset = (draft: { name: string; items: ChampionItemPreset['items'] }) => {
  editingPresetId.value = null
  editorPreset.value = {
    id: createPresetId(),
    name: draft.name,
    items: {
      coreItems: [...draft.items.coreItems],
      situationalItems: [...draft.items.situationalItems]
    }
  }
  editorCreatingFromPreset.value = true
  editorSeedItems.value = editorPreset.value.items
  showEditor.value = true
}

const openEditPreset = () => {
  if (!selectedPreset.value) {
    return
  }
  editingPresetId.value = selectedPreset.value.id
  editorCreatingFromPreset.value = false
  editorPreset.value = {
    id: selectedPreset.value.id,
    name: selectedPreset.value.name,
    items: {
      coreItems: [...selectedPreset.value.items.coreItems],
      situationalItems: [...selectedPreset.value.items.situationalItems]
    }
  }
  editorSeedItems.value = editorPreset.value.items
  showEditor.value = true
}

const writePresetFiles = async (
  preset: GlobalItemPreset,
  championIds: number[],
  requestedModes?: GlobalItemPresetMode[]
) => {
  let written = 0
  for (const championId of [...new Set(championIds)]) {
    const assignedModes = preset.assignments
      .filter((assignment) => assignment.championId === championId)
      .map((assignment) => assignment.mode)
    const modes = [
      ...new Set(
        requestedModes?.length ? requestedModes : assignedModes.length ? assignedModes : ['ranked']
      )
    ] as GlobalItemPresetMode[]

    for (const gameMode of modes) {
      const success = await writeConfiguredItemSet(preset.items, {
        championId,
        id: preset.id,
        name: preset.name,
        scope: 'global',
        gameMode,
        gameModeName: String(
          modeOptions.value.find((option) => option.value === gameMode)?.label ?? gameMode
        ),
        silent: true
      })
      if (success) {
        written += 1
      }
    }
  }
  return written
}

const saveVisualItems = async () => {
  if (
    !selectedPreset.value ||
    visualPresetId.value !== selectedPreset.value.id ||
    !visualItems.value.coreItems.length
  ) {
    return
  }

  const nextPreset = clonePreset(selectedPreset.value)
  nextPreset.items = normalizeChampionItemBuild(visualItems.value)
  if (!(await persistPreset(nextPreset))) {
    return
  }

  visualItems.value = {
    coreItems: [...nextPreset.items.coreItems],
    situationalItems: [...nextPreset.items.situationalItems]
  }
  message.success(t('itemLoadouts.visual.itemsSaved'))

  if (!nextPreset.installedChampionIds.length) {
    return
  }

  if (!leagueClient.isConnected) {
    message.warning(t('itemLoadouts.syncNeedsClient'))
    return
  }

  isWriting.value = true
  try {
    const written = await writePresetFiles(nextPreset, nextPreset.installedChampionIds)
    message.success(t('itemLoadouts.syncedFiles', { count: written }))
  } finally {
    isWriting.value = false
  }
}

const saveEditorPreset = async (itemPreset: ChampionItemPreset) => {
  const previous = editingPresetId.value
    ? autoChampConfigStore.settings.globalItemPresets[editingPresetId.value]
    : undefined
  const nextPreset: GlobalItemPreset = {
    id: itemPreset.id,
    name: itemPreset.name,
    items: itemPreset.items,
    assignments: previous?.assignments.map((assignment) => ({ ...assignment })) ?? [],
    installedChampionIds: [...(previous?.installedChampionIds ?? [])]
  }

  if (!(await persistPreset(nextPreset))) {
    return
  }

  selectedPresetId.value = nextPreset.id
  showEditor.value = false
  editorCreatingFromPreset.value = false
  message.success(t('itemLoadouts.saved'))

  if (previous?.installedChampionIds.length) {
    if (!leagueClient.isConnected) {
      message.warning(t('itemLoadouts.syncNeedsClient'))
      return
    }
    isWriting.value = true
    try {
      const written = await writePresetFiles(nextPreset, previous.installedChampionIds)
      message.success(t('itemLoadouts.syncedFiles', { count: written }))
    } finally {
      isWriting.value = false
    }
  }
}

const addAssignments = async () => {
  if (!selectedPreset.value) {
    return
  }
  const next = clonePreset(selectedPreset.value)
  const assignments = new Map(
    next.assignments.map((assignment) => [
      `${assignment.championId}:${assignment.mode}`,
      assignment
    ])
  )

  for (const championId of newAssignmentChampionIds.value) {
    for (const mode of newAssignmentModes.value) {
      const key = `${championId}:${mode}`
      const previous = assignments.get(key)
      assignments.set(key, {
        championId,
        mode,
        isDefault: newAssignmentsAreDefault.value || previous?.isDefault === true
      })
    }
  }

  next.assignments = [...assignments.values()]
  if (await persistPreset(next)) {
    newAssignmentChampionIds.value = []
    message.success(t('itemLoadouts.assignmentsAdded'))
  }
}

const toggleAssignmentDefault = async (
  assignment: GlobalItemPresetAssignment,
  checked: boolean
) => {
  if (!selectedPreset.value) {
    return
  }
  const next = clonePreset(selectedPreset.value)
  next.assignments = next.assignments.map((candidate) =>
    candidate.championId === assignment.championId && candidate.mode === assignment.mode
      ? { ...candidate, isDefault: checked }
      : candidate
  )
  await persistPreset(next)
}

const removeAssignment = async (assignment: GlobalItemPresetAssignment) => {
  if (!selectedPreset.value) {
    return
  }
  const next = clonePreset(selectedPreset.value)
  next.assignments = next.assignments.filter(
    (candidate) =>
      candidate.championId !== assignment.championId || candidate.mode !== assignment.mode
  )
  await persistPreset(next)
}

const writeSelectedPreset = async () => {
  if (!selectedPreset.value || !writeChampionIds.value.length || !writeModes.value.length) {
    return
  }
  isWriting.value = true
  const snapshot = clonePreset(selectedPreset.value)
  try {
    const assignments = new Map(
      snapshot.assignments.map((assignment) => [
        `${assignment.championId}:${assignment.mode}`,
        assignment
      ])
    )
    for (const championId of writeChampionIds.value) {
      for (const mode of writeModes.value) {
        const key = `${championId}:${mode}`
        if (!assignments.has(key)) {
          assignments.set(key, { championId, mode, isDefault: false })
        }
      }
    }
    snapshot.assignments = [...assignments.values()]

    const written = await writePresetFiles(snapshot, writeChampionIds.value, writeModes.value)
    if (!written) {
      message.error(t('itemLoadouts.writeFailed'))
      return
    }

    snapshot.installedChampionIds = [
      ...new Set([...snapshot.installedChampionIds, ...writeChampionIds.value])
    ]
    await persistPreset(snapshot)
    message.success(t('itemLoadouts.writtenCount', { count: written }))
  } finally {
    isWriting.value = false
  }
}

const globalItemSetUids = (presetId: string, championId: number) => {
  const safeId = presetId.replace(/[^a-zA-Z0-9_-]/g, '_')
  const legacyUid = `akari1-global-${championId}-${safeId}`
  return new Set([legacyUid, ...GLOBAL_ITEM_PRESET_MODES.map((mode) => `${legacyUid}-${mode}`)])
}

const deleteInstalledPresetFiles = async (preset: GlobalItemPreset) => {
  let deleted = 0
  for (const championId of preset.installedChampionIds) {
    const files = await leagueClientApi.listItemSetFiles(championId)
    const managedUids = globalItemSetUids(preset.id, championId)
    const fileNames = files.filter((file) => managedUids.has(file.uid)).map((file) => file.fileName)
    if (fileNames.length) {
      deleted += (await leagueClientApi.deleteItemSetFiles(championId, fileNames)).length
    }
  }
  return deleted
}

const deleteSelectedPreset = async () => {
  if (!selectedPreset.value) {
    return false
  }
  const snapshot = clonePreset(selectedPreset.value)
  if (snapshot.installedChampionIds.length && !leagueClient.isConnected) {
    message.error(t('itemLoadouts.deleteNeedsClient'))
    return false
  }

  isDeleting.value = true
  try {
    const deletedFiles = await deleteInstalledPresetFiles(snapshot)
    await autoChampConfig.deleteGlobalItemPreset(snapshot.id)
    selectedPresetId.value = null
    message.success(t('itemLoadouts.deleted', { count: deletedFiles }))
    return true
  } catch (error) {
    message.error(t('itemLoadouts.deleteFailed', { reason: (error as Error).message }))
    return false
  } finally {
    isDeleting.value = false
  }
}

watch(
  presets,
  (nextPresets) => {
    if (!nextPresets.some((preset) => preset.id === selectedPresetId.value)) {
      selectedPresetId.value = nextPresets[0]?.id ?? null
    }
  },
  { immediate: true }
)

watch(
  selectedPreset,
  (preset) => {
    if (preset?.id !== visualPresetId.value || !isVisualItemsDirty.value) {
      resetVisualItems()
    }
    newAssignmentChampionIds.value = []
    writeChampionIds.value = preset
      ? [...new Set(preset.assignments.map((assignment) => assignment.championId))]
      : []
    const assignedModes = preset
      ? [...new Set(preset.assignments.map((assignment) => assignment.mode))]
      : []
    writeModes.value = assignedModes.length ? assignedModes : ['ranked']
  },
  { immediate: true }
)
</script>

<style scoped>
.item-loadout-page {
  display: flex;
  width: 100%;
  height: 100%;
  min-height: 0;
  flex-direction: column;
  overflow: hidden;
  background:
    radial-gradient(circle at 88% -8%, rgb(14 165 233 / 14%), transparent 32%),
    linear-gradient(180deg, rgb(248 250 252 / 82%), transparent 44%);
}

.item-loadout-header {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 14px;
  border-bottom: 1px solid rgb(15 23 42 / 7%);
  padding: 14px clamp(14px, 2.4vw, 24px);
}

.item-loadout-header-icon {
  display: flex;
  width: 44px;
  height: 44px;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  border-radius: 13px;
  background: linear-gradient(145deg, #0284c7, #2563eb);
  color: white;
  box-shadow: 0 10px 24px rgb(2 132 199 / 24%);
}

.item-loadout-header-icon :deep(svg) {
  width: 25px;
  height: 25px;
}

.item-loadout-eyebrow {
  color: #0284c7;
  font-size: 9px;
  font-weight: 800;
  letter-spacing: 0.14em;
}

.item-loadout-header h1,
.item-loadout-detail h2 {
  margin: 0;
  letter-spacing: -0.02em;
}

.item-loadout-header h1 {
  font-size: clamp(17px, 2vw, 21px);
}

.item-loadout-header p,
.item-loadout-detail-heading p {
  margin: 3px 0 0;
  color: rgb(15 23 42 / 55%);
  font-size: 11px;
  line-height: 1.45;
}

.item-loadout-header-actions,
.item-loadout-detail-actions {
  display: flex;
  flex: 0 0 auto;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
}

.item-loadout-status {
  display: flex;
  align-items: center;
  gap: 6px;
  color: rgb(15 23 42 / 55%);
  font-size: 10px;
}

.item-loadout-status-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #94a3b8;
  box-shadow: 0 0 0 3px rgb(148 163 184 / 13%);
}

.item-loadout-status-dot.connected {
  background: #10b981;
  box-shadow: 0 0 0 3px rgb(16 185 129 / 14%);
}

.item-loadout-workspace {
  display: grid;
  min-height: 0;
  flex: 1;
  grid-template-columns: minmax(210px, 260px) minmax(0, 1fr);
  gap: 12px;
  padding: 12px clamp(10px, 1.6vw, 18px) 16px;
}

.item-loadout-library,
.item-loadout-detail,
.item-loadout-no-selection {
  min-height: 0;
  border: 1px solid rgb(15 23 42 / 8%);
  border-radius: 16px;
  background: rgb(255 255 255 / 72%);
  box-shadow: 0 10px 28px rgb(15 23 42 / 5%);
  backdrop-filter: blur(16px);
}

.item-loadout-library {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  padding: 12px;
}

.item-loadout-library-heading {
  display: flex;
  flex-direction: column;
  gap: 9px;
}

.item-loadout-library-heading > div {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
}

.item-loadout-library-heading strong {
  font-size: 13px;
}

.item-loadout-library-heading span {
  color: rgb(15 23 42 / 45%);
  font-size: 10px;
}

.item-loadout-preset-list {
  display: flex;
  min-height: 0;
  flex: 1;
  flex-direction: column;
  gap: 7px;
  overflow-y: auto;
  margin-top: 10px;
  padding-right: 2px;
}

.item-loadout-preset-card {
  width: 100%;
  border: 1px solid rgb(15 23 42 / 8%);
  border-radius: 12px;
  background: rgb(248 250 252 / 72%);
  color: inherit;
  cursor: pointer;
  padding: 10px;
  text-align: left;
  transition: 0.16s ease;
}

.item-loadout-preset-card:hover {
  border-color: rgb(2 132 199 / 30%);
  transform: translateY(-1px);
}

.item-loadout-preset-card.active {
  border-color: rgb(2 132 199 / 52%);
  background: rgb(14 165 233 / 9%);
  box-shadow: inset 3px 0 #0284c7;
}

.item-loadout-preset-card-title,
.item-loadout-preset-meta,
.item-loadout-panel-heading,
.item-loadout-detail-title-row {
  display: flex;
  align-items: center;
}

.item-loadout-preset-card-title {
  min-width: 0;
  justify-content: space-between;
  gap: 6px;
  font-size: 12px;
  font-weight: 700;
}

.item-loadout-preset-card-title > span:first-child {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.item-loadout-preset-icons,
.item-loadout-item-row {
  display: flex;
  min-width: 0;
  flex-wrap: wrap;
  align-items: center;
  gap: 5px;
}

.item-loadout-preset-icons {
  margin-top: 8px;
}

.item-loadout-more {
  color: rgb(15 23 42 / 45%);
  font-size: 10px;
}

.item-loadout-preset-meta {
  justify-content: space-between;
  margin-top: 7px;
  color: rgb(15 23 42 / 46%);
  font-size: 9px;
}

.item-loadout-empty-library,
.item-loadout-no-selection {
  display: flex;
  min-height: 160px;
  flex: 1;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  color: rgb(15 23 42 / 48%);
  font-size: 11px;
  text-align: center;
}

.item-loadout-empty-library > .n-icon,
.item-loadout-no-selection > .n-icon {
  font-size: 34px;
}

.item-loadout-detail {
  overflow-y: auto;
  padding: clamp(14px, 2vw, 20px);
}

.item-loadout-detail-heading {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}

.item-loadout-detail-title-row {
  min-width: 0;
  gap: 8px;
}

.item-loadout-detail-title-row h2 {
  overflow: hidden;
  font-size: 19px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.item-loadout-lower-grid {
  display: grid;
  gap: 10px;
  margin-top: 12px;
}

.item-loadout-lower-grid {
  grid-template-columns: minmax(0, 1.45fr) minmax(230px, 0.55fr);
}

.item-loadout-panel {
  min-width: 0;
  border: 1px solid rgb(15 23 42 / 8%);
  border-radius: 13px;
  background: rgb(248 250 252 / 62%);
  padding: 12px;
}

.item-loadout-panel-heading {
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 10px;
  font-size: 12px;
  font-weight: 700;
}

.item-loadout-panel-heading small {
  display: block;
  margin-top: 2px;
  color: rgb(15 23 42 / 45%);
  font-size: 9px;
  font-weight: 400;
}

.visual-build-panel {
  margin-top: 12px;
}

.visual-build-heading {
  align-items: flex-start;
}

.visual-build-actions {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 6px;
}

.visual-build-error {
  margin-top: 7px;
  color: #dc2626;
  font-size: 9px;
}

.item-loadout-assignment-form {
  display: grid;
  grid-template-columns: minmax(150px, 1.25fr) minmax(120px, 0.8fr);
  gap: 8px;
  align-items: center;
}

.item-loadout-mode-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
  margin-top: 10px;
}

.item-loadout-mode-card {
  --mode-color: #64748b;

  min-width: 0;
  border: 1px solid rgb(15 23 42 / 7%);
  border-radius: 12px;
  background: rgb(255 255 255 / 60%);
  padding: 8px;
}

.item-loadout-mode-card.mode-ranked {
  --mode-color: #f59e0b;
}

.item-loadout-mode-card.mode-aram {
  --mode-color: #0284c7;
}

.item-loadout-mode-card.mode-urf {
  --mode-color: #8b5cf6;
}

.item-loadout-mode-card > header,
.item-loadout-mode-card > header > div,
.item-loadout-champion-actions {
  display: flex;
  align-items: center;
}

.item-loadout-mode-card > header {
  justify-content: space-between;
  gap: 6px;
  padding-bottom: 7px;
  border-bottom: 1px solid rgb(15 23 42 / 6%);
}

.item-loadout-mode-card > header > div {
  min-width: 0;
  gap: 5px;
}

.item-loadout-mode-card > header strong {
  overflow: hidden;
  font-size: 10px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.item-loadout-mode-dot {
  width: 7px;
  height: 7px;
  flex: 0 0 auto;
  border-radius: 50%;
  background: var(--mode-color);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--mode-color) 13%, transparent);
}

.item-loadout-champion-grid {
  display: grid;
  max-height: 238px;
  grid-template-columns: repeat(auto-fill, minmax(76px, 1fr));
  gap: 6px;
  overflow-y: auto;
  margin-top: 8px;
  padding-right: 1px;
}

.item-loadout-champion-tile {
  display: grid;
  min-width: 0;
  justify-items: center;
  gap: 5px;
  border: 1px solid rgb(15 23 42 / 7%);
  border-radius: 11px;
  padding: 7px 5px 5px;
  background: rgb(248 250 252 / 76%);
  transition:
    border-color 0.16s ease,
    box-shadow 0.16s ease;
}

.item-loadout-champion-tile.default {
  border-color: color-mix(in srgb, var(--mode-color) 40%, transparent);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--mode-color) 10%, transparent);
}

.item-loadout-champion-avatar {
  position: relative;
}

.item-loadout-default-badge {
  position: absolute;
  right: -4px;
  bottom: -3px;
  border: 1px solid rgb(255 255 255 / 82%);
  border-radius: 999px;
  padding: 1px 4px;
  background: var(--mode-color);
  color: white;
  font-size: 7px;
  font-weight: 800;
  line-height: 1.35;
}

.item-loadout-written-dot {
  position: absolute;
  top: -3px;
  right: -3px;
  width: 9px;
  height: 9px;
  border: 2px solid white;
  border-radius: 50%;
  background: #22c55e;
}

.item-loadout-champion-tile > strong {
  width: 100%;
  overflow: hidden;
  font-size: 9px;
  text-align: center;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.item-loadout-champion-actions {
  width: 100%;
  justify-content: space-between;
  gap: 2px;
  font-size: 8px;
}

.item-loadout-champion-actions :deep(.n-checkbox__label) {
  padding-left: 3px;
  font-size: 8px;
}

.item-loadout-mode-empty {
  display: flex;
  min-height: 78px;
  align-items: center;
  justify-content: center;
  margin-top: 8px;
  border: 1px dashed rgb(15 23 42 / 10%);
  border-radius: 9px;
  color: rgb(15 23 42 / 38%);
  font-size: 8px;
  text-align: center;
}

.write-panel {
  display: flex;
  flex-direction: column;
  gap: 9px;
}

.write-panel .item-loadout-panel-heading {
  margin-bottom: 1px;
}

.item-loadout-write-note {
  display: flex;
  align-items: flex-start;
  gap: 5px;
  color: rgb(15 23 42 / 46%);
  font-size: 9px;
  line-height: 1.45;
}

.item-loadout-write-note .n-icon {
  margin-top: 1px;
  flex: 0 0 auto;
}

.item-loadout-no-selection h2 {
  color: rgb(15 23 42 / 78%);
  font-size: 16px;
}

.item-loadout-no-selection p {
  max-width: 380px;
  margin: 0;
  line-height: 1.55;
}

:global(.dark) .item-loadout-page {
  background:
    radial-gradient(circle at 88% -8%, rgb(14 165 233 / 18%), transparent 34%),
    linear-gradient(180deg, rgb(24 24 27 / 88%), transparent 46%);
}

:global(.dark) .item-loadout-header,
:global(.dark) .item-loadout-library,
:global(.dark) .item-loadout-detail,
:global(.dark) .item-loadout-no-selection,
:global(.dark) .item-loadout-panel,
:global(.dark) .item-loadout-preset-card,
:global(.dark) .item-loadout-mode-card,
:global(.dark) .item-loadout-champion-tile {
  border-color: rgb(255 255 255 / 8%);
}

:global(.dark) .item-loadout-library,
:global(.dark) .item-loadout-detail,
:global(.dark) .item-loadout-no-selection {
  background: rgb(24 24 27 / 72%);
}

:global(.dark) .item-loadout-panel,
:global(.dark) .item-loadout-preset-card,
:global(.dark) .item-loadout-mode-card,
:global(.dark) .item-loadout-champion-tile {
  background: rgb(255 255 255 / 3.5%);
}

:global(.dark) .item-loadout-mode-card > header {
  border-color: rgb(255 255 255 / 7%);
}

:global(.dark) .item-loadout-default-badge,
:global(.dark) .item-loadout-written-dot {
  border-color: rgb(39 39 42 / 90%);
}

:global(.dark) .item-loadout-mode-empty {
  border-color: rgb(255 255 255 / 10%);
  color: rgb(255 255 255 / 38%);
}

:global(.dark) .item-loadout-header p,
:global(.dark) .item-loadout-detail-heading p,
:global(.dark) .item-loadout-status,
:global(.dark) .item-loadout-library-heading span,
:global(.dark) .item-loadout-preset-meta,
:global(.dark) .item-loadout-panel-heading small,
:global(.dark) .item-loadout-write-note,
:global(.dark) .item-loadout-empty-library,
:global(.dark) .item-loadout-no-selection,
:global(.dark) .item-loadout-panel-empty {
  color: rgb(255 255 255 / 48%);
}

@media (max-width: 960px) {
  .item-loadout-header {
    align-items: flex-start;
  }

  .item-loadout-header-actions {
    max-width: 280px;
  }

  .item-loadout-workspace {
    grid-template-columns: minmax(190px, 220px) minmax(0, 1fr);
  }

  .item-loadout-lower-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 700px) {
  .item-loadout-header {
    flex-wrap: wrap;
  }

  .item-loadout-header-actions {
    width: 100%;
    max-width: none;
    justify-content: flex-start;
    padding-left: 58px;
  }

  .item-loadout-workspace {
    display: flex;
    overflow-y: auto;
    flex-direction: column;
  }

  .item-loadout-library {
    min-height: 180px;
    max-height: 240px;
  }

  .item-loadout-detail {
    overflow: visible;
  }

  .item-loadout-detail-heading {
    flex-direction: column;
  }

  .item-loadout-detail-actions {
    justify-content: flex-start;
  }

  .item-loadout-assignment-form {
    grid-template-columns: 1fr;
  }

  .item-loadout-mode-grid {
    grid-template-columns: 1fr;
  }
}
</style>
