// 类别颜色只存 key，映射为字面量 Tailwind 类，避免任何内联样式
export const PRESET_CATEGORIES = [
  { name: '运维', color: 'violet' },
  { name: '开发', color: 'blue' },
  { name: '文档', color: 'amber' },
  { name: '调研', color: 'emerald' },
  { name: '优化', color: 'rose' }
]

export const UNCATEGORIZED = '未分类'

// 自定义标签按字符串 hash 从固定色板取色，保证同一标签颜色稳定
const EXTRA_COLORS = ['cyan', 'indigo', 'fuchsia', 'teal', 'orange', 'lime', 'sky', 'pink']

const PALETTE = {
  slate: { dot: 'bg-slate-400', badge: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 ring-slate-200 dark:ring-slate-600', text: 'text-slate-500 dark:text-slate-300' },
  violet: { dot: 'bg-violet-500', badge: 'bg-violet-50 dark:bg-violet-500/20 text-violet-700 dark:text-violet-200 ring-violet-200 dark:ring-violet-500/30', text: 'text-violet-600 dark:text-violet-300' },
  blue: { dot: 'bg-blue-500', badge: 'bg-blue-50 dark:bg-blue-500/20 text-blue-700 dark:text-blue-200 ring-blue-200 dark:ring-blue-500/30', text: 'text-blue-600 dark:text-blue-300' },
  amber: { dot: 'bg-amber-500', badge: 'bg-amber-50 dark:bg-amber-500/20 text-amber-700 dark:text-amber-200 ring-amber-200 dark:ring-amber-500/30', text: 'text-amber-600 dark:text-amber-300' },
  emerald: { dot: 'bg-emerald-500', badge: 'bg-emerald-50 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-200 ring-emerald-200 dark:ring-emerald-500/30', text: 'text-emerald-600 dark:text-emerald-300' },
  rose: { dot: 'bg-rose-500', badge: 'bg-rose-50 dark:bg-rose-500/20 text-rose-700 dark:text-rose-200 ring-rose-200 dark:ring-rose-500/30', text: 'text-rose-600 dark:text-rose-300' },
  cyan: { dot: 'bg-cyan-500', badge: 'bg-cyan-50 dark:bg-cyan-500/20 text-cyan-700 dark:text-cyan-200 ring-cyan-200 dark:ring-cyan-500/30', text: 'text-cyan-600 dark:text-cyan-300' },
  indigo: { dot: 'bg-indigo-500', badge: 'bg-indigo-50 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-200 ring-indigo-200 dark:ring-indigo-500/30', text: 'text-indigo-600 dark:text-indigo-300' },
  fuchsia: { dot: 'bg-fuchsia-500', badge: 'bg-fuchsia-50 dark:bg-fuchsia-500/20 text-fuchsia-700 dark:text-fuchsia-200 ring-fuchsia-200 dark:ring-fuchsia-500/30', text: 'text-fuchsia-600 dark:text-fuchsia-300' },
  teal: { dot: 'bg-teal-500', badge: 'bg-teal-50 dark:bg-teal-500/20 text-teal-700 dark:text-teal-200 ring-teal-200 dark:ring-teal-500/30', text: 'text-teal-600 dark:text-teal-300' },
  orange: { dot: 'bg-orange-500', badge: 'bg-orange-50 dark:bg-orange-500/20 text-orange-700 dark:text-orange-200 ring-orange-200 dark:ring-orange-500/30', text: 'text-orange-600 dark:text-orange-300' },
  lime: { dot: 'bg-lime-500', badge: 'bg-lime-50 dark:bg-lime-500/20 text-lime-700 dark:text-lime-200 ring-lime-200 dark:ring-lime-500/30', text: 'text-lime-600 dark:text-lime-300' },
  sky: { dot: 'bg-sky-500', badge: 'bg-sky-50 dark:bg-sky-500/20 text-sky-700 dark:text-sky-200 ring-sky-200 dark:ring-sky-500/30', text: 'text-sky-600 dark:text-sky-300' },
  pink: { dot: 'bg-pink-500', badge: 'bg-pink-50 dark:bg-pink-500/20 text-pink-700 dark:text-pink-200 ring-pink-200 dark:ring-pink-500/30', text: 'text-pink-600 dark:text-pink-300' }
}

const PRESET_COLOR = new Map(PRESET_CATEGORIES.map((item) => [item.name, item.color]))

function hash(text) {
  let result = 0
  for (const char of text) result = (result * 31 + char.codePointAt(0)) >>> 0
  return result
}

export function normalizeCategory(value) {
  return String(value ?? '').trim().slice(0, 30)
}

export function displayCategory(value) {
  return normalizeCategory(value) || UNCATEGORIZED
}

export function categoryColor(value) {
  const name = normalizeCategory(value)
  if (!name || name === UNCATEGORIZED) return PALETTE.slate
  const color = PRESET_COLOR.get(name) ?? EXTRA_COLORS[hash(name) % EXTRA_COLORS.length]
  return PALETTE[color] ?? PALETTE.slate
}
