// 待办优先级：只存 key，映射为字面量 Tailwind 类，避免内联样式
export const PRIORITIES = [
  { key: 'urgent', label: '紧急', rank: 0 },
  { key: 'high', label: '高', rank: 1 },
  { key: 'medium', label: '中', rank: 2 },
  { key: 'low', label: '低', rank: 3 }
]

export const DEFAULT_PRIORITY = 'medium'

const PALETTE = {
  urgent: {
    dot: 'bg-rose-500',
    badge: 'bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-300 ring-rose-200 dark:ring-rose-500/30',
    text: 'text-rose-600 dark:text-rose-400',
    cell: 'border-rose-200 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-500/15 hover:border-rose-400 dark:hover:border-rose-500',
    chip: 'bg-rose-600'
  },
  high: {
    dot: 'bg-orange-500',
    badge: 'bg-orange-50 dark:bg-orange-500/15 text-orange-700 dark:text-orange-300 ring-orange-200 dark:ring-orange-500/30',
    text: 'text-orange-600 dark:text-orange-400',
    cell: 'border-orange-200 dark:border-orange-500/40 bg-orange-50 dark:bg-orange-500/15 hover:border-orange-400 dark:hover:border-orange-500',
    chip: 'bg-orange-600'
  },
  medium: {
    dot: 'bg-blue-500',
    badge: 'bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 ring-blue-200 dark:ring-blue-500/30',
    text: 'text-blue-600 dark:text-blue-400',
    cell: 'border-blue-200 dark:border-blue-500/40 bg-blue-50 dark:bg-blue-500/15 hover:border-blue-400 dark:hover:border-blue-500',
    chip: 'bg-blue-600'
  },
  low: {
    dot: 'bg-slate-400',
    badge: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 ring-slate-200 dark:ring-slate-700',
    text: 'text-slate-500 dark:text-slate-400',
    cell: 'border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-800 hover:border-slate-400 dark:hover:border-slate-500',
    chip: 'bg-slate-500'
  }
}

export function normalizePriority(value) {
  return PRIORITIES.some((item) => item.key === value) ? value : DEFAULT_PRIORITY
}

export function priorityColor(value) {
  return PALETTE[normalizePriority(value)]
}

export function priorityLabel(value) {
  return PRIORITIES.find((item) => item.key === normalizePriority(value))?.label ?? '中'
}

export function priorityRank(value) {
  return PRIORITIES.find((item) => item.key === normalizePriority(value))?.rank ?? 2
}
