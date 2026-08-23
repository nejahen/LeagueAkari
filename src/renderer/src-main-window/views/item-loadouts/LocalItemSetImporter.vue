<template>
  <NModal
    v-model:show="show"
    preset="card"
    size="small"
    class="local-item-import-modal"
    transform-origin="center"
    :mask-closable="false"
  >
    <template #header>
      <div class="local-item-import-title">
        <NIcon><FolderOpenIcon /></NIcon>
        <div>
          <strong>{{ t('itemLoadouts.localImport.title') }}</strong>
          <span>{{ t('itemLoadouts.localImport.description') }}</span>
        </div>
      </div>
    </template>

    <div class="local-item-import-content">
      <div class="local-item-import-toolbar">
        <NInput
          v-model:value="search"
          size="small"
          clearable
          :placeholder="t('itemLoadouts.localImport.search')"
        >
          <template #prefix>
            <NIcon><SearchIcon /></NIcon>
          </template>
        </NInput>
        <NButton size="small" secondary :loading="loading" :disabled="deleting" @click="loadFiles">
          <template #icon>
            <NIcon><RefreshIcon /></NIcon>
          </template>
          {{ t('itemLoadouts.localImport.refresh') }}
        </NButton>
      </div>

      <div v-if="scanResult?.targetPath" class="local-item-import-path">
        <span>{{ t('itemLoadouts.localImport.sourceDirectory') }}</span>
        <code :title="scanResult.targetPath">{{ scanResult.targetPath }}</code>
      </div>

      <NAlert v-if="loadError" type="warning" :show-icon="true">
        {{ loadError }}
      </NAlert>

      <div v-if="loading && !scanResult" class="local-item-import-loading">
        <NSpin size="medium" />
        <span>{{ t('itemLoadouts.localImport.scanning') }}</span>
      </div>

      <div v-else-if="scanResult" class="local-item-import-workspace">
        <aside class="local-item-import-files">
          <div class="local-item-import-section-heading">
            <div class="local-item-import-section-heading-copy">
              <strong>{{ t('itemLoadouts.localImport.files') }}</strong>
              <span>{{
                t('itemLoadouts.localImport.fileCount', { count: filteredFiles.length })
              }}</span>
            </div>
            <NCheckbox
              :checked="allFilteredFilesSelected"
              :indeterminate="someFilteredFilesSelected"
              :disabled="deleting || !filteredFiles.length"
              @update:checked="toggleAllFilteredFiles"
            >
              {{ t('itemLoadouts.localImport.selectAll') }}
            </NCheckbox>
          </div>

          <div v-if="filteredFiles.length" class="local-item-import-file-list">
            <div
              v-for="file in filteredFiles"
              :key="file.fileName"
              class="local-item-import-file-entry"
            >
              <NCheckbox
                :checked="selectedFileNameSet.has(file.fileName)"
                :disabled="deleting"
                :aria-label="t('itemLoadouts.localImport.selectForDelete', { name: file.title })"
                @update:checked="(checked) => toggleFileForDeletion(file.fileName, checked)"
              />
              <button
                type="button"
                :class="['local-item-import-file', { active: file.fileName === selectedFileName }]"
                @click="selectFile(file.fileName)"
              >
                <div class="local-item-import-file-heading">
                  <span>{{ file.title }}</span>
                  <NTag size="tiny" :type="file.managedByAkari ? 'info' : 'default'">
                    {{
                      file.managedByAkari
                        ? t('itemLoadouts.localImport.sourceGenerated')
                        : t('itemLoadouts.localImport.sourceLocal')
                    }}
                  </NTag>
                </div>
                <code>{{ file.fileName }}</code>
                <div class="local-item-import-file-meta">
                  <span>{{
                    t('itemLoadouts.localImport.blockCount', { count: file.blocks.length })
                  }}</span>
                  <span>{{ formatModifiedAt(file.modifiedAt) }}</span>
                </div>
                <span v-if="!file.readable" class="local-item-import-file-error">
                  {{ t('itemLoadouts.localImport.invalidJson') }}
                </span>
                <span
                  v-else-if="!file.blocks.some((block) => block.itemIds.length)"
                  class="local-item-import-file-error"
                >
                  {{ t('itemLoadouts.localImport.noValidBlocks') }}
                </span>
              </button>
            </div>
          </div>

          <NEmpty
            v-else
            size="small"
            :description="
              search
                ? t('itemLoadouts.localImport.noSearchResult')
                : t('itemLoadouts.localImport.noFiles')
            "
          />
        </aside>

        <section v-if="selectedFile" class="local-item-import-blocks">
          <div class="local-item-import-selected-heading">
            <div class="min-w-0">
              <h3>{{ selectedFile.title }}</h3>
              <p>{{ selectedFile.fileName }}</p>
            </div>
            <div class="local-item-import-selected-tags">
              <NTag size="small" :bordered="false">
                {{ championScope(selectedFile.associatedChampionIds) }}
              </NTag>
              <NTag size="small" :bordered="false">
                {{ mapScope(selectedFile) }}
              </NTag>
            </div>
          </div>

          <NAlert type="info" :show-icon="true">
            {{ t('itemLoadouts.localImport.selectionHint') }}
          </NAlert>

          <div class="local-item-import-block-list">
            <article
              v-for="(block, index) in selectedFile.blocks"
              :key="`${selectedFile.fileName}:${index}`"
              :class="[
                'local-item-import-block',
                {
                  core: primaryBlockIndex === index,
                  disabled: !block.itemIds.length
                }
              ]"
            >
              <div class="local-item-import-block-heading">
                <div>
                  <strong>{{ block.title }}</strong>
                  <span>{{
                    t('itemLoadouts.localImport.itemCount', { count: block.itemIds.length })
                  }}</span>
                </div>
                <div class="local-item-import-block-actions">
                  <NTag v-if="primaryBlockIndex === index" size="small" type="success">
                    {{ t('itemLoadouts.localImport.selectedCore') }}
                  </NTag>
                  <NButton
                    v-else
                    size="tiny"
                    secondary
                    :disabled="!block.itemIds.length"
                    @click="selectCoreBlock(index)"
                  >
                    {{ t('itemLoadouts.localImport.setAsCore') }}
                  </NButton>
                  <NCheckbox
                    :checked="situationalBlockIndexes.includes(index)"
                    :disabled="primaryBlockIndex === index || !block.itemIds.length"
                    @update:checked="(checked) => toggleSituationalBlock(index, checked)"
                  >
                    {{ t('itemLoadouts.localImport.addAsSituational') }}
                  </NCheckbox>
                </div>
              </div>

              <div v-if="block.itemIds.length" class="local-item-import-items">
                <ItemDisplay
                  v-for="itemId in block.itemIds.slice(0, 12)"
                  :key="itemId"
                  :item-id="itemId"
                  :size="36"
                />
                <span v-if="block.itemIds.length > 12" class="local-item-import-more">
                  +{{ block.itemIds.length - 12 }}
                </span>
              </div>
              <div v-else class="local-item-import-empty-block">
                {{ t('itemLoadouts.localImport.emptyBlock') }}
              </div>
            </article>
          </div>
        </section>

        <section v-else class="local-item-import-no-selection">
          <NIcon><FolderOpenIcon /></NIcon>
          <span>{{ t('itemLoadouts.localImport.selectFile') }}</span>
        </section>
      </div>
    </div>

    <template #footer>
      <div class="local-item-import-footer">
        <span>{{ t('itemLoadouts.localImport.copyNote') }}</span>
        <div>
          <NPopconfirm
            :positive-text="t('itemLoadouts.localImport.confirmDelete')"
            :negative-text="t('itemLoadouts.cancel')"
            @positive-click="deleteSelectedFiles"
          >
            <template #trigger>
              <NButton
                size="small"
                secondary
                type="error"
                :disabled="!selectedFileNames.length"
                :loading="deleting"
              >
                <template #icon>
                  <NIcon><TrashIcon /></NIcon>
                </template>
                {{
                  t('itemLoadouts.localImport.deleteSelected', {
                    count: selectedFileNames.length
                  })
                }}
              </NButton>
            </template>
            {{
              t('itemLoadouts.localImport.deleteConfirm', {
                count: selectedFileNames.length
              })
            }}
          </NPopconfirm>
          <NButton size="small" :disabled="deleting" @click="show = false">
            {{ t('itemLoadouts.cancel') }}
          </NButton>
          <NButton
            size="small"
            type="primary"
            :disabled="deleting || !canImport"
            @click="handleImport"
          >
            {{ t('itemLoadouts.localImport.importAndEdit') }}
          </NButton>
        </div>
      </div>
    </template>
  </NModal>
