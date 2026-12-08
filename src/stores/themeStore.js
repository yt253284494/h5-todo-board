import { ref } from 'vue'

const STORAGE_KEY = 'todo-board-theme'
const isDark = ref(readStored() === 'dark')

function readStored() {
  try {
    return localStorage.getItem(STORAGE_KEY) ?? ''
  } catch {
    return ''
  }
}

function apply() {
  document.documentElement.classList.toggle('dark', isDark.value)
}

function initTheme() {
  apply()
}

function toggleTheme() {
  isDark.value = !isDark.value
  apply()
  try {
    localStorage.setItem(STORAGE_KEY, isDark.value ? 'dark' : 'light')
  } catch {
    // 隐私模式下 localStorage 可能不可用，仅影响记忆，不影响当前切换
  }
}

export function useThemeStore() {
  return {
    isDark,
    initTheme,
    toggleTheme
  }
}
