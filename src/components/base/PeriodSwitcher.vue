<script setup>
import { PERIOD_DIMS } from '../../utils/period.js'

const props = defineProps({
  dimension: { type: String, default: 'week' },
  label: { type: String, default: '' },
  isCurrent: { type: Boolean, default: true },
  compact: { type: Boolean, default: false },
  dimensionOnly: { type: Boolean, default: false }
})
const emit = defineEmits(['update:dimension', 'prev', 'next', 'today'])
</script>

<template>
  <div class="flex flex-wrap items-center gap-2" :class="compact ? 'text-xs' : 'text-sm'">
    <div v-if="!dimensionOnly" class="inline-flex w-20 shrink-0">
      <button
        v-if="!isCurrent"
        type="button"
        class="rounded-lg bg-slate-900 dark:bg-blue-600 px-2.5 py-1 font-medium text-white transition-colors hover:bg-slate-700 dark:hover:bg-blue-500"
        @click="emit('today')"
      >回到当前</button>
    </div>
    <div class="inline-flex overflow-hidden rounded-lg bg-slate-100 dark:bg-slate-800 p-0.5">
      <button
        v-for="item in PERIOD_DIMS"
        :key="item.key"
        type="button"
        :class="[
          'rounded-md px-2.5 py-1 font-medium transition-colors',
          dimension === item.key
            ? 'bg-white dark:bg-blue-600 text-slate-900 dark:text-white shadow-sm'
            : 'text-slate-500 dark:text-slate-300 hover:text-slate-700 dark:hover:text-slate-100'
        ]"
        @click="emit('update:dimension', item.key)"
      >{{ item.label }}</button>
    </div>
    <div v-if="!dimensionOnly" class="inline-flex items-center gap-1 rounded-lg bg-white dark:bg-slate-900 px-1 py-0.5 shadow-sm ring-1 ring-slate-200 dark:ring-slate-600">
      <button
        type="button"
        class="rounded-md px-1.5 py-0.5 text-slate-500 dark:text-slate-300 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800"
        aria-label="上一周期"
        @click="emit('prev')"
      >‹</button>
      <span class="w-40 whitespace-nowrap text-center font-medium tabular-nums text-slate-700 dark:text-slate-200">{{ label }}</span>
      <button
        type="button"
        class="rounded-md px-1.5 py-0.5 text-slate-500 dark:text-slate-300 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800"
        aria-label="下一周期"
        @click="emit('next')"
      >›</button>
    </div>
  </div>
</template>
