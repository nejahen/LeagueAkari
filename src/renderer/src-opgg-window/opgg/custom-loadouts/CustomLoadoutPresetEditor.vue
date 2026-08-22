<template>
  <NModal
    v-model:show="show"
    preset="card"
    size="small"
    :class="['custom-loadout-editor-modal', `custom-loadout-editor-modal-${kind}`]"
    transform-origin="center"
    :mask-closable="false"
  >
    <template #header>
      {{
        isEditing
          ? t(
              kind === 'runes'
                ? 'opgg.champion.customLoadouts.editRunePreset'
                : 'opgg.champion.customLoadouts.editItemPreset'
            )
          : t(
              kind === 'runes'
                ? 'opgg.champion.customLoadouts.addRunePreset'
                : 'opgg.champion.customLoadouts.addItemPreset'
            )
      }}
    </template>

    <div class="custom-loadout-editor-content min-w-0 overflow-y-auto pr-1">
      <NFormItem
        class="custom-loadout-editor-name"
        :label="t('opgg.champion.customLoadouts.presetName')"
        :validation-status="nameError ? 'error' : undefined"
        :feedback="nameError"
      >
        <NInput
          v-model:value="draft.name"
          :maxlength="40"
          :placeholder="t('opgg.champion.customLoadouts.presetNamePlaceholder')"
        />
      </NFormItem>

      <section
        v-if="kind === 'runes'"
        class="custom-loadout-editor-section custom-loadout-editor-section-runes"
      >
        <div
          v-if="
            leagueClientStore.gameData.perkstyles.schemaVersion !== 2 &&
            communityDragonGameDataState.status === 'loading'
          "
          class="custom-loadout-editor-resource-status"
        >
          {{ t('opgg.champion.customLoadouts.runesLoading') }}
        </div>
        <div
          v-else-if="
            leagueClientStore.gameData.perkstyles.schemaVersion !== 2 &&
            communityDragonGameDataState.status === 'error'
          "
          class="custom-loadout-editor-resource-status error"
        >
          {{ t('opgg.champion.customLoadouts.runesUnavailable') }}
        </div>
        <div v-else class="custom-loadout-editor-runes" :class="{ invalid: !runesValid }">
          <RuneV2Edit v-model:page="draft.runes" />
        </div>
        <div v-if="!runesValid" class="custom-loadout-editor-feedback">
          {{ t('opgg.champion.customLoadouts.incompleteRunesFeedback') }}
        </div>
      </section>

      <section
        v-if="kind === 'items'"
        class="custom-loadout-editor-section custom-loadout-editor-section-items"
      >
        <NInput
          v-model:value="itemSearch"
          clearable
          :placeholder="t('opgg.champion.customLoadouts.searchItems')"
        >
          <template #prefix>
            <NIcon><SearchIcon /></NIcon>
          </template>
        </NInput>

        <div v-if="itemOptions.length" class="custom-loadout-item-pool">
          <button
            v-for="option in visibleItemOptions"
            :key="option.value"
            type="button"
            class="custom-loadout-pool-item"
            :class="{
              'is-pointer-drag-source':
                pointerDrag?.active &&
                pointerDrag.payload.source === 'pool' &&
                pointerDrag.payload.itemId === option.value
            }"
            :title="t('opgg.champion.customLoadouts.clickToCore', { item: option.label })"
            @pointerdown="handlePointerDragStart($event, option.value, 'pool', -1)"
            @click="handlePoolItemClick(option.value)"
          >
            <span class="custom-loadout-drag-grip" aria-hidden="true">⠿</span>
            <span class="custom-loadout-item-visual">
              <ItemDisplay :item-id="option.value" :size="34" />
            </span>
            <span class="custom-loadout-pool-item-name">{{ option.label }}</span>
          </button>
        </div>
        <div v-else class="custom-loadout-item-pool-empty">
          {{
            communityDragonGameDataState.status === 'error'
              ? t('opgg.champion.customLoadouts.itemsUnavailable')
              : t('opgg.champion.customLoadouts.itemsLoading')
          }}
        </div>
        <div
          v-if="itemOptions.length && !visibleItemOptions.length"
          class="custom-loadout-item-pool-empty"
        >
          {{ t('opgg.champion.customLoadouts.noMatchingItems') }}
        </div>

        <div class="custom-loadout-editor-items-grid">
          <div
            class="custom-loadout-drop-zone"
            :class="{
              active: activeItemSection === 'coreItems',
              dragging: dragTarget === 'coreItems',
              invalid: !draft.items.coreItems.length
            }"
            data-item-section="coreItems"
            @click="activeItemSection = 'coreItems'"
          >
            <div class="custom-loadout-drop-zone-heading">
              <span>{{ t('opgg.champion.customLoadouts.coreItems') }}</span>
              <span>{{ draft.items.coreItems.length }}</span>
            </div>
            <div class="custom-loadout-selected-items">
              <div
                v-for="(itemId, index) in draft.items.coreItems"
                :key="`core-${itemId}`"
                class="custom-loadout-selected-item"
                :class="{
                  'is-pointer-drag-source':
                    pointerDrag?.active &&
                    pointerDrag.payload.source === 'coreItems' &&
                    pointerDrag.payload.itemId === itemId
                }"
                :data-item-index="index"
                @pointerdown="handlePointerDragStart($event, itemId, 'coreItems', index)"
              >
                <span class="custom-loadout-item-order">{{ index + 1 }}</span>
                <span class="custom-loadout-item-visual">
                  <ItemDisplay :item-id="itemId" :size="42" />
                </span>
                <span class="custom-loadout-drag-grip selected" aria-hidden="true">⠿</span>
                <button
                  type="button"
                  class="custom-loadout-remove-item"
                  :aria-label="
                    t('opgg.champion.customLoadouts.removeItem', { item: itemName(itemId) })
                  "
                  @click.stop="removeItem('coreItems', itemId)"
                >
                  <NIcon><CloseIcon /></NIcon>
                </button>
              </div>
              <div v-if="!draft.items.coreItems.length" class="custom-loadout-drop-placeholder">
                <NIcon><DownloadIcon /></NIcon>
                <span>{{ t('opgg.champion.customLoadouts.dropCoreItems') }}</span>
              </div>
            </div>
            <div v-if="!draft.items.coreItems.length" class="custom-loadout-editor-feedback">
              {{ t('opgg.champion.customLoadouts.coreItemsFeedback') }}
            </div>
          </div>

          <div
            class="custom-loadout-drop-zone"
            :class="{
              active: activeItemSection === 'situationalItems',
              dragging: dragTarget === 'situationalItems'
            }"
            data-item-section="situationalItems"
            @click="activeItemSection = 'situationalItems'"
          >
            <div class="custom-loadout-drop-zone-heading">
              <span>{{ t('opgg.champion.customLoadouts.situationalItems') }}</span>
              <span>{{ draft.items.situationalItems.length }}</span>
            </div>
            <div class="custom-loadout-selected-items">
              <div
                v-for="(itemId, index) in draft.items.situationalItems"
                :key="`situational-${itemId}`"
                class="custom-loadout-selected-item"
                :class="{
                  'is-pointer-drag-source':
                    pointerDrag?.active &&
                    pointerDrag.payload.source === 'situationalItems' &&
                    pointerDrag.payload.itemId === itemId
                }"
                :data-item-index="index"
                @pointerdown="handlePointerDragStart($event, itemId, 'situationalItems', index)"
              >
                <span class="custom-loadout-item-order">{{ index + 1 }}</span>
                <span class="custom-loadout-item-visual">
                  <ItemDisplay :item-id="itemId" :size="42" />
                </span>
                <span class="custom-loadout-drag-grip selected" aria-hidden="true">⠿</span>
                <button
                  type="button"
                  class="custom-loadout-remove-item"
                  :aria-label="
                    t('opgg.champion.customLoadouts.removeItem', { item: itemName(itemId) })
                  "
                  @click.stop="removeItem('situationalItems', itemId)"
                >
                  <NIcon><CloseIcon /></NIcon>
                </button>
              </div>
              <div
                v-if="!draft.items.situationalItems.length"
                class="custom-loadout-drop-placeholder"
              >
                <NIcon><DownloadIcon /></NIcon>
                <span>{{ t('opgg.champion.customLoadouts.dropSituationalItems') }}</span>
              </div>
            </div>
          </div>
        </div>

        <details class="custom-loadout-select-fallback">
          <summary>{{ t('opgg.champion.customLoadouts.selectFallback') }}</summary>
          <div class="custom-loadout-select-fallback-grid">
            <NFormItem
              :label="t('opgg.champion.customLoadouts.coreItems')"
              :validation-status="draft.items.coreItems.length ? undefined : 'error'"
              :feedback="
                draft.items.coreItems.length
                  ? undefined
                  : t('opgg.champion.customLoadouts.coreItemsFeedback')
              "
            >
              <NSelect
                v-model:value="draft.items.coreItems"
                multiple
                filterable
                clearable
                :options="itemOptions"
                :render-label="renderItemLabel"
                :placeholder="t('opgg.champion.customLoadouts.selectCoreItems')"
              />
            </NFormItem>

            <NFormItem :label="t('opgg.champion.customLoadouts.situationalItems')">
              <NSelect
                v-model:value="draft.items.situationalItems"
                multiple
                filterable
                clearable
                :options="situationalItemOptions"
                :render-label="renderItemLabel"
                :placeholder="t('opgg.champion.customLoadouts.selectSituationalItems')"
              />
            </NFormItem>
          </div>
        </details>
      </section>
    </div>

    <template #footer>
      <div class="flex flex-wrap justify-end gap-2">
        <NButton size="small" @click="show = false">
          {{ t('opgg.champion.customLoadouts.cancel') }}
        </NButton>
        <NButton size="small" type="primary" :disabled="!canSave" @click="handleSave">
          {{ t('opgg.champion.customLoadouts.save') }}
        </NButton>
      </div>
    </template>
  </NModal>

  <Teleport to="body">
    <div
      v-if="kind === 'items' && pointerDrag?.active"
      class="custom-loadout-pointer-ghost"
      :style="{
        transform: `translate3d(${pointerDrag.currentX + 14}px, ${pointerDrag.currentY + 14}px, 0)`
      }"
    >
      <ItemDisplay :item-id="pointerDrag.payload.itemId" :size="32" />
      <span>{{ itemName(pointerDrag.payload.itemId) }}</span>
    </div>
  </Teleport>
