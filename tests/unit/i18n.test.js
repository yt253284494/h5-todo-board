import test from 'node:test'
import assert from 'node:assert/strict'
import { zhCN } from '../../src/i18n/locales/zh-CN.ts'
import { en } from '../../src/i18n/locales/en.ts'
import { t, locale, setLocale } from '../../src/i18n/index.ts'
import { priorityLabel } from '../../src/utils/priority.ts'
import { categoryLabel, UNCATEGORIZED } from '../../src/utils/category.ts'
import { periodLabel } from '../../src/utils/period.ts'

test('中英文字典 key 完全对齐', () => {
  const zhKeys = Object.keys(zhCN).sort()
  const enKeys = Object.keys(en).sort()
  assert.deepEqual(enKeys, zhKeys)
  assert.ok(zhKeys.length > 300)
})

test('字典无空值、无重复占位符缺失', () => {
  for (const [key, value] of Object.entries(zhCN)) {
    assert.ok(typeof value === 'string' && value.length > 0, `zh ${key} 为空`)
  }
  for (const [key, value] of Object.entries(en)) {
    assert.ok(typeof value === 'string' && value.length > 0, `en ${key} 为空`)
  }
})

test('t 插值：参数替换 {name} 占位符', () => {
  setLocale('zh-CN')
  assert.equal(t('ptd.items', { n: 5 }), '5 项')
  assert.equal(t('import.summary', { projects: 2, todos: 3, categories: '' }), '将合并导入 2 个项目、3 条待办。')
  assert.equal(t('card.completed', { n: 12 }), '已完成 12 项')
})

test('t 缺少参数时保留占位符', () => {
  setLocale('zh-CN')
  assert.equal(t('ptd.items'), '{n} 项')
})

test('切换语言后展示文案即时变化', () => {
  setLocale('zh-CN')
  assert.equal(priorityLabel('urgent'), '紧急')
  assert.equal(categoryLabel(UNCATEGORIZED), '未分类')
  assert.equal(t('nav.overview'), '总览')

  setLocale('en')
  assert.equal(priorityLabel('urgent'), 'Urgent')
  assert.equal(categoryLabel(UNCATEGORIZED), 'Uncategorized')
  assert.equal(t('nav.overview'), 'Overview')
  assert.equal(t('common.items', { n: 3 }), '3 items')

  setLocale('zh-CN')
  assert.equal(locale.value, 'zh-CN')
})

test('预设标签展示翻译，自定义标签原样保留', () => {
  setLocale('en')
  assert.equal(categoryLabel('运维'), 'Ops')
  assert.equal(categoryLabel('开发'), 'Dev')
  assert.equal(categoryLabel('我的自定义标签'), '我的自定义标签')
  setLocale('zh-CN')
})

test('周期标签按语言输出', () => {
  const anchor = '2026-12-07'
  setLocale('zh-CN')
  assert.match(periodLabel('week', anchor), /第\d+周/)
  setLocale('en')
  assert.match(periodLabel('week', anchor), /W\d+/)
  setLocale('zh-CN')
})

test('存储值不随语言变化', () => {
  setLocale('en')
  assert.equal(UNCATEGORIZED, '未分类')
  setLocale('zh-CN')
})