</template>

<script setup lang="ts">
import ItemDisplay from '@renderer-shared/components/widgets/ItemDisplay.vue'
import { useAkariResourceProvider } from '@renderer-shared/providers/akari-resource'
import { useInstance } from '@renderer-shared/shards'
import { LeagueClientRenderer } from '@renderer-shared/shards/league-client'
import { useLeagueClientStore } from '@renderer-shared/shards/league-client/store'
import type { ChampionItemBuildConfig } from '@shared/shards/auto-champ-config'
import type { LocalItemSetFileSummary, LocalItemSetScanResult } from '@shared/shards/league-client'
import {
  FolderOpenOutline as FolderOpenIcon,
  RefreshOutline as RefreshIcon,
  SearchOutline as SearchIcon,
  TrashOutline as TrashIcon
} from '@vicons/ionicons5'
import { useTranslation } from 'i18next-vue'
import {
  NAlert,
  NButton,
  NCheckbox,
  NEmpty,
  NIcon,
  NInput,
  NModal,
  NPopconfirm,
  NSpin,
  NTag,
  useMessage
} from 'naive-ui'
import { computed, ref, watch } from 'vue'

const emit = defineEmits<{
  importPlan: [draft: { name: string; items: ChampionItemBuildConfig }]
}>()

const show = defineModel<boolean>('show', { default: false })
const { t } = useTranslation()
const resources = useAkariResourceProvider()
const leagueClient = useLeagueClientStore()
const leagueClientApi = useInstance(LeagueClientRenderer)
const message = useMessage()

