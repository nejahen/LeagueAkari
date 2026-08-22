<template>
  <div :class="['visual-item-editor', { stacked }]">
    <section
      v-for="section in sections"
      :key="section.key"
      :data-item-section="section.key"
      :class="[
        'visual-item-zone',
        section.key,
        {
          dragging: dragTarget === section.key,
          empty: !items[section.key].length
        }
      ]"
      @dragenter.prevent="handleNativeDragOver($event, section.key)"
      @dragover.prevent="handleNativeDragOver($event, section.key)"
      @dragleave="handleNativeDragLeave"
      @drop.prevent="handleNativeDrop($event, section.key)"
    >
      <header class="visual-item-zone-heading">
        <div>
          <span class="visual-item-zone-dot" />
          <strong>{{ section.label }}</strong>
          <small>{{
            t('itemLoadouts.visual.itemCount', { count: items[section.key].length })
          }}</small>
        </div>
        <span>{{ section.hint }}</span>
      </header>

      <div class="visual-item-list">
        <div
          v-for="(itemId, index) in items[section.key]"
          :key="`${section.key}:${itemId}`"
          :data-item-index="index"
          :class="[
            'visual-item-tile',
            {
              source:
                pointerDrag?.active &&
                pointerDrag.payload.source === section.key &&
                pointerDrag.payload.itemId === itemId
            }
          ]"
          @pointerdown="handlePointerDragStart($event, itemId, section.key, index)"
        >
          <span class="visual-item-grip" aria-hidden="true">⠿</span>
          <span v-if="section.key === 'coreItems'" class="visual-item-order">{{ index + 1 }}</span>
          <ItemDisplay :item-id="itemId" :size="46" />
          <button
            type="button"
            class="visual-item-remove"
            :aria-label="t('itemLoadouts.visual.removeItem', { id: itemId })"
            @pointerdown.stop
            @click.stop="removeItem(section.key, itemId)"
          >
            <NIcon><CloseIcon /></NIcon>
          </button>
        </div>

        <div v-if="!items[section.key].length" class="visual-item-empty">
          <NIcon><MoveIcon /></NIcon>
          <span>{{ section.emptyText }}</span>
        </div>
      </div>
    </section>
  </div>

  <Teleport to="body">
    <div
      v-if="pointerDrag?.active"
      class="visual-item-drag-ghost"
      :style="{
        left: `${pointerDrag.currentX + 14}px`,
        top: `${pointerDrag.currentY + 14}px`
      }"
    >
      <span>⠿</span>
      <ItemDisplay :item-id="pointerDrag.payload.itemId" :size="40" />
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import ItemDisplay from '@renderer-shared/components/widgets/ItemDisplay.vue'
import {
  ITEM_BUILD_DRAG_MIME,
  type ItemBuildSection,
  type ItemDragPayload,
  moveItemInBuild,
  parseItemDragPayload,
  removeItemFromBuild
} from '@renderer-shared/utils/item-build-drag'
import type { ChampionItemBuildConfig } from '@shared/shards/auto-champ-config'
import { Close as CloseIcon, MoveOutline as MoveIcon } from '@vicons/ionicons5'
import { useTranslation } from 'i18next-vue'
import { NIcon } from 'naive-ui'
import { computed, onBeforeUnmount, onMounted, shallowRef } from 'vue'

withDefaults(
  defineProps<{
    stacked?: boolean
  }>(),
  {
    stacked: false
  }
)

const items = defineModel<ChampionItemBuildConfig>({ required: true })
const { t } = useTranslation()

const sections = computed<
  Array<{
    key: ItemBuildSection
    label: string
    hint: string
    emptyText: string
  }>
>(() => [
  {
    key: 'coreItems',
    label: t('itemLoadouts.coreItems'),
    hint: t('itemLoadouts.visual.coreHint'),
    emptyText: t('itemLoadouts.visual.emptyCore')
  },
  {
    key: 'situationalItems',
    label: t('itemLoadouts.situationalItems'),
    hint: t('itemLoadouts.visual.situationalHint'),
    emptyText: t('itemLoadouts.visual.emptySituational')
  }
])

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
const dragTarget = shallowRef<ItemBuildSection | null>(null)

const removeItem = (section: ItemBuildSection, itemId: number) => {
  items.value = removeItemFromBuild(items.value, section, itemId)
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
  document.body.classList.remove('visual-item-pointer-dragging')
  removePointerDragListeners()
}

