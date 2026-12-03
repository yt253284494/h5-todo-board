import { computed, ref } from 'vue'
import { getMonthStats } from '../data/repository.js'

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
    loading,
    error,
    load,
    shift,
    backToToday
  }
}
