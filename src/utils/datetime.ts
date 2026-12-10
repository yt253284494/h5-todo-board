// 时间文本统一格式：yyyy-MM-dd HH:mm:ss（本地时区）
export const pad = (value: number | string): string => String(value).padStart(2, '0')

export function nowText(date: Date = new Date()): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ` +
    `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

// 严格校验 yyyy-MM-dd HH:mm:ss，非法值返回 ''
export function normalizeDateTime(value: unknown): string {
  const text = String(value ?? '').trim()
  const match = text.match(/^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2}):(\d{2})$/)
  if (!match) return ''

  const [, year, month, day, hour, minute, second] = match
  const date = new Date(Number(year), Number(month) - 1, Number(day), Number(hour), Number(minute), Number(second))
  if (
    date.getFullYear() !== Number(year) ||
    date.getMonth() + 1 !== Number(month) ||
    date.getDate() !== Number(day) ||
    date.getHours() !== Number(hour) ||
    date.getMinutes() !== Number(minute) ||
    date.getSeconds() !== Number(second)
  ) return ''

  return text
}

// 拆分为日期与时间，供表单控件使用
export function splitDateTime(value: unknown): { date: string; time: string } {
  const text = normalizeDateTime(value) || nowText()
  return { date: text.slice(0, 10), time: text.slice(11) }
}
