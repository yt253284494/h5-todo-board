import { computed, ref } from 'vue'
import { getMonthStats } from '../data/local.ts'
import { categoryColor, displayCategory, categoryLabel } from '../utils/category.ts'
import { PRIORITIES, normalizePriority, priorityColor, priorityLabel } from '../utils/priority.ts'
import type { CalendarDay, CompletionItem, Priority } from '../types/index.ts'

export function useMonthStats() {
  const today = new Date()
  const year = ref(today.getFullYear())
  const month = ref(today.getMonth() + 1)
  const days = ref<CalendarDay[]>([])
  const completions = ref<CompletionItem[]>([])
  const loading = ref(false)
  const error = ref('')

  // 一次遍历同时汇总按日期分组、类别分布、优先级分布与活跃天数。
  const summary = computed(() => {
    const byDate = new Map<string, CompletionItem[]>()
    const categoryCounts = new Map<string, number>()
    const priorityCounts = new Map<Priority, number>()
    for (const item of completions.value) {
      const bucket = byDate.get(item.date)
      if (bucket) bucket.push(item)
      else byDate.set(item.date, [item])
      const name = displayCategory(item.category)
      categoryCounts.set(name, (categoryCounts.get(name) ?? 0) + 1)
      const key = normalizePriority(item.priority)
      priorityCounts.set(key, (priorityCounts.get(key) ?? 0) + 1)
    }
    return {
      byDate,
      total: completions.value.length,
      activeDays: days.value.filter((day) => day.count > 0).length,
      categoryTotals: [...categoryCounts.entries()]
        .map(([name, count]) => ({ name: categoryLabel(name), count, color: categoryColor(name) }))
        .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)),
      priorityTotals: PRIORITIES
        .filter((item) => priorityCounts.get(item.key))
        .map((item) => ({
          key: item.key,
          name: priorityLabel(item.key),
          count: priorityCounts.get(item.key) ?? 0,
          color: priorityColor(item.key)
        }))
    }
  })

  const completionsByDate = computed(() => summary.value.byDate)
  const totalCompleted = computed(() => summary.value.total)
  const activeDays = computed(() => summary.value.activeDays)
  const categoryTotals = computed(() => summary.value.categoryTotals)
  const priorityTotals = computed(() => summary.value.priorityTotals)

  async function load() {
    loading.value = true
    error.value = ''
    try {
      const data = await getMonthStats(year.value, month.value)
      days.value = data.days
      completions.value = data.completions
    } catch (caught: unknown) {
      error.value = caught instanceof Error ? caught.message : String(caught)
    } finally {
      loading.value = false
    }
  }

  function shift(delta: number) {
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
