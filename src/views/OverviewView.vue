<script setup>
import { computed, onMounted, ref } from 'vue'
import ProjectCard from '../components/project/ProjectCard.vue'
import ProjectTodosDialog from '../components/project/ProjectTodosDialog.vue'
import { useTodoStore } from '../stores/todoStore.js'
import { useUiStore } from '../stores/uiStore.js'

const store = useTodoStore()
const ui = useUiStore()

const activeProject = ref(null)
const projectDialogOpen = ref(false)
const error = ref('')
const dragId = ref(null)
const overId = ref(null)

const totalTodos = computed(() => store.state.projects.reduce((sum, project) => sum + project.total, 0))
const completedTodos = computed(() => totalTodos.value - store.remainingTotal.value)

onMounted(() => store.loadProjects())

function openProject(project) {
  activeProject.value = project
  projectDialogOpen.value = true
}

function editProject(project) {
  ui.openEditProject(project)
}

function editTodo(todo) {
  ui.openEditTodo(todo)
}

function openAddTodo(projectId) {
  ui.openAddTodo(projectId)
}

async function deleteProject(project) {
  if (!project) return
  error.value = ''
  try {
    await store.removeProject(project.id)
    projectDialogOpen.value = false
  } catch (caught) {
    error.value = caught.message
  }
}

function onDragStart(project, event) {
  dragId.value = project.id
  event.dataTransfer.effectAllowed = 'move'
  event.dataTransfer.setData('text/plain', String(project.id))
}

function onDragOver(project) {
  overId.value = dragId.value && dragId.value !== project.id ? project.id : null
}

function onDragEnd() {
  dragId.value = null
  overId.value = null
}

async function onDrop(target) {
  const sourceId = dragId.value
  onDragEnd()
  if (!sourceId || sourceId === target.id) return
  const ids = store.state.projects.map((project) => project.id)
  const from = ids.indexOf(sourceId)
  const to = ids.indexOf(target.id)
  if (from < 0 || to < 0) return
  ids.splice(to, 0, ids.splice(from, 1)[0])
  error.value = ''
  try {
    await store.reorderProjects(ids)
  } catch (caught) {
    error.value = caught.message
    await store.loadProjects(true)
  }
}
</script>

<template>
  <section>
    <div class="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h2 class="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">项目总览</h2>
        <p class="mt-1 text-sm text-slate-500 dark:text-slate-400">按项目查看待办进度，点击卡片管理待办</p>
      </div>
      <div class="flex items-center gap-3 text-sm text-slate-500 dark:text-slate-400">
        <span class="rounded-lg bg-white dark:bg-slate-900 px-3 py-1.5 shadow-sm ring-1 ring-slate-200 dark:ring-slate-700">项目 {{ store.state.projects.length }} 项</span>
        <span class="rounded-lg bg-white dark:bg-slate-900 px-3 py-1.5 shadow-sm ring-1 ring-slate-200 dark:ring-slate-700">完成待办 {{ completedTodos }} 项</span>
        <span class="rounded-lg bg-blue-600 px-3 py-1.5 font-medium text-white">剩余待办 {{ store.remainingTotal.value }} 项</span>
      </div>
    </div>

    <p v-if="error" class="mb-5 rounded-xl bg-rose-50 dark:bg-rose-500/15 px-4 py-3 text-sm text-rose-600 dark:text-rose-400">{{ error }}</p>

    <div v-if="store.state.loading && !store.state.projects.length" class="rounded-2xl bg-white dark:bg-slate-900 py-20 text-center text-sm text-slate-400 dark:text-slate-500 shadow-sm ring-1 ring-slate-200 dark:ring-slate-700">
      加载中…
    </div>

    <div v-else-if="!store.state.projects.length" class="flex flex-col items-center gap-3 py-20 text-center">
      <p class="text-base font-medium text-slate-700 dark:text-slate-300">还没有项目，先创建一个吧</p>
      <p class="text-sm text-slate-400 dark:text-slate-500">创建项目后可以按项目录入待办，并在统计页查看完成情况</p>
      <button type="button" class="mt-2 rounded-xl bg-slate-900 dark:bg-blue-600 px-5 py-2.5 text-sm font-medium text-white dark:text-white transition-colors hover:bg-slate-700 dark:hover:bg-blue-500" @click="ui.openAddProject()">新建项目</button>
    </div>

    <div v-else class="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
      <ProjectCard
        v-for="project in store.state.projects"
        :key="project.id"
        :project="project"
        :class="[
          dragId === project.id ? 'opacity-40' : '',
          overId === project.id ? 'outline-2 outline-blue-500' : ''
        ]"
        @dragstart="onDragStart(project, $event)"
        @dragover.prevent="onDragOver(project)"
        @drop.prevent="onDrop(project)"
        @dragend="onDragEnd"
        @open="openProject"
      />
    </div>
    <p class="mt-4 text-xs text-slate-400 dark:text-slate-500">提示：拖拽项目卡片可调整显示顺序，甘特图分组顺序同步更新。</p>

    <ProjectTodosDialog
      :open="projectDialogOpen"
      :project="activeProject"
      @close="projectDialogOpen = false"
      @add-todo="openAddTodo"
      @edit-project="editProject"
      @edit-todo="editTodo"
      @delete-project="deleteProject"
    />
  </section>
</template>