const resolvePointerDropTarget = (
  event: PointerEvent
): { section: ItemBuildSection | null; targetIndex?: number } => {
  const element = document.elementFromPoint(event.clientX, event.clientY)
  const dropZone = element?.closest<HTMLElement>('[data-item-section]')
  const section = dropZone?.dataset.itemSection

  if (section !== 'coreItems' && section !== 'situationalItems') {
    return { section: null }
  }

  const item = element?.closest<HTMLElement>('[data-item-index]')
  if (!item || item.closest('[data-item-section]') !== dropZone) {
    return { section }
  }

  const itemIndex = Number(item.dataset.itemIndex)
  if (!Number.isInteger(itemIndex)) {
    return { section }
  }

  const rect = item.getBoundingClientRect()
  return {
    section,
    targetIndex: itemIndex + (event.clientX >= rect.left + rect.width / 2 ? 1 : 0)
  }
}

const resolveNativeTargetIndex = (event: DragEvent, section: ItemBuildSection) => {
  const eventTarget = event.target
  if (!(eventTarget instanceof Element)) {
    return undefined
  }

  const dropZone = eventTarget.closest<HTMLElement>('[data-item-section]')
  if (dropZone?.dataset.itemSection !== section) {
    return undefined
  }

  const item = eventTarget.closest<HTMLElement>('[data-item-index]')
  if (!item || item.closest('[data-item-section]') !== dropZone) {
    return undefined
  }

  const itemIndex = Number(item.dataset.itemIndex)
  if (!Number.isInteger(itemIndex)) {
    return undefined
  }

  const rect = item.getBoundingClientRect()
  return itemIndex + (event.clientX >= rect.left + rect.width / 2 ? 1 : 0)
}

const handleNativeDragOver = (event: DragEvent, section: ItemBuildSection) => {
  if (!event.dataTransfer?.types.includes(ITEM_BUILD_DRAG_MIME)) {
    return
  }

  event.dataTransfer.dropEffect = 'move'
  dragTarget.value = section
}

const handleNativeDragLeave = (event: DragEvent) => {
  const currentTarget = event.currentTarget
  const relatedTarget = event.relatedTarget
  if (
    currentTarget instanceof HTMLElement &&
    relatedTarget instanceof Node &&
    currentTarget.contains(relatedTarget)
  ) {
    return
  }

  dragTarget.value = null
}

const handleNativeDrop = (event: DragEvent, section: ItemBuildSection) => {
  const payload = parseItemDragPayload(event.dataTransfer?.getData(ITEM_BUILD_DRAG_MIME))
  if (payload) {
    items.value = moveItemInBuild(
      items.value,
      payload,
      section,
      resolveNativeTargetIndex(event, section)
    )
  }

  dragTarget.value = null
}

const resetNativeDrag = () => {
  if (!pointerDrag.value?.active) {
    dragTarget.value = null
  }
}

const handlePointerDragStart = (
  event: PointerEvent,
  itemId: number,
  source: ItemBuildSection,
  sourceIndex: number
) => {
  if (event.button !== 0 || pointerDrag.value) {
    return
  }

  const eventTarget = event.target
  if (eventTarget instanceof Element && eventTarget.closest('.visual-item-remove')) {
    return
  }

  const sourceElement = event.currentTarget
  if (!(sourceElement instanceof HTMLElement)) {
    return
  }

  pointerDrag.value = {
    payload: { itemId, source, sourceIndex },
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
  document.body.classList.add('visual-item-pointer-dragging')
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
    if (dragTarget.value) {
      items.value = moveItemInBuild(
        items.value,
        session.payload,
        dragTarget.value,
        session.targetIndex
      )
    }
  }

  resetPointerDrag()
}

function handlePointerDragCancel() {
  resetPointerDrag()
}

onMounted(() => window.addEventListener('dragend', resetNativeDrag, true))
onBeforeUnmount(() => {
  window.removeEventListener('dragend', resetNativeDrag, true)
  resetPointerDrag()
})
</script>

<style scoped>
.visual-item-editor {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.visual-item-editor.stacked {
  grid-template-columns: 1fr;
}

.visual-item-zone {
  min-width: 0;
  border: 1px solid rgb(15 23 42 / 9%);
  border-radius: 13px;
  padding: 10px;
  background: rgb(248 250 252 / 72%);
  transition:
    border-color 0.16s ease,
    background 0.16s ease,
    box-shadow 0.16s ease;
}

.visual-item-zone.coreItems {
  --zone-color: #0284c7;
}

.visual-item-zone.situationalItems {
  --zone-color: #8b5cf6;
}

.visual-item-zone.dragging {
  border-color: color-mix(in srgb, var(--zone-color) 55%, transparent);
  background: color-mix(in srgb, var(--zone-color) 8%, white);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--zone-color) 16%, transparent);
}

.visual-item-zone-heading,
.visual-item-zone-heading > div,
.visual-item-list,
.visual-item-tile,
.visual-item-empty {
  display: flex;
  align-items: center;
}

