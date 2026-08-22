<template>
  <NModal
    v-model:show="show"
    preset="card"
    size="small"
    class="local-item-editor-modal"
    transform-origin="center"
    :mask-closable="false"
  >
    <template #header>
      {{
        isEditing ? t('itemLoadouts.localEditor.editTitle') : t('itemLoadouts.localEditor.addTitle')
      }}
    </template>

    <div class="local-item-editor-content">
      <NFormItem
        :label="t('itemLoadouts.localEditor.name')"
        :validation-status="nameError ? 'error' : undefined"
        :feedback="nameError"
      >
        <NInput
          v-model:value="draft.name"
          :maxlength="40"
          :placeholder="t('itemLoadouts.localEditor.namePlaceholder')"
        />
      </NFormItem>

      <div class="local-item-editor-workspace">
        <aside class="local-item-editor-categories">
          <header>
            <div>
              <strong>{{ t('itemLoadouts.localEditor.categories') }}</strong>
              <span>{{ t('itemLoadouts.localEditor.categoryHint') }}</span>
            </div>
            <NButton
              text
              size="tiny"
              :disabled="!selectedCategories.length"
              @click="selectedCategories = []"
            >
              {{ t('itemLoadouts.localEditor.clearFilters') }}
            </NButton>
          </header>

          <div class="local-item-editor-category-list">
            <label
              v-for="category in categoryOptions"
              :key="category.key"
              class="local-item-editor-category"
            >
              <NCheckbox
                :checked="selectedCategories.includes(category.key)"
                @update:checked="toggleCategory(category.key, $event)"
              />
              <span>{{ category.label }}</span>
              <small>{{ category.count }}</small>
            </label>
          </div>
        </aside>

        <section class="local-item-editor-catalog">
          <header class="local-item-editor-section-heading">
            <div>
              <strong>{{ t('itemLoadouts.localEditor.localItemPool') }}</strong>
              <span>{{ t('itemLoadouts.localEditor.localItemPoolHint') }}</span>
            </div>
            <small>
              {{
                t('itemLoadouts.localEditor.visibleItemCount', { count: visibleItemOptions.length })
              }}
            </small>
          </header>

          <div class="local-item-editor-catalog-tools">
            <NInput
              v-model:value="itemSearch"
              size="small"
              clearable
              :placeholder="t('itemLoadouts.localEditor.searchItems')"
            >
              <template #prefix>
                <NIcon><SearchIcon /></NIcon>
              </template>
            </NInput>
            <NSelect v-model:value="itemSort" size="small" :options="sortOptions" />
          </div>

          <div v-if="visibleItemOptions.length" class="local-item-editor-pool">
            <button
              v-for="option in visibleItemOptions"
              :key="option.id"
              type="button"
              class="local-item-editor-pool-item"
              draggable="true"
              :title="
                t('itemLoadouts.localEditor.addItemTo', {
                  item: option.name,
                  target:
                    activeSection === 'coreItems'
                      ? t('itemLoadouts.coreItems')
                      : t('itemLoadouts.situationalItems')
                })
              "
              @dragstart="handlePoolDragStart($event, option.id)"
              @click="addItem(option.id)"
            >
              <span class="local-item-editor-item-icon">
                <ItemDisplay :item-id="option.id" :size="52" />
                <NIcon class="local-item-editor-drag-icon"><MoveIcon /></NIcon>
              </span>
              <span class="local-item-editor-item-name">{{ option.name }}</span>
              <small>
                {{
                  option.price > 0
                    ? t('itemLoadouts.localEditor.price', { price: option.price })
                    : t('itemLoadouts.localEditor.free')
                }}
              </small>
            </button>
          </div>
          <div v-else class="local-item-editor-pool-empty">
            {{
              itemOptions.length
                ? t('itemLoadouts.localEditor.noMatchingItems')
                : t('itemLoadouts.localEditor.connectForItems')
            }}
          </div>
        </section>

        <section class="local-item-editor-selected">
          <header class="local-item-editor-section-heading local-item-editor-selected-heading">
            <div>
              <strong>{{ t('itemLoadouts.localEditor.selectedItems') }}</strong>
              <span>{{ t('itemLoadouts.localEditor.dragOrClickHint') }}</span>
            </div>
            <div class="local-item-editor-targets">
              <NButton
                size="tiny"
                :type="activeSection === 'coreItems' ? 'primary' : 'default'"
                :secondary="activeSection !== 'coreItems'"
                @click="activeSection = 'coreItems'"
              >
                {{ t('itemLoadouts.coreItems') }}
              </NButton>
              <NButton
                size="tiny"
                :type="activeSection === 'situationalItems' ? 'primary' : 'default'"
                :secondary="activeSection !== 'situationalItems'"
                @click="activeSection = 'situationalItems'"
              >
                {{ t('itemLoadouts.situationalItems') }}
              </NButton>
            </div>
          </header>

          <div class="local-item-editor-build-scroll">
            <VisualItemBuildEditor v-model="draft.items" stacked />
          </div>
          <div v-if="!draft.items.coreItems.length" class="local-item-editor-error">
            {{ t('itemLoadouts.visual.coreRequired') }}
          </div>
        </section>
      </div>
    </div>

    <template #footer>
      <div class="local-item-editor-footer">
        <NButton size="small" @click="show = false">
          {{ t('itemLoadouts.cancel') }}
        </NButton>
        <NButton size="small" type="primary" :disabled="!canSave" @click="handleSave">
          {{ t('itemLoadouts.localEditor.save') }}
        </NButton>
      </div>
    </template>
  </NModal>
