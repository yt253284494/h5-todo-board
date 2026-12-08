<script setup>
import { onMounted, ref } from 'vue'
import OverviewView from './views/OverviewView.vue'
import StatsView from './views/StatsView.vue'
import RecycleBinView from './views/RecycleBinView.vue'
import AddProjectDialog from './components/AddProjectDialog.vue'
import AddTodoDialog from './components/AddTodoDialog.vue'
import ActionMenu from './components/ActionMenu.vue'
import { useTodoStore } from './stores/todoStore.js'
import { useUiStore } from './stores/uiStore.js'
import { exportAllData, downloadJson } from './utils/export.js'

const store = useTodoStore()
const ui = useUiStore()
const tab = ref('overview')
const exporting = ref(false)
const exportError = ref('')

const tabs = [
  { key: 'overview', label: '总览' },
  { key: 'stats', label: '统计' },
  { key: 'recycle', label: '回收站' }
]

onMounted(() => store.loadProjects())

async function handleExport() {
  exporting.value = true
  exportError.value = ''
  try {
    downloadJson(await exportAllData())
  } catch (caught) {
    exportError.value = caught.message
  } finally {
    exporting.value = false
  }
}
</script>

<template>
  <div class="min-h-screen bg-slate-50">
    <header class="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div class="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-4">
        <div class="flex items-center gap-3">
          <span class="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 text-sm font-bold text-white">T</span>
          <div>
            <h1 class="text-base font-semibold leading-5 text-slate-900">Todo Board</h1>
            <p class="text-xs text-slate-400">项目待办与完成统计</p>
          </div>
        </div>

        <nav class="flex items-center gap-1 rounded-xl bg-slate-100 p-1">
          <button
            v-for="item in tabs"
            :key="item.key"
            type="button"
            :class="[
              'rounded-lg px-5 py-2 text-sm font-medium transition',
              tab === item.key ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'
            ]"
            @click="tab = item.key"
          >{{ item.label }}</button>
        </nav>

        <ActionMenu
          :exporting="exporting"
          @add-project="ui.openAddProject()"
          @add-todo="ui.openAddTodo()"
          @export="handleExport"
        />
      </div>
    </header>

    <main class="mx-auto max-w-7xl px-6 py-8">
      <p v-if="exportError" class="mb-6 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-600">{{ exportError }}</p>
      <p v-if="store.state.error" class="mb-6 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-600">
        {{ store.state.error }}
        <button type="button" class="ml-2 font-medium underline" @click="store.loadProjects(true)">重试</button>
      </p>
      <OverviewView v-if="tab === 'overview'" />
      <StatsView v-else-if="tab === 'stats'" />
      <RecycleBinView v-else />
    </main>

    <AddProjectDialog :open="ui.state.addProjectOpen" :project="ui.state.editingProject" @close="ui.closeAddProject()" />
    <AddTodoDialog
      :open="ui.state.addTodoOpen"
      :project-id="ui.state.addTodoProjectId"
      :todo="ui.state.editingTodo"
      @close="ui.closeAddTodo()"
    />
  </div>
</template>
