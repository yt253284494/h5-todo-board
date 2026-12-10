import test from 'node:test'
import assert from 'node:assert/strict'
import { PRIORITIES, DEFAULT_PRIORITY, normalizePriority, priorityColor, priorityLabel, priorityRank } from '../../src/utils/priority.js'

test('PRIORITIES: 固定四级顺序与 rank', () => {
  assert.deepEqual(PRIORITIES.map((item) => item.key), ['urgent', 'high', 'medium', 'low'])
  assert.deepEqual(PRIORITIES.map((item) => item.rank), [0, 1, 2, 3])
})

test('normalizePriority: 合法值原样返回，非法值回落到 medium', () => {
  for (const item of PRIORITIES) assert.equal(normalizePriority(item.key), item.key)
  assert.equal(normalizePriority(''), DEFAULT_PRIORITY)
  assert.equal(normalizePriority(undefined), DEFAULT_PRIORITY)
  assert.equal(normalizePriority('critical'), DEFAULT_PRIORITY)
})

test('priorityLabel / priorityRank: 与等级一一对应', () => {
  assert.equal(priorityLabel('urgent'), '紧急')
  assert.equal(priorityLabel('low'), '低')
  assert.equal(priorityLabel('bad'), '中')
  assert.equal(priorityRank('urgent'), 0)
  assert.equal(priorityRank('bad'), 2)
})

test('priorityColor: 各等级信号格数量固定且互不重复', () => {
  const counts = PRIORITIES.map((item) => priorityColor(item.key).barCount)
  assert.deepEqual(counts, [3, 2, 1, 0])
  assert.equal(priorityColor('bad').barCount, priorityColor(DEFAULT_PRIORITY).barCount)
})
