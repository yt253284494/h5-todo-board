import type { Priority } from '../types/index.ts'
import { t } from '../i18n/index.ts'
import type { MessageKey } from '../i18n/index.ts'

const PRIORITY_KEYS: Record<Priority, MessageKey> = {
  urgent: 'priority.urgent',
  high: 'priority.high',
  medium: 'priority.medium',
  low: 'priority.low'
}

// 待办优先级：只存 key，映射为字面量 Tailwind 类，避免内联样式
export const PRIORITIES: Array<{ key: Priority; label: string; rank: number }> = [
  { key: 'urgent', label: '紧急', rank: 0 },
  { key: 'high', label: '高', rank: 1 },
  { key: 'medium', label: '中', rank: 2 },
  { key: 'low', label: '低', rank: 3 }
]

export const DEFAULT_PRIORITY: Priority = 'medium'

// 优先级是「等级」语义，用固定的红/橙/蓝/灰，并配 signal 信号格（barCount 填充格数）。
// 形状（信号格）负责区分「这是优先级」，颜色负责区分等级，避免与类别/项目撞色。
const PALETTE = {
  urgent: {
    dot: 'bg-rose-500',
    bar: 'bg-rose-500',
    barFill: 'fill-rose-500',
    barCount: 3,
    badge: 'bg-rose-50 dark:bg-rose-500/20 text-rose-700 dark:text-rose-200 ring-rose-200 dark:ring-rose-500/30',
    text: 'text-rose-600 dark:text-rose-300',
    cell: 'border-rose-200 dark:border-rose-500/40 bg-rose-50 dark:bg-rose-500/20 hover:border-rose-400 dark:hover:border-rose-500',
    chip: 'bg-rose-600'
  },
  high: {
    dot: 'bg-orange-500',
    bar: 'bg-orange-500',
    barFill: 'fill-orange-500',
    barCount: 2,
    badge: 'bg-orange-50 dark:bg-orange-500/20 text-orange-700 dark:text-orange-200 ring-orange-200 dark:ring-orange-500/30',
    text: 'text-orange-600 dark:text-orange-300',
    cell: 'border-orange-200 dark:border-orange-500/40 bg-orange-50 dark:bg-orange-500/20 hover:border-orange-400 dark:hover:border-orange-500',
    chip: 'bg-orange-600'
  },
  medium: {
    dot: 'bg-blue-500',
    bar: 'bg-blue-500',
    barFill: 'fill-blue-500',
    barCount: 1,
    badge: 'bg-blue-50 dark:bg-blue-500/20 text-blue-700 dark:text-blue-200 ring-blue-200 dark:ring-blue-500/30',
    text: 'text-blue-600 dark:text-blue-300',
    cell: 'border-blue-200 dark:border-blue-500/40 bg-blue-50 dark:bg-blue-500/20 hover:border-blue-400 dark:hover:border-blue-500',
    chip: 'bg-blue-600'
  },
  low: {
    dot: 'bg-slate-400',
    bar: 'bg-slate-400',
    barFill: 'fill-slate-400',
    barCount: 0,
    badge: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 ring-slate-200 dark:ring-slate-600',
    text: 'text-slate-500 dark:text-slate-300',
    cell: 'border-slate-200 dark:border-slate-600 bg-slate-50 dark:bg-slate-800 hover:border-slate-400 dark:hover:border-slate-500',
    chip: 'bg-slate-500'
  }
}

export function normalizePriority(value: unknown): Priority {
  return PRIORITIES.some((item) => item.key === value) ? (value as Priority) : DEFAULT_PRIORITY
}

export function priorityColor(value: unknown) {
  return PALETTE[normalizePriority(value)]
}

export function priorityLabel(value: unknown): string {
  return t(PRIORITY_KEYS[normalizePriority(value)])
}

export function priorityRank(value: unknown): number {
  return PRIORITIES.find((item) => item.key === normalizePriority(value))?.rank ?? 2
}
