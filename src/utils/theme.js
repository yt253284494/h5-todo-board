// 颜色只存 key，前端映射为字面量 Tailwind 类，避免任何内联样式
export const COLOR_KEYS = ['blue', 'violet', 'emerald', 'amber', 'rose', 'cyan', 'indigo']

const PALETTE = {
  blue: { label: '蓝', dot: 'bg-blue-50 dark:bg-blue-500/150', soft: 'bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300' },
  violet: { label: '紫', dot: 'bg-violet-500', soft: 'bg-violet-50 text-violet-700' },
  emerald: { label: '绿', dot: 'bg-emerald-500', soft: 'bg-emerald-50 text-emerald-700' },
  amber: { label: '琥珀', dot: 'bg-amber-500', soft: 'bg-amber-50 text-amber-700' },
  rose: { label: '玫红', dot: 'bg-rose-50 dark:bg-rose-500/150', soft: 'bg-rose-50 dark:bg-rose-500/15 text-rose-700' },
  cyan: { label: '青', dot: 'bg-cyan-500', soft: 'bg-cyan-50 text-cyan-700' },
  indigo: { label: '靛蓝', dot: 'bg-indigo-500', soft: 'bg-indigo-50 text-indigo-700' }
}

export const themeFor = (key) => PALETTE[key] ?? PALETTE.blue
