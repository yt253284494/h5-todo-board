import type { Todo, TodoGroup } from '../types/index.ts'

import { pad } from './datetime.ts'
import { t } from '../i18n/index.ts'

const format = (date: Date): string =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`

function isoWeekNumber(date: Date): number {
  const target = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()))
  target.setUTCDate(target.getUTCDate() + 4 - (target.getUTCDay() || 7))
  const yearStart = new Date(Date.UTC(target.getUTCFullYear(), 0, 1))
  return Math.ceil(((Number(target) - Number(yearStart)) / 86400000 + 1) / 7)
}

// 按自然周（周一至周日）聚合已完成的待办，最近的周排在最前
export function groupTodosByWeek(todos: Todo[]): TodoGroup[] {
  const groups = new Map<string, TodoGroup>()

  for (const todo of todos) {
    const text = (todo.completedAt || todo.createdAt || '').slice(0, 10)
    const [year, month, day] = text.split('-').map(Number)
    if (!year || !month || !day) continue

    const date = new Date(year, month - 1, day)
    date.setDate(date.getDate() - ((date.getDay() + 6) % 7))
    const key = format(date)

    if (!groups.has(key)) {
      const end = new Date(date)
      end.setDate(end.getDate() + 6)
      groups.set(key, {
        key,
        label: `${format(date)} ~ ${format(end)} · ${t('period.weekLabelGroup', { week: isoWeekNumber(date) })}`,
        items: []
      })
    }
    groups.get(key)!.items.push(todo)
  }

  return [...groups.values()]
    .sort((a, b) => b.key.localeCompare(a.key))
    .map((group) => ({
      ...group,
      items: group.items.sort((a, b) =>
        (b.completedAt || '').localeCompare(a.completedAt || '') || (b.id ?? 0) - (a.id ?? 0)
      )
    }))
}