</template>

<script setup lang="tsx">
import ItemDisplay from '@renderer-shared/components/widgets/ItemDisplay.vue'
import RuneV2Edit from '@renderer-shared/components/rune-editor/RuneV2Edit.vue'
import { useValidatedRunes } from '@renderer-shared/components/rune-editor/utils'
import { useAkariResourceProvider } from '@renderer-shared/providers/akari-resource'
import { communityDragonEditorGameDataState as communityDragonGameDataState } from '@renderer-shared/shards/league-client/community-dragon-editor-data'
import { useLeagueClientStore } from '@renderer-shared/shards/league-client/store'
import {
  type ItemBuildSection,
  type ItemDragPayload,
  type ItemDragSource,
  moveItemInBuild,
  removeItemFromBuild
} from '@renderer-shared/utils/item-build-drag'
import {
  type ChampionItemBuildConfig,
  type ChampionItemPreset,
  type ChampionRunePreset,
  type ChampionRunesConfig,
  normalizeChampionItemBuild
} from '@shared/shards/auto-champ-config'
import { useTranslation } from 'i18next-vue'
import {
  Close as CloseIcon,
  DownloadOutline as DownloadIcon,
  Search as SearchIcon
} from '@vicons/ionicons5'
import {
  NButton,
  NFormItem,
  NIcon,
  NInput,
  NModal,
  NSelect,
  type SelectOption,
  type SelectRenderLabel
} from 'naive-ui'
import { computed, onBeforeUnmount, ref, shallowRef, watch } from 'vue'

