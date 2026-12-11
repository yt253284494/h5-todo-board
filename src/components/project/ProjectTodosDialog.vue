<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import BaseDialog from '../base/BaseDialog.vue'
import ConfirmDialog from '../base/ConfirmDialog.vue'
import CompletionTimeDialog from '../todo/CompletionTimeDialog.vue'
import TodoItemRow from '../todo/TodoItemRow.vue'
import PriorityBars from '../base/PriorityBars.vue'
import { listProjectTodos } from '../../data/local.ts'
import { useTodoStore } from '../../stores/todoStore.ts'
import { groupTodosByPeriod, shiftPeriod, todayAnchor, periodRange, PERIOD_DIMS } from '../../utils/period.ts'
import { PRIORITIES, priorityLabel } from '../../utils/priority.ts'
import { categoryColor, categoryLabel, UNCATEGORIZED } from '../../utils/category.ts'
import type { Todo, ProjectView, PeriodDim } from '../../types/index.ts'
import { t } from '../../i18n/index.ts'
import type { MessageKey } from '../../i18n/index.ts'

const props = withDefaults(defineProps<{
  open?: boolean
  project?: ProjectView | null
}>(), { open: false, project: null })
const emit = defineEmits<{ close: []; 'add-todo': [id?: number]; 'edit-project': [project: ProjectView]; 'edit-todo': [todo: Todo]; 'delete-project': [project: ProjectView] }>()
const store = useTodoStore()

const todos = ref<Todo[]>([])
const loading = ref(false)
const error = ref('')
const showDone = ref(false)
const pendingTodo = ref<Todo | null>(null)
const pendingProject = ref<ProjectView | null>(null)
const pendingComplete = ref<Todo | null>(null)
const confirmBusy = ref(false)
const completeBusy = ref(false)

const pendingTodos = computed(() => todos.value.filter((todo) => !todo.isDone))
const doneTodos = computed(() => todos.value.filter((todo) => todo.isDone))
// 一级维度：时间（周/月），由项目详情独立控制，不与总览耦合
const doneDimension = ref<PeriodDim>('week')
// 二级维度：在时间分组内再按标签/优先级聚合，默认按标签
const SUB_GROUPS: Array<{ key: 'category' | 'priority'; label: MessageKey }> = [
  { key: 'category', label: 'common.category' },
  { key: 'priority', label: 'common.priority' }
]
const subGroup = ref<'category' | 'priority'>('category')

function groupByPriority(items: Todo[]): Array<{ key: string; label: string; priority?: string; category?: string; items: Todo[] }> {
  const buckets = new Map<string, Todo[]>()
  for (const todo of items) {
    const key = String(todo.priority || 'medium')
    if (!buckets.has(key)) buckets.set(key, [])
    buckets.get(key)!.push(todo)
  }
  // 按紧急 → 低固定顺序，只显示有内容的分组
  return PRIORITIES.filter((item) => buckets.has(item.key)).map((item) => ({
    key: item.key,
    label: priorityLabel(item.key),
    priority: item.key,
    items: buckets.get(item.key)!
  }))
}

function groupByCategory(items: Todo[]): Array<{ key: string; label: string; priority?: string; category?: string; items: Todo[] }> {
  const buckets = new Map<string, Todo[]>()
  for (const todo of items) {
    const key = String(todo.category || '').trim() || UNCATEGORIZED
    if (!buckets.has(key)) buckets.set(key, [])
    buckets.get(key)!.push(todo)
  }
  // 未分类固定排在最后，其余按名称排序
  return [...buckets.entries()]
    .sort(([a], [b]) => {
      if (a === UNCATEGORIZED) return 1
      if (b === UNCATEGORIZED) return -1
      return a.localeCompare(b, 'zh-CN')
    })
    .map(([key, groupItems]) => ({ key, label: categoryLabel(key), category: key, items: groupItems }))
}

