<script setup>
import { computed, onMounted, ref } from 'vue'
import MonthCalendar from '../components/MonthCalendar.vue'
import CompletionLineChart from '../components/CompletionLineChart.vue'
import DayDetailDialog from '../components/DayDetailDialog.vue'
import { useMonthStats } from '../composables/useMonthStats.js'

const stats = useMonthStats()
const selectedDate = ref('')
const detailOpen = ref(false)

const selectedItems = computed(() => stats.completionsByDate.value.get(selectedDate.value) ?? [])

onMounted(() => stats.load())

function openDate(date) {
  selectedDate.value = date
  detailOpen.value = true
}
</script>

<template>
  <section>
    <div class="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h2 class="text-2xl font-semibold tracking-tight text-slate-900">完成统计</h2>
        <p class="mt-1 text-sm text-slate-500">按月查看每日完成情况，点击日期查看详情</p>
      </div>
      <div class="flex items-center gap-3 text-sm">
        <span class="rounded-lg bg-white px-3 py-1.5 text-slate-500 shadow-sm ring-1 ring-slate-200">本月完成 <strong class="text-slate-900">{{ stats.totalCompleted.value }}</strong> 项</span>
        <span class="rounded-lg bg-white px-3 py-1.5 text-slate-500 shadow-sm ring-1 ring-slate-200">活跃 <strong class="text-slate-900">{{ stats.activeDays.value }}</strong> 天</span>
        <button type="button" class="rounded-lg bg-slate-900 px-3.5 py-1.5 font-medium text-white transition hover:bg-slate-700" @click="stats.backToToday()">回到本月</button>
      </div>
    </div>

    <p v-if="stats.error.value" class="mb-5 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-600">{{ stats.error.value }}</p>

    <div class="space-y-6">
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
