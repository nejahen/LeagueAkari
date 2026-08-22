<template>
  <NModal
    v-model:show="show"
    preset="card"
    size="small"
    class="installed-item-set-manager-modal"
    transform-origin="center"
    :mask-closable="!isDeleting"
  >
    <template #header>
      {{
        championId === null
          ? t('itemLoadouts.installed.allTitle')
          : t('itemLoadouts.installed.title')
      }}
    </template>

    <div class="mb-3 flex flex-wrap items-start justify-between gap-2 text-xs">
      <span class="max-w-[480px] text-black/60 dark:text-white/60">
        {{
          championId === null
            ? t('itemLoadouts.installed.allDescription')
            : t('itemLoadouts.installed.description')
        }}
      </span>
      <NButton size="tiny" secondary :loading="isLoading" @click="refresh">
        {{ t('itemLoadouts.installed.refresh') }}
      </NButton>
    </div>

    <div v-if="loadError" class="rounded bg-red-500/10 px-3 py-2 text-xs text-red-600">
      {{ loadError }}
    </div>

    <NSpin v-else :show="isLoading">
      <div class="installed-item-set-manager-content min-w-0 overflow-y-auto pr-1">
        <div
          v-if="files.length"
          class="mb-2 flex flex-wrap items-center justify-between gap-2 border-b border-black/10 pb-2 text-xs dark:border-white/10"
        >
          <NCheckbox
            :checked="allSelected"
            :indeterminate="someSelected"
            @update:checked="toggleAll"
          >
            {{ t('itemLoadouts.installed.selectAll') }}
          </NCheckbox>
          <span class="text-black/50 dark:text-white/50">
            {{
              t('itemLoadouts.installed.count', {
                count: files.length,
                selected: selectedFileNames.length
              })
            }}
          </span>
        </div>

        <div v-if="files.length" class="flex flex-col gap-2">
          <div
            v-for="file in files"
            :key="file.fileName"
            class="rounded border border-black/10 bg-black/[0.025] p-2.5 dark:border-white/10 dark:bg-white/[0.035]"
          >
            <div class="flex min-w-0 items-start gap-2">
              <NCheckbox
                class="mt-0.5 shrink-0"
                :checked="selectedFileNames.includes(file.fileName)"
                @update:checked="(checked) => toggleFile(file.fileName, checked)"
              />
              <div class="min-w-0 flex-1">
                <div class="truncate text-[13px] font-bold" :title="file.title">
                  {{ file.title }}
                </div>
                <div class="mt-0.5 text-[10px] break-all text-black/45 dark:text-white/45">
                  {{ file.fileName }}
                </div>
                <div class="mt-0.5 text-[10px] text-black/45 dark:text-white/45">
                  <span v-if="championId === null" class="mr-2">
                    {{ championName(file.championId) }}
                  </span>
                  {{ formatModifiedAt(file.modifiedAt) }}
                  <span v-if="!file.readable" class="ml-2 text-orange-600 dark:text-orange-400">
                    {{ t('itemLoadouts.installed.unreadable') }}
                  </span>
                </div>
              </div>
            </div>

            <div v-if="file.blocks.length" class="mt-2 flex min-w-0 flex-col gap-1.5 pl-6">
              <div
                v-for="(block, blockIndex) in file.blocks"
                :key="`${file.fileName}-${blockIndex}`"
                class="grid min-w-0 grid-cols-[minmax(56px,auto)_1fr] items-center gap-x-2"
              >
                <span class="truncate text-[10px] text-black/55 dark:text-white/55">
                  {{ block.title }}
                </span>
                <div class="installed-item-set-icons flex min-w-0 flex-wrap items-center">
                  <ItemDisplay
                    v-for="(itemId, itemIndex) in block.itemIds"
                    :key="`${file.fileName}-${blockIndex}-${itemId}-${itemIndex}`"
                    :item-id="itemId"
                    :size="22"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        <div
          v-else-if="!isLoading"
          class="rounded bg-black/5 px-3 py-8 text-center text-xs text-black/55 dark:bg-white/5 dark:text-white/55"
        >
          {{ t('itemLoadouts.installed.empty') }}
        </div>
      </div>
    </NSpin>

    <template #footer>
      <div class="flex flex-wrap justify-end gap-2">
        <NButton size="small" :disabled="isDeleting" @click="show = false">
          {{ t('itemLoadouts.installed.close') }}
        </NButton>
        <NPopconfirm
          :positive-text="t('itemLoadouts.installed.delete')"
          :negative-text="t('itemLoadouts.cancel')"
          :disabled="!selectedFileNames.length || isDeleting"
          @positive-click="deleteSelected"
        >
          <template #trigger>
            <NButton
              size="small"
              type="error"
              :loading="isDeleting"
              :disabled="!selectedFileNames.length"
            >
              {{
                t('itemLoadouts.installed.deleteSelected', {
                  count: selectedFileNames.length
                })
              }}
            </NButton>
          </template>
          {{
            t('itemLoadouts.installed.deleteConfirm', {
              count: selectedFileNames.length
            })
          }}
        </NPopconfirm>
      </div>
    </template>
  </NModal>