const props = defineProps<{
  kind: 'runes' | 'items'
  preset: ChampionRunePreset | ChampionItemPreset | null
  creatingFromPreset?: boolean
  existingNames: string[]
  seedRunes: ChampionRunesConfig | null
  seedItems: ChampionItemBuildConfig
}>()

const emit = defineEmits<{
  saveRunes: [preset: ChampionRunePreset]
  saveItems: [preset: ChampionItemPreset]
}>()

const show = defineModel<boolean>('show', { default: false })
const { t } = useTranslation()
const leagueClientStore = useLeagueClientStore()
const resources = useAkariResourceProvider()

const createId = () => {
  return (
    globalThis.crypto?.randomUUID?.() ??
    `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`
  )
}

const cloneRunes = (runes: ChampionRunesConfig | null): ChampionRunesConfig => {
  return runes
    ? {
        primaryStyleId: runes.primaryStyleId,
        subStyleId: runes.subStyleId,
        selectedPerkIds: [...runes.selectedPerkIds]
      }
    : {
        primaryStyleId: 0,
        subStyleId: 0,
        selectedPerkIds: []
      }
}

const cloneItems = (items: ChampionItemBuildConfig): ChampionItemBuildConfig =>
  normalizeChampionItemBuild(items)

interface EditorDraft {
  id: string
  name: string
  runes: ChampionRunesConfig
  items: ChampionItemBuildConfig
  linkedItemPresetId: string | null
}

