<template>
  <div class="visual-champion-picker">
    <button type="button" class="visual-champion-picker-field" @click="openPicker">
      <span v-if="selectedChampionIds.length" class="visual-champion-picker-field-content">
        <span class="visual-champion-picker-field-icons">
          <ChampionIcon
            v-for="championId in selectedChampionIds.slice(0, 7)"
            :key="championId"
            :champion-id="championId"
            class="visual-champion-picker-field-icon"
          />
          <span v-if="selectedChampionIds.length > 7" class="visual-champion-picker-field-more">
            +{{ selectedChampionIds.length - 7 }}
          </span>
        </span>
        <span class="visual-champion-picker-field-summary">
          {{
            t('itemLoadouts.championPicker.selectedCount', { count: selectedChampionIds.length })
          }}
        </span>
      </span>
      <span v-else class="visual-champion-picker-placeholder">{{ placeholder }}</span>
      <NIcon class="visual-champion-picker-field-action"><PeopleIcon /></NIcon>
    </button>

    <NModal
      v-model:show="show"
      preset="card"
      size="small"
      class="visual-champion-picker-modal"
      transform-origin="center"
      :mask-closable="false"
    >
      <template #header>{{ title }}</template>

      <div class="visual-champion-picker-content">
        <div class="visual-champion-picker-toolbar">
          <div class="visual-champion-picker-roles">
            <button
              v-for="role in roleOptions"
              :key="role.value"
              type="button"
              :class="['visual-champion-picker-role', { active: selectedRole === role.value }]"
              :aria-pressed="selectedRole === role.value"
              @click="selectedRole = role.value"
            >
              {{ role.label }}
            </button>
          </div>

          <div class="visual-champion-picker-search-row">
            <NCheckbox v-model:checked="selectedOnly">
              {{ t('itemLoadouts.championPicker.selectedOnly') }}
            </NCheckbox>
            <NInput
              v-model:value="search"
              clearable
              size="small"
              :placeholder="t('itemLoadouts.championPicker.search')"
            >
              <template #prefix>
                <NIcon><SearchIcon /></NIcon>
              </template>
            </NInput>
          </div>
        </div>

        <section class="visual-champion-picker-selected">
          <header>
            <div>
              <strong>{{ t('itemLoadouts.championPicker.selected') }}</strong>
              <span>
                {{ t('itemLoadouts.championPicker.selectedCount', { count: draftIds.length }) }}
              </span>
            </div>
            <NButton text size="tiny" :disabled="!draftIds.length" @click="draftIds = []">
              {{ t('itemLoadouts.championPicker.clear') }}
            </NButton>
          </header>

          <div v-if="draftIds.length" class="visual-champion-picker-selected-list">
            <button
              v-for="championId in draftIds"
              :key="championId"
              type="button"
              class="visual-champion-picker-selected-item"
              :title="t('itemLoadouts.championPicker.remove', { name: championName(championId) })"
              @click="removeChampion(championId)"
            >
              <ChampionIcon
                :champion-id="championId"
                class="visual-champion-picker-selected-image"
              />
              <span>{{ championName(championId) }}</span>
              <NIcon><CloseIcon /></NIcon>
            </button>
          </div>
          <div v-else class="visual-champion-picker-selected-empty">
            {{ t('itemLoadouts.championPicker.emptySelected') }}
          </div>
        </section>

        <section class="visual-champion-picker-catalog">
          <header>
            <strong>{{ t('itemLoadouts.championPicker.allChampions') }}</strong>
            <span>
              {{
                t('itemLoadouts.championPicker.visibleCount', { count: filteredChampions.length })
              }}
            </span>
          </header>

          <div v-if="filteredChampions.length" class="visual-champion-picker-grid">
            <button
              v-for="champion in filteredChampions"
              :key="champion.id"
              type="button"
              :class="['visual-champion-picker-card', { selected: selectedIdSet.has(champion.id) }]"
              :aria-pressed="selectedIdSet.has(champion.id)"
              @click="toggleChampion(champion.id)"
            >
              <span class="visual-champion-picker-card-icon">
                <ChampionIcon
                  :champion-id="champion.id"
                  class="visual-champion-picker-card-image"
                />
                <NIcon v-if="selectedIdSet.has(champion.id)" class="selected-mark">
                  <CheckIcon />
                </NIcon>
              </span>
              <span>{{ champion.name }}</span>
            </button>
          </div>
          <div v-else class="visual-champion-picker-empty">
            {{
              champions.length
                ? t('itemLoadouts.championPicker.noMatching')
                : t('itemLoadouts.championPicker.connectForChampions')
            }}
          </div>
        </section>
      </div>

      <template #footer>
        <div class="visual-champion-picker-footer">
          <NButton size="small" @click="show = false">
            {{ t('itemLoadouts.cancel') }}
          </NButton>
          <NButton size="small" type="primary" @click="confirmSelection">
            {{ t('itemLoadouts.championPicker.confirm') }}
          </NButton>
        </div>
      </template>
    </NModal>
  </div>
