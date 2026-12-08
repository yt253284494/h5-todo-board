<script setup>
import { computed } from 'vue'
import { categoryColor } from '../../utils/category.js'
import { priorityColor } from '../../utils/priority.js'

const props = defineProps({
  year: { type: Number, required: true },
  month: { type: Number, required: true },
  days: { type: Array, default: () => [] },
  completionsByDate: { type: Map, default: () => new Map() }
})
const emit = defineEmits(['select-date', 'prev', 'next'])

const weekdays = ['一', '二', '三', '四', '五', '六', '日']
const leadingBlanks = computed(() =>
  (new Date(Date.UTC(props.year, props.month - 1, 1)).getUTCDay() + 6) % 7
)

// 一次遍历把每格的类别、优先级配色与完成项准备好，避免模板里重复计算。
const decoratedDays = computed(() =>
  props.days.map((day) => {
    const items = props.completionsByDate.get(day.date) ?? []
    const categories = Object.entries(day.byCategory ?? {})
      .sort((a, b) => b[1] - a[1])
      .map(([name, count]) => ({ name, count, color: categoryColor(name) }))
    const buckets = day.byPriority ?? {}
    const topKey = ['urgent', 'high', 'medium', 'low'].find((key) => buckets[key] > 0)
    return {
      ...day,
      categories,
      top: topKey ? priorityColor(topKey) : null,
      visibleItems: items.slice(0, 2).map((item) => ({ ...item, dot: priorityColor(item.priority).dot })),
      moreCount: Math.max(0, items.length - 2)
    }
  })
)
</script>

<template>
  <div class="rounded-2xl bg-white dark:bg-slate-900 p-6 shadow-sm ring-1 ring-slate-200 dark:ring-slate-700">
    <div class="mb-5 flex items-center justify-between">
      <h2 class="text-base font-semibold text-slate-900 dark:text-slate-100">完成日历</h2>
      <div class="flex items-center gap-2">
        <button type="button" class="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-sm text-slate-600 dark:text-slate-400 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800" @click="emit('prev')">&larr;</button>
        <span class="min-w-28 text-center text-sm font-semibold text-slate-800 dark:text-slate-200">{{ year }} 年 {{ month }} 月</span>
        <button type="button" class="rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-sm text-slate-600 dark:text-slate-400 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800" @click="emit('next')">&rarr;</button>
      </div>
    </div>

    <div class="grid grid-cols-7 gap-2">
      <div v-for="day in weekdays" :key="day" class="pb-2 text-center text-xs font-medium text-slate-400 dark:text-slate-500">{{ day }}</div>
      <div v-for="blank in leadingBlanks" :key="`blank-${blank}`" class="min-h-32 rounded-xl bg-slate-50/60 dark:bg-slate-800/60"></div>

      <button
        v-for="day in decoratedDays"
        :key="day.date"
        type="button"
        :class="[
          'flex min-h-32 flex-col rounded-xl border p-2.5 text-left transition-colors',
          day.count > 0 && day.top
            ? day.top.cell
            : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800'
        ]"
        :aria-label="`${day.date}，完成 ${day.count} 项`"
        @click="emit('select-date', day.date)"
      >
        <div class="flex items-center justify-between">
          <span class="text-sm font-medium text-slate-700 dark:text-slate-300">{{ day.day }}</span>
          <span v-if="day.count" :class="['rounded-full px-2 py-0.5 text-xs font-semibold text-white', day.top?.chip ?? 'bg-blue-600']">{{ day.count }}</span>
        </div>
        <div v-if="day.categories.length" class="mt-1.5 flex flex-wrap gap-1">
          <span
            v-for="category in day.categories"
            :key="category.name"
            :class="['inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium ring-1', category.color.badge]"
          >
            <span :class="['h-1.5 w-1.5 rounded-full', category.color.dot]"></span>{{ category.name }} {{ category.count }}
          </span>
        </div>
        <div class="mt-2 min-w-0 space-y-1">
          <p v-for="item in day.visibleItems" :key="item.id" class="flex items-center gap-1.5 truncate text-xs text-slate-600 dark:text-slate-400">
            <span :class="['h-1.5 w-1.5 shrink-0 rounded-full', item.dot]"></span>
            <span class="truncate">{{ item.title }}</span>
          </p>
          <p v-if="day.moreCount" class="text-xs text-slate-400 dark:text-slate-500">还有 {{ day.moreCount }} 项</p>
        </div>
      </button>
    </div>
  </div>
</template>
