import { ref } from 'vue'
import { zhCN } from './locales/zh-CN.ts'
import { en } from './locales/en.ts'

export type { MessageKey } from './locales/zh-CN.ts'
import type { MessageKey } from './locales/zh-CN.ts'

export type Locale = 'zh-CN' | 'en'

const STORAGE_KEY = 'todo-board-locale'

const dictionaries: Record<Locale, Record<MessageKey, string>> = {
  'zh-CN': zhCN,
  en
}

function readLocale(): Locale {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'en' ? 'en' : 'zh-CN'
  } catch {
    return 'zh-CN'
  }
}

// 模块级单例：与周期维度一致，全局共享同一语言状态
export const locale = ref<Locale>(readLocale())

export function setLocale(next: Locale): void {
  locale.value = next
  try {
    localStorage.setItem(STORAGE_KEY, next)
  } catch {
    // 隐私模式下 localStorage 可能不可用，仅影响记忆，不影响当前切换
  }
}

export function toggleLocale(): void {
  setLocale(locale.value === 'zh-CN' ? 'en' : 'zh-CN')
}

// 同步 <html lang>，便于浏览器翻译与无障碍工具识别
export function initI18n(): void {
  document.documentElement.lang = locale.value
  setLocale(locale.value)
}

// t 内部读取 locale.value，在模板/computed 中调用会自动收集响应式依赖，
// 切换语言后使用处即时更新。params 用 {name} 占位符插值。
export function t(key: MessageKey, params?: Record<string, string | number>): string {
  const template = dictionaries[locale.value][key] ?? key
  if (!params) return template
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    Object.hasOwn(params, name) ? String(params[name]) : match
  )
}
