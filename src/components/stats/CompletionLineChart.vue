<script setup lang="ts">
import { computed } from 'vue'
import type { DayCount } from '../../types/index.ts'
import { t } from '../../i18n/index.ts'

const props = withDefaults(defineProps<{ days?: DayCount[] }>(), { days: () => [] })

const WIDTH = 700
const HEIGHT = 220
const PAD_LEFT = 36
const PAD_RIGHT = 12
const PAD_TOP = 16
const PAD_BOTTOM = 30
const baseY = HEIGHT - PAD_BOTTOM

const maxCount = computed(() => Math.max(1, ...props.days.map((day) => day.count)))
const stepX = computed(() =>
  props.days.length > 1 ? (WIDTH - PAD_LEFT - PAD_RIGHT) / (props.days.length - 1) : 0
)
const yTicks = computed(() => [...new Set([0, Math.ceil(maxCount.value / 2), maxCount.value])])
const xLabels = computed(() =>
  props.days
    .map((day, index) => ({ day, index }))
    .filter((item) => item.index % 5 === 0)
)

function xAt(index: number) {
  return PAD_LEFT + index * stepX.value
}

function yAt(count: number) {
  return PAD_TOP + (baseY - PAD_TOP) * (1 - count / maxCount.value)
}

const points = computed(() =>
  props.days.map((day, index) => `${xAt(index)},${yAt(day.count)}`).join(' ')
)

const areaPath = computed(() => {
  if (!props.days.length) return ''
  const line = props.days.map((day, index) => `${xAt(index)} ${yAt(day.count)}`).join(' L ')
  return `M ${xAt(0)} ${baseY} L ${line} L ${xAt(props.days.length - 1)} ${baseY} Z`
})
</script>

<template>
  <div class="rounded-2xl bg-white dark:bg-slate-900 p-6 shadow-sm ring-1 ring-slate-200 dark:ring-slate-600">
    <div class="mb-4 flex items-center justify-between gap-4">
      <div>
        <h2 class="text-base font-semibold text-slate-900 dark:text-slate-100">{{ t('chart.dailyCount') }}</h2>
      </div>
      <span class="rounded-lg bg-blue-50 dark:bg-blue-500/20 px-3 py-1 text-xs font-medium text-blue-700 dark:text-blue-200">{{ t('chart.peak', { n: maxCount }) }}</span>
    </div>

    <p class="mb-2 text-center text-xs text-slate-400 dark:text-slate-400 sm:hidden">{{ t('chart.swipe') }}</p>
    <div class="w-full overflow-x-auto">
      <svg :viewBox="`0 0 ${WIDTH} ${HEIGHT}`" class="h-56 w-full min-w-150" role="img" :aria-label="t('chart.aria')">
        <line
          v-for="tick in yTicks"
          :key="`grid-${tick}`"
          :x1="PAD_LEFT"
          :x2="WIDTH - PAD_RIGHT"
          :y1="yAt(tick)"
          :y2="yAt(tick)"
          class="stroke-slate-100 dark:stroke-slate-700 stroke-1"
        />
        <text v-for="tick in yTicks" :key="`ylabel-${tick}`" x="8" :y="yAt(tick) + 3" class="fill-slate-400 dark:fill-slate-400 text-[10px]">{{ tick }}</text>

        <path v-if="days.length" :d="areaPath" class="fill-blue-100 dark:fill-blue-500/20 opacity-60" />
        <polyline v-if="days.length" :points="points" class="fill-none stroke-blue-600 dark:stroke-blue-400 stroke-2" />

        <circle
          v-for="(day, index) in days"
          :key="day.date"
          :cx="xAt(index)"
          :cy="yAt(day.count)"
          r="3.5"
          class="fill-white dark:fill-slate-900 stroke-blue-600 dark:stroke-blue-400 stroke-2"
        >
          <title>{{ t('chart.point', { date: day.date, n: day.count }) }}</title>
        </circle>

        <text
          v-for="item in xLabels"
          :key="`xlabel-${item.day.date}`"
          :x="xAt(item.index)"
          y="212"
          text-anchor="middle"
          class="fill-slate-400 dark:fill-slate-400 text-[10px]"
        >{{ item.day.date.slice(5) }}</text>
      </svg>
    </div>
  </div>
</template>
