import type { Item, Perk, Style } from '@shared/types/league-client/game-data'
import { type MaybeRefOrGetter, shallowReactive, toValue, watch } from 'vue'

import { useLeagueClientStore } from './store'

const COMMUNITY_DRAGON_GAME_DATA_BASE =
  'https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global'

interface PerkstylesPayload {
  schemaVersion: number
  styles: Style[]
}

export interface CommunityDragonEditorGameData {
  items: Record<number, Item>
  perks: Record<number, Perk>
  perkstyles: {
    schemaVersion: number
    styles: Record<number, Style>
  }
}

export interface CommunityDragonEditorGameDataTarget {
  items: Record<number, Item>
  perks: Record<number, Perk>
  perkstyles: {
    schemaVersion: number
    styles: Record<number, Style>
  }
}

export const communityDragonEditorGameDataState = shallowReactive<{
  status: 'idle' | 'loading' | 'ready' | 'error'
  error: string | null
}>({
  status: 'idle',
  error: null
})

const loadingCache = new Map<string, Promise<CommunityDragonEditorGameData>>()

const toCommunityDragonLocale = (locale: string) => (locale === 'zh-CN' ? 'zh_cn' : 'default')

const mapById = <T extends { id: number }>(entries: T[]) => {
  return Object.fromEntries(entries.map((entry) => [entry.id, entry])) as Record<number, T>
}

const fetchJson = async <T>(url: string): Promise<T> => {
  const response = await fetch(url)

  if (!response.ok) {
    throw new Error(`Failed to fetch ${url}: ${response.status}`)
  }

  return (await response.json()) as T
}

const fetchLocalizedGameData = async <T>(fileName: string, locale: string): Promise<T> => {
  const localizedUrl = `${COMMUNITY_DRAGON_GAME_DATA_BASE}/${locale}/v1/${fileName}`

  try {
    return await fetchJson<T>(localizedUrl)
  } catch (error) {
    if (locale === 'default') {
      throw error
    }

    return fetchJson<T>(`${COMMUNITY_DRAGON_GAME_DATA_BASE}/default/v1/${fileName}`)
  }
}

export const fetchCommunityDragonEditorGameData = (
  locale: string
): Promise<CommunityDragonEditorGameData> => {
  const normalizedLocale = toCommunityDragonLocale(locale)
  const cached = loadingCache.get(normalizedLocale)

  if (cached) {
    return cached
  }

  const loading = Promise.all([
    fetchLocalizedGameData<Item[]>('items.json', normalizedLocale),
    fetchLocalizedGameData<Perk[]>('perks.json', normalizedLocale),
    fetchLocalizedGameData<PerkstylesPayload>('perkstyles.json', normalizedLocale)
  ])
    .then(([items, perks, perkstyles]) => ({
      items: mapById(items),
      perks: mapById(perks),
      perkstyles: {
        schemaVersion: perkstyles.schemaVersion,
        styles: mapById(perkstyles.styles)
      }
    }))
    .catch((error) => {
      loadingCache.delete(normalizedLocale)
      throw error
    })

  loadingCache.set(normalizedLocale, loading)
  return loading
}

export const applyCommunityDragonEditorGameData = (
  target: CommunityDragonEditorGameDataTarget,
  fallback: CommunityDragonEditorGameData
) => {
  if (!Object.keys(target.items).length) {
    target.items = fallback.items
  }

  if (!Object.keys(target.perks).length) {
    target.perks = fallback.perks
  }

  if (target.perkstyles.schemaVersion !== 2 || !Object.keys(target.perkstyles.styles).length) {
    target.perkstyles = fallback.perkstyles
  }
}

export const useCommunityDragonEditorGameData = (locale: MaybeRefOrGetter<string>) => {
  const leagueClientStore = useLeagueClientStore()
  let loadingId = 0

  watch(
    () => toValue(locale),
    (nextLocale) => {
      const currentLoadingId = ++loadingId

      if (
        Object.keys(leagueClientStore.gameData.items).length &&
        Object.keys(leagueClientStore.gameData.perks).length &&
        leagueClientStore.gameData.perkstyles.schemaVersion === 2 &&
        Object.keys(leagueClientStore.gameData.perkstyles.styles).length
      ) {
        communityDragonEditorGameDataState.status = 'ready'
        communityDragonEditorGameDataState.error = null
        return
      }

      communityDragonEditorGameDataState.status = 'loading'
      communityDragonEditorGameDataState.error = null

      void fetchCommunityDragonEditorGameData(nextLocale)
        .then((fallback) => {
          if (currentLoadingId !== loadingId) {
            return
          }

          applyCommunityDragonEditorGameData(leagueClientStore.gameData, fallback)
          communityDragonEditorGameDataState.status = 'ready'
        })
        .catch((error) => {
          if (currentLoadingId !== loadingId) {
            return
          }

          communityDragonEditorGameDataState.status = 'error'
          communityDragonEditorGameDataState.error =
            error instanceof Error ? error.message : String(error)
        })
    },
    { immediate: true }
  )

  return communityDragonEditorGameDataState
}
