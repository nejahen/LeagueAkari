<template>
  <div v-if="mode === 'aram' && championId" class="opgg-data-card @container lg:col-span-2">
    <div class="mb-2 flex flex-wrap items-start justify-between gap-2">
      <div class="min-w-0">
        <div class="flex flex-wrap items-center gap-2 text-sm font-bold">
          <span>{{ t('opgg.champion.haidou.title') }}</span>
          <NTag v-if="recommendations" size="tiny" type="info" :bordered="false">
            v{{ recommendations.config.dataVersion }}
          </NTag>
        </div>
        <div v-if="recommendations" class="mt-1 text-[11px] text-black/55 dark:text-white/55">
          {{
            t('opgg.champion.haidou.updatedAt', {
              time: formatGeneratedAt(recommendations.config.generatedAt)
            })
          }}
        </div>
      </div>

      <NButton
        text
        tag="a"
        target="_blank"
        rel="noopener noreferrer"
        :href="sourceUrl"
        :title="t('opgg.champion.haidou.openSource')"
      >
        <template #icon>
          <NIcon><OpenInNewOutlinedIcon /></NIcon>
        </template>
        {{ t('opgg.champion.haidou.source') }}
      </NButton>
    </div>

    <NSpin :show="isLoading" size="small">
      <NAlert v-if="loadFailed" type="warning" :show-icon="false">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span>{{ t('opgg.champion.haidou.loadFailed') }}</span>
          <NButton size="tiny" secondary @click="load">
            {{ t('opgg.champion.haidou.retry') }}
          </NButton>
        </div>
      </NAlert>

      <template v-else-if="recommendations">
        <div class="haidou-scope-note mb-3">
          <div>{{ t('opgg.champion.haidou.augmentScope') }}</div>
          <div>
            {{
              t('opgg.champion.haidou.itemScope', {
                queueIds: itemQueueIds.join(', ') || '450'
              })
            }}
          </div>
        </div>

        <div v-if="recommendations.champion.augments.length" class="mb-4">
          <div class="mb-2 flex flex-wrap items-center justify-between gap-2">
            <div class="text-[13px] font-bold">
              {{ t('opgg.champion.haidou.augments') }}
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <NSelect
                v-model:value="augmentRarity"
                size="tiny"
                class="w-24!"
                :consistent-menu-width="false"
                :options="augmentRarityOptions"
              />
              <NSelect
                v-model:value="augmentSort"
                size="tiny"
                class="w-24!"
                :consistent-menu-width="false"
                :options="augmentSortOptions"
              />
              <NCheckbox v-model:checked="showAllAugments" size="small">
                {{ t('opgg.champion.showAll') }}
              </NCheckbox>
            </div>
          </div>

          <div class="grid grid-cols-1 gap-x-4 gap-y-1 @min-[390px]:grid-cols-2">
            <div
              v-for="(augment, index) in visibleAugments"
              :key="augment.id"
              class="flex min-w-0 items-center gap-1.5 rounded px-1 py-1 hover:bg-black/4 dark:hover:bg-white/5"
            >
              <div class="w-5 shrink-0 text-[10px] text-black/45 dark:text-white/45">
                #{{ index + 1 }}
              </div>
              <div
                class="flex size-5 shrink-0 items-center justify-center rounded text-[10px] font-bold text-white"
                :class="augmentTierClass(augment.stats.tier)"
              >
                {{ augmentTierName(augment.stats.tier) }}
              </div>
              <img
                :src="augment.iconUrl"
                :alt="augment.name"
                class="size-7 shrink-0 rounded border border-black/10 bg-slate-800 object-contain p-0.5 dark:border-white/10"
                draggable="false"
              />
              <div class="min-w-0 flex-1">
                <div class="truncate text-xs font-medium" :title="augment.name">
                  {{ augment.name }}
                </div>
                <div class="truncate text-[10px] text-black/45 dark:text-white/45">
                  {{ augment.rarityDisplayName }}
                </div>
              </div>
              <div class="shrink-0 text-right text-[10px] leading-4">
                <div :title="t('opgg.champion.winRate')">
                  {{ t('opgg.champion.haidou.winRateShort') }}
                  <span class="font-bold">{{ formatRate(augment.stats.winRate) }}</span>
                </div>
                <div class="text-black/50 dark:text-white/50" :title="t('opgg.champion.pickRate')">
                  {{ t('opgg.champion.haidou.pickRateShort') }}
                  <span class="font-bold">{{ formatRate(augment.stats.pickRate) }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div v-if="buildViews.length">
          <div class="mb-2 flex flex-wrap items-center justify-between gap-2">
            <div class="text-[13px] font-bold">
              {{ t('opgg.champion.haidou.items') }}
            </div>
            <div class="text-[10px] text-black/50 dark:text-white/50">
              {{ t('opgg.champion.haidou.itemsReadOnly') }}
            </div>
          </div>

          <NTabs v-model:value="activeBuild" size="small" :animated="false">
            <NTabPane
              v-for="buildView in buildViews"
              :key="buildView.key"
              :name="buildView.key"
              :tab="buildView.label"
            >
              <div
                class="mb-2 flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-black/55 dark:text-white/55"
              >
                <span>
                  {{ t('opgg.champion.plays') }}:
                  <strong>{{ buildView.build.stats.games.toLocaleString() }}</strong>
                </span>
                <span>
                  {{ t('opgg.champion.winRate') }}:
                  <strong>{{ formatRate(buildView.build.stats.winRate) }}</strong>
                </span>
                <span>
                  {{ t('opgg.champion.pickRate') }}:
                  <strong>{{ formatRate(buildView.build.stats.pickRate) }}</strong>
                </span>
              </div>

              <div
                class="grid grid-cols-1 gap-3 @min-[700px]:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]"
              >
                <div>
                  <div class="mb-1 text-xs font-bold">
                    {{ t('opgg.champion.haidou.coreCombinations') }}
                  </div>
                  <div
                    v-for="(sequence, sequenceIndex) in buildView.build.coreItems.slice(0, 4)"
                    :key="`${buildView.key}:core:${sequence.itemIds.join('-')}`"
                    class="mb-1 flex min-w-0 items-center gap-1 rounded px-1 py-1 last:mb-0 hover:bg-black/4 dark:hover:bg-white/5"
                  >
                    <div class="w-5 shrink-0 text-[10px] text-black/45 dark:text-white/45">
                      #{{ sequenceIndex + 1 }}
                    </div>
                    <ItemDisplay
                      v-for="itemId in sequence.itemIds"
                      :key="`${buildView.key}:core:${sequenceIndex}:${itemId}`"
                      :item-id="itemId"
                      :size="28"
                      :max-width="300"
                    />
                    <div class="ml-auto shrink-0 text-right text-[10px] leading-4">
                      <div>{{ formatRate(sequence.winRate) }}</div>
                      <div class="text-black/50 dark:text-white/50">
                        {{ formatRate(sequence.pickRate) }}
                      </div>
                    </div>
                  </div>
                </div>

                <div class="grid min-w-0 grid-cols-1 gap-3 @min-[460px]:grid-cols-2">
                  <div>
                    <div class="mb-1 text-xs font-bold">
                      {{ t('opgg.champion.haidou.followUpItems') }}
                    </div>
                    <div class="flex flex-wrap gap-1">
                      <ItemDisplay
                        v-for="itemId in buildView.followUpItemIds"
                        :key="`${buildView.key}:follow-up:${itemId}`"
                        :item-id="itemId"
                        :size="30"
                        :max-width="300"
                      />
                      <span
                        v-if="!buildView.followUpItemIds.length"
                        class="text-[11px] text-black/45 dark:text-white/45"
                      >
                        {{ t('opgg.champion.empty') }}
                      </span>
                    </div>
                  </div>

                  <div>
                    <div class="mb-1 text-xs font-bold">
                      {{ t('opgg.champion.haidou.situationalItems') }}
                    </div>
                    <div class="flex flex-wrap gap-1">
                      <ItemDisplay
                        v-for="itemId in buildView.situationalItemIds"
                        :key="`${buildView.key}:situational:${itemId}`"
                        :item-id="itemId"
                        :size="30"
                        :max-width="300"
                      />
                      <span
                        v-if="!buildView.situationalItemIds.length"
                        class="text-[11px] text-black/45 dark:text-white/45"
                      >
                        {{ t('opgg.champion.empty') }}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </NTabPane>
          </NTabs>
        </div>
      </template>
    </NSpin>
  </div>
</template>

<script setup lang="ts">
import ItemDisplay from '@renderer-shared/components/widgets/ItemDisplay.vue'
import { OpenInNewOutlined as OpenInNewOutlinedIcon } from '@vicons/material'
import axios from 'axios'
import { useTranslation } from 'i18next-vue'
import { NAlert, NButton, NCheckbox, NIcon, NSelect, NSpin, NTabPane, NTabs, NTag } from 'naive-ui'
import { computed, onBeforeUnmount, ref, shallowRef, watch } from 'vue'

import { useOpgg } from '../context'
import {
  HAIDOU_SITE_BASE_URL,
  type HaidouChampionRecommendationsResult,
  type HaidouItemBuild,
  loadHaidouChampionRecommendations
} from './haidou-data'

const { championId, mode } = useOpgg()
const { t } = useTranslation()

const httpClient = axios.create({ timeout: 15_000 })
const recommendations = shallowRef<HaidouChampionRecommendationsResult | null>(null)
const isLoading = ref(false)
const loadFailed = ref(false)
const showAllAugments = ref(false)
const augmentRarity = ref('all')
const augmentSort = ref<'rank' | 'winRate' | 'pickRate'>('rank')
const activeBuild = ref('build-0')

let activeController: AbortController | null = null

const sourceUrl = computed(() => `${HAIDOU_SITE_BASE_URL}/champion/${championId.value}/`)

const augmentRarityOptions = computed(() => {
  const options = [{ label: t('opgg.champion.haidou.allRarities'), value: 'all' }]
  const seen = new Set<string>()

  for (const augment of recommendations.value?.champion.augments ?? []) {
    if (!seen.has(augment.rarityName)) {
      seen.add(augment.rarityName)
      options.push({ label: augment.rarityDisplayName, value: augment.rarityName })
    }
  }

  return options
})

const augmentSortOptions = computed(() => [
  { label: t('opgg.champion.haidou.sortByTier'), value: 'rank' },
  { label: t('opgg.champion.haidou.sortByWinRate'), value: 'winRate' },
  { label: t('opgg.champion.haidou.sortByPickRate'), value: 'pickRate' }
])

const sortedAugments = computed(() => {
  const items = (recommendations.value?.champion.augments ?? []).filter(
    (augment) => augmentRarity.value === 'all' || augment.rarityName === augmentRarity.value
  )

  return items.toSorted((left, right) => {
    if (augmentSort.value === 'winRate') {
      return compareNullableRate(right.stats.winRate, left.stats.winRate)
    }

    if (augmentSort.value === 'pickRate') {
      return right.stats.pickRate - left.stats.pickRate
    }

    return left.stats.rank - right.stats.rank
  })
})

const visibleAugments = computed(() =>
  sortedAugments.value.slice(0, showAllAugments.value ? Infinity : 16)
)

const itemQueueIds = computed(() =>
  Array.from(new Set((recommendations.value?.champion.builds ?? []).map((build) => build.queueId)))
)

const buildViews = computed(() =>
  (recommendations.value?.champion.builds ?? []).map((build, index) => ({
    key: `build-${index}`,
    label: formatBuildTags(build, index),
    build,
    followUpItemIds: collectFollowUpItemIds(build),
    situationalItemIds: build.situationalItems
      .toSorted((left, right) => right.games - left.games)
      .slice(0, 8)
      .map((item) => item.id)
  }))
)

function compareNullableRate(left: number | null, right: number | null) {
  if (left === null && right === null) {
    return 0
  }

  if (left === null) {
    return 1
  }

  if (right === null) {
    return -1
  }

  return left - right
}

function collectFollowUpItemIds(build: HaidouItemBuild) {
  const gamesByItem = new Map<number, number>()

  for (const extension of build.itemExtensions) {
    for (const itemId of extension.itemIds) {
      gamesByItem.set(itemId, (gamesByItem.get(itemId) ?? 0) + extension.games)
    }
  }

  return Array.from(gamesByItem.entries())
    .toSorted((left, right) => right[1] - left[1])
    .slice(0, 8)
    .map(([itemId]) => itemId)
}

function formatBuildTags(build: HaidouItemBuild, index: number) {
  const labels = (build.tags.primary_tags_f3pie ?? '')
    .split(',')
    .map((tag) => tag.trim())
    .filter(Boolean)
    .map((tag) => translateBuildTag(tag))

  return labels.join(' + ') || t('opgg.champion.haidou.build', { index: index + 1 })
}

function translateBuildTag(tag: string) {
  const translationKeys: Record<string, string> = {
    AP: 'ap',
    AD: 'ad',
    Tank: 'tank',
    Bruiser: 'bruiser',
    Assassin: 'assassin',
    Marksman: 'marksman',
    Support: 'support',
    'Attack Speed': 'attackSpeed',
    Crit: 'crit',
    Lethality: 'lethality',
    'On-Hit': 'onHit'
  }
  const key = translationKeys[tag]

  return key ? t(`opgg.champion.haidou.buildTags.${key}`) : tag
}

function augmentTierName(tier: number) {
  return { 1: 'S', 2: 'A', 3: 'B', 4: 'C', 5: 'D' }[tier] ?? '?'
}

function augmentTierClass(tier: number) {
  return (
    {
      1: 'bg-violet-500',
      2: 'bg-blue-500',
      3: 'bg-emerald-500',
      4: 'bg-amber-600',
      5: 'bg-gray-500'
    }[tier] ?? 'bg-gray-500'
  )
}

function formatRate(rate: number | null) {
  return rate === null ? '--' : `${(rate * 100).toFixed(2)}%`
}

function formatGeneratedAt(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString()
}

async function load() {
  const targetChampionId = championId.value

  activeController?.abort()
  recommendations.value = null
  loadFailed.value = false

  if (mode.value !== 'aram' || !targetChampionId) {
    isLoading.value = false
    return
  }

  const controller = new AbortController()
  activeController = controller
  isLoading.value = true

  try {
    recommendations.value = await loadHaidouChampionRecommendations(
      httpClient,
      targetChampionId,
      controller.signal
    )
    augmentRarity.value = 'all'
    showAllAugments.value = false
    activeBuild.value = 'build-0'
  } catch (error) {
    if (!axios.isCancel(error) && !controller.signal.aborted) {
      loadFailed.value = true
    }
  } finally {
    if (activeController === controller) {
      isLoading.value = false
      activeController = null
    }
  }
}

watch([championId, mode], load, { immediate: true })

watch(augmentRarityOptions, (options) => {
  if (!options.some((option) => option.value === augmentRarity.value)) {
    augmentRarity.value = 'all'
  }
})

watch(buildViews, (views) => {
  if (!views.some((view) => view.key === activeBuild.value)) {
    activeBuild.value = views[0]?.key ?? 'build-0'
  }
})

onBeforeUnmount(() => activeController?.abort())
</script>

<style scoped>
.haidou-scope-note {
  border: 1px solid rgb(14 165 233 / 18%);
  border-radius: 9px;
  background: rgb(14 165 233 / 7%);
  color: rgb(12 74 110 / 80%);
  font-size: 10px;
  line-height: 1.5;
  padding: 6px 8px;
}

:global([data-theme='dark']) .haidou-scope-note {
  border-color: rgb(56 189 248 / 20%);
  background: rgb(14 165 233 / 9%);
  color: rgb(186 230 253 / 82%);
}
</style>
