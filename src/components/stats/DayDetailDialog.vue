<script setup lang="ts">
import BaseDialog from '../base/BaseDialog.vue'
import PriorityBars from '../base/PriorityBars.vue'
import { categoryColor, displayCategory } from '../../utils/category.ts'
import { priorityColor, priorityLabel } from '../../utils/priority.ts'
import type { CompletionItem } from '../../types/index.ts'
import { t } from '../../i18n/index.ts'

withDefaults(defineProps<{
  open?: boolean
  date?: string
  items?: CompletionItem[]
}>(), { open: false, date: '', items: () => [] })
const emit = defineEmits<{ close: [] }>()
</script>

<template>
  <BaseDialog :open="open" :title="t('dayDetail.title', { date })" width="max-w-xl" @close="emit('close')">
    <div v-if="!items.length" class="py-10 text-center text-sm text-slate-400 dark:text-slate-400">{{ t('dayDetail.empty') }}</div>
    <ul v-else class="divide-y divide-slate-100 dark:divide-slate-700">
      <li v-for="item in items" :key="item.id" class="flex items-start justify-between gap-4 py-3.5">
        <div class="min-w-0">
          <p class="truncate text-sm font-medium text-slate-800 dark:text-slate-200">{{ item.title }}</p>
          <p class="mt-1 text-xs text-slate-500 dark:text-slate-300">{{ item.projectName }}</p>
          <p v-if="item.plannedStart || item.plannedEnd" class="mt-1 text-xs text-slate-500 dark:text-slate-300">
            {{ t('dayDetail.planned') }} <span v-if="item.plannedStart">{{ item.plannedStart }}</span><span v-if="item.plannedStart && item.plannedEnd"> → </span><span v-if="item.plannedEnd">{{ item.plannedEnd }}</span>
          </p>
          <p v-if="item.completedAt" class="mt-1 text-xs text-emerald-600 dark:text-emerald-300">{{ t('dayDetail.completedAt', { date: item.completedAt }) }}</p>
        </div>
        <div class="flex shrink-0 flex-col items-end gap-1">
          <span :class="['inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium ring-1', priorityColor(item.priority).badge]">
            <PriorityBars :priority="item.priority" size="md" />
            {{ priorityLabel(item.priority) }}
          </span>
          <span :class="['rounded-lg px-2.5 py-1 text-xs font-medium ring-1', categoryColor(item.category).badge]">
            {{ displayCategory(item.category) }}
          </span>
          <span class="text-xs text-slate-400 dark:text-slate-400">#{{ item.id }}</span>
        </div>
      </li>
    </ul>

    <template #footer>
      <button type="button" class="rounded-xl bg-slate-100 dark:bg-slate-800 px-5 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 transition-colors hover:bg-slate-200 dark:hover:bg-slate-700" @click="emit('close')">{{ t('common.close') }}</button>
    </template>
  </BaseDialog>
</template>
