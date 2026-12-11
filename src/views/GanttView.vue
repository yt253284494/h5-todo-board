<script setup lang="ts">
import { computed, onMounted, watch } from 'vue'
import { useGantt } from '../stores/useGantt.ts'
import { useTodoStore } from '../stores/todoStore.ts'
import { PRIORITIES, priorityLabel } from '../utils/priority.ts'
import { pad } from '../utils/datetime.ts'
import type { GanttTodo } from '../types/index.ts'
import { t } from '../i18n/index.ts'
import type { MessageKey } from '../i18n/index.ts'

interface BarGeometry {
  x: number
  width: number
  startDay: number
  endDay: number
}
interface GroupRow {
  type: 'group'
  key: string
  name: string
  y: number
}
interface TodoRow {
  type: 'todo'
  key: string
  todo: GanttTodo
  y: number
  geo: BarGeometry | null
  tip: string
  label: string
}
type GanttRow = GroupRow | TodoRow

const gantt = useGantt()
const store = useTodoStore()

watch(() => store.state.revision, () => gantt.load())

// SVG 布局：左侧标签区 + 右侧图表区，按天等分
const LABEL_W = 250
const CHART_X = LABEL_W + 16
const CHART_W = 880
const HEADER_H = 44
const GROUP_H = 34
const ROW_H = 36

// SVG 填充色必须使用 fill-* 字面量类，避免内联样式
const FILL = {
  urgent: 'fill-rose-500',
  high: 'fill-orange-500',
  medium: 'fill-blue-500',
  low: 'fill-slate-400'
}
const LEGEND: Array<{ key: string; label: MessageKey; dot: string }> = [
  { key: 'urgent', label: 'priority.urgent', dot: 'bg-rose-500' },
  { key: 'high', label: 'priority.high', dot: 'bg-orange-500' },
  { key: 'medium', label: 'priority.medium', dot: 'bg-blue-500' },
  { key: 'low', label: 'priority.low', dot: 'bg-slate-400' }
]

const dayWidth = computed(() => CHART_W / gantt.data.value.daysInMonth)

const rows = computed<{ items: GanttRow[]; height: number }>(() => {
  const items: GanttRow[] = []
  let y = HEADER_H
  for (const group of gantt.data.value.groups) {
    items.push({ type: 'group', key: `group-${group.id}`, name: group.name, y })
    y += GROUP_H
    for (const todo of group.todos) {
      items.push({
        type: 'todo',
        key: `todo-${todo.id}`,
        todo,
        y,
        geo: geometry(todo),
        tip: tooltip(todo),
        label: rowLabel(todo)
      })
      y += ROW_H
    }
  }
  return { items, height: y + 12 }
})

const ticks = computed<number[]>(() => {
  const days = gantt.data.value.daysInMonth
  const result: number[] = []
  for (let day = 1; day <= days; day += 5) result.push(day)
  if (result[result.length - 1] !== days) result.push(days)
  return result
})

const todayDay = computed(() => {
  const now = new Date()
  if (now.getFullYear() !== gantt.year.value || now.getMonth() + 1 !== gantt.month.value) return null
  return now.getDate()
})

const todayX = computed(() =>
  todayDay.value === null ? 0 : CHART_X + (todayDay.value - 1) * dayWidth.value
)

function geometry(todo: GanttTodo): BarGeometry | null {
  const days = gantt.data.value.daysInMonth
  const prefix = gantt.data.value.prefix
  const monthEnd = `${prefix}${pad(days)}`
  const start = todo.plannedStart?.slice(0, 10) || ''
  const end = (todo.isDone ? todo.completedAt : todo.plannedEnd)?.slice(0, 10) || ''

  let startDay: number | null = null
  let endDay: number | null = null
  if (start.startsWith(prefix)) startDay = Number(start.slice(8, 10))
  else if (start && start < prefix) startDay = 1
  if (end.startsWith(prefix)) endDay = Number(end.slice(8, 10))
  else if (end && end > monthEnd) endDay = days

  if (startDay === null && endDay === null) return null
  if (startDay === null) startDay = endDay!
  if (endDay === null) endDay = startDay!
  startDay = Math.max(1, Math.min(days, startDay))
  endDay = Math.max(startDay, Math.min(days, endDay))

  const width = dayWidth.value
  return {
    x: CHART_X + (startDay - 1) * width,
    width: Math.max(width, (endDay - startDay + 1) * width),
    startDay,
    endDay
  }
}

function tooltip(todo: GanttTodo) {
  const end = todo.isDone ? todo.completedAt : todo.plannedEnd
  return `${todo.title}${todo.isDone ? ` ${t('gantt.completed')}` : ''} · ${priorityLabel(todo.priority)} · ${todo.plannedStart || '—'} → ${end || '—'}`
}

function rowLabel(todo: GanttTodo) {
  const title = todo.title.length > 16 ? todo.title.slice(0, 16) + '…' : todo.title
  return todo.isDone ? `${title} ${t('gantt.completed')}` : title
}

onMounted(() => gantt.load())
</script>

