<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import BaseDialog from '../base/BaseDialog.vue'
import PriorityBars from '../base/PriorityBars.vue'
import { categoryColor, categoryLabel, UNCATEGORIZED } from '../../utils/category.ts'
import { PRIORITIES, normalizePriority, priorityLabel } from '../../utils/priority.ts'
import { themeFor, projectInitial } from '../../utils/theme.ts'
import type { Todo, ProjectView, Priority } from '../../types/index.ts'
import { t } from '../../i18n/index.ts'
import type { MessageKey } from '../../i18n/index.ts'

type AggMode = 'priority' | 'category'
interface AggChild {
  key: string
  label: string
  priority?: Priority
  category?: string
  items: Todo[]
}
interface ProjectGroup {
  key: number | string
  project: ProjectView | null
  children: AggChild[]
}

const props = withDefaults(defineProps<{
  open?: boolean
  mode?: 'done' | 'remaining'
  todos?: Todo[]
  projects?: ProjectView[]
  periodLabel?: string
}>(), { open: false, mode: 'done', todos: () => [], projects: () => [], periodLabel: '' })
const emit = defineEmits<{ close: []; 'edit-todo': [todo: Todo] }>()

const isDone = computed(() => props.mode === 'done')
const title = computed(() => (isDone.value ? t('ptd.doneTitle') : t('ptd.remainingTitle')))
const list = computed(() => props.todos.filter((todo) => Boolean(todo.isDone) === isDone.value))

// 项目内的聚合方式，默认优先级；每次打开弹窗复位
const AGG_MODES: Array<{ key: AggMode; label: MessageKey }> = [
  { key: 'priority', label: 'common.priority' },
  { key: 'category', label: 'common.category' }
]
const aggMode = ref<AggMode>('priority')
watch(() => props.open, (open) => { if (open) aggMode.value = 'priority' })

const grouped = computed<ProjectGroup[]>(() => {
  const buckets = new Map<number | string, Todo[]>()
  for (const todo of list.value) {
    const hasProject = todo.projectId != null && Number.isFinite(Number(todo.projectId))
    const key = hasProject ? Number(todo.projectId) : 'none'
    if (!buckets.has(key)) buckets.set(key, [])
    buckets.get(key)!.push(todo)
  }

  const sortItems = (items: Todo[]): Todo[] =>
    [...items].sort((a, b) => {
      const field = isDone.value ? 'completedAt' : 'plannedEnd'
      return (
        String(b[field] ?? '').localeCompare(String(a[field] ?? '')) || (b.id ?? 0) - (a.id ?? 0)
      )
    })

  // 项目内聚合：优先级按固定等级顺序，标签按名称排序且未分类置末
  const groupByPriority = (items: Todo[]): AggChild[] => {
    const byPriority = new Map<Priority, Todo[]>()
    for (const todo of items) {
      const key = normalizePriority(todo.priority)
      if (!byPriority.has(key)) byPriority.set(key, [])
      byPriority.get(key)!.push(todo)
    }
    return PRIORITIES.filter((item) => byPriority.has(item.key)).map((item) => ({
      key: item.key,
      label: priorityLabel(item.key),
      priority: item.key,
      items: sortItems(byPriority.get(item.key)!)
    }))
  }

  const groupByCategory = (items: Todo[]): AggChild[] => {
    const byCategory = new Map<string, Todo[]>()
    for (const todo of items) {
      const key = String(todo.category || '').trim() || UNCATEGORIZED
      if (!byCategory.has(key)) byCategory.set(key, [])
      byCategory.get(key)!.push(todo)
    }
    return [...byCategory.entries()]
      .sort(([a], [b]) => {
        if (a === UNCATEGORIZED) return 1
        if (b === UNCATEGORIZED) return -1
        return a.localeCompare(b, 'zh-CN')
      })
      .map(([key, groupItems]) => ({ key, label: categoryLabel(key), category: key, items: sortItems(groupItems) }))
  }

  const split = aggMode.value === 'category' ? groupByCategory : groupByPriority
  const result: ProjectGroup[] = []
  for (const project of props.projects) {
    const items = buckets.get(Number(project.id))
    if (items?.length) result.push({ key: project.id, project, children: split(items) })
    buckets.delete(Number(project.id))
  }
  for (const [key, items] of buckets) {
    result.push({ key, project: null, children: split(items) })
  }
  return result
})
</script>

