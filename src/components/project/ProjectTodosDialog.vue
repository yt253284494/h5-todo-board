<script setup>
import { computed, ref, watch } from 'vue'
import BaseDialog from '../base/BaseDialog.vue'
import ConfirmDialog from '../base/ConfirmDialog.vue'
import CompletionTimeDialog from '../todo/CompletionTimeDialog.vue'
import TodoItemRow from '../todo/TodoItemRow.vue'
import PeriodSwitcher from '../base/PeriodSwitcher.vue'
import { listProjectTodos } from '../../data/local.js'
import { useTodoStore } from '../../stores/todoStore.js'
import { groupTodosByPeriod, shiftPeriod, todayAnchor, periodRange } from '../../utils/period.js'

const props = defineProps({
  open: { type: Boolean, default: false },
  project: { type: Object, default: null }
})
const emit = defineEmits(['close', 'add-todo', 'edit-project', 'edit-todo', 'delete-project'])
const store = useTodoStore()

const todos = ref([])
const loading = ref(false)
const error = ref('')
const showDone = ref(false)
const pendingTodo = ref(null)
const pendingProject = ref(null)
const pendingComplete = ref(null)
const confirmBusy = ref(false)
const completeBusy = ref(false)

const pendingTodos = computed(() => todos.value.filter((todo) => !todo.isDone))
const doneTodos = computed(() => todos.value.filter((todo) => todo.isDone))
// 详情分组使用独立维度，不与总览/项目卡片耦合
const doneDimension = ref('week')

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
// 已完成待办按所选周期维度（周/月）的完成时间分组
const doneGroups = computed(() => groupTodosByPeriod(visibleDoneTodos.value, doneDimension.value))

