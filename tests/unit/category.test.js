import test from 'node:test'
import assert from 'node:assert/strict'
import {
  PRESET_CATEGORIES,
  UNCATEGORIZED,
  CUSTOM_COLOR_KEYS,
  CATEGORY_COLOR_KEYS,
  normalizeCategory,
  displayCategory,
  defaultCategoryColor,
  setCustomCategoryColors,
  categoryColor
} from '../../src/utils/category.ts'

test('预设标签与色板', () => {
  assert.deepEqual(PRESET_CATEGORIES.map((item) => item.name), ['运维', '开发', '文档', '调研', '优化'])
  assert.equal(UNCATEGORIZED, '未分类')
  assert.equal(CUSTOM_COLOR_KEYS.length, 8)
  for (const key of CUSTOM_COLOR_KEYS) assert.ok(CATEGORY_COLOR_KEYS.includes(key))
})

test('normalizeCategory: trim 并截断到 30 字符', () => {
  assert.equal(normalizeCategory('  开发  '), '开发')
  assert.equal(normalizeCategory('x'.repeat(40)).length, 30)
  assert.equal(normalizeCategory(null), '')
  assert.equal(normalizeCategory(undefined), '')
})

test('displayCategory: 空值显示为未分类', () => {
  assert.equal(displayCategory(''), UNCATEGORIZED)
  assert.equal(displayCategory('   '), UNCATEGORIZED)
  assert.equal(displayCategory('调研'), '调研')
})

test('defaultCategoryColor: 同名稳定、取自定义色板内颜色', () => {
  assert.equal(defaultCategoryColor('同名'), defaultCategoryColor('同名'))
  assert.ok(CUSTOM_COLOR_KEYS.includes(defaultCategoryColor('任意标签')))
})

test('categoryColor: 未分类固定 slate', () => {
  assert.equal(categoryColor('').dot, 'bg-slate-400')
  assert.equal(categoryColor(UNCATEGORIZED).dot, 'bg-slate-400')
  assert.equal(categoryColor('开发').dot, 'bg-blue-500')
})

test('setCustomCategoryColors: 自定义颜色覆盖预设色，可为未注册标签回落 hash 色', () => {
  setCustomCategoryColors([{ name: '开发', color: 'rose' }])
  assert.equal(categoryColor('开发').dot, 'bg-rose-500')
  assert.ok(categoryColor('全新标签').dot.startsWith('bg-'))
  setCustomCategoryColors([])
  assert.equal(categoryColor('开发').dot, 'bg-blue-500')
})
