import { computed, reactive } from 'vue'
import * as data from '../data/local.ts'
import { setCustomCategoryColors } from '../utils/category.ts'
import type {
  BackupSnapshot,
  Category,
  ColorKey,
  Project,
  ProjectInput,
  ProjectView,
  TodoInput,
} from '../types/index.ts'

interface TodoState {
  projects: ProjectView[]
  categories: Category[]
  loading: boolean
  error: string
  revision: number
}

const state = reactive<TodoState>({
  projects: [],
  categories: [],
  loading: false,
  error: '',
  revision: 0
})

let loaded = false

function findProject(id: number | string): ProjectView | undefined {
  return state.projects.find((project) => project.id === Number(id))
}

function adjustCounts(id: number | string, totalDelta: number, remainingDelta: number): void {
  const project = findProject(id)
  if (!project) return
  project.total += totalDelta
  project.remaining += remainingDelta
}

function toProjectView(project: Project): ProjectView {
  return {
    id: project.id ?? 0,
    name: project.name,
    description: project.description,
    colorKey: project.colorKey,
    createdAt: project.createdAt,
    deletedAt: project.deletedAt ?? null,
    sortOrder: project.sortOrder,
    total: 0,
    remaining: 0
  }
}

function insertProject(project: Project): void {
  const view = toProjectView(project)
  const index = state.projects.findIndex((item) =>
    item.sortOrder > view.sortOrder || (item.sortOrder === view.sortOrder && item.id < view.id)
  )
  if (index < 0) state.projects.push(view)
  else state.projects.splice(index, 0, view)
}

export function useTodoStore() {
  const remainingTotal = computed(() =>
    state.projects.reduce((sum, project) => sum + project.remaining, 0)
  )

  async function loadProjects(force = false) {
    if (state.loading || (loaded && !force)) return
    state.loading = true
    state.error = ''
    try {
      const [projects, categories] = await Promise.all([
        data.listProjects(),
        data.listCategories()
      ])
      state.projects = projects
      state.categories = categories
      setCustomCategoryColors(categories)
      loaded = true
    } catch (error: unknown) {
      state.error = error instanceof Error ? error.message : String(error)
    } finally {
      state.loading = false
    }
  }

  async function addProject(payload: ProjectInput) {
    const created = await data.createProject(payload)
    insertProject(created as Project)
    return created
  }

  async function editProject(id: number | string, payload: ProjectInput) {
    const updated = await data.updateProject(id, payload)
    const project = findProject(id)
    if (project) {
      project.name = updated.name
      project.description = updated.description
      project.colorKey = updated.colorKey
    }
    state.revision += 1
    return updated
  }

  async function removeProject(id: number | string) {
    await data.deleteProject(id)
    const index = state.projects.findIndex((project) => project.id === Number(id))
    if (index >= 0) state.projects.splice(index, 1)
    state.revision += 1
  }

  async function reorderProjects(orderedIds: Array<number | string>) {
    await data.reorderProjects(orderedIds.map(Number))
    const map = new Map(state.projects.map((project) => [project.id, project]))
    const reordered = orderedIds
      .map(Number)
      .map((id, index) => {
        const project = map.get(id)
        if (project) project.sortOrder = index
        return project
      })
      .filter((project): project is ProjectView => Boolean(project))
    if (reordered.length === state.projects.length) {
      state.projects.splice(0, state.projects.length, ...reordered)
    }
    state.revision += 1
  }

  async function addCategory(name: string, color: ColorKey) {
    const created = await data.createCategory(name, color)
    const { existed, ...saved } = created
    const index = state.categories.findIndex((item) => item.name === saved.name)
    if (index >= 0) state.categories.splice(index, 1, { ...state.categories[index], ...saved })
    else state.categories.push(saved)
    state.categories.sort((a, b) =>
      (a.createdAt ?? '').localeCompare(b.createdAt ?? '') || a.name.localeCompare(b.name)
    )
    setCustomCategoryColors(state.categories)
    return created
  }

  async function removeCategory(name: string) {
    await data.deleteCategory(name)
    const index = state.categories.findIndex((item) => item.name === name)
    if (index >= 0) state.categories.splice(index, 1)
    setCustomCategoryColors(state.categories)
  }

  async function addTodo(payload: TodoInput) {
    const created = await data.createTodo(payload)
    adjustCounts(created.projectId, 1, 1)
    state.revision += 1
    return created
  }

  async function editTodo(id: number | string, payload: TodoInput) {
    const { updated, previousProjectId } = await data.updateTodo(id, payload)
    const previousId = Number(previousProjectId)
    const nextId = Number(updated.projectId)
    if (previousId !== nextId) {
      const remainingDelta = updated.isDone ? 0 : 1
      adjustCounts(previousId, -1, -remainingDelta)
      adjustCounts(nextId, 1, remainingDelta)
    }
    state.revision += 1
    return updated
  }

  async function toggleTodo(id: number | string, isDone: boolean, completedAt = '') {
    const { updated, previousIsDone } = await data.updateTodoCompletion(id, isDone, completedAt)
    // 仅在完成态真正翻转时调整剩余数；仅修改完成时间（true -> true）不应重复扣减
    if (previousIsDone !== Boolean(updated.isDone)) {
      adjustCounts(updated.projectId, 0, updated.isDone ? -1 : 1)
    }
    state.revision += 1
    return updated
  }

  async function removeTodo(id: number | string) {
    const removed = await data.deleteTodo(id)
    adjustCounts(removed.projectId, -1, removed.isDone ? 0 : -1)
    state.revision += 1
  }

  async function importAll(snapshot: BackupSnapshot) {
    const result = await data.importSnapshot(snapshot)
    await loadProjects(true)
    state.revision += 1
    return result
  }

  return {
    state,
    remainingTotal,
    loadProjects,
    addProject,
    editProject,
    removeProject,
    reorderProjects,
    addCategory,
    removeCategory,
    addTodo,
    editTodo,
    toggleTodo,
    removeTodo,
    importAll
  }
}
