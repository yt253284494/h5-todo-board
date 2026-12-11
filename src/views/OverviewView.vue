<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import ProjectCard from '../components/project/ProjectCard.vue'
import ProjectTodosDialog from '../components/project/ProjectTodosDialog.vue'
import PeriodTodosDialog from '../components/project/PeriodTodosDialog.vue'
import PeriodSwitcher from '../components/base/PeriodSwitcher.vue'
import { useTodoStore } from '../stores/todoStore.ts'
import { useUiStore } from '../stores/uiStore.ts'
import { usePeriodStats } from '../stores/usePeriodStats.ts'
import type { ProjectView, Todo } from '../types/index.ts'
import { t } from '../i18n/index.ts'

const store = useTodoStore()
const ui = useUiStore()
const period = usePeriodStats()

const activeProject = ref<ProjectView | null>(null)
const projectDialogOpen = ref(false)
const periodTodosMode = ref<'done' | 'remaining'>('done')
const periodTodosOpen = ref(false)
const error = ref('')
const dragId = ref<number | string | null>(null)
const overId = ref<number | string | null>(null)
const touchDragId = ref<number | string | null>(null)
const touchOverId = ref<number | string | null>(null)
let touchGhost: HTMLElement | null = null
let touchOffset: { x: number; y: number } = { x: 0, y: 0 }

onMounted(() => {
  store.loadProjects()
  period.load()
})

// 待办变更后刷新周期统计缓存
watch(() => store.state.revision, () => period.load())

function openProject(project: ProjectView) {
  activeProject.value = project
  projectDialogOpen.value = true
}

function openPeriodTodos(mode: 'done' | 'remaining') {
  periodTodosMode.value = mode
  periodTodosOpen.value = true
}

function editProject(project: ProjectView) {
  ui.openEditProject(project)
}

function editTodo(todo: Todo) {
  ui.openEditTodo(todo)
}

function openAddTodo(projectId?: number) {
  ui.openAddTodo(projectId ?? null)
}

async function deleteProject(project: ProjectView) {
  if (!project) return
  error.value = ''
  try {
    await store.removeProject(project.id)
    projectDialogOpen.value = false
  } catch (caught: unknown) {
    error.value = caught instanceof Error ? caught.message : t('overview.deleteFail')
  }
}

function onDragStart(project: ProjectView, event: DragEvent) {
  dragId.value = project.id
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData('text/plain', String(project.id))
  }
}

function onDragOver(project: ProjectView) {
  overId.value = dragId.value && dragId.value !== project.id ? project.id : null
}

function onDragEnd() {
  dragId.value = null
  overId.value = null
}

async function reorderProjects(sourceId: number | string | null, targetId: number | string | null) {
  if (sourceId == null || targetId == null) return
  const ids = store.state.projects.map((project) => project.id)
  // dataset.projectId 是字符串，project.id 是数字，统一按数字比较
  const from = ids.findIndex((id) => Number(id) === Number(sourceId))
  const to = ids.findIndex((id) => Number(id) === Number(targetId))
  if (from < 0 || to < 0 || from === to) return
  ids.splice(to, 0, ids.splice(from, 1)[0])
  error.value = ''
  try {
    await store.reorderProjects(ids)
  } catch (caught: unknown) {
    error.value = caught instanceof Error ? caught.message : t('overview.sortFail')
    await store.loadProjects(true)
  }
}

async function onDrop(target: ProjectView) {
  const sourceId = dragId.value
  onDragEnd()
  await reorderProjects(sourceId, target.id)
}

function onTouchDragStart(event: TouchEvent, sourceId: number | string) {
  const touch = event.touches[0]
  if (!touch) return
  touchDragId.value = sourceId
  touchOverId.value = sourceId
  const card = document.querySelector(`[data-project-id="${sourceId}"]`)
  if (!card) return
  const rect = card.getBoundingClientRect()
  touchOffset = { x: touch.clientX - rect.left, y: touch.clientY - rect.top }
  const ghost = card.cloneNode(true) as HTMLElement
  ghost.classList.add('pointer-events-none', 'shadow-xl', 'opacity-90')
  Object.assign(ghost.style, {
    position: 'fixed',
    left: `${rect.left}px`,
    top: `${rect.top}px`,
    width: `${rect.width}px`,
    height: `${rect.height}px`,
    zIndex: '9999',
    pointerEvents: 'none'
  })
  document.body.appendChild(ghost)
  touchGhost = ghost
}

function onTouchDragMove(event: TouchEvent) {
  if (!touchDragId.value) return
  const touch = event.touches[0]
  if (!touch) return
  if (touchGhost) {
    touchGhost.style.left = `${touch.clientX - touchOffset.x}px`
    touchGhost.style.top = `${touch.clientY - touchOffset.y}px`
  }
  const under = document.elementFromPoint(touch.clientX, touch.clientY)
  const card = under?.closest?.('[data-project-id]') as HTMLElement | null
  const targetId = card?.dataset.projectId
  if (targetId && Number(targetId) !== Number(touchDragId.value)) touchOverId.value = targetId
}