</template>

<script setup lang="ts">
import ChampionIcon from '@renderer-shared/components/widgets/ChampionIcon.vue'
import { useAkariResourceProvider } from '@renderer-shared/providers/akari-resource'
import { useLeagueClientStore } from '@renderer-shared/shards/league-client/store'
import type { ChampionSimple } from '@shared/types/league-client/game-data'
import {
  Checkmark as CheckIcon,
  Close as CloseIcon,
  PeopleOutline as PeopleIcon,
  Search as SearchIcon
} from '@vicons/ionicons5'
import { useTranslation } from 'i18next-vue'
import { NButton, NCheckbox, NIcon, NInput, NModal } from 'naive-ui'
import { computed, ref, watch } from 'vue'

type ChampionRole = 'all' | 'fighter' | 'tank' | 'mage' | 'assassin' | 'marksman' | 'support'

const props = defineProps<{
  title: string
  placeholder: string
}>()

const selectedChampionIds = defineModel<number[]>({ required: true })
const { t } = useTranslation()
const leagueClient = useLeagueClientStore()
const resources = useAkariResourceProvider()

const show = ref(false)
const draftIds = ref<number[]>([])
const search = ref('')
const selectedRole = ref<ChampionRole>('all')
const selectedOnly = ref(false)

const champions = computed<ChampionSimple[]>(() =>
  Object.values(leagueClient.gameData.champions)
    .filter((champion) => champion.id > 0)
    .toSorted((left, right) => left.name.localeCompare(right.name))
)

const selectedIdSet = computed(() => new Set(draftIds.value))

const roleOptions = computed<Array<{ label: string; value: ChampionRole }>>(() => [
  { label: t('itemLoadouts.championPicker.roles.all'), value: 'all' },
  { label: t('itemLoadouts.championPicker.roles.fighter'), value: 'fighter' },
  { label: t('itemLoadouts.championPicker.roles.tank'), value: 'tank' },
  { label: t('itemLoadouts.championPicker.roles.mage'), value: 'mage' },
  { label: t('itemLoadouts.championPicker.roles.assassin'), value: 'assassin' },
  { label: t('itemLoadouts.championPicker.roles.marksman'), value: 'marksman' },
  { label: t('itemLoadouts.championPicker.roles.support'), value: 'support' }
])

const filteredChampions = computed(() => {
  const pattern = search.value.trim().toLocaleLowerCase()

  return champions.value.filter((champion) => {
    if (selectedOnly.value && !selectedIdSet.value.has(champion.id)) {
      return false
    }

    const normalizedRoles = champion.roles.map((role) => role.toLocaleLowerCase())
    if (selectedRole.value !== 'all' && !normalizedRoles.includes(selectedRole.value)) {
      return false
    }

    if (!pattern) {
      return true
    }

    return [
      champion.name,
      champion.alias,
      champion.id.toString(),
      ...resources.champions.searchKeywords(champion.id)
    ]
      .join(' ')
      .toLocaleLowerCase()
      .includes(pattern)
  })
})

const championName = (championId: number) => resources.champions.name(championId)

const openPicker = () => {
  draftIds.value = [...new Set(selectedChampionIds.value)]
  search.value = ''
  selectedRole.value = 'all'
  selectedOnly.value = false
  show.value = true
}

const toggleChampion = (championId: number) => {
  draftIds.value = selectedIdSet.value.has(championId)
    ? draftIds.value.filter((id) => id !== championId)
    : [...draftIds.value, championId]
}

const removeChampion = (championId: number) => {
  draftIds.value = draftIds.value.filter((id) => id !== championId)
}

const confirmSelection = () => {
  selectedChampionIds.value = [...draftIds.value]
  show.value = false
}

watch(
  () => props.title,
  () => {
    if (!show.value) {
      draftIds.value = []
    }
  }
)
</script>

<style scoped>
.visual-champion-picker {
  min-width: 0;
}

.visual-champion-picker-field {
  display: grid;
  width: 100%;
  min-height: 36px;
  min-width: 0;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 8px;
  border: 1px solid rgb(224 224 230);
  border-radius: 4px;
  padding: 4px 9px;
  background: transparent;
  color: inherit;
  cursor: pointer;
  text-align: left;
  transition:
    border-color 0.2s ease,
    box-shadow 0.2s ease;
}