// 已完成列表按自然月分批展示：默认最近 3 个月，每次「加载更多」往前追溯 3 个月
const doneMonths = ref(3)
const doneCutoff = computed(() => {
  const anchor = shiftPeriod('month', todayAnchor(), -(doneMonths.value - 1))
  return periodRange('month', anchor).start
})
const visibleDoneTodos = computed(() =>
  doneTodos.value.filter((todo) => String(todo.completedAt || '').slice(0, 10) >= doneCutoff.value)
)
const hasMoreDone = computed(() => {
  const cutoff = doneCutoff.value
  return doneTodos.value.some((todo) => String(todo.completedAt || '').slice(0, 10) < cutoff)
})
function loadMoreDone() {
  doneMonths.value += 3
}

// 先按时间（周/月）分组，再在每个时间组内按次级维度细分。
// 未完成待办没有完成时间，按预计完成时间（plannedEnd）归入时间组。
function buildTimeGroups(items: Todo[], dateField: keyof Todo) {
  const timeGroups = groupTodosByPeriod(items, doneDimension.value, dateField)
  const split = subGroup.value === 'priority' ? groupByPriority : groupByCategory
  return timeGroups.map((group) => ({
    ...group,
    children: split(group.items)
  }))
}

const pendingGroups = computed(() => buildTimeGroups(pendingTodos.value, 'plannedEnd'))
const doneGroups = computed(() => buildTimeGroups(visibleDoneTodos.value, 'completedAt'))

async function load() {
  if (!props.project?.id) return
  loading.value = true
  error.value = ''
  try {
    todos.value = await listProjectTodos(props.project.id)
  } catch (caught: any) {
    error.value = caught.message
  } finally {
    loading.value = false
  }
}

watch(
  () => [props.open, props.project?.id, store.state.revision],
  ([open]) => { if (open) load() },
  { immediate: true }
)
watch(
  () => [props.open, props.project?.id],
  ([open]) => {
    if (open) {
      showDone.value = false
      doneMonths.value = 3
    }
  },
  { immediate: true }
)

async function toggle(todo: Todo, event: Event) {
  // 勾选完成时先由时间弹窗确认，未确认前保持原状态
  const checkbox = event.target as HTMLInputElement
  checkbox.checked = todo.isDone
  if (todo.isDone) {
    await store.toggleTodo(todo.id!, false).catch((caught: unknown) => {
      error.value = caught instanceof Error ? caught.message : t('pjd.opFail')
    })
    return
  }
  pendingComplete.value = todo
}

async function confirmComplete(completedAt: string) {
  if (!pendingComplete.value || completeBusy.value) return
  completeBusy.value = true
  error.value = ''
  try {
    await store.toggleTodo(pendingComplete.value.id!, true, completedAt)
    pendingComplete.value = null
  } catch (caught: unknown) {
    error.value = caught instanceof Error ? caught.message : t('pjd.opFail')
  } finally {
    completeBusy.value = false
  }
}

async function confirmRemoveTodo() {
  if (!pendingTodo.value || confirmBusy.value) return
  confirmBusy.value = true
  error.value = ''
  try {
    await store.removeTodo(pendingTodo.value.id!)
    pendingTodo.value = null
  } catch (caught: unknown) {
    error.value = caught instanceof Error ? caught.message : t('pjd.deleteFail')
  } finally {
    confirmBusy.value = false
  }
}

function confirmDeleteProject() {
  const project = pendingProject.value
  pendingProject.value = null
  if (project) emit('delete-project', project)
}
</script>

