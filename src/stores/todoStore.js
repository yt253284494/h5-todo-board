import { computed, reactive } from 'vue'
import * as data from '../data/local.js'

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
      state.projects = await data.listProjects()
      loaded = true
    } catch (error) {
      state.error = error.message
    } finally {
      state.loading = false
    }
  }

  async function addProject(payload) {
    const created = await data.createProject(payload)
    await loadProjects(true)
    return created
  }

  async function editProject(id, payload) {
    const updated = await data.updateProject(id, payload)
    state.revision += 1
    await loadProjects(true)
    return updated
  }

  async function removeProject(id) {
    await data.deleteProject(id)
    state.revision += 1
    await loadProjects(true)
  }

  async function reorderProjects(orderedIds) {
    await data.reorderProjects(orderedIds)
    await loadProjects(true)
  }

  async function addTodo(payload) {
    const created = await data.createTodo(payload)
    state.revision += 1
    await loadProjects(true)
    return created
  }

  async function editTodo(id, payload) {
    const updated = await data.updateTodo(id, payload)
    state.revision += 1
    await loadProjects(true)
    return updated
  }

  async function toggleTodo(id, isDone, completedAt) {
    const updated = await data.updateTodoCompletion(id, isDone, completedAt)
    state.revision += 1
    await loadProjects(true)
    return updated
  }

  async function removeTodo(id) {
    await data.deleteTodo(id)
    state.revision += 1
    await loadProjects(true)
  }

  return {
    state,
    remainingTotal,
    loadProjects,
    addProject,
    editProject,
    removeProject,
    reorderProjects,
    addTodo,
    editTodo,
    toggleTodo,
    removeTodo
  }
}