const createDraft = (): EditorDraft => {
  if (props.preset) {
    return {
      id: props.preset.id,
      name: props.preset.name,
      runes: cloneRunes('runes' in props.preset ? props.preset.runes : props.seedRunes),
      items: cloneItems('items' in props.preset ? props.preset.items : props.seedItems),
      linkedItemPresetId: 'runes' in props.preset ? (props.preset.linkedItemPresetId ?? null) : null
    }
  }

  return {
    id: createId(),
    name: t(
      props.kind === 'runes'
        ? 'opgg.champion.customLoadouts.defaultRunePresetName'
        : 'opgg.champion.customLoadouts.defaultItemPresetName',
      {
        index: props.existingNames.length + 1
      }
    ),
    runes: cloneRunes(props.seedRunes),
    items: cloneItems(props.seedItems),
    linkedItemPresetId: null
  }
}

const draft = ref<EditorDraft>(createDraft())
const itemSearch = ref('')
const activeItemSection = ref<ItemBuildSection>('coreItems')
const dragTarget = ref<ItemBuildSection | null>(null)

interface PointerDragSession {
  payload: ItemDragPayload
  pointerId: number
  startX: number
  startY: number
  currentX: number
  currentY: number
  active: boolean
  sourceElement: HTMLElement
  targetIndex?: number
}

const pointerDrag = shallowRef<PointerDragSession | null>(null)
const suppressPoolClick = ref(false)

watch(
  () => show.value,
  (visible) => {
    if (visible) {
      draft.value = createDraft()
      itemSearch.value = ''
      activeItemSection.value = 'coreItems'
      dragTarget.value = null
    }
  }
)

const runesValid = useValidatedRunes(() => draft.value.runes)

const normalizedName = computed(() => draft.value.name.trim())
const isEditing = computed(() => Boolean(props.preset && !props.creatingFromPreset))
const duplicateName = computed(() => {
  const currentName = isEditing.value ? props.preset?.name.trim().toLocaleLowerCase() : undefined
  const nextName = normalizedName.value.toLocaleLowerCase()

  return props.existingNames.some((name) => {
    const normalized = name.trim().toLocaleLowerCase()
    return normalized !== currentName && normalized === nextName
  })
})

const nameError = computed(() => {
  if (!normalizedName.value) {
    return t('opgg.champion.customLoadouts.presetNameRequired')
  }

  if (duplicateName.value) {
    return t('opgg.champion.customLoadouts.presetNameDuplicate')
  }

  return undefined
})

const canSave = computed(() => {
  return (
    !nameError.value &&
    (props.kind === 'runes' ? runesValid.value : draft.value.items.coreItems.length > 0)
  )
})

const itemOptions = computed<SelectOption[]>(() => {
  const clientItems = Object.values(leagueClientStore.gameData.items)
    .filter((item) => item.id > 0 && item.inStore && !item.isEnchantment)
    .map((item) => ({ label: item.name, value: item.id }))
  const fallbackItems = resources.items.list().map((item) => ({ label: item.name, value: item.id }))

  return (clientItems.length ? clientItems : fallbackItems).toSorted((left, right) =>
    String(left.label).localeCompare(String(right.label))
  )
})

const visibleItemOptions = computed(() => {
  const normalizedSearch = itemSearch.value.trim().toLocaleLowerCase()
  const selectedItems = new Set([
    ...draft.value.items.coreItems,
    ...draft.value.items.situationalItems
  ])

  return itemOptions.value
    .filter((option) => !selectedItems.has(option.value as number))
    .filter((option) => {
      if (!normalizedSearch) {
        return true
      }

      return (
        String(option.label).toLocaleLowerCase().includes(normalizedSearch) ||
        String(option.value).includes(normalizedSearch)
      )
    })
    .slice(0, 24) as Array<{ label: string; value: number }>
})

const itemName = (itemId: number) => {
  return (
    itemOptions.value.find((option) => option.value === itemId)?.label?.toString() ??
    resources.items.display(itemId)?.name ??
    itemId.toString()
  )
}

