import { useInstance } from '@renderer-shared/shards'
import { AutoSelectRenderer } from '@renderer-shared/shards/auto-select'
import { SettingUtilsRenderer } from '@renderer-shared/shards/setting-utils'
import { useDebounceFn } from '@vueuse/core'
import { reactive, readonly } from 'vue'

export interface OrderedChampionModalSize {
  width: number
  height: number
}

export const DEFAULT_ORDERED_CHAMPION_MODAL_SIZE: OrderedChampionModalSize = {
  width: 800,
  height: 460
}

export const MIN_ORDERED_CHAMPION_MODAL_WIDTH = 560
export const MIN_ORDERED_CHAMPION_MODAL_HEIGHT = 360

const ORDERED_CHAMPION_MODAL_SIZE_SETTING_KEY = 'orderedChampionModalSize'
const MIN_VALID_MODAL_DIMENSION = 240
const MAX_VALID_MODAL_DIMENSION = 8192

const sharedModalSize = reactive<OrderedChampionModalSize>({
  ...DEFAULT_ORDERED_CHAMPION_MODAL_SIZE
})

let initializationPromise: Promise<void> | null = null
let initialized = false

const normalizeDimension = (value: unknown, fallback: number) => {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return fallback
  }

  return Math.min(MAX_VALID_MODAL_DIMENSION, Math.max(MIN_VALID_MODAL_DIMENSION, Math.round(value)))
}

export const normalizeOrderedChampionModalSize = (value: unknown): OrderedChampionModalSize => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return { ...DEFAULT_ORDERED_CHAMPION_MODAL_SIZE }
  }

  const size = value as Partial<OrderedChampionModalSize>

  return {
    width: normalizeDimension(size.width, DEFAULT_ORDERED_CHAMPION_MODAL_SIZE.width),
    height: normalizeDimension(size.height, DEFAULT_ORDERED_CHAMPION_MODAL_SIZE.height)
  }
}

export function useOrderedChampionModalSize() {
  const settingUtils = useInstance(SettingUtilsRenderer)
  const persistModalSize = useDebounceFn(() => {
    void settingUtils.set(
      AutoSelectRenderer.id,
      ORDERED_CHAMPION_MODAL_SIZE_SETTING_KEY,
      normalizeOrderedChampionModalSize(sharedModalSize)
    )
  }, 250)

  const ensureInitialized = () => {
    if (!initializationPromise) {
      initializationPromise = settingUtils
        .get(
          AutoSelectRenderer.id,
          ORDERED_CHAMPION_MODAL_SIZE_SETTING_KEY,
          DEFAULT_ORDERED_CHAMPION_MODAL_SIZE
        )
        .then((savedSize) => {
          Object.assign(sharedModalSize, normalizeOrderedChampionModalSize(savedSize))
          initialized = true
        })
    }

    return initializationPromise
  }

  const updateModalSize = (size: OrderedChampionModalSize) => {
    const applyUpdate = () => {
      Object.assign(sharedModalSize, normalizeOrderedChampionModalSize(size))
      persistModalSize()
    }

    if (initialized) {
      applyUpdate()
      return
    }

    void ensureInitialized().then(applyUpdate)
  }

  const resetModalSize = () => updateModalSize(DEFAULT_ORDERED_CHAMPION_MODAL_SIZE)

  void ensureInitialized()

  return {
    modalSize: readonly(sharedModalSize),
    updateModalSize,
    resetModalSize
  }
}