.visual-champion-picker-field:hover,
.visual-champion-picker-field:focus-visible {
  border-color: #36ad6a;
  box-shadow: 0 0 0 2px rgb(54 173 106 / 10%);
  outline: none;
}

.visual-champion-picker-field-content {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 8px;
}

.visual-champion-picker-field-icons {
  display: flex;
  min-width: 0;
  align-items: center;
  padding-left: 4px;
}

.visual-champion-picker-field-icon {
  width: 25px;
  height: 25px;
  margin-left: -4px;
  border: 2px solid white;
  border-radius: 50%;
  box-sizing: border-box;
}

.visual-champion-picker-field-more {
  display: grid;
  width: 25px;
  height: 25px;
  margin-left: -4px;
  place-items: center;
  border: 2px solid white;
  border-radius: 50%;
  background: #e2e8f0;
  color: #475569;
  font-size: 9px;
  font-weight: 700;
}

.visual-champion-picker-field-summary,
.visual-champion-picker-placeholder {
  overflow: hidden;
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.visual-champion-picker-placeholder {
  color: rgb(194 194 194);
}

.visual-champion-picker-field-action {
  color: rgb(15 23 42 / 48%);
  font-size: 18px;
}

:global(.visual-champion-picker-modal) {
  width: min(960px, calc(100vw - 28px)) !important;
  max-width: calc(100vw - 28px) !important;
  border-radius: 16px;
}

.visual-champion-picker-content {
  display: grid;
  height: min(68vh, 650px);
  min-height: 440px;
  grid-template-rows: auto auto minmax(0, 1fr);
  gap: 10px;
}

.visual-champion-picker-toolbar,
.visual-champion-picker-selected,
.visual-champion-picker-catalog {
  border: 1px solid rgb(15 23 42 / 8%);
  border-radius: 12px;
  background: rgb(248 250 252 / 62%);
}

.visual-champion-picker-toolbar {
  display: grid;
  gap: 9px;
  padding: 10px;
}

.visual-champion-picker-roles {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.visual-champion-picker-role {
  border: 1px solid rgb(15 23 42 / 9%);
  border-radius: 999px;
  padding: 5px 11px;
  background: white;
  color: rgb(15 23 42 / 66%);
  cursor: pointer;
  font-size: 11px;
  transition:
    border-color 0.14s ease,
    background 0.14s ease,
    color 0.14s ease;
}

.visual-champion-picker-role:hover {
  border-color: rgb(2 132 199 / 34%);
}

.visual-champion-picker-role.active {
  border-color: #0284c7;
  background: #0284c7;
  color: white;
}

.visual-champion-picker-search-row {
  display: grid;
  grid-template-columns: auto minmax(220px, 360px);
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.visual-champion-picker-selected {
  display: grid;
  gap: 7px;
  padding: 9px 10px;
}

.visual-champion-picker-selected header,
.visual-champion-picker-selected header > div,
.visual-champion-picker-catalog header,
.visual-champion-picker-footer {
  display: flex;
  align-items: center;
}

.visual-champion-picker-selected header,
.visual-champion-picker-catalog header {
  justify-content: space-between;
  gap: 8px;
}

.visual-champion-picker-selected header > div {
  gap: 8px;
}

.visual-champion-picker-selected header strong,
.visual-champion-picker-catalog header strong {
  font-size: 12px;
}

.visual-champion-picker-selected header span,
.visual-champion-picker-catalog header span {
  color: rgb(15 23 42 / 44%);
  font-size: 10px;
}

.visual-champion-picker-selected-list {
  display: flex;
  gap: 5px;
  overflow-x: auto;
  padding-bottom: 2px;
}

.visual-champion-picker-selected-item {
  display: grid;
  min-width: 0;
  flex: 0 0 auto;
  grid-template-columns: auto minmax(0, 78px) auto;
  align-items: center;
  gap: 5px;
  border: 1px solid rgb(2 132 199 / 18%);
  border-radius: 8px;
  padding: 3px 5px 3px 3px;
  background: rgb(224 242 254 / 60%);
  color: inherit;
  cursor: pointer;
}

.visual-champion-picker-selected-image {
  width: 26px;
  height: 26px;
  border-radius: 6px;
}

.visual-champion-picker-selected-item > span {
  overflow: hidden;
  font-size: 10px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.visual-champion-picker-selected-item > .n-icon {
  color: #ef4444;
  font-size: 12px;
}

.visual-champion-picker-selected-empty {
  color: rgb(15 23 42 / 40%);
  font-size: 10px;
}

.visual-champion-picker-catalog {
  display: flex;
  min-height: 0;
  flex-direction: column;
  gap: 8px;
  padding: 10px;
  overflow: hidden;
}

.visual-champion-picker-grid {
  display: grid;
  min-height: 0;
  grid-template-columns: repeat(auto-fill, minmax(102px, 1fr));
  align-content: start;
  gap: 7px;
  overflow-y: auto;
  padding: 1px 3px 3px 1px;
}

.visual-champion-picker-card {
  display: grid;
  min-width: 0;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: center;
  gap: 7px;
  border: 1px solid rgb(15 23 42 / 8%);
  border-radius: 9px;
  padding: 6px;
  background: white;
  color: inherit;
  cursor: pointer;
  text-align: left;
  transition:
    border-color 0.14s ease,
    background 0.14s ease,
    transform 0.14s ease,
    box-shadow 0.14s ease;
}

.visual-champion-picker-card:hover {
  border-color: rgb(2 132 199 / 36%);
  box-shadow: 0 5px 12px rgb(15 23 42 / 9%);
  transform: translateY(-1px);
}

.visual-champion-picker-card.selected {
  border-color: #0284c7;
  background: rgb(224 242 254 / 70%);
  box-shadow: inset 0 0 0 1px rgb(2 132 199 / 12%);
}

.visual-champion-picker-card-icon {
  position: relative;
  display: grid;
  width: 42px;
  height: 42px;
}

.visual-champion-picker-card-image {
  width: 42px;
  height: 42px;
  border-radius: 8px;
}

.visual-champion-picker-card-icon .selected-mark {
  position: absolute;
  right: -4px;
  bottom: -4px;
  display: grid;
  width: 18px;
  height: 18px;
  place-items: center;
  border: 2px solid white;
  border-radius: 50%;
  background: #0284c7;
  color: white;
  font-size: 11px;
}

.visual-champion-picker-card > span:last-child {
  overflow: hidden;
  font-size: 11px;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.visual-champion-picker-empty {
  display: flex;
  min-height: 0;
  flex: 1;
  align-items: center;
  justify-content: center;
  border: 1px dashed rgb(15 23 42 / 11%);
  border-radius: 9px;
  color: rgb(15 23 42 / 42%);
  font-size: 11px;
  text-align: center;
}

.visual-champion-picker-footer {
  justify-content: flex-end;
  gap: 8px;
}

:global([data-theme='dark']) .visual-champion-picker-field {
  border-color: rgb(255 255 255 / 18%);
}

:global([data-theme='dark']) .visual-champion-picker-field-icon,
:global([data-theme='dark']) .visual-champion-picker-field-more,
:global([data-theme='dark']) .visual-champion-picker-card-icon .selected-mark {
  border-color: rgb(32 32 36);
}

:global([data-theme='dark']) .visual-champion-picker-field-more {
  background: rgb(63 63 70);
  color: rgb(244 244 245);
}

:global([data-theme='dark']) .visual-champion-picker-toolbar,
:global([data-theme='dark']) .visual-champion-picker-selected,
:global([data-theme='dark']) .visual-champion-picker-catalog,
:global([data-theme='dark']) .visual-champion-picker-role,
:global([data-theme='dark']) .visual-champion-picker-card {
  border-color: rgb(255 255 255 / 9%);
  background: rgb(255 255 255 / 3.5%);
}

:global([data-theme='dark']) .visual-champion-picker-role.active {
  border-color: #0ea5e9;
  background: #0284c7;
}

:global([data-theme='dark']) .visual-champion-picker-selected-item,
:global([data-theme='dark']) .visual-champion-picker-card.selected {
  border-color: rgb(56 189 248 / 45%);
  background: rgb(12 74 110 / 30%);
}

:global([data-theme='dark']) .visual-champion-picker-selected header span,
:global([data-theme='dark']) .visual-champion-picker-catalog header span,
:global([data-theme='dark']) .visual-champion-picker-selected-empty,
:global([data-theme='dark']) .visual-champion-picker-empty,
:global([data-theme='dark']) .visual-champion-picker-field-action {
  color: rgb(255 255 255 / 44%);
}

@media (max-width: 700px) {
  .visual-champion-picker-content {
    height: min(72vh, 680px);
    min-height: 420px;
  }

  .visual-champion-picker-search-row {
    grid-template-columns: 1fr;
  }

  .visual-champion-picker-grid {
    grid-template-columns: repeat(auto-fill, minmax(92px, 1fr));
  }

  .visual-champion-picker-field-summary {
    display: none;
  }
}
</style>
