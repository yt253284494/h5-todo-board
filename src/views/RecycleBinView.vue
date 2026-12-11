<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import ConfirmDialog from '../components/base/ConfirmDialog.vue'
import PriorityBars from '../components/base/PriorityBars.vue'
import { categoryColor, displayCategory } from '../utils/category.ts'
import { priorityColor, priorityLabel } from '../utils/priority.ts'
import { listDeleted, restoreProject, restoreTodo, purgeProject, purgeTodo } from '../data/local.ts'
import { useTodoStore } from '../stores/todoStore.ts'
import type { Project, Todo } from '../types/index.ts'
import { t } from '../i18n/index.ts'

type PendingAction = {
  type: 'restore-project' | 'purge-project' | 'restore-todo' | 'purge-todo'
  id: number | undefined
  label: string
}

const store = useTodoStore()
const projects = ref<Array<Project & { todos: Todo[] }>>([])
const todos = ref<Todo[]>([])
const loading = ref(false)
const error = ref('')
const pending = ref<PendingAction | null>(null)
const busy = ref(false)

async function load() {
  loading.value = true
  error.value = ''
  try {
    const data = await listDeleted()
    projects.value = data.projects
    todos.value = data.todos
  } catch (caught: unknown) {
    error.value = caught instanceof Error ? caught.message : String(caught)
  } finally {
    loading.value = false
  }
}

onMounted(load)

function projectName(id: number | string) {
  return store.state.projects.find((project) => project.id === id)?.name ?? t('recycle.unknownProject')
}

const dialogConfig = computed(() => {
  const action = pending.value
  if (!action) return {}
  switch (action.type) {
    case 'restore-project':
      return { title: t('recycle.restoreProjectTitle'), message: t('recycle.restoreProjectMsg', { name: action.label }), confirmText: t('recycle.restore'), danger: false }
    case 'purge-project':
      return { title: t('recycle.purgeProjectTitle'), message: t('recycle.purgeProjectMsg', { name: action.label }), confirmText: t('recycle.purge'), danger: true }
    case 'restore-todo':
      return { title: t('recycle.restoreTodoTitle'), message: t('recycle.restoreTodoMsg', { name: action.label }), confirmText: t('recycle.restore'), danger: false }
    case 'purge-todo':
      return { title: t('recycle.purgeTodoTitle'), message: t('recycle.purgeTodoMsg', { name: action.label }), confirmText: t('recycle.purge'), danger: true }
    default:
      return {}
  }
})

