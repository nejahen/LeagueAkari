import type {
  InstalledItemSetFileSummary,
  LocalItemSetFileSummary
} from '@shared/shards/league-client'

const MANAGED_ITEM_SET_FILE_PATTERN = /^akari1-[A-Za-z0-9_.-]+\.json$/
const CUSTOM_ITEM_SET_UID_PATTERN = /^akari1-custom-(\d+)(?:-|$)/
const GLOBAL_ITEM_SET_UID_PATTERN = /^akari1-global-(\d+)(?:-|$)/
const RECOMMENDED_ITEM_SET_UID_PATTERN = /^akari1-(\d+)(?:-|$)/

export function isManagedItemSetFileName(fileName: string) {
  return MANAGED_ITEM_SET_FILE_PATTERN.test(fileName)
}

export function isLocalItemSetFileName(fileName: string) {
  return (
    fileName.length > 5 &&
    fileName.length <= 255 &&
    !/[\\/\u0000-\u001f]/.test(fileName) &&
    fileName.toLocaleLowerCase().endsWith('.json')
  )
}

function parsePositiveIntegerList(value: unknown) {
  if (!Array.isArray(value)) {
    return []
  }

  return [
    ...new Set(
      value.flatMap((candidate) => {
        const parsed = Number(candidate)
        return Number.isInteger(parsed) && parsed > 0 ? [parsed] : []
      })
    )
  ]
}

function parseItemSetBlocks(value: unknown) {
  if (!Array.isArray(value)) {
    return []
  }

  return value.flatMap((block) => {
    if (!block || typeof block !== 'object' || Array.isArray(block)) {
      return []
    }

    const candidate = block as Record<string, unknown>
    const itemIds = Array.isArray(candidate.items)
      ? [
          ...new Set(
            candidate.items.flatMap((item) => {
              if (!item || typeof item !== 'object' || Array.isArray(item)) {
                return []
              }

              const id = Number((item as Record<string, unknown>).id)
              return Number.isInteger(id) && id > 0 ? [id] : []
            })
          )
        ]
      : []

    return [
      {
        title:
          typeof candidate.type === 'string' && candidate.type.trim()
            ? candidate.type.trim()
            : 'Items',
        itemIds
      }
    ]
  })
}

function parseItemSetPayload(contents: string) {
  try {
    const parsed = JSON.parse(contents)
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null
  } catch {
    return null
  }
}

export function getManagedItemSetChampionId(uid: string, associatedChampions?: unknown) {
  const match =
    uid.match(CUSTOM_ITEM_SET_UID_PATTERN) ??
    uid.match(GLOBAL_ITEM_SET_UID_PATTERN) ??
    uid.match(RECOMMENDED_ITEM_SET_UID_PATTERN)
  if (match) {
    const championId = Number(match[1])
    if (Number.isInteger(championId) && championId > 0) {
      return championId
    }
  }

  if (Array.isArray(associatedChampions)) {
    const championId = associatedChampions.find(
      (value) => typeof value === 'number' && Number.isInteger(value) && value > 0
    )
    return championId ?? null
  }

  return null
}

export function parseManagedItemSetFile(
  fileName: string,
  contents: string,
  modifiedAt: number
): InstalledItemSetFileSummary | null {
  if (!isManagedItemSetFileName(fileName)) {
    return null
  }

  const uid = fileName.slice(0, -'.json'.length)
  const payload = parseItemSetPayload(contents)

  const championId = getManagedItemSetChampionId(uid, payload?.associatedChampions)
  if (!championId) {
    return null
  }

  const blocks = parseItemSetBlocks(payload?.blocks)

  return {
    fileName,
    uid,
    title: typeof payload?.title === 'string' && payload.title.trim() ? payload.title : uid,
    championId,
    modifiedAt,
    readable: payload !== null,
    blocks
  }
}

export function parseLocalItemSetFile(
  fileName: string,
  contents: string,
  modifiedAt: number
): LocalItemSetFileSummary | null {
  if (!isLocalItemSetFileName(fileName)) {
    return null
  }

  const fallbackUid = fileName.slice(0, -'.json'.length)
  const payload = parseItemSetPayload(contents)
  const uid =
    typeof payload?.uid === 'string' && payload.uid.trim() ? payload.uid.trim() : fallbackUid

  return {
    fileName,
    uid,
    title:
      typeof payload?.title === 'string' && payload.title.trim()
        ? payload.title.trim()
        : fallbackUid,
    associatedChampionIds: parsePositiveIntegerList(payload?.associatedChampions),
    associatedMapIds: parsePositiveIntegerList(payload?.associatedMaps),
    map: typeof payload?.map === 'string' && payload.map.trim() ? payload.map.trim() : null,
    mode: typeof payload?.mode === 'string' && payload.mode.trim() ? payload.mode.trim() : null,
    type: typeof payload?.type === 'string' && payload.type.trim() ? payload.type.trim() : null,
    modifiedAt,
    managedByAkari: isManagedItemSetFileName(fileName),
    readable: payload !== null,
    blocks: parseItemSetBlocks(payload?.blocks)
  }
}