<template>
  <BaseDialog :open="open" :title="project?.name || t('pjd.title')" width="max-w-2xl" @close="emit('close')">
    <div class="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 px-4 py-3">
      <div class="text-sm text-slate-500 dark:text-slate-300">
        {{ t('pjd.summary', { total: todos.length, pending: pendingTodos.length }) }}
      </div>
      <div class="flex items-center gap-2">
        <button
          v-if="doneTodos.length"
          type="button"
          class="rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800"
          @click="showDone = !showDone"
        >{{ showDone ? t('pjd.hideDone') : t('pjd.showDone', { n: doneTodos.length }) }}</button>
        <button
          type="button"
          class="rounded-lg bg-slate-900 dark:bg-blue-600 px-3 py-1.5 text-xs font-medium text-white dark:text-white transition-colors hover:bg-slate-700 dark:hover:bg-blue-500"
          @click="emit('add-todo', project?.id)"
        >{{ t('pjd.addTodo') }}</button>
      </div>
    </div>

    <p v-if="loading" class="py-10 text-center text-sm text-slate-400 dark:text-slate-400">{{ t('common.loading') }}</p>
    <p v-else-if="error" class="rounded-lg bg-rose-50 dark:bg-rose-500/20 px-3 py-2 text-sm text-rose-600 dark:text-rose-300">{{ error }}</p>
    <div v-else-if="!todos.length" class="flex flex-col items-center gap-3 py-12 text-center">
      <p class="text-sm font-medium text-slate-700 dark:text-slate-300">{{ t('pjd.noTodos') }}</p>
      <button type="button" class="mt-1 text-sm font-medium text-blue-600 dark:text-blue-300 hover:text-blue-700 dark:hover:text-blue-200" @click="emit('add-todo', project?.id)">{{ t('pjd.addFirst') }}</button>
    </div>

    <template v-else>
      <div class="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-100/70 dark:bg-slate-800/60 px-3 py-2">
        <div class="flex items-center gap-2">
          <span class="shrink-0 text-xs text-slate-400 dark:text-slate-400">{{ t('pjd.time') }}</span>
          <div class="inline-flex overflow-hidden rounded-lg bg-white dark:bg-slate-900 p-0.5">
            <button
              v-for="item in PERIOD_DIMS"
              :key="item.key"
              type="button"
              :aria-pressed="doneDimension === item.key"
              :class="[
                'rounded-md px-2 py-1 text-xs font-medium transition-colors',
                doneDimension === item.key
                  ? 'bg-slate-900 dark:bg-blue-600 text-white shadow-sm'
                  : 'text-slate-500 dark:text-slate-300 hover:text-slate-700 dark:hover:text-slate-100'
              ]"
              @click="doneDimension = item.key as PeriodDim"
            >{{ t(item.key === 'week' ? 'dim.week' : 'dim.month') }}</button>
          </div>
        </div>
        <div class="flex items-center gap-2">
          <div class="inline-flex overflow-hidden rounded-lg bg-white dark:bg-slate-900 p-0.5">
            <button
              v-for="item in SUB_GROUPS"
              :key="item.key"
              type="button"
              :aria-pressed="subGroup === item.key"
              :class="[
                'rounded-md px-2 py-1 text-xs font-medium transition-colors',
                subGroup === item.key
                  ? 'bg-slate-900 dark:bg-blue-600 text-white shadow-sm'
                  : 'text-slate-500 dark:text-slate-300 hover:text-slate-700 dark:hover:text-slate-100'
              ]"
              @click="subGroup = item.key"
            >{{ t(item.label) }}</button>
          </div>
        </div>
      </div>

      <div v-if="pendingTodos.length" class="space-y-3">
        <div v-for="group in pendingGroups" :key="group.key" class="overflow-hidden rounded-xl bg-slate-50 dark:bg-slate-800/60 ring-1 ring-slate-100 dark:ring-slate-700">
          <div class="flex items-center justify-between border-b border-slate-100 dark:border-slate-700 px-4 py-2.5">
            <span class="text-xs font-semibold text-slate-600 dark:text-slate-300">{{ group.label }}</span>
            <span class="text-xs text-slate-400 dark:text-slate-400">{{ t('pjd.items', { n: group.items.length }) }}</span>
          </div>
          <div v-for="child in group.children" :key="child.key" class="border-b border-slate-100 last:border-b-0 dark:border-slate-700">
            <div class="flex items-center gap-2 bg-slate-100/60 dark:bg-slate-800/80 px-4 py-1.5">
              <PriorityBars v-if="child.priority" :priority="child.priority" />
              <span v-else-if="child.category" :class="['h-2 w-2 rounded-full', categoryColor(child.category).dot]"></span>
              <span class="text-xs font-medium text-slate-500 dark:text-slate-300">{{ child.label }}</span>
              <span class="text-xs text-slate-400 dark:text-slate-400">{{ child.items.length }}</span>
            </div>
            <ul class="divide-y divide-slate-100 dark:divide-slate-700 px-4">
              <TodoItemRow
                v-for="todo in child.items"
                :key="todo.id"
                :todo="todo"
                @toggle="toggle(todo, $event)"
                @edit="emit('edit-todo', todo)"
                @remove="pendingTodo = todo"
                @edit-time="pendingComplete = todo"
              />
            </ul>
          </div>
        </div>
      </div>
      <p v-else class="py-6 text-center text-sm text-slate-400 dark:text-slate-400">{{ t('pjd.noPending') }}</p>

      <div v-if="showDone && doneGroups.length" class="mt-6 space-y-4">
        <div v-for="group in doneGroups" :key="group.key" class="overflow-hidden rounded-xl bg-slate-50 dark:bg-slate-800/60 ring-1 ring-slate-100 dark:ring-slate-700">
          <div class="flex items-center justify-between border-b border-slate-100 dark:border-slate-700 px-4 py-2.5">
            <span class="text-xs font-semibold text-slate-600 dark:text-slate-300">{{ group.label }} · {{ t('pjd.completed') }}</span>
            <span class="text-xs text-slate-400 dark:text-slate-400">{{ t('pjd.items', { n: group.items.length }) }}</span>
          </div>
          <div v-for="child in group.children" :key="child.key" class="border-b border-slate-100 last:border-b-0 dark:border-slate-700">
            <div class="flex items-center gap-2 bg-slate-100/60 dark:bg-slate-800/80 px-4 py-1.5">
              <PriorityBars v-if="child.priority" :priority="child.priority" />
              <span v-else-if="child.category" :class="['h-2 w-2 rounded-full', categoryColor(child.category).dot]"></span>
              <span class="text-xs font-medium text-slate-500 dark:text-slate-300">{{ child.label }}</span>
              <span class="text-xs text-slate-400 dark:text-slate-400">{{ child.items.length }}</span>
            </div>
            <ul class="divide-y divide-slate-100 dark:divide-slate-700 px-4">
              <TodoItemRow
                v-for="todo in child.items"
                :key="todo.id"
                :todo="todo"
                @toggle="toggle(todo, $event)"
                @edit="emit('edit-todo', todo)"
                @remove="pendingTodo = todo"
                @edit-time="pendingComplete = todo"
              />
            </ul>
          </div>
        </div>
        <button
          v-if="hasMoreDone"
          type="button"
          class="w-full rounded-lg border border-dashed border-slate-300 dark:border-slate-600 py-2 text-xs font-medium text-slate-500 dark:text-slate-300 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-100"
          @click="loadMoreDone"
        >{{ t('pjd.loadEarlier') }}</button>
      </div>
    </template>

    <template #footer>
      <div class="mr-auto flex items-center gap-2">
        <button
          type="button"
          class="rounded-xl px-4 py-2 text-sm font-medium text-blue-600 dark:text-blue-300 transition-colors hover:bg-blue-50 dark:hover:bg-blue-500/20"
          @click="emit('edit-project', project!)"
        >{{ t('pjd.editProject') }}</button>
        <button
          type="button"
          class="rounded-xl px-4 py-2 text-sm font-medium text-rose-500 dark:text-rose-300 transition-colors hover:bg-rose-50 dark:hover:bg-rose-500/20"
          @click="pendingProject = project"
        >{{ t('pjd.deleteProject') }}</button>
      </div>
      <button type="button" class="rounded-xl bg-slate-100 dark:bg-slate-800 px-5 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 transition-colors hover:bg-slate-200 dark:hover:bg-slate-700" @click="emit('close')">{{ t('common.close') }}</button>
    </template>
  </BaseDialog>

  <CompletionTimeDialog
    :open="!!pendingComplete"
    :todo="pendingComplete"
    :busy="completeBusy"
    @close="pendingComplete = null"
    @confirm="confirmComplete"
  />
  <ConfirmDialog
    :open="!!pendingTodo"
    :title="t('pjd.deleteTodoTitle')"
    :message="t('pjd.deleteTodoMsg', { name: pendingTodo?.title ?? '' })"
    :busy="confirmBusy"
    @cancel="pendingTodo = null"
    @confirm="confirmRemoveTodo"
  />
  <ConfirmDialog
    :open="!!pendingProject"
    :title="t('pjd.deleteProjectTitle')"
    :message="t('pjd.deleteProjectMsg', { name: pendingProject?.name ?? '' })"
    :confirm-text="t('pjd.deleteProjectConfirm')"
    @cancel="pendingProject = null"
    @confirm="confirmDeleteProject"
  />
</template>
