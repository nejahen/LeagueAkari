const CDRAGON_GAME_DATA_BASE =
  'https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global'
const CDRAGON_DEFAULT_ASSET_BASE = `${CDRAGON_GAME_DATA_BASE}/default`
const LCU_ASSET_PREFIX = '/lol-game-data/assets/'
const AKARI_PREFIX = 'akari://'
const AKARI_LEAGUE_CLIENT_HOST = 'league-client'
const PASSTHROUGH_PROTOCOL_RE =
  /^(?:https?:|image:|data:|blob:|file:|ftp:|mailto:|tel:|javascript:|about:)/

function normalizeLcuPath(path: string) {
  const normalized = path.trim()
  return normalized.startsWith('/') ? normalized : `/${normalized}`
}

function extractAkariLeagueClientPath(source: string) {
  if (!source.startsWith(AKARI_PREFIX)) {
    return source
  }

  let url: URL

  try {
    url = new URL(source)
  } catch {
    return null
  }

  if (url.host !== AKARI_LEAGUE_CLIENT_HOST) {
    return null
  }

  return normalizeLcuPath(`${url.pathname}${url.search}${url.hash}`)
}

export function resolveCommunityDragonAssetUrl(source: string) {
  const normalizedSource = source.trim()

  if (!normalizedSource) {
    return null
  }

  const resolvedSource = extractAkariLeagueClientPath(normalizedSource)

  if (!resolvedSource) {
    return null
  }

  if (!resolvedSource.startsWith('/')) {
    return resolvedSource
  }

  const pathOnly = resolvedSource.split(/[?#]/, 1)[0]
  const lowerPath = pathOnly.toLowerCase()

  if (lowerPath.startsWith(LCU_ASSET_PREFIX)) {
    return `${CDRAGON_DEFAULT_ASSET_BASE}/${pathOnly
      .slice(LCU_ASSET_PREFIX.length)
      .replace(/^\/+/, '')
      .toLowerCase()}`
  }

  return `${CDRAGON_DEFAULT_ASSET_BASE}${normalizeLcuPath(pathOnly).toLowerCase()}`
}

export function resolveAkariAssetUrl(source: string, leagueClientConnected: boolean) {
  const normalizedSource = source.trim()

  if (!normalizedSource) {
    return null
  }

  if (normalizedSource.startsWith(AKARI_PREFIX)) {
    const path = extractAkariLeagueClientPath(normalizedSource)

    if (!path) {
      return null
    }

    return leagueClientConnected
      ? `akari://league-client${path}`
      : resolveCommunityDragonAssetUrl(path)
  }

  if (PASSTHROUGH_PROTOCOL_RE.test(normalizedSource)) {
    return normalizedSource
  }

  const path = normalizeLcuPath(normalizedSource)
  return leagueClientConnected
    ? `akari://league-client${path}`
    : resolveCommunityDragonAssetUrl(path)
}
