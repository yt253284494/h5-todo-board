<script setup>
import { onMounted, ref } from 'vue'
import OverviewView from './views/OverviewView.vue'
import StatsView from './views/StatsView.vue'
import AddProjectDialog from './components/AddProjectDialog.vue'
import AddTodoDialog from './components/AddTodoDialog.vue'
import { useTodoStore } from './stores/todoStore.js'
import { useUiStore } from './stores/uiStore.js'
import { dataMode, switchMode } from './data/mode.js'

const store = useTodoStore()
const ui = useUiStore()
const tab = ref('overview')

const tabs = [
  { key: 'overview', label: '总览' },
  { key: 'stats', label: '统计' }
]

onMounted(() => store.loadProjects())

function toggleMode() {
  switchMode(dataMode.value === 'local' ? 'remote' : 'local')
  store.loadProjects(true)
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

        <div class="flex items-center gap-2">
          <button
            type="button"
            :title="dataMode === 'local' ? '本地模式：数据存于当前浏览器，与服务端数据不互通；点击可切换到服务模式' : '服务模式：数据存于 MySQL，与浏览器本地数据不互通；点击可切换到本地模式'"
            :class="[
              'flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition',
              dataMode === 'local'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                : 'border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100'
            ]"
            @click="toggleMode"
          >
            <span :class="['h-2 w-2 rounded-full', dataMode === 'local' ? 'bg-emerald-500' : 'bg-blue-500']"></span>
            {{ dataMode === 'local' ? '本地模式' : '服务模式' }}
            <span class="opacity-60">切换</span>
          </button>
          <button type="button" class="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50" @click="ui.openAddProject()">新建项目</button>
          <button type="button" class="rounded-xl bg-slate-900 px-3.5 py-2 text-sm font-medium text-white transition hover:bg-slate-700" @click="ui.openAddTodo()">新建待办</button>
        </div>
      </div>
    </header>

    <main class="mx-auto max-w-7xl px-6 py-8">
      <p v-if="store.state.error" class="mb-6 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-600">
        {{ store.state.error }}
        <button type="button" class="ml-2 font-medium underline" @click="store.loadProjects(true)">重试</button>
      </p>
      <OverviewView v-if="tab === 'overview'" :key="`overview-${dataMode}`" />
      <StatsView v-else :key="`stats-${dataMode}`" />
    </main>

    <AddProjectDialog :open="ui.state.addProjectOpen" @close="ui.closeAddProject()" />
    <AddTodoDialog :open="ui.state.addTodoOpen" :project-id="ui.state.addTodoProjectId" @close="ui.closeAddTodo()" />
  </div>
</template>
