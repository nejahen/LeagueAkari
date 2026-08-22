import { useComponentName } from '@renderer-shared/composables/useComponentName'
import { useInstance } from '@renderer-shared/shards'
import { LeagueClientRenderer } from '@renderer-shared/shards/league-client'
import { useLeagueClientStore } from '@renderer-shared/shards/league-client/store'
import { LoggerRenderer } from '@renderer-shared/shards/logger'
import { SUMMONER_SPELL_FLASH_ID } from '@shared/constants/summoner-spells'
import {
  type ChampionItemBuildConfig,
  type ChampionRunesConfig,
  normalizeChampionItemBuild
} from '@shared/shards/auto-champ-config'
import type { OpggChampionBuildResponse } from '@shared/types/opgg'
import { getItemSetModeUidSuffix, resolveItemSetMapScope } from '@shared/utils/item-set-map-scope'
import { useTranslation } from 'i18next-vue'
import { useMessage } from 'naive-ui'

import { restoreRecipe } from './recipe-restore'

interface ItemSetPayload {
  uid: string
  title: string
  sortrank: number
  type: string
  map: string
  mode: string
  blocks: Array<{
    type: string
    items: Array<{ id: string; count: number }>
  }>
  associatedChampions: number[]
  associatedMaps: number[]
  preferredItemSlots: Array<{ itemId: string; preferredItemSlot: number }>
}

export interface OpggLaterItemGroup {
  kind: 'prism' | 'core' | 'last'
  items: number[]
  index?: number
  pickRate?: number
}

export function getOpggLaterItemGroups(champion: OpggChampionBuildResponse): OpggLaterItemGroup[] {
  const excludedItemIds = new Set(
    [...(champion.data.starter_items ?? []), ...(champion.data.boots ?? [])].flatMap(
      (group) => group.ids
    )
  )
  const withoutStarterItemsAndBoots = (itemIds: number[]) =>
    itemIds.filter((itemId) => !excludedItemIds.has(itemId))
  const groups: OpggLaterItemGroup[] = []

  const prismItems = withoutStarterItemsAndBoots(
    (champion.data.prism_items ?? []).flatMap((group) => group.ids)
  )
  if (prismItems.length) {
    groups.push({ kind: 'prism', items: prismItems })
  }

  champion.data.core_items?.slice(0, 4).forEach((group, index) => {
    const items = withoutStarterItemsAndBoots(group.ids)
    if (items.length) {
      groups.push({
        kind: 'core',
        items,
        index: index + 1,
        pickRate: group.pick_rate
      })
    }
  })

  const lastItems = withoutStarterItemsAndBoots(
    (champion.data.last_items ?? []).flatMap((group) => group.ids)
  )
  if (lastItems.length) {
    groups.push({ kind: 'last', items: lastItems })
  }

  return groups
}

