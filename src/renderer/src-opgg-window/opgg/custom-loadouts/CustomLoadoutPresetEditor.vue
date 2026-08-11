<template>
  <NModal
    v-model:show="show"
    preset="card"
    size="small"
    class="w-full max-w-[760px] min-w-[680px]"
    transform-origin="center"
    :mask-closable="false"
  >
    <template #header>
      {{
        preset
          ? t('opgg.champion.customLoadouts.editPreset')
          : t('opgg.champion.customLoadouts.addPreset')
      }}
    </template>

    <div class="flex max-h-[75vh] flex-col gap-3 overflow-y-auto pr-1">
      <NFormItem
        :label="t('opgg.champion.customLoadouts.presetName')"
        :validation-status="nameError ? 'error' : undefined"
        :feedback="nameError"
      >
        <NInput
          v-model:value="draft.name"
          :maxlength="40"
          show-count
          :placeholder="t('opgg.champion.customLoadouts.presetNamePlaceholder')"
        />
      </NFormItem>

      <NFormItem
        :label="t('opgg.champion.customLoadouts.runes')"
        :validation-status="runesValid ? undefined : 'error'"
        :feedback="
          runesValid ? undefined : t('opgg.champion.customLoadouts.incompleteRunesFeedback')
        "
      >
        <div
          class="flex w-full justify-center rounded border border-black/10 bg-black/5 p-3 dark:border-white/10 dark:bg-white/5"
        >
          <RuneV2Edit v-model:page="draft.runes" />
        </div>
      </NFormItem>

      <div class="grid grid-cols-2 gap-3">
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
    </div>

    <template #footer>
      <div class="flex justify-end gap-2">
        <NButton size="small" @click="show = false">
          {{ t('opgg.champion.customLoadouts.cancel') }}
        </NButton>
        <NButton size="small" type="primary" :disabled="!canSave" @click="handleSave">
          {{ t('opgg.champion.customLoadouts.save') }}
        </NButton>
      </div>
    </template>
  </NModal>
</template>

<script setup lang="tsx">
import ItemDisplay from '@renderer-shared/components/widgets/ItemDisplay.vue'
import RuneV2Edit from '@renderer-shared/components/rune-editor/RuneV2Edit.vue'
import { useValidatedRunes } from '@renderer-shared/components/rune-editor/utils'
import { useLeagueClientStore } from '@renderer-shared/shards/league-client/store'
import {
  type ChampionItemBuildConfig,
  type ChampionLoadoutPreset,
  type ChampionRunesConfig,
  normalizeChampionItemBuild
} from '@shared/shards/auto-champ-config'
import { useTranslation } from 'i18next-vue'
import {
  NButton,
  NFormItem,
  NInput,
  NModal,
  NSelect,
  type SelectOption,
  type SelectRenderLabel
} from 'naive-ui'
import { computed, ref, watch } from 'vue'

const props = defineProps<{
  preset: ChampionLoadoutPreset | null
  existingNames: string[]
  seedRunes: ChampionRunesConfig | null
  seedItems: ChampionItemBuildConfig
}>()

const emit = defineEmits<{
  save: [preset: ChampionLoadoutPreset]
}>()

const show = defineModel<boolean>('show', { default: false })
const { t } = useTranslation()
const leagueClientStore = useLeagueClientStore()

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

const createDraft = (): ChampionLoadoutPreset => {
  if (props.preset) {
    return {
      id: props.preset.id,
      name: props.preset.name,
      runes: cloneRunes(props.preset.runes),
      items: cloneItems(props.preset.items)
    }
  }

  return {
    id: createId(),
    name: t('opgg.champion.customLoadouts.defaultPresetName', {
      index: props.existingNames.length + 1
    }),
    runes: cloneRunes(props.seedRunes),
    items: cloneItems(props.seedItems)
  }
}

const draft = ref<ChampionLoadoutPreset>(createDraft())

watch(
  () => show.value,
  (visible) => {
    if (visible) {
      draft.value = createDraft()
    }
  }
)

const runesValid = useValidatedRunes(() => draft.value.runes)

const normalizedName = computed(() => draft.value.name.trim())
const duplicateName = computed(() => {
  const currentName = props.preset?.name.trim().toLocaleLowerCase()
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
  return !nameError.value && runesValid.value && draft.value.items.coreItems.length > 0
})

const itemOptions = computed<SelectOption[]>(() => {
  return Object.values(leagueClientStore.gameData.items)
    .filter((item) => item.id > 0 && item.inStore && !item.isEnchantment)
    .map((item) => ({ label: item.name, value: item.id }))
    .toSorted((left, right) => String(left.label).localeCompare(String(right.label)))
})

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
    <div class="flex items-center gap-2">
      <ItemDisplay itemId={option.value as number} size={20} />
      <span class="truncate text-sm">{option.label as string}</span>
    </div>
  )
}

const handleSave = () => {
  if (!canSave.value) {
    return
  }

  emit('save', {
    id: draft.value.id,
    name: normalizedName.value,
    runes: cloneRunes(draft.value.runes),
    items: cloneItems(draft.value.items)
  })
}
</script>