</template>

<script setup lang="ts">
import ItemDisplay from '@renderer-shared/components/widgets/ItemDisplay.vue'
import { useInstance } from '@renderer-shared/shards'
import { LeagueClientRenderer } from '@renderer-shared/shards/league-client'
import { useLeagueClientStore } from '@renderer-shared/shards/league-client/store'
import type { InstalledItemSetFileSummary } from '@shared/shards/league-client'
import { useTranslation } from 'i18next-vue'
import { NButton, NCheckbox, NModal, NPopconfirm, NSpin, useMessage } from 'naive-ui'
import { computed, ref, watch } from 'vue'

const props = defineProps<{
  championId: number | null
}>()

const show = defineModel<boolean>('show', { default: false })
const { t } = useTranslation()
const message = useMessage()
const leagueClient = useInstance(LeagueClientRenderer)
const leagueClientStore = useLeagueClientStore()

const files = ref<InstalledItemSetFileSummary[]>([])
const selectedFileNames = ref<string[]>([])
const isLoading = ref(false)
const isDeleting = ref(false)
const loadError = ref('')
let requestId = 0

const allSelected = computed(
  () => files.value.length > 0 && selectedFileNames.value.length === files.value.length
)
const someSelected = computed(
  () => selectedFileNames.value.length > 0 && selectedFileNames.value.length < files.value.length
)

const refresh = async () => {
  const championId = props.championId
  const currentRequestId = ++requestId

  isLoading.value = true
  loadError.value = ''
  try {
    const nextFiles = await leagueClient.listItemSetFiles(championId)
    if (currentRequestId !== requestId) {
      return
    }

    files.value = nextFiles
    const available = new Set(nextFiles.map((file) => file.fileName))
    selectedFileNames.value = selectedFileNames.value.filter((fileName) => available.has(fileName))
  } catch (error) {
    if (currentRequestId !== requestId) {
      return
    }

    loadError.value = t('itemLoadouts.installed.loadFailed', {
      reason: (error as Error).message
    })
  } finally {
    if (currentRequestId === requestId) {
      isLoading.value = false
    }
  }
}

const toggleFile = (fileName: string, checked: boolean) => {
  if (checked) {
    selectedFileNames.value = [...new Set([...selectedFileNames.value, fileName])]
  } else {
    selectedFileNames.value = selectedFileNames.value.filter((value) => value !== fileName)
  }
}

const toggleAll = (checked: boolean) => {
  selectedFileNames.value = checked ? files.value.map((file) => file.fileName) : []
}

const deleteSelected = async () => {
  if (!selectedFileNames.value.length) {
    return
  }

  isDeleting.value = true
  try {
    const deleted = await leagueClient.deleteItemSetFiles(props.championId, selectedFileNames.value)
    selectedFileNames.value = []
    message.success(t('itemLoadouts.installed.deleted', { count: deleted.length }))
  } catch (error) {
    message.error(
      t('itemLoadouts.installed.deleteFailed', {
        reason: (error as Error).message
      })
    )
  } finally {
    await refresh()
    isDeleting.value = false
  }
}

const formatModifiedAt = (modifiedAt: number) => new Date(modifiedAt).toLocaleString()
const championName = (championId: number) =>
  leagueClientStore.gameData.championName(championId) || championId.toString()

watch(
  [show, () => props.championId],
  ([isShown]) => {
    selectedFileNames.value = []
    if (isShown) {
      void refresh()
    }
  },
  { immediate: true }
)
</script>

<style scoped>
.installed-item-set-manager-modal {
  width: min(720px, calc(100vw - 24px));
  max-width: calc(100vw - 24px);
}

.installed-item-set-manager-content {
  max-height: calc(100vh - 220px);
}

.installed-item-set-icons {
  gap: clamp(3px, 0.8vw, 6px);
}
</style>
