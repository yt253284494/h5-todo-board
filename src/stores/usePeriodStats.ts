import { computed, ref } from 'vue'
import type { PeriodDim, Todo } from '../types/index.ts'
import * as data from '../data/local.ts'
import {
  periodRange,
  periodLabel,
  shiftPeriod,
  todayAnchor,
  isCurrentPeriod,
  dateInPeriod,
  todoPeriodDate
} from '../utils/period.ts'

// 模块级单例：总览与项目详情共享同一周期维度与锚点日期
const dimension = ref<PeriodDim>('week')
const anchor = ref(todayAnchor())
const todos = ref<Todo[]>([])
const loading = ref(false)
const error = ref('')

export function usePeriodStats() {
  const range = computed(() => periodRange(dimension.value, anchor.value))
  const label = computed(() => periodLabel(dimension.value, anchor.value))
  const isCurrent = computed(() => isCurrentPeriod(dimension.value, anchor.value))

  // 同一时间轴：已完成按完成时间、未完成按预计完成时间归入周期
  const periodTodos = computed(() =>
    todos.value.filter((todo) => dateInPeriod(todoPeriodDate(todo), range.value))
  )
  const completedCount = computed(() => periodTodos.value.filter((todo) => todo.isDone).length)
  const remainingCount = computed(() => periodTodos.value.filter((todo) => !todo.isDone).length)
  // 按项目聚合周期内统计，供项目卡片展示（与总览口径一致）
  const projectStats = computed(() => {
    const map = new Map()
    for (const todo of periodTodos.value) {
      const entry = map.get(todo.projectId) ?? { done: 0, remaining: 0 }
      if (todo.isDone) entry.done += 1
      else entry.remaining += 1
      map.set(todo.projectId, entry)
    }
    return map
  })

  function setDimension(next: PeriodDim) {
    dimension.value = next
  }

  function shift(delta: number) {
    anchor.value = shiftPeriod(dimension.value, anchor.value, delta)
  }

  function backToToday() {
    anchor.value = todayAnchor()
  }

  async function load() {
    if (loading.value) return
    loading.value = true
    error.value = ''
    try {
      todos.value = await data.listAllTodos()
    } catch (caught: any) {
      error.value = caught.message
    } finally {
      loading.value = false
    }
  }

  return {
    dimension,
    label,
    isCurrent,
    periodTodos,
    completedCount,
    remainingCount,
    projectStats,
    loading,
    error,
    setDimension,
    shift,
    backToToday,
    load
  }
}
