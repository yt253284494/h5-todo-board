import { http } from './client.js'

export const createTodo = (payload) => http.post('/todos', payload)
export const updateTodoCompletion = (id, isDone) => http.patch(`/todos/${id}/completion`, { isDone })
export const deleteTodo = (id) => http.delete(`/todos/${id}`)
