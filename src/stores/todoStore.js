import { computed, reactive } from 'vue'
import * as projectsApi from '../api/projects.js'
import * as todosApi from '../api/todos.js'

const state = reactive({
  projects: [],
  loading: false,
  error: '',
  revision: 0
})

let loaded = false

export function useTodoStore() {
  const remainingTotal = computed(() =>
    state.projects.reduce((sum, project) => sum + project.remaining, 0)
  )

  async function loadProjects(force = false) {
    if (state.loading || (loaded && !force)) return
    state.loading = true
    state.error = ''
    try {
      state.projects = await projectsApi.listProjects()
      loaded = true
    } catch (error) {
      state.error = error.message
    } finally {
      state.loading = false
    }
  }

  async function addProject(payload) {
    const created = await projectsApi.createProject(payload)
    await loadProjects(true)
    return created
  }

  async function removeProject(id) {
    await projectsApi.deleteProject(id)
    state.revision += 1
    await loadProjects(true)
  }

  async function addTodo(payload) {
    const created = await todosApi.createTodo(payload)
    state.revision += 1
    await loadProjects(true)
    return created
  }

  async function toggleTodo(id, isDone) {
    const updated = await todosApi.updateTodoCompletion(id, isDone)
    state.revision += 1
    await loadProjects(true)
    return updated
  }

  async function removeTodo(id) {
    await todosApi.deleteTodo(id)
    state.revision += 1
    await loadProjects(true)
  }

  return {
    state,
    remainingTotal,
    loadProjects,
    addProject,
    removeProject,
    addTodo,
    toggleTodo,
    removeTodo
  }
}
