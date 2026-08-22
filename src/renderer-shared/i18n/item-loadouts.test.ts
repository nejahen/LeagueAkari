import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { parse } from 'yaml'

const loadTranslations = (relativePath: string) =>
  parse(readFileSync(new URL(relativePath, import.meta.url), 'utf-8')) as Record<string, unknown>

const itemLoadoutsEn = loadTranslations('../../shared/i18n/en/renderer/item-loadouts.yaml')
const itemLoadoutsZhCN = loadTranslations('../../shared/i18n/zh-CN/renderer/item-loadouts.yaml')

function collectLeafKeys(value: unknown, prefix = ''): string[] {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return [prefix]
  }

  return Object.entries(value).flatMap(([key, child]) =>
    collectLeafKeys(child, prefix ? `${prefix}.${key}` : key)
  )
}

describe('item loadout translations', () => {
  it('uses an independent translation root with Simplified Chinese labels', () => {
    expect(itemLoadoutsZhCN).toHaveProperty('itemLoadouts.title', '装备方案库')
    expect(itemLoadoutsZhCN).toHaveProperty('itemLoadouts.localImport.title', '导入本地装备方案')
    expect(itemLoadoutsZhCN).toHaveProperty('itemLoadouts.installed.allTitle')
    expect(itemLoadoutsZhCN).toHaveProperty(
      'itemLoadouts.championPicker.assignmentTitle',
      '选择要关联的英雄'
    )
    expect(itemLoadoutsZhCN).toHaveProperty(
      'itemLoadouts.localEditor.category.attackDamage',
      '攻击力'
    )
    expect(itemLoadoutsZhCN).not.toHaveProperty('opgg')
  })

  it('keeps the Chinese and English translation structures aligned', () => {
    expect(collectLeafKeys(itemLoadoutsZhCN).toSorted()).toEqual(
      collectLeafKeys(itemLoadoutsEn).toSorted()
    )
  })
})
