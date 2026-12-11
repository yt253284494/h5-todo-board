import type { ColorKey } from '../types/index.ts'
import { t } from '../i18n/index.ts'
import type { MessageKey } from '../i18n/index.ts'

const COLOR_LABEL_KEYS: Record<string, MessageKey> = {
  blue: 'color.blue', violet: 'color.violet', emerald: 'color.emerald', amber: 'color.amber',
  rose: 'color.rose', cyan: 'color.cyan', indigo: 'color.indigo', red: 'color.red',
  orange: 'color.orange', pink: 'color.pink', fuchsia: 'color.fuchsia', lime: 'color.lime',
  teal: 'color.teal', sky: 'color.sky', slate: 'color.slate'
}

export function colorLabel(key: string): string {
  return t(COLOR_LABEL_KEYS[key] ?? 'color.slate')
}

// 颜色只存 key，前端映射为字面量 Tailwind 类，避免任何内联样式
// 项目色按色相环分散（红/橙/琥珀/绿/青/蓝/紫），相邻色相差距大、彼此易区分
// 维度区分靠形状：项目方块字母、类别圆点、优先级信号格，不依赖色系分区
export const COLOR_KEYS: ColorKey[] = ['rose', 'orange', 'amber', 'emerald', 'cyan', 'blue', 'violet']

const PALETTE = {
  blue: { label: '蓝', dot: 'bg-blue-500', soft: 'bg-blue-50 dark:bg-blue-500/20 text-blue-700 dark:text-blue-200' },
  violet: { label: '紫', dot: 'bg-violet-500', soft: 'bg-violet-50 dark:bg-violet-500/20 text-violet-700 dark:text-violet-200' },
  emerald: { label: '绿', dot: 'bg-emerald-500', soft: 'bg-emerald-50 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-200' },
  amber: { label: '琥珀', dot: 'bg-amber-500', soft: 'bg-amber-50 dark:bg-amber-500/20 text-amber-700 dark:text-amber-200' },
  rose: { label: '玫红', dot: 'bg-rose-500', soft: 'bg-rose-50 dark:bg-rose-500/20 text-rose-700 dark:text-rose-200' },
  cyan: { label: '青', dot: 'bg-cyan-500', soft: 'bg-cyan-50 dark:bg-cyan-500/20 text-cyan-700 dark:text-cyan-200' },
  indigo: { label: '靛蓝', dot: 'bg-indigo-500', soft: 'bg-indigo-50 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-200' },
  red: { label: '红', dot: 'bg-red-500', soft: 'bg-red-50 dark:bg-red-500/20 text-red-700 dark:text-red-200' },
  orange: { label: '橙', dot: 'bg-orange-500', soft: 'bg-orange-50 dark:bg-orange-500/20 text-orange-700 dark:text-orange-200' },
  pink: { label: '粉', dot: 'bg-pink-500', soft: 'bg-pink-50 dark:bg-pink-500/20 text-pink-700 dark:text-pink-200' },
  fuchsia: { label: '品红', dot: 'bg-fuchsia-500', soft: 'bg-fuchsia-50 dark:bg-fuchsia-500/20 text-fuchsia-700 dark:text-fuchsia-200' },
  lime: { label: '青柠', dot: 'bg-lime-500', soft: 'bg-lime-50 dark:bg-lime-500/20 text-lime-700 dark:text-lime-200' },
  teal: { label: '蓝绿', dot: 'bg-teal-500', soft: 'bg-teal-50 dark:bg-teal-500/20 text-teal-700 dark:text-teal-200' },
  sky: { label: '天蓝', dot: 'bg-sky-500', soft: 'bg-sky-50 dark:bg-sky-500/20 text-sky-700 dark:text-sky-200' }
}

// 导入校验用：含全部历史颜色，避免旧备份被拒绝
export const ALL_COLOR_KEYS: ColorKey[] = Object.keys(PALETTE) as ColorKey[]

type PaletteKey = keyof typeof PALETTE

export const themeFor = (key: string) =>
  PALETTE[key as PaletteKey] ?? PALETTE.rose

// 项目方块字母：中文取首字，英文/数字取首字母，空名兜底为「项」
export function projectInitial(name: unknown): string {
  const text = String(name ?? '').trim()
  if (!text) return '?'
  return text.charAt(0).toUpperCase()
}