const scanResult = ref<LocalItemSetScanResult | null>(null)
const loading = ref(false)
const deleting = ref(false)
const loadError = ref('')
const search = ref('')
const selectedFileName = ref<string | null>(null)
const selectedFileNames = ref<string[]>([])
const primaryBlockIndex = ref<number | null>(null)
const situationalBlockIndexes = ref<number[]>([])

const filteredFiles = computed(() => {
  const query = search.value.trim().toLocaleLowerCase()
  if (!query) {
    return scanResult.value?.files ?? []
  }

  return (scanResult.value?.files ?? []).filter((file) =>
    [file.title, file.fileName, ...file.blocks.map((block) => block.title)]
      .join(' ')
      .toLocaleLowerCase()
      .includes(query)
  )
})

const selectedFile = computed(
  () => scanResult.value?.files.find((file) => file.fileName === selectedFileName.value) ?? null
)

const selectedFileNameSet = computed(() => new Set(selectedFileNames.value))

const allFilteredFilesSelected = computed(
  () =>
    filteredFiles.value.length > 0 &&
    filteredFiles.value.every((file) => selectedFileNameSet.value.has(file.fileName))
)

const someFilteredFilesSelected = computed(
  () =>
    !allFilteredFilesSelected.value &&
    filteredFiles.value.some((file) => selectedFileNameSet.value.has(file.fileName))
)