const situationalItemOptions = computed(() => {
  const coreItems = new Set(draft.value.items.coreItems)
  return itemOptions.value.filter((option) => !coreItems.has(option.value as number))
})

watch(
  () => draft.value.items.coreItems,
  (coreItems) => {
    const coreItemSet = new Set(coreItems)
    draft.value.items.situationalItems = draft.value.items.situationalItems.filter(
      (itemId) => !coreItemSet.has(itemId)
    )
  },
  { deep: true }
)

const renderItemLabel: SelectRenderLabel = (option) => {
  return (
    <div class="custom-loadout-item-label flex items-center">
      <ItemDisplay itemId={option.value as number} size={20} />
      <span class="truncate text-sm">{option.label as string}</span>
    </div>
  )
}

const addItemToSection = (itemId: number, section: ItemBuildSection) => {
  draft.value.items = moveItemInBuild(
    draft.value.items,
    { itemId, source: 'pool', sourceIndex: -1 },
    section
  )
}

const handlePoolItemClick = (itemId: number) => {
  if (suppressPoolClick.value) {
    suppressPoolClick.value = false
    return
  }

  addItemToSection(itemId, activeItemSection.value)
}

const removeItem = (section: ItemBuildSection, itemId: number) => {
  draft.value.items = removeItemFromBuild(draft.value.items, section, itemId)
}

const removePointerDragListeners = () => {
  window.removeEventListener('pointermove', handlePointerDragMove, true)
  window.removeEventListener('pointerup', handlePointerDragEnd, true)
  window.removeEventListener('pointercancel', handlePointerDragCancel, true)
  window.removeEventListener('blur', handlePointerDragCancel)
}

const resetPointerDrag = () => {
  const session = pointerDrag.value
  if (session?.sourceElement.hasPointerCapture?.(session.pointerId)) {
    session.sourceElement.releasePointerCapture(session.pointerId)
  }

  pointerDrag.value = null
  dragTarget.value = null
  document.body.classList.remove('custom-loadout-pointer-dragging')
  removePointerDragListeners()
}

const resolvePointerDropTarget = (
  event: PointerEvent
): { section: ItemBuildSection | null; targetIndex?: number } => {
  const element = document.elementFromPoint(event.clientX, event.clientY)
  const dropZone = element?.closest<HTMLElement>('[data-item-section]')
  const section = dropZone?.dataset.itemSection

  if (section !== 'coreItems' && section !== 'situationalItems') {
    return { section: null, targetIndex: undefined }
  }

  const item = element?.closest<HTMLElement>('[data-item-index]')
  if (!item || item.closest('[data-item-section]') !== dropZone) {
    return { section, targetIndex: undefined }
  }

  const itemIndex = Number(item.dataset.itemIndex)
  if (!Number.isInteger(itemIndex)) {
    return { section, targetIndex: undefined }
  }

  const rect = item.getBoundingClientRect()
  const insertAfter = event.clientX >= rect.left + rect.width / 2
  return { section, targetIndex: itemIndex + (insertAfter ? 1 : 0) }
}

const handlePointerDragStart = (
  event: PointerEvent,
  itemId: number,
  source: ItemDragSource,
  sourceIndex: number
) => {
  if (event.button !== 0 || pointerDrag.value) {
    return
  }

  const eventTarget = event.target
  if (eventTarget instanceof Element && eventTarget.closest('.custom-loadout-remove-item')) {
    return
  }

  const sourceElement = event.currentTarget
  if (!(sourceElement instanceof HTMLElement)) {
    return
  }

  const payload: ItemDragPayload = { itemId, source, sourceIndex }
  pointerDrag.value = {
    payload,
    pointerId: event.pointerId,
    startX: event.clientX,
    startY: event.clientY,
    currentX: event.clientX,
    currentY: event.clientY,
    active: false,
    sourceElement
  }

  sourceElement.setPointerCapture?.(event.pointerId)
  window.addEventListener('pointermove', handlePointerDragMove, true)
  window.addEventListener('pointerup', handlePointerDragEnd, true)
  window.addEventListener('pointercancel', handlePointerDragCancel, true)
  window.addEventListener('blur', handlePointerDragCancel)
}