async function onTouchDragEnd() {
  const sourceId = touchDragId.value
  const targetId = touchOverId.value
  touchDragId.value = null
  touchOverId.value = null
  if (touchGhost) {
    touchGhost.remove()
    touchGhost = null
  }
  await reorderProjects(sourceId, targetId)
}
</script>

<template>
  <section>
    <div class="mb-5 flex flex-wrap items-start justify-between gap-4">
      <div>
        <h2 class="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">{{ t('overview.title') }}</h2>
      </div>
      <PeriodSwitcher
        :dimension="period.dimension.value"
        :label="period.label.value"
        :is-current="period.isCurrent.value"
        @update:dimension="period.setDimension"
        @prev="period.shift(-1)"
        @next="period.shift(1)"
        @today="period.backToToday()"
      />
    </div>

    <div class="mb-6 grid max-w-xs grid-cols-2 gap-2">
      <button
        type="button"
        class="flex items-center justify-between rounded-lg bg-white dark:bg-slate-900 px-3 py-2.5 text-left shadow-sm ring-1 ring-slate-200 dark:ring-slate-600 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800 hover:ring-slate-300 dark:hover:ring-slate-500"
        :aria-label="t('overview.completedAria', { n: period.completedCount.value })"
        @click="openPeriodTodos('done')"
      >
        <span class="text-sm text-slate-500 dark:text-slate-300">{{ t('overview.completed') }}</span>
        <span class="text-2xl font-semibold tabular-nums text-slate-900 dark:text-slate-100">{{ period.completedCount.value }}</span>
      </button>
      <button
        type="button"
        class="flex items-center justify-between rounded-lg bg-blue-600 px-3 py-2.5 text-left shadow-sm transition-colors hover:bg-blue-700"
        :aria-label="t('overview.remainingAria', { n: period.remainingCount.value })"
        @click="openPeriodTodos('remaining')"
      >
        <span class="text-sm text-blue-100">{{ t('overview.remaining') }}</span>
        <span class="text-2xl font-semibold tabular-nums text-white">{{ period.remainingCount.value }}</span>
      </button>
    </div>

    <p v-if="error" class="mb-5 rounded-xl bg-rose-50 dark:bg-rose-500/20 px-4 py-3 text-sm text-rose-600 dark:text-rose-300">{{ error }}</p>

    <div v-if="store.state.loading && !store.state.projects.length" class="rounded-2xl bg-white dark:bg-slate-900 py-20 text-center text-sm text-slate-400 dark:text-slate-400 shadow-sm ring-1 ring-slate-200 dark:ring-slate-600">
      {{ t('common.loading') }}
    </div>

    <div v-else-if="!store.state.projects.length" class="flex flex-col items-center gap-3 py-20 text-center">
      <p class="text-base font-medium text-slate-700 dark:text-slate-300">{{ t('overview.emptyTitle') }}</p>
      <p class="text-sm text-slate-400 dark:text-slate-400">{{ t('overview.emptyHint') }}</p>
      <button type="button" class="mt-2 rounded-xl bg-slate-900 dark:bg-blue-600 px-5 py-2.5 text-sm font-medium text-white dark:text-white transition-colors hover:bg-slate-700 dark:hover:bg-blue-500" @click="ui.openAddProject()">{{ t('overview.newProject') }}</button>
    </div>

    <div v-else class="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
      <ProjectCard
        v-for="project in store.state.projects"
        :key="project.id"
        :project="project"
        :period-stats="period.projectStats.value.get(project.id) || { done: 0, remaining: 0 }"
        :class="[
          dragId === project.id || touchDragId === project.id ? 'opacity-40' : '',
          overId === project.id || touchOverId === project.id ? 'outline-2 outline-blue-500' : ''
        ]"
        @dragstart="onDragStart(project, $event)"
        @dragover.prevent="onDragOver(project)"
        @drop.prevent="onDrop(project)"
        @dragend="onDragEnd"
        @handle-touchstart="onTouchDragStart"
        @handle-touchmove="onTouchDragMove"
        @handle-touchend="onTouchDragEnd"
        @open="openProject"
      />
    </div>
    <p class="mt-4 text-xs text-slate-400 dark:text-slate-400">{{ t('card.dragListHint') }}</p>

    <ProjectTodosDialog
      :open="projectDialogOpen"
      :project="activeProject"
      @close="projectDialogOpen = false"
      @add-todo="openAddTodo"
      @edit-project="editProject"
      @edit-todo="editTodo"
      @delete-project="deleteProject"
    />
    <PeriodTodosDialog
      :open="periodTodosOpen"
      :mode="periodTodosMode"
      :todos="period.periodTodos.value"
      :projects="store.state.projects"
      :period-label="period.label.value"
      @close="periodTodosOpen = false"
      @edit-todo="editTodo"
    />
  </section>
</template>