const canImport = computed(() => {
  if (!selectedFile.value || primaryBlockIndex.value === null) {
    return false
  }

  return Boolean(selectedFile.value.blocks[primaryBlockIndex.value]?.itemIds.length)
})

const selectFile = (fileName: string) => {
  selectedFileName.value = fileName
  const file = scanResult.value?.files.find((candidate) => candidate.fileName === fileName)
  primaryBlockIndex.value = file?.blocks.findIndex((block) => block.itemIds.length) ?? -1
  if (primaryBlockIndex.value < 0) {
    primaryBlockIndex.value = null
  }
  situationalBlockIndexes.value = []
}

const selectCoreBlock = (index: number) => {
  primaryBlockIndex.value = index
  situationalBlockIndexes.value = situationalBlockIndexes.value.filter(
    (candidate) => candidate !== index
  )
}

const toggleSituationalBlock = (index: number, checked: boolean) => {
  const selected = new Set(situationalBlockIndexes.value)
  if (checked) {
    selected.add(index)
  } else {
    selected.delete(index)
  }
  situationalBlockIndexes.value = [...selected].toSorted((left, right) => left - right)
}

const toggleFileForDeletion = (fileName: string, checked: boolean) => {
  const selected = new Set(selectedFileNames.value)
  if (checked) {
    selected.add(fileName)
  } else {
    selected.delete(fileName)
  }
  selectedFileNames.value = [...selected]
}

const toggleAllFilteredFiles = (checked: boolean) => {
  const selected = new Set(selectedFileNames.value)
  for (const file of filteredFiles.value) {
    if (checked) {
      selected.add(file.fileName)
    } else {
      selected.delete(file.fileName)
    }
  }
  selectedFileNames.value = [...selected]
}

const selectFirstImportableFile = () => {
  const previous = scanResult.value?.files.find(
    (file) =>
      file.fileName === selectedFileName.value && file.blocks.some((block) => block.itemIds.length)
  )
  const next =
    previous ??
    scanResult.value?.files.find((file) => file.blocks.some((block) => block.itemIds.length))

  if (next) {
    selectFile(next.fileName)
  } else {
    selectedFileName.value = null
    primaryBlockIndex.value = null
    situationalBlockIndexes.value = []
  }
}

const loadFiles = async () => {
  loadError.value = ''
  if (!leagueClient.isConnected) {
    scanResult.value = null
    loadError.value = t('itemLoadouts.localImport.connectClient')
    return
  }

  loading.value = true
  try {
    const result = await leagueClientApi.listLocalItemSetFiles()
    scanResult.value = result
    const availableFileNames = new Set(result.files.map((file) => file.fileName))
    selectedFileNames.value = selectedFileNames.value.filter((fileName) =>
      availableFileNames.has(fileName)
    )
    selectFirstImportableFile()
  } catch (error) {
    scanResult.value = null
    loadError.value = t('itemLoadouts.localImport.scanFailed', {
      reason: (error as Error).message
    })
  } finally {
    loading.value = false
  }
}

const deleteSelectedFiles = async () => {
  const fileNames = [...selectedFileNames.value]
  if (!fileNames.length) {
    return false
  }

  deleting.value = true
  try {
    const deletedFileNames = await leagueClientApi.deleteLocalItemSetFiles(fileNames)
    const deleted = new Set(deletedFileNames)
    selectedFileNames.value = selectedFileNames.value.filter((fileName) => !deleted.has(fileName))
    message.success(
      t('itemLoadouts.localImport.deleted', {
        count: deletedFileNames.length
      })
    )
  } catch (error) {
    message.error(
      t('itemLoadouts.localImport.deleteFailed', {
        reason: (error as Error).message
      })
    )
    await loadFiles()
    return false
  } finally {
    deleting.value = false
  }

  await loadFiles()
  return true
}

