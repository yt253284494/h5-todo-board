import { ref } from 'vue'

const STORAGE_KEY = 'todo-board-data-mode'

// local = 纯浏览器 IndexedDB；remote = Express + MySQL
export const dataMode = ref('local')
export const modeReady = ref(false)

function readPreference() {
  try {
    return localStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

function savePreference(value) {
  try {
    localStorage.setItem(STORAGE_KEY, value)
  } catch {
    // 隐私模式或 file:// 下可能禁用存储，忽略即可
  }
}

async function detectRemote() {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 1200)
  try {
    const response = await fetch('/api/health', {
      signal: controller.signal,
      headers: { Accept: 'application/json' }
    })
    if (!response.ok) return 'local'
    const payload = await response.json()
    return payload?.success === true && payload?.data?.status === 'ok' ? 'remote' : 'local'
  } catch {
    return 'local'
  } finally {
    clearTimeout(timer)
  }
}

export async function initMode() {
  const requested = new URLSearchParams(window.location.search).get('mode')
  if (requested === 'local' || requested === 'remote') {
    dataMode.value = requested
    savePreference(requested)
  } else {
    const saved = readPreference()
    dataMode.value = saved === 'local' || saved === 'remote' ? saved : await detectRemote()
  }
  modeReady.value = true
  return dataMode.value
}

export function switchMode(next) {
  if (next !== 'local' && next !== 'remote') return
  dataMode.value = next
  savePreference(next)
}