.visual-item-zone-heading {
  justify-content: space-between;
  gap: 8px;
}

.visual-item-zone-heading > div {
  min-width: 0;
  gap: 6px;
}

.visual-item-zone-heading strong {
  font-size: 11px;
}

.visual-item-zone-heading small,
.visual-item-zone-heading > span {
  color: rgb(15 23 42 / 45%);
  font-size: 9px;
}

.visual-item-zone-dot {
  width: 7px;
  height: 7px;
  flex: 0 0 auto;
  border-radius: 50%;
  background: var(--zone-color);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--zone-color) 13%, transparent);
}

.visual-item-list {
  min-height: 72px;
  flex-wrap: wrap;
  align-content: center;
  gap: 7px;
  margin-top: 9px;
}

.visual-item-tile {
  position: relative;
  width: 58px;
  height: 62px;
  flex: 0 0 auto;
  justify-content: center;
  border: 1px solid rgb(15 23 42 / 8%);
  border-radius: 11px;
  background: white;
  box-shadow: 0 3px 10px rgb(15 23 42 / 7%);
  cursor: grab;
  touch-action: none;
  transition:
    opacity 0.14s ease,
    transform 0.14s ease,
    box-shadow 0.14s ease;
  user-select: none;
}

.visual-item-tile:hover {
  z-index: 2;
  transform: translateY(-2px);
  box-shadow: 0 8px 18px rgb(15 23 42 / 13%);
}

.visual-item-tile:active {
  cursor: grabbing;
}

.visual-item-tile.source {
  opacity: 0.32;
}

.visual-item-grip {
  position: absolute;
  top: 2px;
  left: 4px;
  color: rgb(15 23 42 / 34%);
  font-size: 10px;
}

.visual-item-order {
  position: absolute;
  bottom: 2px;
  left: 3px;
  display: grid;
  width: 15px;
  height: 15px;
  place-items: center;
  border-radius: 50%;
  background: var(--zone-color);
  color: white;
  font-size: 8px;
  font-weight: 800;
}

.visual-item-remove {
  position: absolute;
  top: -5px;
  right: -5px;
  display: grid;
  width: 18px;
  height: 18px;
  place-items: center;
  border: 1px solid rgb(15 23 42 / 10%);
  border-radius: 50%;
  opacity: 0;
  background: white;
  color: #ef4444;
  font-size: 11px;
  box-shadow: 0 3px 8px rgb(15 23 42 / 14%);
  transition: opacity 0.14s ease;
}

.visual-item-tile:hover .visual-item-remove,
.visual-item-remove:focus-visible {
  opacity: 1;
}

.visual-item-empty {
  width: 100%;
  min-height: 54px;
  justify-content: center;
  gap: 6px;
  border: 1px dashed rgb(15 23 42 / 13%);
  border-radius: 9px;
  color: rgb(15 23 42 / 40%);
  font-size: 9px;
}

:global(.visual-item-drag-ghost) {
  position: fixed;
  z-index: 100000;
  display: flex;
  align-items: center;
  gap: 5px;
  border: 1px solid rgb(2 132 199 / 36%);
  border-radius: 10px;
  padding: 5px 7px;
  background: rgb(255 255 255 / 94%);
  color: rgb(15 23 42 / 42%);
  box-shadow: 0 12px 30px rgb(15 23 42 / 24%);
  pointer-events: none;
}

:global(.visual-item-pointer-dragging),
:global(.visual-item-pointer-dragging *) {
  cursor: grabbing !important;
  user-select: none !important;
}

:global([data-theme='dark']) .visual-item-zone,
:global([data-theme='dark']) .visual-item-tile {
  border-color: rgb(255 255 255 / 9%);
  background: rgb(255 255 255 / 3.5%);
}

:global([data-theme='dark']) .visual-item-zone.dragging {
  border-color: color-mix(in srgb, var(--zone-color) 62%, transparent);
  background: color-mix(in srgb, var(--zone-color) 14%, rgb(24 24 27));
}

:global([data-theme='dark']) .visual-item-zone-heading small,
:global([data-theme='dark']) .visual-item-zone-heading > span,
:global([data-theme='dark']) .visual-item-grip,
:global([data-theme='dark']) .visual-item-empty {
  color: rgb(255 255 255 / 43%);
}

:global([data-theme='dark']) .visual-item-remove,
:global([data-theme='dark']) .visual-item-drag-ghost {
  border-color: rgb(255 255 255 / 12%);
  background: rgb(39 39 42 / 96%);
}

@media (max-width: 760px) {
  .visual-item-editor {
    grid-template-columns: 1fr;
  }
}
</style>
