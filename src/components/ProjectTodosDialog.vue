<script setup>
import { ref, watch } from 'vue'
import BaseDialog from './BaseDialog.vue'
import ConfirmDialog from './ConfirmDialog.vue'
import CompletionTimeDialog from './CompletionTimeDialog.vue'
import { listProjectTodos } from '../data/local.js'
import { useTodoStore } from '../stores/todoStore.js'
import { categoryColor, displayCategory } from '../utils/category.js'

const props = defineProps({
  open: { type: Boolean, default: false },
  project: { type: Object, default: null }
})
const emit = defineEmits(['close', 'add-todo', 'delete-project'])
const store = useTodoStore()

const todos = ref([])
const loading = ref(false)
const error = ref('')
const pendingTodo = ref(null)
const pendingProject = ref(null)
const pendingComplete = ref(null)
const confirmBusy = ref(false)
const completeBusy = ref(false)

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
    <div class="mb-4 flex items-center justify-between gap-4 rounded-xl bg-slate-50 px-4 py-3">
      <div class="text-sm text-slate-500">
        共 {{ todos.length }} 项 · 剩余 {{ todos.filter((todo) => !todo.isDone).length }} 项
      </div>
      <button
        type="button"
        class="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-slate-700"
        @click="emit('add-todo', project?.id)"
      >
        为该项目添加待办
      </button>
    </div>

    <p v-if="loading" class="py-10 text-center text-sm text-slate-400">加载中…</p>
    <p v-else-if="error" class="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-600">{{ error }}</p>
    <div v-else-if="!todos.length" class="flex flex-col items-center gap-3 py-12 text-center">
      <p class="text-sm font-medium text-slate-700">这个项目还没有待办</p>
      <p class="text-xs text-slate-400">添加第一条待办后，就可以在这里勾选完成</p>
      <button type="button" class="mt-1 text-sm font-medium text-blue-600 hover:text-blue-700" @click="emit('add-todo', project?.id)">添加第一条待办</button>
    </div>

    <ul v-else class="divide-y divide-slate-100">
      <li v-for="todo in todos" :key="todo.id" class="flex items-start gap-3 py-3.5">
        <input
          type="checkbox"
          :checked="todo.isDone"
          class="mt-1 h-4 w-4 shrink-0 rounded border-slate-300 accent-blue-600"
          :aria-label="`完成 ${todo.title}`"
          @change="toggle(todo, $event)"
        />
        <div class="min-w-0 flex-1">
          <p :class="['text-sm font-medium', todo.isDone ? 'text-slate-400 line-through' : 'text-slate-800']">{{ todo.title }}</p>
          <div class="mt-1 flex flex-wrap items-center gap-2">
            <span v-if="todo.category" :class="['rounded px-1.5 py-0.5 text-[10px] font-medium ring-1', categoryColor(todo.category).badge]">{{ displayCategory(todo.category) }}</span>
            <span v-if="todo.notes" class="text-xs leading-5 text-slate-500">{{ todo.notes }}</span>
          </div>
          <p v-if="todo.completedAt" class="mt-1 flex flex-wrap items-center gap-2 text-xs text-emerald-600">
            完成于 {{ todo.completedAt }}
            <button type="button" class="text-blue-600 transition hover:text-blue-700" @click="pendingComplete = todo">修改时间</button>
          </p>
        </div>
        <button
          type="button"
          class="shrink-0 rounded-lg px-2 py-1 text-xs text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
          @click="pendingTodo = todo"
        >
          删除
        </button>
      </li>
    </ul>

    <template #footer>
      <button
        type="button"
        class="mr-auto rounded-xl px-4 py-2 text-sm font-medium text-rose-500 transition hover:bg-rose-50"
        @click="pendingProject = project"
      >
        删除项目
      </button>
      <button type="button" class="rounded-xl bg-slate-100 px-5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-200" @click="emit('close')">关闭</button>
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