export function useLoadout() {
  const lc = useInstance(LeagueClientRenderer)
  const log = useInstance(LoggerRenderer)

  const lcs = useLeagueClientStore()
  const message = useMessage()

  const componentName = useComponentName()

  const { t } = useTranslation()

  // 更新召唤师技能，会考虑到闪现位置的偏好
  const setSummonerSpells = async (ids: number[], flashPosition: 'auto' | 'd' | 'f') => {
    if (!lcs.isConnected) {
      message.warning(t('opgg.view.clientNotConnected'))
      return false
    }

    if (lcs.gameflow.phase !== 'ChampSelect') {
      message.warning(t('opgg.view.champSelectRequired'))
      return false
    }

    try {
      const selection = (await lc.api.champSelect.getMySelections()).data

      const [oldSpell1Id, oldSpell2Id] = [selection.spell1Id, selection.spell2Id]
      let [newSpell1Id, newSpell2Id] = ids

      // 有闪现的情况且不为 auto 时, 优先按照偏好闪现位置, 否则强制按照 auto
      if (
        flashPosition !== 'auto' &&
        (newSpell1Id === SUMMONER_SPELL_FLASH_ID || newSpell2Id === SUMMONER_SPELL_FLASH_ID)
      ) {
        if (newSpell2Id === SUMMONER_SPELL_FLASH_ID) {
          if (flashPosition === 'd') {
            ;[newSpell1Id, newSpell2Id] = [newSpell2Id, newSpell1Id]
          }
        } else if (newSpell1Id === SUMMONER_SPELL_FLASH_ID) {
          if (flashPosition === 'f') {
            ;[newSpell1Id, newSpell2Id] = [newSpell2Id, newSpell1Id]
          }
        }
      } else {
        if (newSpell1Id === oldSpell2Id || newSpell2Id === oldSpell1Id) {
          ;[newSpell1Id, newSpell2Id] = [newSpell2Id, newSpell1Id]
        }
      }

      await lc.api.champSelect.setSummonerSpells({
        spell1Id: newSpell1Id,
        spell2Id: newSpell2Id
      })

      message.success(() => t('opgg.view.success', { reason: t('opgg.view.summonerSpells') }))

      if (lcs.chat.conversations.championSelect) {
        lc.api.chat
          .chatSend(
            lcs.chat.conversations.championSelect.id,
            t('opgg.view.spellsSet', {
              spell1: lcs.gameData.summonerSpellName(newSpell1Id),
              spell2: lcs.gameData.summonerSpellName(newSpell2Id)
            }),
            'celebration'
          )
          .catch((error) => {
            log.warn(componentName, 'Failed to send summoner spells message', error)
          })
      }
      return true
    } catch (error) {
      log.warn(componentName, '	set summoner spells failed', error)
      message.warning(t('opgg.view.setSpellsFailedMessage', { reason: (error as any).message }))
      return false
    }
  }

  // 获取符文页名称，如果位置为 none，则只显示英雄名称
  const getRunePageName = (championId: number, position: string) => {
    if (position === 'none') {
      return `[OP.GG] ${lcs.gameData.championName(championId)}`
    }

    return `[OP.GG] ${lcs.gameData.championName(championId)} - ${t(
      `opgg.filters.positions.${position}`
    )}`
  }

  const setRunesPage = async (runes: ChampionRunesConfig, meta: { pageName: string }) => {
    if (!lcs.isConnected) {
      message.warning(t('opgg.view.clientNotConnected'))
      return false
    }

    try {
      const inventory = (await lc.api.perks.getPerkInventory()).data
      let newRunePageAdded = false

      if (inventory.canAddCustomPage) {
        const { data: added } = await lc.api.perks.postPerkPage({
          name: meta.pageName,
          isEditable: true,
          primaryStyleId: runes.primaryStyleId.toString()
        })
        await lc.api.perks.putPage({
          id: added.id,
          isRecommendationOverride: false,
          isTemporary: false,
          name: meta.pageName,
          primaryStyleId: runes.primaryStyleId,
          selectedPerkIds: runes.selectedPerkIds,
          subStyleId: runes.subStyleId
        })
        await lc.api.perks.putCurrentPage(added.id)
        newRunePageAdded = true
      } else {
        const pages = (await lc.api.perks.getPerkPages()).data
        if (!pages.length) {
          return
        }

        const page1 = pages[0]

        await lc.api.perks.putPage({
          id: page1.id,
          isRecommendationOverride: false,
          isTemporary: false,
          name: meta.pageName,
          primaryStyleId: runes.primaryStyleId,
          selectedPerkIds: runes.selectedPerkIds,
          subStyleId: runes.subStyleId
        })

        await lc.api.perks.putCurrentPage(page1.id)
      }

      message.success(() => t('opgg.view.success', { reason: t('opgg.view.runes') }))

      if (lcs.chat.conversations.championSelect) {
        lc.api.chat
          .chatSend(
            lcs.chat.conversations.championSelect.id,
            t('opgg.view.runesSet', {
              name: meta.pageName,
              action: newRunePageAdded ? t('opgg.view.create') : t('opgg.view.replace')
            }),
            'celebration'
          )
          .catch((error) => {
            log.warn(componentName, 'Failed to send runes message', error)
          })
      }
      return true
    } catch (error) {
      log.warn(componentName, 'set runes failed', error)
      message.warning(t('opgg.view.setRunesFailedMessage', { reason: (error as any).message }))
      return false
    }
  }

  const setRunes = async (
    runes: {
      primary_page_id: number
      secondary_page_id: number
      primary_rune_ids: number[]
      secondary_rune_ids: number[]
      stat_mod_ids: number[]
    },
    meta: {
      championId: number
      position: string
    }
  ) => {
    return setRunesPage(
      {
        primaryStyleId: runes.primary_page_id,
        subStyleId: runes.secondary_page_id,
        selectedPerkIds: [
          ...runes.primary_rune_ids,
          ...runes.secondary_rune_ids,
          ...runes.stat_mod_ids
        ]
      },
      {
        pageName: getRunePageName(meta.championId, meta.position)
      }
    )
  }

  const setConfiguredRunes = async (
    runes: ChampionRunesConfig,
    meta: { championId: number; name: string }
  ) => {
    const championName = lcs.gameData.championName(meta.championId)
    const pageName = `[Akari] ${championName} - ${meta.name}`
    return setRunesPage(runes, { pageName })
  }

  const toItemSetsUid = (traits: {
    championId: number
    mode?: string
    region?: string
    tier?: string
    position?: string
    version?: string
  }) => {
    return `akari1-${traits.championId}-${traits.mode || '_'}-${traits.region || '_'}-${traits.tier || '_'}-${traits.position || '_'}-${traits.version || '_'}`
  }

  const getItemSetsTitle = (options: { championId: number; mode: string; position: string }) => {
    const { championId, mode, position } = options

    const championName = lcs.gameData.championName(championId)
    let title = `[OP.GG] ${championName}`

    if (mode) {
      const modeName = t(`opgg.filters.modes.${mode}`)
      title += ` - ${modeName || mode}`
    }

    const hasPosition = position && position !== 'none'
    if (hasPosition) {
      const positionName = t(`opgg.filters.positions.${position}`)
      title += ` - ${positionName || position}`
    }

    return title
  }

  const getItemSetsChatName = (options: { championId: number; position: string }) => {
    const { championId, position } = options

    const championName = lcs.gameData.championName(championId)
    let name = `[OP.GG] ${championName}`

    const hasPosition = position && position !== 'none'
    if (hasPosition) {
      const positionName = t(`opgg.filters.positions.${position}`)
      name += ` - ${positionName || position}`
    }

    return name
  }

  const writeItemSetToDisk = async (
    itemSet: ItemSetPayload,
    chatName: string,
    clearPrevious = true,
    notify = true
  ) => {
    if (!lcs.isConnected) {
      if (notify) {
        message.warning(t('opgg.view.clientNotConnected'))
      }
      return false
    }

    await lc.writeItemSetsToDisk([itemSet], clearPrevious)
    if (notify) {
      message.success(t('opgg.champion.writtenToDisk'))
    }

    if (notify && lcs.chat.conversations.championSelect) {
      lc.api.chat
        .chatSend(
          lcs.chat.conversations.championSelect.id,
          t('opgg.champion.writeToDisk', { name: chatName }),
          'celebration'
        )
        .catch((error) => {
          log.warn(componentName, 'Failed to send item sets message', error)
        })
    }
    return true
  }

  const writeItemSets = async (
    champion: OpggChampionBuildResponse,
    meta: {
      position: string
      mode: string
      region: string
      tier: string
    }
  ) => {
    try {
      const championId = champion.data.summary.id

      const newUid = toItemSetsUid({
        championId,
        mode: meta.mode,
        region: meta.region,
        tier: meta.tier,
        position: meta.position,
        version: champion.meta.version
      })

      const itemGroups = getOpggLaterItemGroups(champion).map((group) => {
        if (group.kind === 'prism') {
          return {
            title: t('opgg.champion.prismItemsDesc'),
            items: group.items
          }
        }

        if (group.kind === 'core') {
          return {
            title: t('opgg.champion.coreItem', {
              index: group.index,
              pickRate: ((group.pickRate ?? 0) * 100).toFixed(2)
            }),
            items: group.items
          }
        }

        return {
          title: t('opgg.champion.itemsDesc'),
          items: group.items
        }
      })
      const mapScope = resolveItemSetMapScope(meta.mode)

      await writeItemSetToDisk(
        {
          uid: newUid,
          title: getItemSetsTitle({
            championId,
            mode: meta.mode,
            position: meta.position
          }),
          sortrank: 0,
          type: 'global',
          map: mapScope.map,
          mode: 'any',
          blocks: itemGroups.map((g) => ({
            type: g.title,
            items: g.items.map((i) => ({
              id: restoreRecipe(i).toString(),
              count: 1
            }))
          })),
          associatedChampions: [],
          associatedMaps: mapScope.associatedMaps,
          preferredItemSlots: []
        },
        getItemSetsChatName({
          championId,
          position: meta.position
        })
      )
    } catch (error) {
      log.warn(componentName, 'write item sets failed', error)

      message.warning(
        t('opgg.champion.writeFileFailedMessage', {
          error: (error as any).message
        })
      )
    }
  }

  const writeConfiguredItemSet = async (
    items: ChampionItemBuildConfig,
    meta: {
      championId: number
      id: string
      name: string
      scope?: 'custom' | 'global'
      gameMode?: string
      silent?: boolean
      replaceManagedItemSets?: boolean
    }
  ) => {
    try {
      const normalizedItems = normalizeChampionItemBuild(items)
      const blocks: ItemSetPayload['blocks'] = []

      if (normalizedItems.coreItems.length) {
        blocks.push({
          type: t('opgg.champion.customLoadouts.coreItems'),
          items: normalizedItems.coreItems.map((itemId) => ({
            id: restoreRecipe(itemId).toString(),
            count: 1
          }))
        })
      }

      if (normalizedItems.situationalItems.length) {
        blocks.push({
          type: t('opgg.champion.customLoadouts.situationalItems'),
          items: normalizedItems.situationalItems.map((itemId) => ({
            id: restoreRecipe(itemId).toString(),
            count: 1
          }))
        })
      }

      if (!blocks.length) {
        return false
      }

      const championName = lcs.gameData.championName(meta.championId)
      const gameModeName = meta.gameMode ? t(`opgg.filters.modes.${meta.gameMode}`) : null
      const title = `[Akari] ${championName} - ${meta.name}${gameModeName ? ` - ${gameModeName}` : ''}`
      const safeId = meta.id.replace(/[^a-zA-Z0-9_-]/g, '_')
      const modeSuffix = getItemSetModeUidSuffix(meta.gameMode)
      const mapScope = resolveItemSetMapScope(meta.gameMode)

      return await writeItemSetToDisk(
        {
          uid: `akari1-${meta.scope ?? 'custom'}-${meta.championId}-${safeId}${modeSuffix ? `-${modeSuffix}` : ''}`,
          title,
          sortrank: 0,
          type: 'global',
          map: mapScope.map,
          mode: 'any',
          blocks,
          associatedChampions: [meta.championId],
          associatedMaps: mapScope.associatedMaps,
          preferredItemSlots: []
        },
        title,
        meta.replaceManagedItemSets ?? false,
        !meta.silent
      )
    } catch (error) {
      log.warn(componentName, 'write configured item set failed', error)
      message.warning(
        t('opgg.champion.writeFileFailedMessage', {
          error: (error as any).message
        })
      )
      return false
    }
  }

  const clearItemSets = async () => {
    if (!lcs.isConnected) {
      return false
    }

    try {
      await lc.writeItemSetsToDisk(null)
      return true
    } catch (error) {
      log.warn(componentName, 'clear item sets failed', error)
      return false
    }
  }

  return {
    setSummonerSpells,
    setRunes,
    setConfiguredRunes,
    writeItemSets,
    writeConfiguredItemSet,
    clearItemSets
  }
}

export function hasItemsSets(champion: OpggChampionBuildResponse) {
  return getOpggLaterItemGroups(champion).length > 0
}
