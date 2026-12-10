import { computed, ref } from 'vue'
import { getGanttData } from '../data/local.ts'

export function useGantt() {
  const today = new Date()
  const year = ref(today.getFullYear())
  const month = ref(today.getMonth() + 1)
  const data = ref({
    year: year.value,
    month: month.value,
    daysInMonth: new Date(year.value, month.value, 0).getDate(),
    prefix: '',
    groups: []
  })
  const loading = ref(false)
  const error = ref('')

  const total = computed(() =>
    data.value.groups.reduce((sum, group) => sum + group.todos.length, 0)
  )
  const doneCount = computed(() =>
    data.value.groups.reduce(
      (sum, group) => sum + group.todos.filter((todo) => todo.isDone).length,
      0
    )
  )

  async function load() {
    loading.value = true
    error.value = ''
    try {
      data.value = await getGanttData(year.value, month.value)
    } catch (caught: any) {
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
    data,
    total,
    doneCount,
    loading,
    error,
    load,
    shift,
    backToToday
  }
}
