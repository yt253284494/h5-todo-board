// 颜色只存 key，前端映射为字面量 Tailwind 类，避免任何内联样式
export const COLOR_KEYS = ['blue', 'violet', 'emerald', 'amber', 'rose', 'cyan', 'indigo']

const PALETTE = {
  blue: { label: '蓝', dot: 'bg-blue-500', soft: 'bg-blue-50 dark:bg-blue-500/20 text-blue-700 dark:text-blue-200' },
  violet: { label: '紫', dot: 'bg-violet-500', soft: 'bg-violet-50 dark:bg-violet-500/20 text-violet-700 dark:text-violet-200' },
  emerald: { label: '绿', dot: 'bg-emerald-500', soft: 'bg-emerald-50 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-200' },
  amber: { label: '琥珀', dot: 'bg-amber-500', soft: 'bg-amber-50 dark:bg-amber-500/20 text-amber-700 dark:text-amber-200' },
  rose: { label: '玫红', dot: 'bg-rose-500', soft: 'bg-rose-50 dark:bg-rose-500/20 text-rose-700 dark:text-rose-200' },
  cyan: { label: '青', dot: 'bg-cyan-500', soft: 'bg-cyan-50 dark:bg-cyan-500/20 text-cyan-700 dark:text-cyan-200' },
  indigo: { label: '靛蓝', dot: 'bg-indigo-500', soft: 'bg-indigo-50 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-200' }
}

export const themeFor = (key) => PALETTE[key] ?? PALETTE.blue
