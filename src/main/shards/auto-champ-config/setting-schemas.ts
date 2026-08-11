import { z } from 'zod'

import type { AutoChampConfigSettings } from './state'

const championRunesConfigSchema = z.object({
  primaryStyleId: z.number(),
  subStyleId: z.number(),
  selectedPerkIds: z.array(z.number())
})

const summonerSpellsConfigSchema = z.object({
  spell1Id: z.number(),
  spell2Id: z.number()
})

const championItemBuildConfigSchema = z.object({
  coreItems: z.array(z.number().int().positive()),
  situationalItems: z.array(z.number().int().positive())
})

const championLoadoutDefaultSourceSchema = z
  .discriminatedUnion('type', [
    z.object({ type: z.literal('automatic') }),
    z.object({ type: z.literal('recommended') }),
    z.object({ type: z.literal('custom'), presetId: z.string().min(1) })
  ])
  .nullable()

const championLoadoutPresetSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1).max(40),
  runes: championRunesConfigSchema,
  items: championItemBuildConfigSchema
})

export const championRunesV2PresetSchema: z.ZodType<AutoChampConfigSettings['runesV2']> = z.record(
  z.string(),
  z.record(z.string(), championRunesConfigSchema.nullable())
)

export const summonerSpellsPresetSchema: z.ZodType<AutoChampConfigSettings['summonerSpells']> =
  z.record(z.string(), z.record(z.string(), summonerSpellsConfigSchema.nullable()))

export const championLoadoutProfilesSchema: z.ZodType<AutoChampConfigSettings['loadoutProfiles']> =
  z.record(
    z.string(),
    z.object({
      defaultRunesSource: championLoadoutDefaultSourceSchema,
      defaultItemsSource: championLoadoutDefaultSourceSchema,
      recommendedRunes: championRunesConfigSchema.nullable(),
      recommendedItems: championItemBuildConfigSchema,
      presets: z.array(championLoadoutPresetSchema)
    })
  )
