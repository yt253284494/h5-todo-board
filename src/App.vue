<script setup lang="ts">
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
import { useTodoStore } from './stores/todoStore.ts'
import { useUiStore } from './stores/uiStore.ts'
import { useThemeStore } from './stores/themeStore.ts'
import { exportAllData, downloadJson } from './utils/export.ts'
import { t, locale, toggleLocale } from './i18n/index.ts'
import type { MessageKey } from './i18n/index.ts'

const store = useTodoStore()
const ui = useUiStore()
const theme = useThemeStore()
const tab = ref('overview')
const exporting = ref(false)
const exportError = ref('')

const tabs: Array<{ key: string; label: MessageKey }> = [
  { key: 'overview', label: 'nav.overview' },
  { key: 'stats', label: 'nav.stats' },
  { key: 'gantt', label: 'nav.gantt' },
  { key: 'recycle', label: 'nav.recycle' }
]

onMounted(() => store.loadProjects())

async function handleExport() {
  exporting.value = true
  exportError.value = ''
  try {
    downloadJson(await exportAllData() as import('./types/index.ts').BackupPayload)
  } catch (caught: any) {
    exportError.value = caught.message
  } finally {
    exporting.value = false
  }
}
</script>

<template>
  <div class="min-h-screen bg-slate-50 dark:bg-slate-950">
    <header class="sticky top-0 z-30 border-b border-slate-200 dark:border-slate-600 bg-white/90 dark:bg-slate-900/90">
      <div class="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:gap-4 sm:px-6 sm:py-4">
        <div class="order-1 flex items-center gap-3 sm:order-none">
          <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-900 dark:bg-blue-600 text-sm font-bold text-white dark:text-white">T</span>
          <div>
            <h1 class="text-base font-semibold leading-5 text-slate-900 dark:text-slate-100">Todo Board</h1>
            <p class="hidden text-xs text-slate-400 dark:text-slate-400 sm:block">{{ t('app.subtitle') }}</p>
          </div>
        </div>

        <nav class="order-3 flex w-full items-center gap-1 rounded-xl bg-slate-100 dark:bg-slate-800 p-1 sm:order-none sm:w-auto">
          <button
            v-for="item in tabs"
            :key="item.key"
            type="button"
            :class="[
              'flex-1 rounded-lg px-2 py-2 text-sm font-medium transition-colors sm:flex-none sm:px-5',
              tab === item.key ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm' : 'text-slate-500 dark:text-slate-300 hover:text-slate-800 dark:hover:text-slate-200'
            ]"
            @click="tab = item.key"
          >{{ t(item.label) }}</button>
        </nav>

        <div class="order-2 flex items-center gap-2 sm:order-none">
          <button
            type="button"
            :title="t('app.guide')"
            :aria-label="t('app.guide')"
            class="rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 px-2.5 py-2 text-sm text-slate-600 dark:text-slate-300 transition-colors hover:bg-slate-50 dark:hover:bg-slate-700 sm:px-3"
            @click="ui.openGuide()"
          ><span class="sm:hidden">?</span><span class="hidden sm:inline">? {{ t('app.guide') }}</span></button>
          <button
            type="button"
            data-i18n-switch="true"
            :title="locale === 'en' ? t('app.toChinese') : t('app.toEnglish')"
            :aria-label="locale === 'en' ? t('app.toChinese') : t('app.toEnglish')"
            class="rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 px-2.5 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 transition-colors hover:bg-slate-50 dark:hover:bg-slate-700"
            @click="toggleLocale()"
          >{{ locale === 'en' ? '中' : 'EN' }}</button>
          <button
            type="button"
            :title="theme.isDark.value ? t('app.toLight') : t('app.toDark')"
            :aria-label="theme.isDark.value ? t('app.toLight') : t('app.toDark')"
            class="rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-800 px-2.5 py-2 text-sm text-slate-600 dark:text-slate-300 transition-colors hover:bg-slate-50 dark:hover:bg-slate-700 sm:px-3"
            @click="theme.toggleTheme()"
          ><span class="sm:hidden">{{ theme.isDark.value ? '☀' : '☾' }}</span><span class="hidden sm:inline">{{ theme.isDark.value ? '☀ ' + t('app.light') : '☾ ' + t('app.dark') }}</span></button>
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

    <main class="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
      <p v-if="exportError" class="mb-6 rounded-xl bg-rose-50 dark:bg-rose-500/20 px-4 py-3 text-sm text-rose-600 dark:text-rose-300">{{ exportError }}</p>
      <p v-if="store.state.error" class="mb-6 rounded-xl bg-rose-50 dark:bg-rose-500/20 px-4 py-3 text-sm text-rose-600 dark:text-rose-300">
        {{ store.state.error }}
        <button type="button" class="ml-2 font-medium underline" @click="store.loadProjects(true)">{{ t('common.retry') }}</button>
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
