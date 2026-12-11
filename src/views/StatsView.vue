<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import MonthCalendar from '../components/stats/MonthCalendar.vue'
import CompletionLineChart from '../components/stats/CompletionLineChart.vue'
import DayDetailDialog from '../components/stats/DayDetailDialog.vue'
import PriorityBars from '../components/base/PriorityBars.vue'
import { useMonthStats } from '../stores/useMonthStats.ts'
import { t } from '../i18n/index.ts'

const stats = useMonthStats()
const selectedDate = ref('')
const detailOpen = ref(false)

const selectedItems = computed(() => stats.completionsByDate.value.get(selectedDate.value) ?? [])

onMounted(() => stats.load())

function openDate(date: string) {
  selectedDate.value = date
  detailOpen.value = true
}
</script>

<template>
  <section>
    <div class="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h2 class="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">{{ t('stats.title') }}</h2>
        <p class="mt-1 text-sm text-slate-500 dark:text-slate-300">{{ t('stats.clickDate') }}</p>
      </div>
      <div class="flex items-center gap-3 text-sm">
        <span class="rounded-lg bg-white dark:bg-slate-900 px-3 py-1.5 text-slate-500 dark:text-slate-300 shadow-sm ring-1 ring-slate-200 dark:ring-slate-600">{{ t('stats.monthCompleted', { n: stats.totalCompleted.value }) }}</span>
        <span class="rounded-lg bg-white dark:bg-slate-900 px-3 py-1.5 text-slate-500 dark:text-slate-300 shadow-sm ring-1 ring-slate-200 dark:ring-slate-600">{{ t('stats.activeDays', { n: stats.activeDays.value }) }}</span>
        <button type="button" class="rounded-lg bg-slate-900 dark:bg-blue-600 px-3.5 py-1.5 font-medium text-white dark:text-white transition-colors hover:bg-slate-700 dark:hover:bg-blue-500" @click="stats.backToToday()">{{ t('stats.backToMonth') }}</button>
      </div>
    </div>

    <p v-if="stats.error.value" class="mb-5 rounded-xl bg-rose-50 dark:bg-rose-500/20 px-4 py-3 text-sm text-rose-600 dark:text-rose-300">{{ stats.error.value }}</p>

    <div class="space-y-6">
      <div v-if="stats.categoryTotals.value.length" class="rounded-2xl bg-white dark:bg-slate-900 p-5 shadow-sm ring-1 ring-slate-200 dark:ring-slate-600">
        <div class="mb-3 flex items-center justify-between">
          <h3 class="text-sm font-semibold text-slate-800 dark:text-slate-200">{{ t('stats.categoryDist') }}</h3>
          <span class="text-xs text-slate-400 dark:text-slate-400">{{ t('stats.sortByCount') }}</span>
        </div>
        <div class="flex flex-wrap gap-2">
          <span
            v-for="category in stats.categoryTotals.value"
            :key="category.name"
            :class="['inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium ring-1', category.color.badge]"
          >
            <span :class="['h-2 w-2 rounded-full', category.color.dot]"></span>
            {{ category.name }}
            <strong class="ml-1">{{ category.count }}</strong>
          </span>
        </div>
      </div>

      <div v-if="stats.priorityTotals.value.length" class="rounded-2xl bg-white dark:bg-slate-900 p-5 shadow-sm ring-1 ring-slate-200 dark:ring-slate-600">
        <div class="mb-3 flex items-center justify-between">
          <h3 class="text-sm font-semibold text-slate-800 dark:text-slate-200">{{ t('stats.priorityDist') }}</h3>
          <span class="text-xs text-slate-400 dark:text-slate-400">{{ t('stats.sortByCount') }}</span>
        </div>
        <div class="flex flex-wrap gap-2">
          <span
            v-for="item in stats.priorityTotals.value"
            :key="item.key"
            :class="['inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium ring-1', item.color.badge]"
          >
            <PriorityBars :priority="item.key" />
            {{ item.name }}
            <strong class="ml-1">{{ item.count }}</strong>
          </span>
        </div>
      </div>

      <MonthCalendar
        :year="stats.year.value"
        :month="stats.month.value"
        :days="stats.days.value"
        :completions-by-date="stats.completionsByDate.value"
        @select-date="openDate"
        @prev="stats.shift(-1)"
        @next="stats.shift(1)"
      />
      <CompletionLineChart :days="stats.days.value" />
    </div>

    <DayDetailDialog :open="detailOpen" :date="selectedDate" :items="selectedItems" @close="detailOpen = false" />
  </section>
</template>