</template>

<script setup lang="ts">
import ItemDisplay from '@renderer-shared/components/widgets/ItemDisplay.vue'
import { useAkariResourceProvider } from '@renderer-shared/providers/akari-resource'
import { useLeagueClientStore } from '@renderer-shared/shards/league-client/store'
import {
  ITEM_BUILD_DRAG_MIME,
  type ItemBuildSection,
  moveItemInBuild,
  serializeItemDragPayload
} from '@renderer-shared/utils/item-build-drag'
import {
  type ChampionItemBuildConfig,
  type ChampionItemPreset,
  normalizeChampionItemBuild
} from '@shared/shards/auto-champ-config'
import {
  isSelectableItemForItemSet,
  sanitizeItemBuildForItemSet
} from '@shared/utils/item-set-item-validation'
import { MoveOutline as MoveIcon, Search as SearchIcon } from '@vicons/ionicons5'
import { useTranslation } from 'i18next-vue'
import {
  NButton,
  NCheckbox,
  NFormItem,
  NIcon,
  NInput,
  NModal,
  NSelect,
  type SelectOption
} from 'naive-ui'
import { computed, ref, watch } from 'vue'

import VisualItemBuildEditor from './VisualItemBuildEditor.vue'

const props = defineProps<{
  preset: ChampionItemPreset | null
  creatingFromPreset?: boolean
  existingNames: string[]
  seedItems: ChampionItemBuildConfig
}>()

const emit = defineEmits<{
  save: [preset: ChampionItemPreset]
}>()

const show = defineModel<boolean>('show', { default: false })
const { t } = useTranslation()
const leagueClient = useLeagueClientStore()
const resources = useAkariResourceProvider()