async function load() {
  if (!props.project?.id) return
  loading.value = true
  error.value = ''
  try {
    todos.value = await listProjectTodos(props.project.id)
  } catch (caught) {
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

async function toggle(todo, event) {
  // 勾选完成时先由时间弹窗确认，未确认前保持原状态
  event.target.checked = todo.isDone
  if (todo.isDone) {
    await store.toggleTodo(todo.id, false).catch((caught) => { error.value = caught.message })
    return
  }
  pendingComplete.value = todo
}

async function confirmComplete(completedAt) {
  if (!pendingComplete.value || completeBusy.value) return
  completeBusy.value = true
  error.value = ''
  try {
    await store.toggleTodo(pendingComplete.value.id, true, completedAt)
    pendingComplete.value = null
  } catch (caught) {
    error.value = caught.message
  } finally {
    completeBusy.value = false
  }
}

async function confirmRemoveTodo() {
  if (!pendingTodo.value || confirmBusy.value) return
  confirmBusy.value = true
  error.value = ''
  try {
    await store.removeTodo(pendingTodo.value.id)
    pendingTodo.value = null
  } catch (caught) {
    error.value = caught.message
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
  <BaseDialog :open="open" :title="project?.name || '项目待办'" width="max-w-2xl" @close="emit('close')">
    <div class="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 px-4 py-3">
      <div class="text-sm text-slate-500 dark:text-slate-300">
        共 {{ todos.length }} 项 · 剩余 {{ pendingTodos.length }} 项
      </div>
      <div class="flex items-center gap-2">
        <button
          v-if="doneTodos.length"
          type="button"
          class="rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800"
          @click="showDone = !showDone"
        >{{ showDone ? '收起已完成' : `查看已完成 (${doneTodos.length})` }}</button>
        <button
          type="button"
          class="rounded-lg bg-slate-900 dark:bg-blue-600 px-3 py-1.5 text-xs font-medium text-white dark:text-white transition-colors hover:bg-slate-700 dark:hover:bg-blue-500"
          @click="emit('add-todo', project?.id)"
        >为该项目添加待办</button>
      </div>
    </div>

    <p v-if="loading" class="py-10 text-center text-sm text-slate-400 dark:text-slate-400">加载中…</p>
    <p v-else-if="error" class="rounded-lg bg-rose-50 dark:bg-rose-500/20 px-3 py-2 text-sm text-rose-600 dark:text-rose-300">{{ error }}</p>
    <div v-else-if="!todos.length" class="flex flex-col items-center gap-3 py-12 text-center">
      <p class="text-sm font-medium text-slate-700 dark:text-slate-300">这个项目还没有待办</p>
      <p class="text-xs text-slate-400 dark:text-slate-400">添加第一条待办后，就可以在这里勾选完成</p>
      <button type="button" class="mt-1 text-sm font-medium text-blue-600 dark:text-blue-300 hover:text-blue-700 dark:hover:text-blue-200" @click="emit('add-todo', project?.id)">添加第一条待办</button>
    </div>

    <template v-else>
      <ul v-if="pendingTodos.length" class="divide-y divide-slate-100 dark:divide-slate-700">
        <TodoItemRow
          v-for="todo in pendingTodos"
          :key="todo.id"
          :todo="todo"
          @toggle="toggle(todo, $event)"
          @edit="emit('edit-todo', todo)"
          @remove="pendingTodo = todo"
          @edit-time="pendingComplete = todo"
        />
      </ul>
      <p v-else class="py-6 text-center text-sm text-slate-400 dark:text-slate-400">暂无未完成待办</p>

      <div v-if="showDone && doneGroups.length" class="mt-6 space-y-4">
        <div class="flex items-center justify-between gap-3">
          <span class="text-xs text-slate-500 dark:text-slate-300">按完成时间分组</span>
          <PeriodSwitcher
            dimension-only
            :dimension="doneDimension"
            @update:dimension="doneDimension = $event"
          />
        </div>
        <div v-for="group in doneGroups" :key="group.key" class="overflow-hidden rounded-xl bg-slate-50 dark:bg-slate-800/60 ring-1 ring-slate-100 dark:ring-slate-700">
          <div class="flex items-center justify-between border-b border-slate-100 dark:border-slate-700 px-4 py-2.5">
            <span class="text-xs font-semibold text-slate-600 dark:text-slate-300">{{ group.label }}</span>
            <span class="text-xs text-slate-400 dark:text-slate-400">{{ group.items.length }} 项</span>
          </div>
          <ul class="divide-y divide-slate-100 dark:divide-slate-700 px-4">
            <TodoItemRow
              v-for="todo in group.items"
              :key="todo.id"
              :todo="todo"
              @toggle="toggle(todo, $event)"
              @edit="emit('edit-todo', todo)"
              @remove="pendingTodo = todo"
              @edit-time="pendingComplete = todo"
            />
          </ul>
        </div>
        <button
          v-if="hasMoreDone"
          type="button"
          class="w-full rounded-lg border border-dashed border-slate-300 dark:border-slate-600 py-2 text-xs font-medium text-slate-500 dark:text-slate-300 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-100"
          @click="loadMoreDone"
        >加载更早的三个月</button>
      </div>
    </template>

    <template #footer>
      <div class="mr-auto flex items-center gap-2">
        <button
          type="button"
          class="rounded-xl px-4 py-2 text-sm font-medium text-blue-600 dark:text-blue-300 transition-colors hover:bg-blue-50 dark:hover:bg-blue-500/20"
          @click="emit('edit-project', project)"
        >编辑项目</button>
        <button
          type="button"
          class="rounded-xl px-4 py-2 text-sm font-medium text-rose-500 dark:text-rose-300 transition-colors hover:bg-rose-50 dark:hover:bg-rose-500/20"
          @click="pendingProject = project"
        >删除项目</button>
      </div>
      <button type="button" class="rounded-xl bg-slate-100 dark:bg-slate-800 px-5 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 transition-colors hover:bg-slate-200 dark:hover:bg-slate-700" @click="emit('close')">关闭</button>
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
    title="删除待办"
    :message="`确定删除待办「${pendingTodo?.title ?? ''}」吗？删除后可在回收站恢复。`"
    :busy="confirmBusy"
    @cancel="pendingTodo = null"
    @confirm="confirmRemoveTodo"
  />
  <ConfirmDialog
    :open="!!pendingProject"
    title="删除项目"
    :message="`确定删除项目「${pendingProject?.name ?? ''}」及其全部待办吗？删除后可在回收站恢复。`"
    confirm-text="确认删除项目"
    @cancel="pendingProject = null"
    @confirm="confirmDeleteProject"
  />
</template>
