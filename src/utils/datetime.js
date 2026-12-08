// 时间文本统一格式：yyyy-MM-dd HH:mm:ss（本地时区）
export const pad = (value) => String(value).padStart(2, '0')

export function nowText(date = new Date()) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ` +
    `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

// 兼容用户输入的 T 分隔符与省略秒的旧格式，输出统一格式；非法值返回 ''
export function normalizeDateTime(value) {
  const text = String(value ?? '').trim().replace('T', ' ')
  const match = text.match(/^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})(?::(\d{2}))?$/)
  if (!match) return ''

  const [, year, month, day, hour, minute, second = '00'] = match
  const date = new Date(Number(year), Number(month) - 1, Number(day), Number(hour), Number(minute), Number(second))
  if (
    date.getFullYear() !== Number(year) ||
    date.getMonth() + 1 !== Number(month) ||
    date.getDate() !== Number(day) ||
    date.getHours() !== Number(hour) ||
    date.getMinutes() !== Number(minute) ||
    date.getSeconds() !== Number(second)
  ) return ''

  return `${year}-${month}-${day} ${hour}:${minute}:${second}`
}

// 拆分为日期与时间，供表单控件使用
export function splitDateTime(value) {
  const text = normalizeDateTime(value) || nowText()
  return { date: text.slice(0, 10), time: text.slice(11) }
}

// 旧数据只到分钟，读取时补秒，保证展示与排序格式一致
export function upgradeStoredTime(value) {
  if (!value) return null
  return normalizeDateTime(value) || value
}