const createId = () =>
  globalThis.crypto?.randomUUID?.() ??
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`

interface EditorDraft {
  id: string
  name: string
  items: ChampionItemBuildConfig
}

interface VisualItemOption {
  id: number
  name: string
  price: number
  categories: string[]
}

type ItemSort = 'priceAsc' | 'priceDesc' | 'name'
type ItemCategory =
  | 'attackDamage'
  | 'criticalStrike'
  | 'attackSpeed'
  | 'armorPenetration'
  | 'abilityPower'
  | 'magicPenetration'
  | 'health'
  | 'armor'
  | 'magicResist'
  | 'abilityHaste'
  | 'movementSpeed'
  | 'lifeSteal'

const CATEGORY_MATCHERS: Record<ItemCategory, string[]> = {
  attackDamage: ['damage'],
  criticalStrike: ['criticalstrike'],
  attackSpeed: ['attackspeed'],
  armorPenetration: ['armorpenetration'],
  abilityPower: ['spelldamage'],
  magicPenetration: ['magicpenetration'],
  health: ['health', 'healthregen'],
  armor: ['armor'],
  magicResist: ['spellblock'],
  abilityHaste: ['abilityhaste', 'cooldownreduction'],
  movementSpeed: ['boots', 'nonbootsmovement', 'movespeed'],
  lifeSteal: ['lifesteal', 'spellvamp']
}

const createDraft = (): EditorDraft => {
  if (props.preset) {
    return {
      id: props.preset.id,
      name: props.preset.name,
      items: normalizeChampionItemBuild(props.preset.items)
    }
  }

  return {
    id: createId(),
    name: t('itemLoadouts.localEditor.defaultName', {
      index: props.existingNames.length + 1
    }),
    items: normalizeChampionItemBuild(props.seedItems)
  }
}

const draft = ref<EditorDraft>(createDraft())
const itemSearch = ref('')
const itemSort = ref<ItemSort>('priceAsc')
const selectedCategories = ref<ItemCategory[]>([])
const activeSection = ref<ItemBuildSection>('coreItems')
const isEditing = computed(() => Boolean(props.preset && !props.creatingFromPreset))
const normalizedName = computed(() => draft.value.name.trim())

const duplicateName = computed(() => {
  const currentName = isEditing.value ? props.preset?.name.trim().toLocaleLowerCase() : undefined
  const nextName = normalizedName.value.toLocaleLowerCase()
  return props.existingNames.some((name) => {
    const normalized = name.trim().toLocaleLowerCase()
    return normalized === nextName && normalized !== currentName
  })
})

const nameError = computed(() => {
  if (!normalizedName.value) {
    return t('itemLoadouts.localEditor.nameRequired')
  }
  if (duplicateName.value) {
    return t('itemLoadouts.localEditor.nameDuplicate')
  }
  return undefined
})

const hasItemCatalog = computed(() => Object.keys(leagueClient.gameData.items).length > 0)
const sanitizedDraftItems = computed(() =>
  hasItemCatalog.value
    ? sanitizeItemBuildForItemSet(draft.value.items, leagueClient.gameData.items)
    : normalizeChampionItemBuild(draft.value.items)
)
const canSave = computed(() => !nameError.value && sanitizedDraftItems.value.coreItems.length > 0)

const itemOptions = computed<VisualItemOption[]>(() => {
  const clientItems = Object.values(leagueClient.gameData.items)
    .filter(isSelectableItemForItemSet)
    .map((item) => ({
      id: item.id,
      name: item.name,
      price: item.priceTotal || item.price || 0,
      categories: item.categories.map((category) => category.toLocaleLowerCase())
    }))

  if (clientItems.length) {
    return clientItems
  }

  return resources.items.list().map((item) => ({
    id: item.id,
    name: item.name,
    price: resources.items.display(item.id)?.totalPrice ?? 0,
    categories: []
  }))
})

const categoryOptions = computed(() =>
  (Object.keys(CATEGORY_MATCHERS) as ItemCategory[]).map((key) => ({
    key,
    label: t(`itemLoadouts.localEditor.category.${key}`),
    count: itemOptions.value.filter((item) =>
      item.categories.some((category) => CATEGORY_MATCHERS[key].includes(category))
    ).length
  }))
)

const sortOptions = computed<SelectOption[]>(() => [
  { label: t('itemLoadouts.localEditor.sort.priceAsc'), value: 'priceAsc' },
  { label: t('itemLoadouts.localEditor.sort.priceDesc'), value: 'priceDesc' },
  { label: t('itemLoadouts.localEditor.sort.name'), value: 'name' }
])

const visibleItemOptions = computed(() => {
  const query = itemSearch.value.trim().toLocaleLowerCase()
  const selected = new Set([...draft.value.items.coreItems, ...draft.value.items.situationalItems])

  return itemOptions.value
    .filter((item) => !selected.has(item.id))
    .filter(
      (item) =>
        !query ||
        item.name.toLocaleLowerCase().includes(query) ||
        item.id.toString().includes(query)
    )
    .filter(
      (item) =>
        !selectedCategories.value.length ||
        selectedCategories.value.some((category) =>
          item.categories.some((itemCategory) => CATEGORY_MATCHERS[category].includes(itemCategory))
        )
    )
    .toSorted((left, right) => {
      if (itemSort.value === 'name') {
        return left.name.localeCompare(right.name)
      }

      const direction = itemSort.value === 'priceAsc' ? 1 : -1
      return (left.price - right.price || left.name.localeCompare(right.name)) * direction
    })
})

const toggleCategory = (category: ItemCategory, checked: boolean) => {
  selectedCategories.value = checked
    ? [...new Set([...selectedCategories.value, category])]
    : selectedCategories.value.filter((candidate) => candidate !== category)
}

const addItem = (itemId: number) => {
  draft.value.items = moveItemInBuild(
    draft.value.items,
    { itemId, source: 'pool', sourceIndex: -1 },
    activeSection.value
  )
}

const handlePoolDragStart = (event: DragEvent, itemId: number) => {
  if (!event.dataTransfer) {
    return
  }

  event.dataTransfer.effectAllowed = 'move'
  event.dataTransfer.setData(
    ITEM_BUILD_DRAG_MIME,
    serializeItemDragPayload({ itemId, source: 'pool', sourceIndex: -1 })
  )
}

const handleSave = () => {
  if (!canSave.value) {
    return
  }

  emit('save', {
    id: draft.value.id,
    name: normalizedName.value,
    items: sanitizedDraftItems.value
  })
}

watch(show, (visible) => {
  if (visible) {
    draft.value = createDraft()
    itemSearch.value = ''
    itemSort.value = 'priceAsc'
    selectedCategories.value = []
    activeSection.value = 'coreItems'
  }
})
</script>

<style scoped>
:global(.local-item-editor-modal) {
  width: min(1240px, calc(100vw - 28px)) !important;
  max-width: calc(100vw - 28px) !important;
  border-radius: 16px;
}

:global(.local-item-editor-modal .n-card__content) {
  min-height: 0;
}

.local-item-editor-content {
  display: grid;
  min-height: 0;
  gap: 10px;
}

.local-item-editor-content :deep(.n-form-item) {
  margin-bottom: 0;
}

.local-item-editor-workspace {
  display: grid;
  height: min(66vh, 650px);
  min-height: 430px;
  grid-template-columns: 156px minmax(390px, 1.15fr) minmax(350px, 0.9fr);
  gap: 10px;
}

.local-item-editor-categories,
.local-item-editor-catalog,
.local-item-editor-selected {
  min-width: 0;
  min-height: 0;
  border: 1px solid rgb(15 23 42 / 8%);
  border-radius: 13px;
  background: rgb(248 250 252 / 62%);
}

.local-item-editor-categories,
.local-item-editor-catalog,
.local-item-editor-selected,
.local-item-editor-section-heading > div,
.local-item-editor-categories header > div {
  display: flex;
  flex-direction: column;
}

.local-item-editor-categories {
  padding: 11px 9px;
}

.local-item-editor-categories header,
.local-item-editor-section-heading,
.local-item-editor-targets,
.local-item-editor-footer {
  display: flex;
  align-items: center;
}

.local-item-editor-categories header,
.local-item-editor-section-heading {
  justify-content: space-between;
  gap: 8px;
}

.local-item-editor-categories strong,
.local-item-editor-section-heading strong {
  font-size: 12px;
}

.local-item-editor-categories header span,
.local-item-editor-section-heading span {
  color: rgb(15 23 42 / 48%);
  font-size: 10px;
}

.local-item-editor-category-list {
  display: grid;
  min-height: 0;
  gap: 2px;
  margin-top: 10px;
  overflow-y: auto;
}

.local-item-editor-category {
  display: grid;
  min-width: 0;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 6px;
  border-radius: 7px;
  padding: 5px 4px;
  cursor: pointer;
  transition: background 0.14s ease;
}

.local-item-editor-category:hover {
  background: rgb(2 132 199 / 7%);
}

.local-item-editor-category > span {
  overflow: hidden;
  font-size: 11px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.local-item-editor-category small {
  color: rgb(15 23 42 / 38%);
  font-size: 9px;
  font-variant-numeric: tabular-nums;
}

.local-item-editor-catalog,
.local-item-editor-selected {
  gap: 10px;
  padding: 11px;
  overflow: hidden;
}

.local-item-editor-section-heading {
  flex: 0 0 auto;
}

.local-item-editor-section-heading > small {
  color: rgb(15 23 42 / 44%);
  font-size: 10px;
  white-space: nowrap;
}

.local-item-editor-catalog-tools {
  display: grid;
  flex: 0 0 auto;
  grid-template-columns: minmax(0, 1fr) 142px;
  gap: 7px;
}

.local-item-editor-pool {
  display: grid;
  min-height: 0;
  grid-template-columns: repeat(auto-fill, minmax(88px, 1fr));
  align-content: start;
  gap: 7px;
  overflow-y: auto;
  padding: 1px 3px 4px 1px;
}

.local-item-editor-pool-item {
  display: grid;
  min-width: 0;
  justify-items: center;
  gap: 4px;
  border: 1px solid rgb(15 23 42 / 8%);
  border-radius: 10px;
  padding: 7px 5px 6px;
  background: white;
  color: inherit;
  cursor: grab;
  text-align: center;
  transition:
    border-color 0.14s ease,
    background 0.14s ease,
    transform 0.14s ease,
    box-shadow 0.14s ease;
  user-select: none;
}

.local-item-editor-pool-item:hover {
  z-index: 1;
  border-color: rgb(2 132 199 / 40%);
  background: rgb(240 249 255 / 86%);
  box-shadow: 0 7px 16px rgb(15 23 42 / 10%);
  transform: translateY(-2px);
}

.local-item-editor-pool-item:active {
  cursor: grabbing;
}

.local-item-editor-item-icon {
  position: relative;
  display: grid;
  place-items: center;
}

.local-item-editor-drag-icon {
  position: absolute;
  right: -4px;
  bottom: -3px;
  display: grid;
  width: 18px;
  height: 18px;
  place-items: center;
  border-radius: 50%;
  background: rgb(2 132 199 / 92%);
  color: white;
  font-size: 11px;
  box-shadow: 0 2px 6px rgb(15 23 42 / 22%);
}

.local-item-editor-item-name {
  width: 100%;
  overflow: hidden;
  font-size: 10px;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.local-item-editor-pool-item small {
  color: #a16207;
  font-size: 10px;
  font-variant-numeric: tabular-nums;
}

.local-item-editor-pool-empty {
  display: flex;
  min-height: 0;
  flex: 1;
  align-items: center;
  justify-content: center;
  border: 1px dashed rgb(15 23 42 / 11%);
  border-radius: 9px;
  color: rgb(15 23 42 / 45%);
  font-size: 11px;
  text-align: center;
}

.local-item-editor-selected-heading {
  align-items: flex-start;
}

.local-item-editor-targets {
  flex: 0 0 auto;
  gap: 5px;
}

.local-item-editor-build-scroll {
  min-height: 0;
  overflow-y: auto;
  padding-right: 2px;
}

.local-item-editor-error {
  flex: 0 0 auto;
  color: #dc2626;
  font-size: 10px;
}

.local-item-editor-footer {
  justify-content: flex-end;
  gap: 8px;
}

:global([data-theme='dark']) .local-item-editor-categories,
:global([data-theme='dark']) .local-item-editor-catalog,
:global([data-theme='dark']) .local-item-editor-selected,
:global([data-theme='dark']) .local-item-editor-pool-item {
  border-color: rgb(255 255 255 / 9%);
  background: rgb(255 255 255 / 3.5%);
}

:global([data-theme='dark']) .local-item-editor-pool-item:hover {
  border-color: rgb(56 189 248 / 38%);
  background: rgb(12 74 110 / 26%);
}

:global([data-theme='dark']) .local-item-editor-category:hover {
  background: rgb(56 189 248 / 9%);
}

:global([data-theme='dark']) .local-item-editor-categories header span,
:global([data-theme='dark']) .local-item-editor-section-heading span,
:global([data-theme='dark']) .local-item-editor-section-heading > small,
:global([data-theme='dark']) .local-item-editor-category small,
:global([data-theme='dark']) .local-item-editor-pool-empty {
  color: rgb(255 255 255 / 44%);
}

:global([data-theme='dark']) .local-item-editor-pool-item small {
  color: #facc15;
}

@media (max-width: 1060px) {
  .local-item-editor-workspace {
    height: min(68vh, 680px);
    grid-template-columns: 150px minmax(0, 1fr);
  }

  .local-item-editor-selected {
    grid-column: 1 / -1;
    min-height: 245px;
  }

  .local-item-editor-build-scroll :deep(.visual-item-editor.stacked) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 700px) {
  .local-item-editor-workspace {
    height: auto;
    max-height: calc(100vh - 190px);
    grid-template-columns: 1fr;
    overflow-y: auto;
  }

  .local-item-editor-categories,
  .local-item-editor-catalog,
  .local-item-editor-selected {
    min-height: 250px;
  }

  .local-item-editor-selected {
    grid-column: auto;
  }

  .local-item-editor-category-list {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .local-item-editor-catalog-tools {
    grid-template-columns: 1fr;
  }

  .local-item-editor-build-scroll :deep(.visual-item-editor.stacked) {
    grid-template-columns: 1fr;
  }
}
</style>
