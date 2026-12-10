import test from 'node:test'
import assert from 'node:assert/strict'
import { pad, nowText, normalizeDateTime, splitDateTime } from '../../src/utils/datetime.js'
import { groupTodosByWeek } from '../../src/utils/week.js'

test('pad: 补零到两位', () => {
  assert.equal(pad(1), '01')
  assert.equal(pad(12), '12')
})

test('nowText: 固定时间格式化', () => {
  assert.equal(nowText(new Date(2026, 11, 10, 9, 5, 3)), '2026-12-10 09:05:03')
})

test('normalizeDateTime: 合法值原样返回', () => {
  assert.equal(normalizeDateTime('2026-12-10 09:05:03'), '2026-12-10 09:05:03')
  assert.equal(normalizeDateTime(' 2024-02-29 23:59:59 '), '2024-02-29 23:59:59')
})

test('normalizeDateTime: 非法日期/格式返回空串', () => {
  for (const value of ['2026-13-01 00:00:00', '2026-02-30 00:00:00', '2026-12-10', '2026-12-10T09:05:03', '', null, undefined]) {
    assert.equal(normalizeDateTime(value), '', String(value))
  }
  assert.equal(normalizeDateTime('2024-02-29 00:00:00'), '2024-02-29 00:00:00')
})

test('splitDateTime: 拆分合法值，非法值回落当前时间', () => {
  assert.deepEqual(splitDateTime('2026-12-10 09:05:03'), { date: '2026-12-10', time: '09:05:03' })
  const fallback = splitDateTime('bad')
  assert.match(fallback.date, /^\d{4}-\d{2}-\d{2}$/)
  assert.match(fallback.time, /^\d{2}:\d{2}:\d{2}$/)
})

test('groupTodosByWeek: 按自然周倒序、组内按完成时间倒序', () => {
  const todos = [
    { id: 1, completedAt: '2026-12-08 10:00:00' },
    { id: 2, completedAt: '2026-12-11 10:00:00' },
    { id: 3, completedAt: '2026-12-12 10:00:00' },
    { id: 4, completedAt: '2026-12-09 10:00:00' },
    { id: 5, completedAt: '', createdAt: '2026-12-01 10:00:00' },
    { id: 6, completedAt: '' }
  ]
  const groups = groupTodosByWeek(todos)
  assert.equal(groups.length, 2)
  assert.match(groups[0].key, /^2026-12-07$/)
  assert.match(groups[0].label, /第 \d+ 周/)
  assert.deepEqual(groups[0].items.map((item) => item.id), [3, 2, 4, 1])
  assert.deepEqual(groups.at(-1).items.map((item) => item.id), [5])
})
