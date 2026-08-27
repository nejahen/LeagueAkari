<template>
  <NScrollbar class="h-full">
    <div ref="contentRef" class="box-border px-2.5 py-1.5">
      <BenchChampionsMini style="margin-bottom: 4px" />
      <ChampSelectActions style="margin-bottom: 4px" />
      <AutomationPlan style="margin-bottom: 4px" />
      <SkinSelectionMini style="margin-bottom: 4px" />
      <ChampSelectOperations />
    </div>
  </NScrollbar>
</template>

<script setup lang="ts">
import AutomationPlan from '@aux-window/components/AutomationPlan.vue'
import BenchChampionsMini from '@aux-window/components/BenchChampionsMini.vue'
import ChampSelectActions from '@aux-window/components/ChampSelectActions.vue'
import ChampSelectOperations from '@aux-window/components/ChampSelectOperations.vue'
import SkinSelectionMini from '@aux-window/components/SkinSelectionMini.vue'
import { useInstance } from '@renderer-shared/shards'
import { WindowManagerRenderer } from '@renderer-shared/shards/window-manager'
import { useAuxWindowStore } from '@renderer-shared/shards/window-manager/store'
import { useDebounceFn, useResizeObserver } from '@vueuse/core'
import { NScrollbar } from 'naive-ui'
import { nextTick, ref, watch } from 'vue'

const MINI_TITLEBAR_HEIGHT = 28
const MINI_MINIMUM_HEIGHT = 320

const wm = useInstance(WindowManagerRenderer)
const aws = useAuxWindowStore()
const contentRef = ref<HTMLElement | null>(null)

const fitWindowToContent = useDebounceFn(async () => {
  if (!aws.settings.autoFitContentHeight || !contentRef.value) {
    return
  }

  await nextTick()

  const [width, currentHeight] = await wm.auxWindow.getSize()
  const contentHeight = Math.ceil(contentRef.value.getBoundingClientRect().height)
  const targetHeight = Math.max(MINI_MINIMUM_HEIGHT, MINI_TITLEBAR_HEIGHT + contentHeight + 1)

  if (currentHeight > targetHeight + 1) {
    await wm.auxWindow.setSize(width, targetHeight)
  }
}, 50)

useResizeObserver(contentRef, () => {
  void fitWindowToContent()
})

watch(
  [() => aws.settings.autoFitContentHeight, () => aws.bounds],
  ([enabled]) => {
    if (enabled) {
      void fitWindowToContent()
    }
  },
  { immediate: true }
)
</script>
