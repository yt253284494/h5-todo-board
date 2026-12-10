import { reactive } from 'vue'
import type { ProjectView, Todo } from '../types/index.ts'

interface UiState {
  addProjectOpen: boolean
  editingProject: ProjectView | null
  addTodoOpen: boolean
  addTodoProjectId: number | null
  editingTodo: Todo | null
  guideOpen: boolean
  importOpen: boolean
}

const state = reactive<UiState>({
  addProjectOpen: false,
  editingProject: null,
  addTodoOpen: false,
  addTodoProjectId: null,
  editingTodo: null,
  guideOpen: false,
  importOpen: false
})

export function useUiStore() {
  return {
    state,
    openAddProject: () => { state.editingProject = null; state.addProjectOpen = true },
    openEditProject: (project: ProjectView) => { state.editingProject = project; state.addProjectOpen = true },
    closeAddProject: () => { state.addProjectOpen = false; state.editingProject = null },
    openAddTodo: (projectId: number | null = null) => {
      state.editingTodo = null
      state.addTodoProjectId = projectId
      state.addTodoOpen = true
    },
    openEditTodo: (todo: Todo | null) => {
      state.editingTodo = todo
      state.addTodoProjectId = todo?.projectId ?? null
      state.addTodoOpen = true
    },
    closeAddTodo: () => { state.addTodoOpen = false; state.editingTodo = null },
    openGuide: () => { state.guideOpen = true },
    closeGuide: () => { state.guideOpen = false },
    openImport: () => { state.importOpen = true },
    closeImport: () => { state.importOpen = false }
  }
}
