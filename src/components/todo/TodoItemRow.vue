<script setup lang="ts">
import PriorityBars from '../base/PriorityBars.vue'
import { categoryColor, displayCategory } from '../../utils/category.ts'
import { priorityColor, priorityLabel } from '../../utils/priority.ts'
import { t } from '../../i18n/index.ts'

defineProps({
  todo: { type: Object, required: true }
})
const emit = defineEmits(['toggle', 'edit', 'remove', 'edit-time'])
</script>

<template>
  <li class="flex items-start gap-3 py-3.5">
    <input
      type="checkbox"
      :checked="todo.isDone"
      class="mt-1 h-4 w-4 shrink-0 rounded border-slate-300 dark:border-slate-600 accent-blue-600"
      :aria-label="t('row.completeAria', { title: todo.title })"
      @change="emit('toggle', $event)"
    />
    <div class="min-w-0 flex-1">
      <p :class="['text-sm font-medium', todo.isDone ? 'text-slate-400 dark:text-slate-400 line-through' : 'text-slate-800 dark:text-slate-200']">{{ todo.title }}</p>
      <div class="mt-1 flex flex-wrap items-center gap-2">
        <span :class="['inline-flex items-center gap-1.5 rounded px-1.5 py-0.5 text-[10px] font-medium ring-1', priorityColor(todo.priority).badge]">
          <PriorityBars :priority="todo.priority" />
          {{ priorityLabel(todo.priority) }}
        </span>
        <span v-if="todo.category" :class="['rounded px-1.5 py-0.5 text-[10px] font-medium ring-1', categoryColor(todo.category).badge]">{{ displayCategory(todo.category) }}</span>
        <span v-if="todo.notes" class="text-xs leading-5 text-slate-500 dark:text-slate-300">{{ todo.notes }}</span>
      </div>
      <p v-if="todo.plannedStart || todo.plannedEnd" class="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-300">
        <span v-if="todo.plannedStart">{{ t('row.start', { date: todo.plannedStart }) }}</span>
        <span v-if="todo.plannedEnd">{{ t('row.end', { date: todo.plannedEnd }) }}</span>
      </p>
      <p v-if="todo.completedAt" class="mt-1 flex flex-wrap items-center gap-2 text-xs text-emerald-600 dark:text-emerald-300">
        {{ t('row.completedAt', { date: todo.completedAt }) }}
        <button type="button" class="text-blue-600 dark:text-blue-300 transition-colors hover:text-blue-700 dark:hover:text-blue-200" @click="emit('edit-time')">{{ t('row.editTime') }}</button>
      </p>
    </div>
    <div class="flex shrink-0 items-center gap-1">
      <button
        type="button"
        class="rounded-lg px-2 py-1 text-xs text-slate-400 dark:text-slate-400 transition-colors hover:bg-blue-50 dark:hover:bg-blue-500/20 hover:text-blue-600 dark:hover:text-blue-200"
        @click="emit('edit')"
      >{{ t('common.edit') }}</button>
      <button
        type="button"
        class="rounded-lg px-2 py-1 text-xs text-slate-400 dark:text-slate-400 transition-colors hover:bg-rose-50 dark:hover:bg-rose-500/20 hover:text-rose-600 dark:text-rose-300"
        @click="emit('remove')"
      >{{ t('common.delete') }}</button>
    </div>
  </li>
</template>
