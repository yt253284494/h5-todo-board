import { pad } from './datetime.js'

// 周期维度：周（自然周，周一至周日）/ 月
export const PERIOD_DIMS = [
  { key: 'week', label: '周' },
  { key: 'month', label: '月' }
]

const formatDate = (date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`

function toDate(anchor) {
  return anchor instanceof Date
    ? new Date(anchor)
    : new Date(`${String(anchor ?? '').slice(0, 10)}T00:00:00`)
}

// 锚点所在周期的范围（闭区间，YYYY-MM-DD）
export function periodRange(dim, anchor) {
  const date = toDate(anchor)
  const y = date.getFullYear()
  const m = date.getMonth()
  const d = date.getDate()
  if (dim === 'week') {
    const start = new Date(y, m, d)
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7))
    const end = new Date(start)
    end.setDate(end.getDate() + 6)
    return { start: formatDate(start), end: formatDate(end) }
  }
  const lastDay = new Date(y, m + 1, 0).getDate()
  return {
    start: `${y}-${pad(m + 1)}-01`,
    end: `${y}-${pad(m + 1)}-${pad(lastDay)}`
  }
}

// 周期展示文案：周用紧凑的 mm/dd ~ mm/dd（跨年时起始带年份），
// 与月标签 2026-12 长度接近，避免维度切换时切换器宽度跳动
export function periodLabel(dim, anchor) {
  const range = periodRange(dim, anchor)
  if (dim === 'month') return range.start.slice(0, 7)
  const [sy, sm, sd] = range.start.split('-').map(Number)
  const [ey, em, ed] = range.end.split('-').map(Number)
  const start = sy === ey ? `${pad(sm)}/${pad(sd)}` : `${sy}/${pad(sm)}/${pad(sd)}`
  return `${start} ~ ${pad(em)}/${pad(ed)}`
}

// 翻页：delta = -1 上一周期 / +1 下一周期
export function shiftPeriod(dim, anchor, delta) {
  const date = toDate(anchor)
  if (dim === 'week') {
    date.setDate(date.getDate() + delta * 7)
  } else {
    // 先归到月初再翻月，避免 31 号在短月被 setMonth 溢出到再下一月；
    // 再把日号 clamp 到目标月最后一天，保留「锚点日号」语义
    const day = date.getDate()
    date.setDate(1)
    date.setMonth(date.getMonth() + delta)
    const lastDay = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate()
    date.setDate(Math.min(day, lastDay))
  }
  return date
}

export function todayAnchor() {
  const now = new Date()
  return new Date(now.getFullYear(), now.getMonth(), now.getDate())
}

// 锚点是否处于当前周期
export function isCurrentPeriod(dim, anchor) {
  return periodRange(dim, anchor).start === periodRange(dim, todayAnchor()).start
}

// 日期文本（yyyy-MM-dd...）是否落在周期内
export function dateInPeriod(dateText, range) {
  const day = String(dateText ?? '').slice(0, 10)
  return Boolean(day) && day >= range.start && day <= range.end
}

// 待办归属日期：已完成用完成时间，未完成用预计完成时间
export function todoPeriodDate(todo) {
  return todo.isDone ? (todo.completedAt || '') : (todo.plannedEnd || '')
}

// 按周期维度分组待办（供已完成列表用，默认按完成时间分组）
export function groupTodosByPeriod(todos, dim, dateField = 'completedAt') {
  const groups = new Map()
  for (const todo of todos) {
    const text = String(todo[dateField] ?? '').slice(0, 10)
    const [y, m, d] = text.split('-').map(Number)
    if (!y || !m || !d) continue

    const range = periodRange(dim, new Date(y, m - 1, d))
    if (!groups.has(range.start)) {
      const [gy, gm, gd] = range.start.split('-').map(Number)
      groups.set(range.start, {
        key: range.start,
        label: periodLabel(dim, new Date(gy, gm - 1, gd)),
        items: []
      })
    }
    groups.get(range.start).items.push(todo)
  }

  return [...groups.values()]
    .sort((a, b) => b.key.localeCompare(a.key))
    .map((group) => ({
      ...group,
      items: group.items.sort((a, b) =>
        String(b[dateField] ?? '').localeCompare(String(a[dateField] ?? '')) || b.id - a.id
      )
    }))
}
