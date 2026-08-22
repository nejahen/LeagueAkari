<template>
  <div class="opgg-loadouts-page">
    <header class="opgg-loadouts-hero">
      <div class="opgg-loadouts-hero-mark">
        <OpggIcon />
      </div>
      <div class="min-w-0 flex-1">
        <div class="opgg-loadouts-eyebrow">LOADOUT WORKSPACE</div>
        <h1>{{ t('opgg.mainPage.title') }}</h1>
        <p>{{ t('opgg.mainPage.description') }}</p>
      </div>
      <div class="opgg-loadouts-status">
        <span class="opgg-loadouts-status-dot" :class="{ connected: leagueClient.isConnected }" />
        {{
          leagueClient.isConnected
            ? t('opgg.mainPage.clientConnected')
            : t('opgg.mainPage.clientDisconnected')
        }}
      </div>
    </header>
    <main class="opgg-loadouts-workspace">
      <OpggView class="min-h-0 flex-1 overflow-hidden" :show-settings="false" />
    </main>
  </div>
</template>

<script setup lang="ts">
import OpggIcon from '@renderer-shared/assets/icon/OpggIcon.vue'
import OpggView from '@opgg-window/opgg/OpggView.vue'
import { provideOpgg } from '@opgg-window/opgg/context'
import {
  createCommunityDragonAkariResourceProvider,
  provideAkariResourceProvider
} from '@renderer-shared/providers/akari-resource'
import { useAppCommonStore } from '@renderer-shared/shards/app-common/store'
import { useLeagueClientStore } from '@renderer-shared/shards/league-client/store'
import { useTranslation } from 'i18next-vue'

const { t } = useTranslation()
const app = useAppCommonStore()
const leagueClient = useLeagueClientStore()

provideAkariResourceProvider(
  createCommunityDragonAkariResourceProvider({
    locale: () => app.settings.locale,
    colorMode: () => app.colorTheme
  })
)

provideOpgg({ syncGame: false })
</script>

<style scoped>
.opgg-loadouts-page {
  position: relative;
  display: flex;
  width: 100%;
  height: 100%;
  min-height: 0;
  flex-direction: column;
  overflow: hidden;
  background:
    radial-gradient(circle at 84% -10%, rgb(99 102 241 / 12%), transparent 32%),
    linear-gradient(180deg, rgb(248 250 252 / 76%), transparent 42%);
}

.opgg-loadouts-hero {
  position: relative;
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 14px;
  border-bottom: 1px solid rgb(15 23 42 / 7%);
  padding: 14px clamp(14px, 2.4vw, 24px);
}

.opgg-loadouts-hero-mark {
  display: flex;
  width: 44px;
  height: 44px;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  border-radius: 13px;
  background: linear-gradient(145deg, #4f46e5, #2563eb);
  color: white;
  box-shadow: 0 10px 24px rgb(79 70 229 / 25%);
}

.opgg-loadouts-hero-mark > :deep(svg) {
  width: 29px;
  height: 29px;
}

.opgg-loadouts-eyebrow {
  margin-bottom: 1px;
  color: #6366f1;
  font-size: 9px;
  font-weight: 800;
  letter-spacing: 0.14em;
}

.opgg-loadouts-hero h1 {
  margin: 0;
  font-size: clamp(16px, 2vw, 20px);
  font-weight: 750;
  letter-spacing: -0.02em;
}

.opgg-loadouts-hero p {
  max-width: 760px;
  margin: 3px 0 0;
  color: rgb(15 23 42 / 56%);
  font-size: 11px;
  line-height: 1.45;
}

.opgg-loadouts-status {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 6px;
  border: 1px solid rgb(15 23 42 / 8%);
  border-radius: 999px;
  background: rgb(255 255 255 / 58%);
  color: rgb(15 23 42 / 60%);
  font-size: 10px;
  padding: 6px 9px;
}

.opgg-loadouts-status-dot {
  width: 7px;
  height: 7px;
  border-radius: 999px;
  background: #94a3b8;
  box-shadow: 0 0 0 3px rgb(148 163 184 / 13%);
}

.opgg-loadouts-status-dot.connected {
  background: #10b981;
  box-shadow: 0 0 0 3px rgb(16 185 129 / 14%);
}

.opgg-loadouts-workspace {
  min-height: 0;
  flex: 1;
  padding: 10px clamp(8px, 1.5vw, 16px) clamp(8px, 1.5vw, 16px);
}

:global(.dark) .opgg-loadouts-page {
  background:
    radial-gradient(circle at 84% -10%, rgb(99 102 241 / 18%), transparent 34%),
    linear-gradient(180deg, rgb(24 24 27 / 86%), transparent 45%);
}

:global(.dark) .opgg-loadouts-hero {
  border-bottom-color: rgb(255 255 255 / 7%);
}

:global(.dark) .opgg-loadouts-hero p,
:global(.dark) .opgg-loadouts-status {
  color: rgb(255 255 255 / 55%);
}

:global(.dark) .opgg-loadouts-status {
  border-color: rgb(255 255 255 / 9%);
  background: rgb(255 255 255 / 5%);
}

@media (max-width: 620px) {
  .opgg-loadouts-hero {
    align-items: flex-start;
  }

  .opgg-loadouts-hero-mark {
    width: 38px;
    height: 38px;
    border-radius: 11px;
  }

  .opgg-loadouts-status {
    position: absolute;
    top: 10px;
    right: 10px;
    overflow: hidden;
    width: 10px;
    height: 10px;
    border: 0;
    background: transparent;
    padding: 0;
    text-indent: 100px;
  }
}
</style>
