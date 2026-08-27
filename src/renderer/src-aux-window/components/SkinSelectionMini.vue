<template>
  <NCard
    size="small"
    v-if="aws.settings.showSkinSelector && lcs.champSelect.currentChampion && skinOptions.length"
  >
    <div class="mb-2 flex min-w-0 items-center justify-between gap-2">
      <span class="shrink-0 text-xs text-black/70 dark:text-white/70">
        {{ t('auxWindow.skinSelection.skins', { count: skinOptions.length }) }}
      </span>
      <span
        v-if="currentSkin"
        class="min-w-0 truncate text-[11px] text-black/50 dark:text-white/50"
        :title="currentSkin.label"
      >
        {{ currentSkin.label }}
      </span>
    </div>

    <NSpin :show="isSettingSkin" size="small">
      <NScrollbar class="max-h-[10.25rem]!">
        <div class="grid w-full grid-cols-[repeat(auto-fill,minmax(2.75rem,1fr))] gap-1 pr-1">
          <NTooltip
            v-for="skin in skinOptions"
            :key="skin.value"
            :delay="300"
            :keep-alive-on-hover="false"
            :show-arrow="false"
          >
            <template #trigger>
              <button
                type="button"
                class="group focus-visible:outline-akari-500 relative min-w-0 cursor-pointer overflow-hidden rounded border border-black/10 bg-black/5 p-0 text-left shadow-xs transition-all hover:border-black/30 hover:bg-black/10 focus-visible:outline-2 focus-visible:outline-offset-1 disabled:cursor-wait disabled:opacity-60 dark:border-white/10 dark:bg-white/5 dark:hover:border-white/30 dark:hover:bg-white/10"
                :class="{
                  'border-akari-500! bg-akari-500/10! ring-akari-500/40 dark:border-akari-400! dark:bg-akari-400/10! dark:ring-akari-400/40 ring-1':
                    currentSkinId === skin.value
                }"
                :disabled="isSettingSkin"
                :aria-label="skin.label"
                :aria-pressed="currentSkinId === skin.value"
                @click="handleSetSkin(skin.value)"
              >
                <div class="aspect-square overflow-hidden bg-black/10 dark:bg-white/10">
                  <LcuImage
                    :src="skin.imageUrl"
                    class="h-full w-full object-cover transition-transform duration-150 group-hover:scale-105"
                  />
                </div>
                <div
                  class="mx-auto line-clamp-2 h-7 max-w-[4em] overflow-hidden px-0.5 py-0.5 text-center text-[10px] leading-3 break-all text-black/70 dark:text-white/70"
                  :title="skin.label"
                >
                  {{ skin.label }}
                </div>
                <span
                  v-if="currentSkinId === skin.value"
                  class="bg-akari-500 dark:bg-akari-400 absolute top-1 right-1 flex size-4 items-center justify-center rounded-full text-white shadow-sm"
                >
                  <NIcon size="12"><CheckmarkIcon /></NIcon>
                </span>
              </button>
            </template>
            <span>{{ skin.label }}</span>
          </NTooltip>
        </div>
      </NScrollbar>
    </NSpin>
  </NCard>
</template>

<script setup lang="ts">
import LcuImage from '@renderer-shared/components/LcuImage.vue'
import { useComponentName } from '@renderer-shared/composables/useComponentName'
import { useInstance } from '@renderer-shared/shards'
import { LeagueClientRenderer } from '@renderer-shared/shards/league-client'
import { useLeagueClientStore } from '@renderer-shared/shards/league-client/store'
import { LoggerRenderer } from '@renderer-shared/shards/logger'
import { useAuxWindowStore } from '@renderer-shared/shards/window-manager/store'
import { CarouselSkins } from '@shared/types/league-client/champ-select'
import { ChampDetails } from '@shared/types/league-client/game-data'
import { Checkmark as CheckmarkIcon } from '@vicons/ionicons5'
import { useTranslation } from 'i18next-vue'
import { NCard, NIcon, NScrollbar, NSpin, NTooltip, useMessage } from 'naive-ui'
import { computed, ref, shallowRef, watch } from 'vue'

const { t } = useTranslation()
const componentName = useComponentName()

const aws = useAuxWindowStore()
const lcs = useLeagueClientStore()

const lc = useInstance(LeagueClientRenderer)
const logger = useInstance(LoggerRenderer)

const currentSkinId = ref<number>()
const isSettingSkin = ref(false)

const carouselSkins = shallowRef<CarouselSkins[]>([])
const championDetails = shallowRef<ChampDetails | null>(null)

const championSkinNameMap = computed(() => {
  if (!championDetails.value) {
    return {}
  }

  const skins = championDetails.value.skins

  const map: Record<number, string> = {}

  for (const s of skins) {
    map[s.id] = s.name

    if (s.chromas) {
      for (const c of s.chromas) {
        map[c.id] = c.name
      }
    }
  }

  return map
})

const skinOptions = computed(() => {
  const flattedSkins: {
    label: string
    value: number
    imageUrl: string
  }[] = []

  const sortedSkins = [...carouselSkins.value].sort((a, b) => {
    if (a.isBase !== b.isBase) {
      return a.isBase ? -1 : 1
    }

    return a.id - b.id
  })

  for (const skin of sortedSkins) {
    if (!skin.unlocked) {
      continue
    }

    if (!skin.disabled) {
      flattedSkins.push({
        label: championSkinNameMap.value[skin.id] || skin.name,
        value: skin.id,
        imageUrl: skin.tilePath
      })
    }

    const sortedChildSkins = [...skin.childSkins].sort((a, b) => a.id - b.id)

    for (const child of sortedChildSkins) {
      if (!child.disabled && child.unlocked) {
        flattedSkins.push({
          label: championSkinNameMap.value[child.id] || child.name,
          value: child.id,
          imageUrl: child.tilePath || child.chromaPreviewPath
        })
      }
    }
  }

  return flattedSkins
})

const currentSkin = computed(() => {
  return skinOptions.value.find((skin) => skin.value === currentSkinId.value)
})

watch(
  () => lcs.champSelect.currentChampion,
  async (c) => {
    if (!c) {
      carouselSkins.value = []
      championDetails.value = null
      return
    }

    currentSkinId.value = undefined

    try {
      const list = (await lc.api.champSelect.getCarouselSkins()).data
      carouselSkins.value = list

      if (list.length) {
        currentSkinId.value = list[0].id
      }

      const cm = (await lc.api.gameData.getChampDetails(c)).data
      championDetails.value = cm
    } catch (error) {}
  },
  { immediate: true }
)

const message = useMessage()

const handleSetSkin = async (skinId: number) => {
  if (!skinId || isSettingSkin.value) {
    return
  }

  isSettingSkin.value = true

  try {
    await lc.api.champSelect.setSkin(skinId)
    currentSkinId.value = skinId
    message.success(t('auxWindow.skinSelection.success'))
  } catch (error) {
    logger.warn(componentName, 'Failed to set champion select skin', error)
    message.warning(t('auxWindow.skinSelection.failed'))
  } finally {
    isSettingSkin.value = false
  }
}

watch(
  () => lcs.champSelect.skinSelectorInfo,
  (info) => {
    if (!info) {
      return
    }

    if (info.selectedSkinId) {
      currentSkinId.value = info.selectedSkinId
    }
  },
  { immediate: true }
)
</script>

<style scoped></style>
