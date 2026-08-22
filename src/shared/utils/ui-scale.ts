export const UI_SCALE_MIN = 0.75
export const UI_SCALE_MAX = 2

export function normalizeUiScale(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return null
  }

  if (value < UI_SCALE_MIN || value > UI_SCALE_MAX) {
    return null
  }

  return Math.round(value * 100) / 100
}