function handlePointerDragMove(event: PointerEvent) {
  const session = pointerDrag.value
  if (!session || event.pointerId !== session.pointerId) {
    return
  }

  const movedDistance = Math.hypot(event.clientX - session.startX, event.clientY - session.startY)
  if (!session.active && movedDistance < 6) {
    return
  }

  event.preventDefault()
  const target = resolvePointerDropTarget(event)
  dragTarget.value = target.section
  document.body.classList.add('custom-loadout-pointer-dragging')
  pointerDrag.value = {
    ...session,
    currentX: event.clientX,
    currentY: event.clientY,
    active: true,
    targetIndex: target.targetIndex
  }
}

function handlePointerDragEnd(event: PointerEvent) {
  const session = pointerDrag.value
  if (!session || event.pointerId !== session.pointerId) {
    return
  }

  if (session.active) {
    event.preventDefault()
    suppressPoolClick.value = session.payload.source === 'pool'

    if (dragTarget.value) {
      draft.value.items = moveItemInBuild(
        draft.value.items,
        session.payload,
        dragTarget.value,
        session.targetIndex
      )
      activeItemSection.value = dragTarget.value
    }

    window.setTimeout(() => {
      suppressPoolClick.value = false
    }, 0)
  }

  resetPointerDrag()
}

function handlePointerDragCancel() {
  resetPointerDrag()
}

const handleSave = () => {
  if (!canSave.value) {
    return
  }

  if (props.kind === 'runes') {
    emit('saveRunes', {
      id: draft.value.id,
      name: normalizedName.value,
      runes: cloneRunes(draft.value.runes),
      linkedItemPresetId: draft.value.linkedItemPresetId
    })
  } else {
    emit('saveItems', {
      id: draft.value.id,
      name: normalizedName.value,
      items: cloneItems(draft.value.items)
    })
  }
}

onBeforeUnmount(resetPointerDrag)
</script>

<style scoped>
:global(.custom-loadout-editor-modal) {
  max-width: calc(100vw - 24px) !important;
  border: 1px solid rgb(15 23 42 / 10%);
  border-radius: 14px;
  box-shadow: 0 20px 56px rgb(15 23 42 / 24%);
}

:global(.custom-loadout-editor-modal-runes) {
  width: min(620px, calc(100vw - 24px)) !important;
}

:global(.custom-loadout-editor-modal-items) {
  width: min(860px, calc(100vw - 24px)) !important;
}

.custom-loadout-editor-content {
  display: grid !important;
  grid-template-columns: minmax(0, 1fr);
  align-items: start;
  max-height: calc(100vh - 128px);
  gap: 10px;
  padding: 0 2px 2px 0;
}

.custom-loadout-editor-section {
  min-width: 0;
  overflow: visible;
}

.custom-loadout-editor-runes {
  display: flex;
  box-sizing: border-box;
  width: auto;
  min-width: 0;
  justify-content: center;
  overflow-x: auto;
  scrollbar-gutter: stable;
  border: 1px solid rgb(15 23 42 / 8%);
  border-radius: 12px;
  background: rgb(255 255 255 / 78%);
  padding: 8px;
}

.custom-loadout-editor-runes > :deep(*) {
  flex: 0 0 auto;
}

.custom-loadout-editor-runes.invalid,
.custom-loadout-drop-zone.invalid {
  border-color: rgb(239 68 68 / 45%);
}

.custom-loadout-item-pool {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(70px, 1fr));
  gap: 7px;
  max-height: 132px;
  margin-top: 8px;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: 2px 3px 4px 2px;
}

.custom-loadout-pool-item {
  position: relative;
  display: flex;
  min-width: 0;
  flex-direction: column;
  align-items: center;
  gap: 5px;
  border: 1px solid rgb(15 23 42 / 8%);
  border-radius: 10px;
  background: rgb(255 255 255 / 76%);
  color: inherit;
  cursor: grab;
  padding: 8px 5px 6px;
  transition:
    transform 140ms ease,
    border-color 140ms ease,
    background 140ms ease,
    box-shadow 140ms ease;
  user-select: none;
}

.custom-loadout-pool-item:hover {
  transform: translateY(-2px);
  border-color: rgb(99 102 241 / 38%);
  background: white;
  box-shadow: 0 8px 18px rgb(15 23 42 / 10%);
}

.custom-loadout-pool-item:active,
.custom-loadout-selected-item:active {
  cursor: grabbing;
}

.custom-loadout-pool-item.is-pointer-drag-source,
.custom-loadout-selected-item.is-pointer-drag-source {
  opacity: 0.42;
  transform: scale(0.96);
}

