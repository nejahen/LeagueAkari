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
    z.object({ type: z.literal('custom'), presetId: z.string().min(1) }),
    z.object({ type: z.literal('global'), presetId: z.string().min(1) })
  ])
  .nullable()

const championRunePresetSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1).max(40),
  runes: championRunesConfigSchema,
  linkedItemPresetId: z.string().min(1).nullable().optional()
})

const championItemPresetSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1).max(40),
  items: championItemBuildConfigSchema
})

const legacyChampionLoadoutPresetSchema = z.object({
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

export const globalItemPresetsSchema: z.ZodType<AutoChampConfigSettings['globalItemPresets']> =
  z.record(
    z.string(),
    z.object({
      id: z.string().min(1),
      name: z.string().trim().min(1).max(40),
      items: championItemBuildConfigSchema,
      assignments: z.array(
        z.object({
          championId: z.number().int().positive(),
          mode: z.enum(['ranked', 'aram', 'urf']),
          isDefault: z.boolean()
        })
      ),
      installedChampionIds: z.array(z.number().int().positive()).default([])
    })
  )

export const championLoadoutProfilesSchema: z.ZodType<AutoChampConfigSettings['loadoutProfiles']> =
  z.record(
    z.string(),
    z
      .object({
        defaultRunesSource: championLoadoutDefaultSourceSchema,
        defaultItemsSource: championLoadoutDefaultSourceSchema,
        defaultSummonerSpells: summonerSpellsConfigSchema.nullable().default(null),
        recommendedRunes: championRunesConfigSchema.nullable(),
        recommendedItems: championItemBuildConfigSchema,
        recommendedItemsSelected: z.boolean().optional(),
        runePresets: z.array(championRunePresetSchema).optional(),
        itemPresets: z.array(championItemPresetSchema).optional(),
        presets: z.array(legacyChampionLoadoutPresetSchema).optional()
      })
      .transform((profile) => {
        const itemPresets =
          profile.itemPresets ??
          profile.presets?.map((preset) => ({
            id: preset.id,
            name: preset.name,
            items: preset.items
          })) ??
          []
        const itemPresetIds = new Set(itemPresets.map((preset) => preset.id))
        const runePresets = (
          profile.runePresets ??
          profile.presets?.map((preset) => ({
            id: preset.id,
            name: preset.name,
            runes: preset.runes,
            linkedItemPresetId: preset.id
          })) ??
          []
        ).map((preset) => ({
          ...preset,
          linkedItemPresetId:
            preset.linkedItemPresetId === undefined
              ? itemPresetIds.has(preset.id)
                ? preset.id
                : null
              : preset.linkedItemPresetId
        }))

        return {
          defaultRunesSource: profile.defaultRunesSource,
          defaultItemsSource: profile.defaultItemsSource,
          defaultSummonerSpells: profile.defaultSummonerSpells,
          recommendedRunes: profile.recommendedRunes,
          recommendedItems: profile.recommendedItems,
          recommendedItemsSelected:
            profile.recommendedItemsSelected ?? profile.defaultItemsSource?.type === 'recommended',
          runePresets,
          itemPresets
        }
      })
  )
