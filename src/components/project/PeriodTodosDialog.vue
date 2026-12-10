<script setup>
import { computed } from 'vue'
import BaseDialog from '../base/BaseDialog.vue'
import PriorityBars from '../base/PriorityBars.vue'
import { categoryColor, displayCategory } from '../../utils/category.js'
import { priorityColor, priorityLabel } from '../../utils/priority.js'
import { themeFor, projectInitial } from '../../utils/theme.js'

const props = defineProps({
  open: { type: Boolean, default: false },
  mode: { type: String, default: 'done' },
  todos: { type: Array, default: () => [] },
  projects: { type: Array, default: () => [] },
  periodLabel: { type: String, default: '' }
})
const emit = defineEmits(['close', 'edit-todo'])

const isDone = computed(() => props.mode === 'done')
const title = computed(() => (isDone.value ? '已完成待办' : '剩余待办'))
const list = computed(() => props.todos.filter((todo) => Boolean(todo.isDone) === isDone.value))

const grouped = computed(() => {
  const buckets = new Map()
  for (const todo of list.value) {
    const hasProject = todo.projectId != null && Number.isFinite(Number(todo.projectId))
    const key = hasProject ? Number(todo.projectId) : 'none'
    if (!buckets.has(key)) buckets.set(key, [])
    buckets.get(key).push(todo)
  }

  const sortItems = (items) =>
    [...items].sort((a, b) => {
      const field = isDone.value ? 'completedAt' : 'plannedEnd'
      return (
        String(b[field] ?? '').localeCompare(String(a[field] ?? '')) || (b.id ?? 0) - (a.id ?? 0)
      )
    })

  const result = []
  for (const project of props.projects) {
    const items = buckets.get(Number(project.id))
    if (items?.length) result.push({ key: project.id, project, items: sortItems(items) })
    buckets.delete(Number(project.id))
  }
  for (const [key, items] of buckets) {
    result.push({ key, project: null, items: sortItems(items) })
  }
  return result
})
</script>

<template>
  <BaseDialog :open="open" :title="title" width="max-w-2xl" @close="emit('close')">
    <div class="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 px-4 py-3">
      <span class="text-sm text-slate-600 dark:text-slate-300">{{ periodLabel }} · 共 {{ list.length }} 项</span>
      <span class="text-xs text-slate-400 dark:text-slate-400">按项目分类</span>
    </div>

    <p v-if="!list.length" class="py-12 text-center text-sm text-slate-400 dark:text-slate-400">
      当前周期没有{{ title }}
    </p>

    <div v-else class="space-y-5">
      <section
        v-for="group in grouped"
        :key="group.key"
        class="overflow-hidden rounded-xl bg-white dark:bg-slate-900 shadow-sm ring-1 ring-slate-200 dark:ring-slate-700"
      >
        <header class="flex items-center gap-2 border-b border-slate-100 dark:border-slate-700 px-4 py-2.5">
          <span
            :class="[
              'flex h-5 w-5 shrink-0 items-center justify-center rounded text-[10px] font-semibold',
              themeFor(group.project?.colorKey).soft
            ]"
          >{{ group.project ? projectInitial(group.project.name) : '未' }}</span>
          <span class="truncate text-sm font-semibold text-slate-700 dark:text-slate-200">{{ group.project?.name || '未分配项目' }}</span>
          <span class="ml-auto shrink-0 text-xs text-slate-400 dark:text-slate-400">{{ group.items.length }} 项</span>
        </header>
        <ul class="divide-y divide-slate-100 dark:divide-slate-700 px-4">
          <li v-for="todo in group.items" :key="todo.id" class="flex items-start gap-3 py-3">
            <div class="min-w-0 flex-1">
              <p :class="['text-sm font-medium', isDone ? 'text-slate-400 dark:text-slate-400 line-through' : 'text-slate-800 dark:text-slate-200']">{{ todo.title }}</p>
              <div class="mt-1 flex flex-wrap items-center gap-2">
                <span :class="['inline-flex items-center gap-1.5 rounded px-1.5 py-0.5 text-[10px] font-medium ring-1', priorityColor(todo.priority).badge]">
                  <PriorityBars :priority="todo.priority" />
                  {{ priorityLabel(todo.priority) }}
                </span>
                <span v-if="todo.category" :class="['rounded px-1.5 py-0.5 text-[10px] font-medium ring-1', categoryColor(todo.category).badge]">{{ displayCategory(todo.category) }}</span>
                <span v-if="todo.notes" class="text-xs leading-5 text-slate-500 dark:text-slate-300">{{ todo.notes }}</span>
              </div>
              <p class="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-300">
                <span v-if="todo.plannedStart">开始 {{ todo.plannedStart }}</span>
                <span v-if="todo.plannedEnd">结束 {{ todo.plannedEnd }}</span>
                <span v-if="todo.completedAt" class="text-emerald-600 dark:text-emerald-300">完成于 {{ todo.completedAt }}</span>
              </p>
            </div>
            <button
              type="button"
              class="shrink-0 rounded-lg px-2 py-1 text-xs text-slate-400 dark:text-slate-400 transition-colors hover:bg-blue-50 dark:hover:bg-blue-500/20 hover:text-blue-600 dark:hover:text-blue-200"
              @click="emit('edit-todo', todo)"
            >编辑</button>
          </li>
        </ul>
      </section>
    </div>

    <template #footer>
      <button type="button" class="rounded-xl bg-slate-100 dark:bg-slate-800 px-5 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 transition-colors hover:bg-slate-200 dark:hover:bg-slate-700" @click="emit('close')">关闭</button>
    </template>
  </BaseDialog>
</template>