<template>
  <BaseDialog :open="open" :title="title" width="max-w-2xl" @close="emit('close')">
    <div class="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 px-4 py-3">
      <span class="text-sm text-slate-600 dark:text-slate-300">{{ t('ptd.periodCount', { label: periodLabel, n: list.length }) }}</span>
      <div class="inline-flex overflow-hidden rounded-lg bg-white dark:bg-slate-900 p-0.5">
        <button
          v-for="item in AGG_MODES"
          :key="item.key"
          type="button"
          :aria-pressed="aggMode === item.key"
          :class="[
            'rounded-md px-2 py-1 text-xs font-medium transition-colors',
            aggMode === item.key
              ? 'bg-slate-900 dark:bg-blue-600 text-white shadow-sm'
              : 'text-slate-500 dark:text-slate-300 hover:text-slate-700 dark:hover:text-slate-100'
          ]"
          @click="aggMode = item.key"
        >{{ t(item.label) }}</button>
      </div>
    </div>

    <p v-if="!list.length" class="py-12 text-center text-sm text-slate-400 dark:text-slate-400">
      {{ t('ptd.empty', { title }) }}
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
              themeFor(group.project?.colorKey ?? '').soft
            ]"
          >{{ group.project ? projectInitial(group.project.name) : t('ptd.noProjectChar') }}</span>
          <span class="truncate text-sm font-semibold text-slate-700 dark:text-slate-200">{{ group.project?.name || t('ptd.unassigned') }}</span>
          <span class="ml-auto shrink-0 text-xs text-slate-400 dark:text-slate-400">{{ t('ptd.items', { n: group.children.reduce((sum, child) => sum + child.items.length, 0) }) }}</span>
        </header>
        <div v-for="child in group.children" :key="child.key" class="border-b border-slate-100 last:border-b-0 dark:border-slate-700">
          <div class="flex items-center gap-2 bg-slate-50/70 dark:bg-slate-800/60 px-4 py-1.5">
            <PriorityBars v-if="child.priority" :priority="child.priority" />
            <span v-else-if="child.category" :class="['h-2 w-2 rounded-full', categoryColor(child.category ?? '').dot]"></span>
            <span class="text-xs font-medium text-slate-500 dark:text-slate-300">{{ child.label }}</span>
            <span class="text-xs text-slate-400 dark:text-slate-400">{{ child.items.length }}</span>
          </div>
          <ul class="divide-y divide-slate-100 dark:divide-slate-700 px-4">
            <li v-for="todo in child.items" :key="todo.id" class="flex items-start gap-3 py-3">
              <div class="min-w-0 flex-1">
                <p :class="['text-sm font-medium', isDone ? 'text-slate-400 dark:text-slate-400 line-through' : 'text-slate-800 dark:text-slate-200']">{{ todo.title }}</p>
                <div class="mt-1 flex flex-wrap items-center gap-2">
                  <span v-if="todo.category && aggMode !== 'category'" :class="['rounded px-1.5 py-0.5 text-[10px] font-medium ring-1', categoryColor(todo.category).badge]">{{ categoryLabel(todo.category) }}</span>
                  <span v-if="todo.notes" class="text-xs leading-5 text-slate-500 dark:text-slate-300">{{ todo.notes }}</span>
                </div>
                <p class="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-slate-300">
                  <span v-if="todo.plannedStart">{{ t('ptd.start', { date: todo.plannedStart }) }}</span>
                  <span v-if="todo.plannedEnd">{{ t('ptd.end', { date: todo.plannedEnd }) }}</span>
                  <span v-if="todo.completedAt" class="text-emerald-600 dark:text-emerald-300">{{ t('ptd.completedAt', { date: todo.completedAt }) }}</span>
                </p>
              </div>
              <button
                type="button"
                class="shrink-0 rounded-lg px-2 py-1 text-xs text-slate-400 dark:text-slate-400 transition-colors hover:bg-blue-50 dark:hover:bg-blue-500/20 hover:text-blue-600 dark:hover:text-blue-200"
                @click="emit('edit-todo', todo)"
              >{{ t('common.edit') }}</button>
            </li>
          </ul>
        </div>
      </section>
    </div>

    <template #footer>
      <button type="button" class="rounded-xl bg-slate-100 dark:bg-slate-800 px-5 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 transition-colors hover:bg-slate-200 dark:hover:bg-slate-700" @click="emit('close')">{{ t('common.close') }}</button>
    </template>
  </BaseDialog>
</template>
