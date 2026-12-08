import { computed, ref } from 'vue'
import { getMonthStats } from '../data/local.js'
import { categoryColor, displayCategory } from '../utils/category.js'
import { PRIORITIES, normalizePriority, priorityColor, priorityLabel } from '../utils/priority.js'

export function useMonthStats() {
  const today = new Date()
  const year = ref(today.getFullYear())
  const month = ref(today.getMonth() + 1)
  const days = ref([])
  const completions = ref([])
  const loading = ref(false)
  const error = ref('')

  const completionsByDate = computed(() => {
    const map = new Map()
    for (const item of completions.value) {
      if (!map.has(item.date)) map.set(item.date, [])
      map.get(item.date).push(item)
    }
    return map
  })

  const totalCompleted = computed(() => completions.value.length)
  const activeDays = computed(() => days.value.filter((day) => day.count > 0).length)

  const categoryTotals = computed(() => {
    const counts = new Map()
    for (const item of completions.value) {
      const name = displayCategory(item.category)
      counts.set(name, (counts.get(name) ?? 0) + 1)
    }
    return [...counts.entries()]
      .map(([name, count]) => ({ name, count, color: categoryColor(name) }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
  })

  const priorityTotals = computed(() => {
    const counts = new Map()
    for (const item of completions.value) {
      const key = normalizePriority(item.priority)
      counts.set(key, (counts.get(key) ?? 0) + 1)
    }
    return PRIORITIES
      .filter((item) => counts.get(item.key))
      .map((item) => ({
        key: item.key,
        name: item.label,
        count: counts.get(item.key),
        color: priorityColor(item.key)
      }))
  })

  async function load() {
    loading.value = true
    error.value = ''
    try {
      const data = await getMonthStats(year.value, month.value)
      days.value = data.days
      completions.value = data.completions
    } catch (caught) {
      error.value = caught.message
    } finally {
      loading.value = false
    }
  }

  function shift(delta) {
    const absolute = year.value * 12 + (month.value - 1) + delta
    year.value = Math.floor(absolute / 12)
    month.value = ((absolute % 12) + 12) % 12 + 1
    return load()
  }

  function backToToday() {
    const now = new Date()
    year.value = now.getFullYear()
    month.value = now.getMonth() + 1
    return load()
  }

  return {
    year,
    month,
    days,
    completions,
    completionsByDate,
    totalCompleted,
    activeDays,
    categoryTotals,
    priorityTotals,
    loading,
    error,
    load,
    shift,
    backToToday
  }
}