async function confirmAction() {
  if (!pending.value || busy.value) return
  busy.value = true
  error.value = ''
  try {
    const action = pending.value
    if (action.type === 'restore-project') await restoreProject(action.id!)
    else if (action.type === 'purge-project') await purgeProject(action.id!)
    else if (action.type === 'restore-todo') await restoreTodo(action.id!)
    else if (action.type === 'purge-todo') await purgeTodo(action.id!)
    pending.value = null
    await store.loadProjects(true)
    await load()
  } catch (caught: unknown) {
    error.value = caught instanceof Error ? caught.message : String(caught)
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <section>
    <div class="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h2 class="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">{{ t('recycle.title') }}</h2>
      </div>
    </div>

    <p v-if="error" class="mb-5 rounded-xl bg-rose-50 dark:bg-rose-500/20 px-4 py-3 text-sm text-rose-600 dark:text-rose-300">{{ error }}</p>
    <p v-if="loading" class="rounded-2xl bg-white dark:bg-slate-900 py-20 text-center text-sm text-slate-400 dark:text-slate-400 shadow-sm ring-1 ring-slate-200 dark:ring-slate-600">{{ t('common.loading') }}</p>

    <div v-else-if="!projects.length && !todos.length" class="flex flex-col items-center gap-4 rounded-2xl bg-white dark:bg-slate-900 py-20 shadow-sm ring-1 ring-slate-200 dark:ring-slate-600">
      <span class="text-4xl text-slate-300 dark:text-slate-400">&#128465;</span>
      <p class="text-sm text-slate-500 dark:text-slate-300">{{ t('recycle.empty') }}</p>
    </div>

    <div v-else class="space-y-6">
      <div v-if="projects.length" class="rounded-2xl bg-white dark:bg-slate-900 p-6 shadow-sm ring-1 ring-slate-200 dark:ring-slate-600">
        <h3 class="mb-4 text-sm font-semibold text-slate-800 dark:text-slate-200">{{ t('recycle.deletedProjects', { n: projects.length }) }}</h3>
        <ul class="space-y-4">
          <li v-for="project in projects" :key="project.id" class="rounded-xl border border-slate-200 dark:border-slate-600 p-4">
            <div class="flex flex-wrap items-start justify-between gap-4">
              <div class="min-w-0">
                <p class="text-sm font-semibold text-slate-800 dark:text-slate-200">{{ project.name }}</p>
                <p class="mt-1 text-xs text-slate-400 dark:text-slate-400">{{ t('recycle.deletedAtWithTodos', { date: project.deletedAt ?? '', n: project.todos.length }) }}</p>
              </div>
              <div class="flex shrink-0 gap-2">
                <button type="button" class="rounded-lg border border-slate-200 dark:border-slate-600 px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800" @click="pending = { type: 'restore-project', id: project.id, label: project.name }">{{ t('recycle.restoreProjectBtn') }}</button>
                <button type="button" class="rounded-lg px-3 py-1.5 text-xs font-medium text-rose-500 dark:text-rose-300 transition-colors hover:bg-rose-50 dark:hover:bg-rose-500/20" @click="pending = { type: 'purge-project', id: project.id, label: project.name }">{{ t('recycle.purge') }}</button>
              </div>
            </div>
            <ul v-if="project.todos.length" class="mt-3 space-y-1.5 border-t border-slate-100 dark:border-slate-700 pt-3">
              <li v-for="todo in project.todos" :key="todo.id" class="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-300">
                <PriorityBars :priority="todo.priority" />
                <span class="shrink-0" :class="priorityColor(todo.priority).text">{{ priorityLabel(todo.priority) }}</span>
                <span :class="['h-1.5 w-1.5 shrink-0 rounded-full', categoryColor(todo.category).dot]"></span>
                <span class="truncate">{{ todo.title }}</span>
                <span class="shrink-0 text-slate-300 dark:text-slate-400">{{ displayCategory(todo.category) }}</span>
                <span class="shrink-0 text-slate-400 dark:text-slate-400">{{ todo.deletedAt }}</span>
              </li>
            </ul>
          </li>
        </ul>
      </div>

      <div v-if="todos.length" class="rounded-2xl bg-white dark:bg-slate-900 p-6 shadow-sm ring-1 ring-slate-200 dark:ring-slate-600">
        <h3 class="mb-4 text-sm font-semibold text-slate-800 dark:text-slate-200">{{ t('recycle.deletedTodos', { n: todos.length }) }}</h3>
        <ul class="divide-y divide-slate-100 dark:divide-slate-700">
          <li v-for="todo in todos" :key="todo.id" class="flex flex-wrap items-center justify-between gap-3 py-3">
            <div class="min-w-0">
              <p class="truncate text-sm font-medium text-slate-800 dark:text-slate-200">{{ todo.title }}</p>
              <p class="mt-1 text-xs text-slate-400 dark:text-slate-400">{{ projectName(todo.projectId) }} · <span :class="priorityColor(todo.priority).text">{{ priorityLabel(todo.priority) }}</span> · {{ displayCategory(todo.category) }} · {{ t('recycle.deletedAt', { date: todo.deletedAt ?? '' }) }}</p>
            </div>
            <div class="flex shrink-0 gap-2">
              <button type="button" class="rounded-lg border border-slate-200 dark:border-slate-600 px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800" @click="pending = { type: 'restore-todo', id: todo.id, label: todo.title }">{{ t('recycle.restore') }}</button>
              <button type="button" class="rounded-lg px-3 py-1.5 text-xs font-medium text-rose-500 dark:text-rose-300 transition-colors hover:bg-rose-50 dark:hover:bg-rose-500/20" @click="pending = { type: 'purge-todo', id: todo.id, label: todo.title }">{{ t('recycle.purge') }}</button>
            </div>
          </li>
        </ul>
      </div>
    </div>

    <ConfirmDialog
      :open="!!pending"
      v-bind="dialogConfig"
      :busy="busy"
      @cancel="pending = null"
      @confirm="confirmAction"
    />
  </section>
</template>
