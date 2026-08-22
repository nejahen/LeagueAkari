<template>
  <NModal
    transform-origin="center"
    size="small"
    preset="card"
    v-model:show="show"
    :auto-focus="false"
    :class="$style['update-modal']"
  >
    <template #header>
      <span class="card-header-title">
        <template v-if="release">
          {{
            release.isNew
              ? t('notifications.updateModal.newVersion')
              : t('notifications.updateModal.versionFeatures')
          }}
          {{ release.version }}
        </template>
        <template v-else>
          {{ t('notifications.updateModal.noUpdate') }}
        </template>
      </span>
    </template>
    <div v-if="release">
      <NScrollbar
        style="max-height: 60vh"
        :class="$style['markdown-text-scroll-wrapper']"
        trigger="none"
      >
        <div class="markdown-container markdown-body" v-html="markdownHtmlText"></div>
      </NScrollbar>
      <ContactChannels :channels="contactChannels?.channels ?? []" />
      <div class="button-group">
        <NButton
          tag="a"
          :href="upstreamReleasesUrl"
          target="_blank"
          rel="noreferrer"
          secondary
          size="small"
        >
          <template #icon>
            <NIcon><ExternalLinkIcon /></NIcon>
          </template>
          {{ t('notifications.updateModal.releasePage') }}
        </NButton>
        <NCheckbox
          v-if="release.isNew"
          @update:checked="(val) => emits('ignoreVersion', release!.version, val)"
          :checked="props.release?.version === props.ignoreVersion"
          size="small"
        >
          {{ t('notifications.updateModal.ignoreThisVersion') }}
        </NCheckbox>
      </div>
    </div>
  </NModal>
</template>

<script setup lang="ts">
import { markdownIt } from '@renderer-shared/utils/markdown'
import { LEAGUE_AKARI_GITHUB } from '@shared/constants/common'
import type { AkariContactChannels } from '@shared/shards/akari-api'
import type { SelfUpdateReleaseInfo } from '@shared/shards/self-update'
import { ExternalLink as ExternalLinkIcon } from '@vicons/tabler'
import { useTranslation } from 'i18next-vue'
import { NButton, NCheckbox, NIcon, NModal, NScrollbar } from 'naive-ui'
import { computed } from 'vue'

import ContactChannels from './ContactChannels.vue'

const props = defineProps<{
  release: SelfUpdateReleaseInfo | null
  contactChannels: AkariContactChannels | null
  ignoreVersion: string | null
}>()

const emits = defineEmits<{
  ignoreVersion: [version: string, ignore: boolean]
}>()

const { t } = useTranslation()

const markdownHtmlText = computed(() => {
  return markdownIt.render(props.release?.description || t('notifications.updateModal.noUpdateMd'))
})

const upstreamReleasesUrl = `${LEAGUE_AKARI_GITHUB}/releases`

const show = defineModel<boolean>('show', { default: false })
</script>

<style scoped>
.markdown-container {
  user-select: text;
  padding: 16px 20px;
}

.button-group {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  align-items: center;
  gap: 8px;
}
</style>

<style module>
.update-modal {
  width: 90%;
  min-width: 720px;
  max-width: 1106px;
}

.markdown-text-scroll-wrapper {
  margin-bottom: 12px;
  overflow: hidden;
  border-radius: 8px;
  background-color: color-mix(in srgb, var(--la-color-bg-primary) 94%, black);
}
</style>
