import { http } from './client.js'

export const listProjects = () => http.get('/projects')
export const listProjectTodos = (projectId) => http.get(`/projects/${projectId}/todos`)
export const createProject = (payload) => http.post('/projects', payload)
export const deleteProject = (id) => http.delete(`/projects/${id}`)
