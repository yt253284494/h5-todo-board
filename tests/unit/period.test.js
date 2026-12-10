import test from 'node:test'
import assert from 'node:assert/strict'
import {
  periodRange,
  periodLabel,
  shiftPeriod,
  isCurrentPeriod,
  dateInPeriod,
  todoPeriodDate,
  groupTodosByPeriod,
  todayAnchor
} from '../../src/utils/period.ts'

const fmt = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

test('periodRange: 周为周一至周日', () => {
  assert.deepEqual(periodRange('week', '2026-12-10'), { start: '2026-12-07', end: '2026-12-13' })
  assert.deepEqual(periodRange('week', '2026-12-13'), { start: '2026-12-07', end: '2026-12-13' })
  assert.deepEqual(periodRange('week', '2026-12-14'), { start: '2026-12-14', end: '2026-12-20' })
})

test('periodRange: 跨年周', () => {
  assert.deepEqual(periodRange('week', '2026-01-01'), { start: '2025-12-29', end: '2026-01-04' })
})

test('periodRange: 月覆盖整月且处理短月', () => {
  assert.deepEqual(periodRange('month', '2026-12-10'), { start: '2026-12-01', end: '2026-12-31' })
  assert.deepEqual(periodRange('month', '2024-02-29'), { start: '2024-02-01', end: '2024-02-29' })
  assert.deepEqual(periodRange('month', '2026-02-10'), { start: '2026-02-01', end: '2026-02-28' })
})

test('shiftPeriod: 周翻页固定 7 天', () => {
  assert.equal(fmt(shiftPeriod('week', '2026-12-10', 1)), '2026-12-17')
  assert.equal(fmt(shiftPeriod('week', '2026-12-10', -1)), '2026-12-03')
})

test('shiftPeriod: 月末翻月不溢出短月', () => {
  assert.equal(fmt(shiftPeriod('month', '2026-01-31', 1)), '2026-02-28')
  assert.equal(fmt(shiftPeriod('month', '2024-01-31', 1)), '2024-02-29')
  assert.equal(fmt(shiftPeriod('month', '2026-03-31', -1)), '2026-02-28')
  assert.equal(fmt(shiftPeriod('month', '2026-01-15', 11)), '2026-12-15')
})

test('periodLabel: 周含第 N 周，月为 yyyy-MM', () => {
  assert.match(periodLabel('week', '2026-12-10'), /第\d+周/)
  assert.equal(periodLabel('month', '2026-12-10'), '2026-12')
})

test('todayAnchor: 归零到当天 00:00', () => {
  const anchor = todayAnchor()
  assert.equal(anchor.getHours(), 0)
  assert.equal(anchor.getMinutes(), 0)
  assert.equal(anchor.getSeconds(), 0)
})

test('isCurrentPeriod: 当天为当前周期', () => {
  assert.equal(isCurrentPeriod('week', todayAnchor()), true)
  assert.equal(isCurrentPeriod('month', todayAnchor()), true)
})

test('dateInPeriod: 只取日期前 10 位比较', () => {
  const range = { start: '2026-12-07', end: '2026-12-13' }
  assert.equal(dateInPeriod('2026-12-10 18:00:00', range), true)
  assert.equal(dateInPeriod('2026-12-07', range), true)
  assert.equal(dateInPeriod('2026-12-13', range), true)
  assert.equal(dateInPeriod('2026-12-14', range), false)
  assert.equal(dateInPeriod('', range), false)
  assert.equal(dateInPeriod(null, range), false)
})

test('todoPeriodDate: 已完成取完成时间，未完成取预计完成时间', () => {
  assert.equal(todoPeriodDate({ isDone: true, completedAt: '2026-12-10 09:00:00', plannedEnd: '2026-12-01' }), '2026-12-10 09:00:00')
  assert.equal(todoPeriodDate({ isDone: false, completedAt: '2026-12-10 09:00:00', plannedEnd: '2026-12-11' }), '2026-12-11')
  assert.equal(todoPeriodDate({ isDone: false, plannedEnd: '' }), '')
})

test('groupTodosByPeriod: 按周期倒序分组、组内按日期倒序', () => {
  const todos = [
    { id: 1, completedAt: '2026-12-08 10:00:00' },
    { id: 2, completedAt: '2026-12-11 10:00:00' },
    { id: 3, completedAt: '2026-12-15 10:00:00' },
    { id: 4, completedAt: '2026-12-09 10:00:00' },
    { id: 5, completedAt: '' }
  ]
  const groups = groupTodosByPeriod(todos, 'week')
  assert.equal(groups.length, 2)
  assert.equal(groups[0].key, '2026-12-14')
  assert.deepEqual(groups[0].items.map((item) => item.id), [3])
  assert.equal(groups[1].key, '2026-12-07')
  assert.deepEqual(groups[1].items.map((item) => item.id), [2, 4, 1])
})

test('groupTodosByPeriod: 支持自定义日期字段', () => {
  const todos = [
    { id: 1, plannedEnd: '2026-12-10 18:00:00' },
    { id: 2, plannedEnd: '2026-12-20 18:00:00' }
  ]
  const groups = groupTodosByPeriod(todos, 'month', 'plannedEnd')
  assert.deepEqual(groups.map((group) => group.key), ['2026-12-01'])
  assert.deepEqual(groups[0].items.map((item) => item.id), [2, 1])
})
