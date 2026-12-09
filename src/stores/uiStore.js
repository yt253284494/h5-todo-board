import { reactive } from 'vue'

const state = reactive({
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
    openEditProject: (project) => { state.editingProject = project; state.addProjectOpen = true },
    closeAddProject: () => { state.addProjectOpen = false; state.editingProject = null },
    openAddTodo: (projectId = null) => {
      state.editingTodo = null
      state.addTodoProjectId = projectId
      state.addTodoOpen = true
    },
    openEditTodo: (todo) => {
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