<template>
  <section>
    <div class="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h2 class="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">{{ t('gantt.title') }}</h2>
      </div>
      <div class="flex flex-wrap items-center gap-3 text-sm">
        <span class="rounded-lg bg-white dark:bg-slate-900 px-3 py-1.5 text-slate-500 dark:text-slate-300 shadow-sm ring-1 ring-slate-200 dark:ring-slate-600">
          {{ t('gantt.monthInfo', { total: gantt.total.value, done: gantt.doneCount.value }) }}
        </span>
        <div class="flex items-center gap-1 rounded-lg bg-white dark:bg-slate-900 p-1 shadow-sm ring-1 ring-slate-200 dark:ring-slate-600">
          <button type="button" class="rounded-md px-2.5 py-1 text-slate-500 dark:text-slate-300 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800" :title="t('gantt.prevMonth')" @click="gantt.shift(-1)">&larr;</button>
          <span class="min-w-24 text-center text-xs font-medium text-slate-700 dark:text-slate-200">{{ t('gantt.month', { year: gantt.year.value, month: gantt.month.value }) }}</span>
          <button type="button" class="rounded-md px-2.5 py-1 text-slate-500 dark:text-slate-300 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800" :title="t('gantt.nextMonth')" @click="gantt.shift(1)">&rarr;</button>
        </div>
        <button type="button" class="rounded-lg bg-slate-900 dark:bg-blue-600 px-3.5 py-1.5 font-medium text-white dark:text-white transition-colors hover:bg-slate-700 dark:hover:bg-blue-500" @click="gantt.backToToday()">{{ t('gantt.backToMonth') }}</button>
      </div>
    </div>

    <p v-if="gantt.error.value" class="mb-5 rounded-xl bg-rose-50 dark:bg-rose-500/20 px-4 py-3 text-sm text-rose-600 dark:text-rose-300">{{ gantt.error.value }}</p>

    <p v-if="gantt.loading.value" class="py-16 text-center text-sm text-slate-400 dark:text-slate-400">{{ t('common.loading') }}</p>
    <p v-else-if="!gantt.total.value" class="py-16 text-center text-sm text-slate-400 dark:text-slate-400">
      {{ t('gantt.empty') }}
      <span class="mt-2 block text-xs">{{ t('gantt.emptyHint') }}</span>
    </p>

    <div v-else class="overflow-x-auto rounded-2xl bg-white dark:bg-slate-900 p-4 shadow-sm ring-1 ring-slate-200 dark:ring-slate-600">
      <p class="mb-2 text-center text-xs text-slate-400 dark:text-slate-400 sm:hidden">{{ t('gantt.swipe') }}</p>
      <svg
        :viewBox="`0 0 ${CHART_X + CHART_W + 16} ${rows.height}`"
        class="w-full min-w-225"
        role="img"
        :aria-label="t('gantt.aria')"
      >
        <!-- 1. 分组底色（最底层） -->
        <template v-for="row in rows.items" :key="`bg-${row.key}`">
          <rect
            v-if="row.type === 'group'"
            x="0"
            :y="row.y"
            :width="CHART_X + CHART_W"
            :height="GROUP_H - 4"
            rx="6"
            class="fill-slate-50 dark:fill-slate-700/70"
          />
        </template>

        <!-- 2. 日期网格与刻度 -->
        <g v-for="day in ticks" :key="`tick-${day}`">
          <line
            :x1="CHART_X + (day - 1) * dayWidth"
            :x2="CHART_X + (day - 1) * dayWidth"
            :y1="HEADER_H - 6"
            :y2="rows.height"
            class="stroke-slate-100 dark:stroke-slate-700"
            stroke-width="1"
          />
          <text
            :x="CHART_X + (day - 1) * dayWidth + 3"
            :y="26"
            class="fill-slate-400 dark:fill-slate-400 text-[11px]"
          >{{ t('gantt.day', { n: day }) }}</text>
        </g>

        <!-- 3. 今天线：盖在底色与网格之上，但位于任务条之下 -->
        <g v-if="todayDay" pointer-events="none">
          <line
            :x1="todayX"
            :x2="todayX"
            :y1="30"
            :y2="rows.height"
            class="stroke-blue-500 dark:stroke-blue-400"
            stroke-width="2"
            stroke-dasharray="4 3"
            opacity="0.85"
          />
          <text
            :x="todayX + 4"
            :y="14"
            class="fill-blue-600 dark:fill-blue-400 text-[10px] font-semibold"
          >{{ t('gantt.today') }}</text>
        </g>

        <!-- 4. 标题与任务条（最上层） -->
        <template v-for="row in rows.items" :key="row.key">
          <g v-if="row.type === 'group'">
            <text
              x="12"
              :y="row.y + 20"
              class="fill-slate-700 dark:fill-slate-200 text-xs font-semibold"
            >{{ row.name }}</text>
          </g>
          <g v-else>
            <text
              x="20"
              :y="row.y + 22"
              class="fill-slate-600 dark:fill-slate-300 text-[11px]"
            >{{ row.label }}</text>
            <g v-if="row.geo">
              <rect
                :x="row.geo.x"
                :y="row.y + 6"
                :width="row.geo.width"
                :height="ROW_H - 14"
                rx="5"
                :class="FILL[row.todo.priority]"
                opacity="0.9"
              >
                <title>{{ row.tip }}</title>
              </rect>
            </g>
          </g>
        </template>
      </svg>

      <div class="mt-4 flex flex-wrap items-center gap-4 border-t border-slate-100 dark:border-slate-700 pt-3">
        <span class="text-xs font-medium text-slate-600 dark:text-slate-300">{{ t('gantt.priority') }}</span>
        <span v-for="item in LEGEND" :key="item.key" class="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-300">
          <span :class="['h-2.5 w-2.5 rounded-sm', item.dot]"></span>
          {{ t(item.label) }}
        </span>
        <span class="ml-auto text-xs text-slate-400 dark:text-slate-400">{{ t('gantt.legend') }}</span>
      </div>
    </div>
  </section>
</template>