.custom-loadout-pool-item-name {
  width: 100%;
  overflow: hidden;
  font-size: 10px;
  line-height: 1.25;
  text-align: center;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.custom-loadout-item-pool-empty {
  margin-top: 10px;
  border: 1px dashed rgb(15 23 42 / 14%);
  border-radius: 10px;
  color: rgb(15 23 42 / 48%);
  font-size: 11px;
  padding: 18px;
  text-align: center;
}

.custom-loadout-editor-resource-status {
  display: grid;
  min-height: 210px;
  place-items: center;
  border: 1px dashed rgb(99 102 241 / 24%);
  border-radius: 10px;
  color: rgb(15 23 42 / 58%);
  font-size: 12px;
  padding: 16px;
  text-align: center;
}

.custom-loadout-editor-resource-status.error {
  border-color: rgb(239 68 68 / 32%);
  color: rgb(185 28 28 / 82%);
}

.custom-loadout-editor-items-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr));
  gap: clamp(8px, 1.5vw, 12px);
  margin-top: 10px;
}

.custom-loadout-drop-zone {
  min-width: 0;
  max-height: 166px;
  overflow-y: auto;
  border: 1px solid rgb(15 23 42 / 10%);
  border-radius: 12px;
  background: rgb(255 255 255 / 68%);
  cursor: pointer;
  padding: 9px;
  transition:
    border-color 140ms ease,
    background 140ms ease,
    box-shadow 140ms ease;
}

.custom-loadout-drop-zone.active {
  border-color: rgb(99 102 241 / 35%);
  box-shadow: inset 0 0 0 1px rgb(99 102 241 / 12%);
}

.custom-loadout-drop-zone.dragging {
  border-color: #6366f1;
  background: rgb(99 102 241 / 8%);
  box-shadow: inset 0 0 0 1px rgb(99 102 241 / 25%);
}

.custom-loadout-drop-zone-heading {
  position: sticky;
  top: -10px;
  z-index: 3;
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 8px;
  background: rgb(255 255 255 / 94%);
  padding: 8px 0 5px;
  font-size: 12px;
  font-weight: 700;
}

.custom-loadout-drop-zone-heading > :last-child {
  display: inline-flex;
  min-width: 22px;
  height: 18px;
  align-items: center;
  justify-content: center;
  border-radius: 999px;
  background: rgb(15 23 42 / 7%);
  color: rgb(15 23 42 / 58%);
  font-size: 9px;
}

.custom-loadout-selected-items {
  display: flex;
  min-height: 60px;
  flex-wrap: wrap;
  align-content: flex-start;
  gap: 8px;
}

.custom-loadout-selected-item {
  position: relative;
  display: flex;
  width: 54px;
  height: 58px;
  align-items: center;
  justify-content: center;
  border: 1px solid rgb(15 23 42 / 9%);
  border-radius: 11px;
  background: white;
  cursor: grab;
  box-shadow: 0 4px 10px rgb(15 23 42 / 8%);
  user-select: none;
}

.custom-loadout-drag-grip {
  position: absolute;
  top: 3px;
  right: 5px;
  color: rgb(79 70 229 / 58%);
  font-size: 13px;
  line-height: 1;
  pointer-events: none;
}

.custom-loadout-drag-grip.selected {
  top: auto;
  right: 4px;
  bottom: 3px;
  color: rgb(15 23 42 / 34%);
  font-size: 11px;
}

:global(.custom-loadout-pointer-ghost) {
  position: fixed;
  top: 0;
  left: 0;
  z-index: 10000;
  display: flex;
  max-width: 180px;
  align-items: center;
  gap: 8px;
  overflow: hidden;
  border: 1px solid rgb(99 102 241 / 45%);
  border-radius: 11px;
  background: rgb(255 255 255 / 96%);
  box-shadow: 0 12px 28px rgb(15 23 42 / 24%);
  color: #0f172a;
  font-size: 11px;
  font-weight: 650;
  padding: 7px 10px 7px 7px;
  pointer-events: none;
  user-select: none;
}

