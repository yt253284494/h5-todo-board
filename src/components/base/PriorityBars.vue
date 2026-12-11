<script setup lang="ts">
import { computed } from 'vue'
import { priorityColor } from '../../utils/priority.ts'
import { t } from '../../i18n/index.ts'

const props = defineProps({
  priority: { type: String, default: 'medium' },
  // sm 用于待办行内小徽章，md 用于详情/统计
  size: { type: String, default: 'sm' }
})

const color = computed(() => priorityColor(props.priority))
// 三格高度递增，未填充格用中性色；只靠格数就能读出等级
const bars = computed(() => [
  { h: 'h-1.5', w: 'w-1' },
  { h: 'h-2.5', w: 'w-1' },
  { h: 'h-3.5', w: 'w-1' }
])
const gap = computed(() => (props.size === 'sm' ? 'gap-px' : 'gap-0.5'))
const empty = 'bg-slate-200 dark:bg-slate-600'
</script>

<template>
  <span class="inline-flex items-end" :class="gap" :aria-label="t('overview.priorityAria', { n: color.barCount })">
    <span
      v-for="(bar, index) in bars"
      :key="index"
      :class="['rounded-sm', bar.h, bar.w, index < color.barCount ? color.bar : empty]"
    ></span>
  </span>
</template>