const championScope = (championIds: number[]) => {
  if (!championIds.length) {
    return t('itemLoadouts.localImport.allChampions')
  }

  const names = championIds.map(
    (championId) => resources.champions.name(championId) || championId.toString()
  )
  return names.length <= 3
    ? names.join('、')
    : t('itemLoadouts.localImport.championCount', { count: names.length })
}

const mapScope = (file: LocalItemSetFileSummary) => {
  const parts = [file.map, file.mode].filter(Boolean)
  if (parts.length) {
    return parts.join(' · ')
  }
  if (file.associatedMapIds.length) {
    return file.associatedMapIds.map(String).join(', ')
  }
  return t('itemLoadouts.localImport.allMaps')
}

const formatModifiedAt = (modifiedAt: number) => {
  return new Date(modifiedAt).toLocaleString(undefined, {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

const handleImport = () => {
  const file = selectedFile.value
  const coreIndex = primaryBlockIndex.value
  if (!file || coreIndex === null) {
    return
  }

  const coreBlock = file.blocks[coreIndex]
  if (!coreBlock?.itemIds.length) {
    return
  }

  const coreItems = [...coreBlock.itemIds]
  const coreItemIds = new Set(coreItems)
  const situationalItems = [
    ...new Set(situationalBlockIndexes.value.flatMap((index) => file.blocks[index]?.itemIds ?? []))
  ].filter((itemId) => !coreItemIds.has(itemId))
  const name =
    file.blocks.length > 1 && coreBlock.title ? `${file.title} · ${coreBlock.title}` : file.title

  emit('importPlan', {
    name,
    items: { coreItems, situationalItems }
  })
  show.value = false
}

watch(
  show,
  (visible) => {
    if (visible) {
      search.value = ''
      selectedFileNames.value = []
      void loadFiles()
    }
  },
  { immediate: true }
)

watch(
  () => leagueClient.isConnected,
  (connected) => {
    if (connected && show.value && !scanResult.value) {
      void loadFiles()
    }
  }
)
</script>

<style scoped>
:global(.local-item-import-modal) {
  width: min(980px, calc(100vw - 28px)) !important;
  max-width: calc(100vw - 28px) !important;
  border: 1px solid rgb(15 23 42 / 10%);
  border-radius: 16px;
  box-shadow: 0 24px 64px rgb(15 23 42 / 24%);
}

.local-item-import-title,
.local-item-import-toolbar,
.local-item-import-file-heading,
.local-item-import-file-meta,
.local-item-import-selected-heading,
.local-item-import-selected-tags,
.local-item-import-block-heading,
.local-item-import-block-actions,
.local-item-import-items,
.local-item-import-footer,
.local-item-import-footer > div {
  display: flex;
  align-items: center;
}

.local-item-import-title {
  gap: 10px;
}

.local-item-import-title > .n-icon {
  color: #0284c7;
  font-size: 25px;
}

.local-item-import-title div {
  display: grid;
  gap: 2px;
}

.local-item-import-title span {
  color: rgb(15 23 42 / 52%);
  font-size: 11px;
  font-weight: 400;
}

.local-item-import-content {
  display: grid;
  max-height: calc(100vh - 170px);
  min-height: min(560px, calc(100vh - 170px));
  gap: 10px;
  overflow: hidden;
}

.local-item-import-toolbar {
  gap: 8px;
}

.local-item-import-toolbar .n-input {
  min-width: 0;
  flex: 1;
}

.local-item-import-path {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: center;
  gap: 8px;
  color: rgb(15 23 42 / 52%);
  font-size: 10px;
}

.local-item-import-path code {
  overflow: hidden;
  color: rgb(15 23 42 / 72%);
  font-family: Consolas, monospace;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.local-item-import-loading,
.local-item-import-no-selection {
  display: flex;
  min-height: 260px;
  align-items: center;
  justify-content: center;
  gap: 10px;
  color: rgb(15 23 42 / 48%);
}

.local-item-import-workspace {
  display: grid;
  min-height: 0;
  grid-template-columns: minmax(210px, 0.72fr) minmax(0, 1.72fr);
  gap: 10px;
  overflow: hidden;
}

.local-item-import-files,
.local-item-import-blocks,
.local-item-import-no-selection {
  min-height: 0;
  border: 1px solid rgb(15 23 42 / 8%);
  border-radius: 12px;
  background: rgb(248 250 252 / 72%);
}

.local-item-import-files,
.local-item-import-blocks {
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.local-item-import-section-heading {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 10px 11px 8px;
  font-size: 11px;
}

.local-item-import-section-heading-copy {
  display: flex;
  min-width: 0;
  align-items: baseline;
  gap: 6px;
}

.local-item-import-section-heading-copy span {
  color: rgb(15 23 42 / 45%);
  font-size: 9px;
}

.local-item-import-section-heading :deep(.n-checkbox__label) {
  padding-left: 5px;
  font-size: 10px;
}

.local-item-import-file-list,
.local-item-import-block-list {
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
}

.local-item-import-file-list {
  display: grid;
  align-content: start;
  gap: 6px;
  padding: 0 7px 8px;
}

.local-item-import-file-entry {
  position: relative;
  min-width: 0;
}

.local-item-import-file-entry > .n-checkbox {
  position: absolute;
  z-index: 1;
  top: 9px;
  left: 9px;
}

.local-item-import-file {
  display: grid;
  width: 100%;
  gap: 4px;
  border: 1px solid rgb(15 23 42 / 7%);
  border-radius: 10px;
  padding: 8px 8px 8px 34px;
  background: white;
  color: inherit;
  text-align: left;
  transition:
    border-color 0.16s ease,
    background 0.16s ease,
    box-shadow 0.16s ease;
}

.local-item-import-file:hover,
.local-item-import-file.active {
  border-color: rgb(2 132 199 / 38%);
  background: rgb(240 249 255 / 92%);
}

.local-item-import-file.active {
  box-shadow: inset 3px 0 #0284c7;
}

.local-item-import-file-heading {
  min-width: 0;
  justify-content: space-between;
  gap: 6px;
}

.local-item-import-file-heading > span:first-child {
  overflow: hidden;
  font-size: 11px;
  font-weight: 700;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.local-item-import-file code {
  overflow: hidden;
  color: rgb(15 23 42 / 47%);
  font-size: 9px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.local-item-import-file-meta {
  justify-content: space-between;
  color: rgb(15 23 42 / 42%);
  font-size: 9px;
}

.local-item-import-file-error {
  color: #dc2626;
  font-size: 9px;
}

.local-item-import-blocks {
  padding: 10px;
  gap: 9px;
}

.local-item-import-selected-heading {
  flex: 0 0 auto;
  justify-content: space-between;
  gap: 10px;
}

.local-item-import-selected-heading h3,
.local-item-import-selected-heading p {
  overflow: hidden;
  margin: 0;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.local-item-import-selected-heading h3 {
  font-size: 14px;
}

.local-item-import-selected-heading p {
  margin-top: 2px;
  color: rgb(15 23 42 / 47%);
  font-size: 9px;
}

.local-item-import-selected-tags {
  flex: 0 1 auto;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 5px;
}

.local-item-import-block-list {
  display: grid;
  align-content: start;
  gap: 7px;
  padding-right: 2px;
}

.local-item-import-block {
  display: grid;
  gap: 8px;
  border: 1px solid rgb(15 23 42 / 8%);
  border-radius: 11px;
  padding: 9px;
  background: white;
}

.local-item-import-block.core {
  border-color: rgb(34 197 94 / 42%);
  background: rgb(240 253 244 / 58%);
  box-shadow: inset 3px 0 #22c55e;
}

.local-item-import-block.disabled {
  opacity: 0.58;
}

.local-item-import-block-heading {
  min-width: 0;
  justify-content: space-between;
  gap: 8px;
}

.local-item-import-block-heading > div:first-child {
  display: grid;
  min-width: 0;
  gap: 1px;
}

.local-item-import-block-heading strong {
  overflow: hidden;
  font-size: 11px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.local-item-import-block-heading span {
  color: rgb(15 23 42 / 45%);
  font-size: 9px;
}

.local-item-import-block-actions {
  flex: 0 0 auto;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 6px;
}

.local-item-import-items {
  flex-wrap: wrap;
  gap: 5px;
}

.local-item-import-items :deep(.item-display) {
  border-radius: 7px;
}

.local-item-import-more,
.local-item-import-empty-block {
  color: rgb(15 23 42 / 46%);
  font-size: 10px;
}

.local-item-import-more {
  display: flex;
  width: 36px;
  height: 36px;
  align-items: center;
  justify-content: center;
  border-radius: 7px;
  background: rgb(15 23 42 / 6%);
  font-weight: 700;
}

.local-item-import-no-selection {
  flex-direction: column;
}

.local-item-import-no-selection .n-icon {
  font-size: 34px;
}

.local-item-import-footer {
  justify-content: space-between;
  gap: 12px;
}

.local-item-import-footer > span {
  color: rgb(15 23 42 / 48%);
  font-size: 10px;
}

.local-item-import-footer > div {
  flex: 0 0 auto;
  gap: 8px;
}

:global([data-theme='dark']) .local-item-import-title span,
:global([data-theme='dark']) .local-item-import-path,
:global([data-theme='dark']) .local-item-import-path code,
:global([data-theme='dark']) .local-item-import-section-heading-copy span,
:global([data-theme='dark']) .local-item-import-loading,
:global([data-theme='dark']) .local-item-import-no-selection,
:global([data-theme='dark']) .local-item-import-file code,
:global([data-theme='dark']) .local-item-import-file-meta,
:global([data-theme='dark']) .local-item-import-selected-heading p,
:global([data-theme='dark']) .local-item-import-block-heading span,
:global([data-theme='dark']) .local-item-import-more,
:global([data-theme='dark']) .local-item-import-empty-block,
:global([data-theme='dark']) .local-item-import-footer > span {
  color: rgb(255 255 255 / 48%);
}

:global([data-theme='dark']) .local-item-import-files,
:global([data-theme='dark']) .local-item-import-blocks,
:global([data-theme='dark']) .local-item-import-no-selection,
:global([data-theme='dark']) .local-item-import-file,
:global([data-theme='dark']) .local-item-import-block {
  border-color: rgb(255 255 255 / 9%);
  background: rgb(39 39 42 / 82%);
}

:global([data-theme='dark']) .local-item-import-file:hover,
:global([data-theme='dark']) .local-item-import-file.active {
  border-color: rgb(56 189 248 / 38%);
  background: rgb(12 74 110 / 26%);
}

:global([data-theme='dark']) .local-item-import-block.core {
  border-color: rgb(74 222 128 / 38%);
  background: rgb(20 83 45 / 25%);
}

:global([data-theme='dark']) .local-item-import-more {
  background: rgb(255 255 255 / 7%);
}

@media (max-width: 720px) {
  .local-item-import-content {
    min-height: 0;
    overflow-y: auto;
  }

  .local-item-import-workspace {
    display: flex;
    overflow: visible;
    flex-direction: column;
  }

  .local-item-import-files {
    max-height: 190px;
  }

  .local-item-import-blocks {
    min-height: 260px;
    overflow: visible;
  }

  .local-item-import-block-list {
    overflow: visible;
  }

  .local-item-import-selected-heading,
  .local-item-import-block-heading,
  .local-item-import-footer {
    align-items: flex-start;
    flex-direction: column;
  }

  .local-item-import-selected-tags,
  .local-item-import-block-actions {
    justify-content: flex-start;
  }

  .local-item-import-footer > div {
    width: 100%;
    justify-content: flex-end;
  }
}
</style>