:global(.custom-loadout-pointer-ghost > span:last-child) {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

:global(body.custom-loadout-pointer-dragging),
:global(body.custom-loadout-pointer-dragging *) {
  cursor: grabbing !important;
  user-select: none !important;
}

.custom-loadout-item-visual {
  display: inline-flex;
  pointer-events: none;
}

.custom-loadout-item-order {
  position: absolute;
  top: -5px;
  left: -5px;
  z-index: 2;
  display: inline-flex;
  width: 17px;
  height: 17px;
  align-items: center;
  justify-content: center;
  border-radius: 999px;
  background: #4f46e5;
  color: white;
  font-size: 9px;
  font-weight: 800;
}

.custom-loadout-remove-item {
  position: absolute;
  top: -5px;
  right: -5px;
  z-index: 2;
  display: inline-flex;
  width: 18px;
  height: 18px;
  align-items: center;
  justify-content: center;
  border: 0;
  border-radius: 999px;
  background: #0f172a;
  color: white;
  cursor: pointer;
  font-size: 12px;
  opacity: 0;
  padding: 0;
  transition: opacity 120ms ease;
}

.custom-loadout-selected-item:hover .custom-loadout-remove-item,
.custom-loadout-remove-item:focus-visible {
  opacity: 1;
}

.custom-loadout-drop-placeholder {
  display: flex;
  width: 100%;
  min-height: 62px;
  align-items: center;
  justify-content: center;
  gap: 6px;
  border: 1px dashed rgb(99 102 241 / 28%);
  border-radius: 9px;
  color: rgb(79 70 229 / 68%);
  font-size: 11px;
}

.custom-loadout-editor-feedback {
  margin-top: 6px;
  color: #dc2626;
  font-size: 11px;
}

.custom-loadout-select-fallback {
  margin-top: 8px;
  color: rgb(15 23 42 / 55%);
  font-size: 11px;
}

.custom-loadout-select-fallback summary {
  width: fit-content;
  cursor: pointer;
  user-select: none;
}

.custom-loadout-select-fallback-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr));
  gap: 10px;
  margin-top: 8px;
}

.custom-loadout-item-label {
  gap: clamp(4px, 1vw, 8px);
}

:global(.dark) .custom-loadout-editor-runes {
  border-color: rgb(255 255 255 / 10%);
  background: rgb(255 255 255 / 4%);
}

:global(.dark .custom-loadout-editor-modal) {
  border-color: rgb(255 255 255 / 10%);
  box-shadow: 0 28px 80px rgb(0 0 0 / 55%);
}

:global(.dark) .custom-loadout-select-fallback {
  color: rgb(255 255 255 / 52%);
}

:global(.dark) .custom-loadout-pool-item,
:global(.dark) .custom-loadout-drop-zone,
:global(.dark) .custom-loadout-selected-item {
  border-color: rgb(255 255 255 / 9%);
  background: rgb(39 39 42 / 82%);
}

:global(.dark) .custom-loadout-pool-item:hover {
  border-color: rgb(129 140 248 / 48%);
  background: rgb(63 63 70 / 95%);
  box-shadow: 0 8px 18px rgb(0 0 0 / 28%);
}

:global(.dark .custom-loadout-pointer-ghost) {
  border-color: rgb(129 140 248 / 55%);
  background: rgb(39 39 42 / 96%);
  box-shadow: 0 12px 28px rgb(0 0 0 / 45%);
  color: white;
}

:global(.dark) .custom-loadout-drop-zone.dragging {
  border-color: #818cf8;
  background: rgb(99 102 241 / 14%);
}

:global(.dark) .custom-loadout-drop-zone-heading > :last-child {
  background: rgb(255 255 255 / 8%);
  color: rgb(255 255 255 / 58%);
}

:global(.dark) .custom-loadout-drop-zone-heading {
  background: rgb(39 39 42 / 96%);
}

:global(.dark) .custom-loadout-item-pool-empty {
  border-color: rgb(255 255 255 / 12%);
  color: rgb(255 255 255 / 45%);
}

:global(.dark) .custom-loadout-editor-resource-status {
  border-color: rgb(129 140 248 / 26%);
  color: rgb(255 255 255 / 55%);
}

:global(.dark) .custom-loadout-editor-resource-status.error {
  border-color: rgb(248 113 113 / 38%);
  color: rgb(254 202 202 / 88%);
}

@media (max-width: 560px) {
  .custom-loadout-editor-runes {
    justify-content: flex-start;
  }

  .custom-loadout-item-pool {
    grid-template-columns: repeat(auto-fill, minmax(62px, 1fr));
  }

  .custom-loadout-remove-item {
    opacity: 1;
  }
}
</style>
