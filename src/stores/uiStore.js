import { reactive } from 'vue'

const state = reactive({
  addProjectOpen: false,
  addTodoOpen: false,
  addTodoProjectId: null
})

export function useUiStore() {
  return {
    state,
    openAddProject: () => { state.addProjectOpen = true },
    closeAddProject: () => { state.addProjectOpen = false },
    openAddTodo: (projectId = null) => {
      state.addTodoProjectId = projectId
      state.addTodoOpen = true
    },
    closeAddTodo: () => { state.addTodoOpen = false }
  }
}
