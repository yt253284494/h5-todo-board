<script setup lang="ts">
import { PERIOD_DIMS } from '../../utils/period.ts'
import { t } from '../../i18n/index.ts'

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
  <div class="flex flex-wrap items-center gap-2 max-sm:w-full" :class="compact ? 'text-xs' : 'text-sm'">
    <!-- 始终占位：宽度由文案决定（英文更长也不换行），用 invisible 控制显隐，避免按钮出现/消失时后面控件跳动 -->
    <div v-if="!dimensionOnly" class="inline-flex shrink-0 max-sm:hidden">
      <button
        type="button"
        :disabled="isCurrent"
        :class="[
          'whitespace-nowrap rounded-lg bg-slate-900 dark:bg-blue-600 px-2.5 py-1 font-medium text-white transition-colors',
          isCurrent ? 'invisible' : 'hover:bg-slate-700 dark:hover:bg-blue-500'
        ]"
        @click="emit('today')"
      >{{ t('period.backCurrent') }}</button>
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
      >{{ t(item.key === 'week' ? 'dim.week' : 'dim.month') }}</button>
    </div>
    <button
      v-if="!dimensionOnly && !isCurrent"
      type="button"
      class="shrink-0 whitespace-nowrap rounded-lg bg-slate-900 dark:bg-blue-600 px-2.5 py-1 font-medium text-white transition-colors hover:bg-slate-700 dark:hover:bg-blue-500 sm:hidden"
      @click="emit('today')"
    >{{ t('period.backCurrent') }}</button>
    <div v-if="!dimensionOnly" class="inline-flex items-center gap-1 rounded-lg bg-white dark:bg-slate-900 px-1 py-0.5 shadow-sm ring-1 ring-slate-200 dark:ring-slate-600 max-sm:w-full max-sm:justify-between">
      <button
        type="button"
        class="rounded-md px-1.5 py-0.5 text-slate-500 dark:text-slate-300 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800"
        :aria-label="t('period.prev')"
        @click="emit('prev')"
      >‹</button>
      <span class="w-52 whitespace-nowrap text-center font-medium tabular-nums text-slate-700 dark:text-slate-200 max-sm:w-auto max-sm:flex-1">{{ label }}</span>
      <button
        type="button"
        class="rounded-md px-1.5 py-0.5 text-slate-500 dark:text-slate-300 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800"
        :aria-label="t('period.next')"
        @click="emit('next')"
      >›</button>
    </div>
  </div>
</template>
