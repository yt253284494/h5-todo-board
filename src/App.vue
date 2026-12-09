<script setup>
import { onMounted, ref } from 'vue'
import OverviewView from './views/OverviewView.vue'
import StatsView from './views/StatsView.vue'
import GanttView from './views/GanttView.vue'
import RecycleBinView from './views/RecycleBinView.vue'
import AddProjectDialog from './components/project/AddProjectDialog.vue'
import AddTodoDialog from './components/todo/AddTodoDialog.vue'
import ActionMenu from './components/layout/ActionMenu.vue'
import GuideDialog from './components/layout/GuideDialog.vue'
import ImportDialog from './components/layout/ImportDialog.vue'
import { useTodoStore } from './stores/todoStore.js'
import { useUiStore } from './stores/uiStore.js'
import { useThemeStore } from './stores/themeStore.js'
import { exportAllData, downloadJson } from './utils/export.js'

const store = useTodoStore()
const ui = useUiStore()
const theme = useThemeStore()
const tab = ref('overview')
const exporting = ref(false)
const exportError = ref('')

const tabs = [
  { key: 'overview', label: '总览' },
  { key: 'stats', label: '统计' },
  { key: 'gantt', label: '甘特图' },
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
  <div class="min-h-screen bg-slate-50 dark:bg-slate-950">
    <header class="sticky top-0 z-30 border-b border-slate-200 dark:border-slate-700 bg-white/90 dark:bg-slate-900/90">
      <div class="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-4">
        <div class="flex items-center gap-3">
          <span class="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 dark:bg-blue-600 text-sm font-bold text-white dark:text-white">T</span>
          <div>
            <h1 class="text-base font-semibold leading-5 text-slate-900 dark:text-slate-100">Todo Board</h1>
            <p class="text-xs text-slate-400 dark:text-slate-500">项目待办与完成统计</p>
          </div>
        </div>

        <nav class="flex items-center gap-1 rounded-xl bg-slate-100 dark:bg-slate-800 p-1">
          <button
            v-for="item in tabs"
            :key="item.key"
            type="button"
            :class="[
              'rounded-lg px-5 py-2 text-sm font-medium transition-colors',
              tab === item.key ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm' : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
            ]"
            @click="tab = item.key"
          >{{ item.label }}</button>
        </nav>

        <div class="flex items-center gap-2">
          <button
            type="button"
            title="使用指南"
            aria-label="使用指南"
            class="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-600 dark:text-slate-300 transition-colors hover:bg-slate-50 dark:hover:bg-slate-700"
            @click="ui.openGuide()"
          >? 使用指南</button>
          <button
            type="button"
            :title="theme.isDark.value ? '切换到浅色模式' : '切换到暗黑模式'"
            :aria-label="theme.isDark.value ? '切换到浅色模式' : '切换到暗黑模式'"
            class="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-600 dark:text-slate-300 transition-colors hover:bg-slate-50 dark:hover:bg-slate-700"
            @click="theme.toggleTheme()"
          >{{ theme.isDark.value ? '☀ 浅色' : '☾ 暗黑' }}</button>
          <ActionMenu
            :exporting="exporting"
            @add-project="ui.openAddProject()"
            @add-todo="ui.openAddTodo()"
            @export="handleExport"
            @import="ui.openImport()"
          />
        </div>
      </div>
    </header>

    <main class="mx-auto max-w-7xl px-6 py-8">
      <p v-if="exportError" class="mb-6 rounded-xl bg-rose-50 dark:bg-rose-500/15 px-4 py-3 text-sm text-rose-600 dark:text-rose-400">{{ exportError }}</p>
      <p v-if="store.state.error" class="mb-6 rounded-xl bg-rose-50 dark:bg-rose-500/15 px-4 py-3 text-sm text-rose-600 dark:text-rose-400">
        {{ store.state.error }}
        <button type="button" class="ml-2 font-medium underline" @click="store.loadProjects(true)">重试</button>
      </p>
      <OverviewView v-if="tab === 'overview'" />
      <StatsView v-else-if="tab === 'stats'" />
      <GanttView v-else-if="tab === 'gantt'" />
      <RecycleBinView v-else />
    </main>

    <GuideDialog :open="ui.state.guideOpen" @close="ui.closeGuide()" />

    <ImportDialog :open="ui.state.importOpen" @close="ui.closeImport()" />

    <AddProjectDialog :open="ui.state.addProjectOpen" :project="ui.state.editingProject" @close="ui.closeAddProject()" />
    <AddTodoDialog
      :open="ui.state.addTodoOpen"
      :project-id="ui.state.addTodoProjectId"
      :todo="ui.state.editingTodo"
      @close="ui.closeAddTodo()"
    />
  </div>
</template>
