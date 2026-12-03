import * as projectsApi from '../api/projects.js'
import * as todosApi from '../api/todos.js'
import * as statsApi from '../api/stats.js'
import { dataMode } from './mode.js'
import * as local from './local.js'

// 两种实现输出结构完全一致，上层无需感知底层存储
const remote = {
  listProjects: projectsApi.listProjects,
  listProjectTodos: projectsApi.listProjectTodos,
  createProject: projectsApi.createProject,
  deleteProject: projectsApi.deleteProject,
  createTodo: todosApi.createTodo,
  updateTodoCompletion: todosApi.updateTodoCompletion,
  deleteTodo: todosApi.deleteTodo,
  getMonthStats: statsApi.getMonthStats
}

const implementation = () => (dataMode.value === 'remote' ? remote : local)

export const listProjects = (...args) => implementation().listProjects(...args)
export const listProjectTodos = (...args) => implementation().listProjectTodos(...args)
export const createProject = (...args) => implementation().createProject(...args)
export const deleteProject = (...args) => implementation().deleteProject(...args)
export const createTodo = (...args) => implementation().createTodo(...args)
export const updateTodoCompletion = (...args) => implementation().updateTodoCompletion(...args)
export const deleteTodo = (...args) => implementation().deleteTodo(...args)
export const getMonthStats = (...args) => implementation().getMonthStats(...args)
