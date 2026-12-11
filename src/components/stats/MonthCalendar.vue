<script setup lang="ts">
import { computed } from 'vue'
import PriorityBars from '../base/PriorityBars.vue'
import { categoryColor, categoryLabel } from '../../utils/category.ts'
import { priorityColor } from '../../utils/priority.ts'
import type { CalendarDay, CompletionItem } from '../../types/index.ts'
import { t } from '../../i18n/index.ts'
import type { MessageKey } from '../../i18n/index.ts'

const props = withDefaults(defineProps<{
  year: number
  month: number
  days?: CalendarDay[]
  completionsByDate?: Map<string, CompletionItem[]>
}>(), { days: () => [], completionsByDate: () => new Map() })
const emit = defineEmits<{ 'select-date': [date: string]; prev: []; next: [] }>()

const weekdayKeys: MessageKey[] = ['weekday.mon', 'weekday.tue', 'weekday.wed', 'weekday.thu', 'weekday.fri', 'weekday.sat', 'weekday.sun']
const leadingBlanks = computed(() =>
  (new Date(Date.UTC(props.year, props.month - 1, 1)).getUTCDay() + 6) % 7
)

// 一次遍历把每格的类别、优先级配色与完成项准备好，避免模板里重复计算。
const decoratedDays = computed(() =>
  props.days.map((day) => {
    const items = props.completionsByDate.get(day.date) ?? []
    const categories = Object.entries(day.byCategory ?? {})
      .sort((a, b) => b[1] - a[1])
      .map(([name, count]) => ({ name: categoryLabel(name), count, color: categoryColor(name) }))
    const buckets = day.byPriority ?? {}
    const topKey = ['urgent', 'high', 'medium', 'low'].find((key) => buckets[key] > 0)
    return {
      ...day,
      categories,
      top: topKey ? priorityColor(topKey) : null,
      visibleItems: items.slice(0, 2),
      moreCount: Math.max(0, items.length - 2)
    }
  })
)
</script>

<template>
  <div class="rounded-2xl bg-white dark:bg-slate-900 p-3 shadow-sm ring-1 ring-slate-200 dark:ring-slate-600 sm:p-6">
    <div class="mb-5 flex flex-wrap items-center justify-between gap-2">
      <h2 class="text-base font-semibold text-slate-900 dark:text-slate-100">{{ t('calendar.title') }}</h2>
      <div class="flex items-center gap-2">
        <button type="button" class="rounded-lg border border-slate-200 dark:border-slate-600 px-2.5 py-1.5 text-sm text-slate-600 dark:text-slate-300 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800" @click="emit('prev')">&larr;</button>
        <span class="min-w-28 text-center text-sm font-semibold text-slate-800 dark:text-slate-200">{{ t('calendar.month', { year, month }) }}</span>
        <button type="button" class="rounded-lg border border-slate-200 dark:border-slate-600 px-2.5 py-1.5 text-sm text-slate-600 dark:text-slate-300 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800" @click="emit('next')">&rarr;</button>
      </div>
    </div>

    <div class="grid grid-cols-7 gap-1 sm:gap-2">
      <div v-for="key in weekdayKeys" :key="key" class="pb-2 text-center text-xs font-medium text-slate-400 dark:text-slate-400">{{ t(key) }}</div>
      <div v-for="blank in leadingBlanks" :key="`blank-${blank}`" class="min-h-20 rounded-xl bg-slate-50/60 dark:bg-slate-800/60 sm:min-h-32"></div>

      <button
        v-for="day in decoratedDays"
        :key="day.date"
        type="button"
        :class="[
          'flex min-h-20 flex-col rounded-xl border p-1 text-left transition-colors sm:min-h-32 sm:p-2.5',
          day.count > 0 && day.top
            ? day.top.cell
            : 'border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800'
        ]"
        :aria-label="t('calendar.aria', { date: day.date, n: day.count })"
        @click="emit('select-date', day.date)"
      >
        <div class="flex items-center justify-between">
          <span class="text-sm font-medium text-slate-700 dark:text-slate-300">{{ day.day }}</span>
          <span v-if="day.count" :class="['rounded-full px-2 py-0.5 text-xs font-semibold text-white', day.top?.chip ?? 'bg-blue-600']">{{ day.count }}</span>
        </div>
        <div v-if="day.categories.length" class="mt-1.5 flex flex-wrap gap-0.5 sm:gap-1">
          <span
            v-for="category in day.categories"
            :key="category.name"
            :class="['inline-flex items-center gap-1 rounded px-1 py-0.5 text-[10px] font-medium ring-1 sm:px-1.5', category.color.badge]"
          >
            <span :class="['h-1.5 w-1.5 shrink-0 rounded-full', category.color.dot]"></span>
            <span class="hidden truncate sm:inline">{{ category.name }} {{ category.count }}</span>
          </span>
        </div>
        <div class="mt-2 min-w-0 space-y-1 sm:space-y-1.5">
          <p v-for="item in day.visibleItems" :key="item.id" class="flex items-center gap-1 text-[10px] text-slate-600 dark:text-slate-300 sm:gap-1.5 sm:text-xs">
            <PriorityBars :priority="item.priority" />
            <span class="truncate">{{ item.title }}</span>
          </p>
          <p v-if="day.moreCount" class="text-[10px] text-slate-400 dark:text-slate-400 sm:text-xs">{{ t('calendar.more', { n: day.moreCount }) }}</p>
        </div>
      </button>
    </div>
  </div>
</template>
