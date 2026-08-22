export interface ItemSetMapScope {
  map: 'SR' | 'HA' | 'any'
  associatedMaps: number[]
}

const HOWLING_ABYSS_MODES = new Set(['aram', 'aram_mayhem', 'hextech_aram'])
const SUMMONERS_RIFT_MODES = new Set(['ranked', 'normal', 'classic', 'urf'])

export function normalizeItemSetGameMode(mode?: string | null) {
  return mode?.trim().toLocaleLowerCase().replaceAll('-', '_') || null
}

export function resolveItemSetMapScope(mode?: string | null): ItemSetMapScope {
  const normalizedMode = normalizeItemSetGameMode(mode)

  if (normalizedMode && HOWLING_ABYSS_MODES.has(normalizedMode)) {
    return { map: 'HA', associatedMaps: [12] }
  }

  if (normalizedMode && SUMMONERS_RIFT_MODES.has(normalizedMode)) {
    return { map: 'SR', associatedMaps: [11] }
  }

  return { map: 'any', associatedMaps: [] }
}

export function getItemSetModeUidSuffix(mode?: string | null) {
  return normalizeItemSetGameMode(mode)?.replace(/[^a-z0-9_]/g, '_') ?? null
}
