import type { Category, ColorKey } from '../types/index.ts'
import { t } from '../i18n/index.ts'
import type { MessageKey } from '../i18n/index.ts'

// PALETTE 的键即合法标签色；避免 string 索引丢失类型
type PaletteKey = keyof typeof PALETTE

// 类别颜色只存 key，映射为字面量 Tailwind 类，避免任何内联样式
// 预设类别用冷色系；靠「圆点」形状与优先级信号格、项目方块字母区分维度，不依赖色系分区
export const PRESET_CATEGORIES: Array<{ name: string; color: ColorKey }> = [
  { name: '运维', color: 'indigo' },
  { name: '开发', color: 'blue' },
  { name: '文档', color: 'cyan' },
  { name: '调研', color: 'emerald' },
  { name: '优化', color: 'violet' }
]

export const UNCATEGORIZED = '未分类'

// 自定义标签可选色板：色相分散（红/橙/黄/绿/青/蓝/紫/品红），相邻颜色一眼可分
export const CUSTOM_COLOR_KEYS: ColorKey[] = ['rose', 'orange', 'amber', 'emerald', 'cyan', 'blue', 'violet', 'fuchsia']

// 用户为自定义标签选的颜色，由 store 加载标签时注册；未注册时按名称 hash 取稳定色
const CUSTOM_COLOR_SET = new Set(CUSTOM_COLOR_KEYS)
const customColors = new Map<string, ColorKey>()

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

// 校验用：全部合法类别色（含预设色与历史色）
export const CATEGORY_COLOR_KEYS: ColorKey[] = Object.keys(PALETTE) as ColorKey[]
// 供颜色选择器直接渲染，避免把颜色 key 当标签名传给 categoryColor
export const CUSTOM_COLOR_PALETTE = CUSTOM_COLOR_KEYS.map((key) => ({ key, dot: PALETTE[key as PaletteKey].dot }))

function isPaletteKey(key: string): key is PaletteKey {
  return Object.hasOwn(PALETTE, key)
}

const PRESET_COLOR = new Map<string, ColorKey>(PRESET_CATEGORIES.map((item) => [item.name, item.color]))

function hash(text: string): number {
  let result = 0
  for (const char of text) result = (result * 31 + (char.codePointAt(0) ?? 0)) >>> 0
  return result
}

export function normalizeCategory(value: unknown): string {
  return String(value ?? '').trim().slice(0, 30)
}

export function displayCategory(value: unknown): string {
  return normalizeCategory(value) || UNCATEGORIZED
}

// 展示翻译：预设标签名与「未分类」按当前语言显示，自定义标签（用户数据）原样返回。
// 存储值始终是中文常量，不随语言变化，保证唯一索引与备份兼容。
const PRESET_LABEL_KEYS: Record<string, MessageKey> = {
  运维: 'category.ops',
  开发: 'category.dev',
  文档: 'category.doc',
  调研: 'category.research',
  优化: 'category.opt'
}

export function categoryLabel(value: unknown): string {
  const name = displayCategory(value)
  if (name === UNCATEGORIZED) return t('category.uncategorized')
  return PRESET_LABEL_KEYS[name] ? t(PRESET_LABEL_KEYS[name]) : name
}

// 未指定颜色时，按名称 hash 取稳定冷色
export function defaultCategoryColor(name: unknown): ColorKey {
  return CUSTOM_COLOR_KEYS[hash(String(name ?? '')) % CUSTOM_COLOR_KEYS.length]
}

// store 加载/变更自定义标签时同步注册表，让所有 categoryColor 调用立即生效
export function setCustomCategoryColors(categories: Category[] | null | undefined): void {
  customColors.clear()
  for (const item of categories ?? []) {
    if (!item?.name || !isPaletteKey(item.color)) continue
    customColors.set(item.name, item.color)
  }
}

export function categoryColor(value: unknown) {
  const name = normalizeCategory(value)
  if (!name || name === UNCATEGORIZED) return PALETTE.slate
  const color = customColors.get(name) ?? PRESET_COLOR.get(name) ?? defaultCategoryColor(name)
  return isPaletteKey(color) ? PALETTE[color] : PALETTE.slate
}
