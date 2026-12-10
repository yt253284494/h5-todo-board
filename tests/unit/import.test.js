import test from 'node:test'
import assert from 'node:assert/strict'
import { validateImport } from '../../src/utils/import.ts'

const base = {
  app: 'Todo Board',
  version: 1,
  exportedAt: '2026-12-10 10:00:00',
  categories: []
}
const project = (id, name, deletedAt = null) => ({
  id, name, description: '', colorKey: 'blue',
  createdAt: '2026-12-01 09:00:00', sortOrder: id, deletedAt
})
const todo = (id, projectId, title, deletedAt = null) => ({
  id, projectId, title, notes: '', category: '开发', priority: 'medium',
  plannedStart: '', plannedEnd: '', isDone: false, completedAt: null,
  createdAt: '2026-12-01 09:00:00', deletedAt
})
const payloadWith = (overrides) => ({ ...base, ...overrides })

test('validateImport: 完整合法备份通过', () => {
  const result = validateImport(JSON.stringify(payloadWith({
    projects: [project(1, '项目甲')],
    todos: [todo(1, 1, '待办甲')]
  })))
  assert.equal(result.ok, true, JSON.stringify(result.errors))
  assert.equal(result.snapshot.projects.length, 1)
  assert.equal(result.summary.projectCount, 1)
  assert.equal(result.summary.todoCount, 1)
})

test('validateImport: 过滤已删除记录及所属项目已删除的待办', () => {
  const result = validateImport(JSON.stringify(payloadWith({
    projects: [project(1, '保留项目'), project(2, '已删项目', '2026-12-02 09:00:00')],
    todos: [todo(1, 1, '保留待办'), todo(2, 1, '已删待办', '2026-12-02 09:00:00'), todo(3, 2, '已删项目下的待办')]
  })))
  assert.equal(result.ok, true, JSON.stringify(result.errors))
  assert.deepEqual(result.snapshot.projects.map((row) => row.id), [1])
  assert.deepEqual(result.snapshot.todos.map((row) => row.id), [1])
  assert.equal(result.summary.projectCount, 1)
  assert.equal(result.summary.todoCount, 1)
  assert.equal('deletedProjectCount' in result.summary, false)
  assert.equal('deletedTodoCount' in result.summary, false)
})

test('validateImport: 已删除记录的字段错误不阻断导入', () => {
  const result = validateImport(JSON.stringify(payloadWith({
    projects: [project(1, '保留项目'), { ...project(2, '坏记录', '2026-12-02 09:00:00'), name: 123 }],
    todos: [todo(1, 1, '待办甲')]
  })))
  assert.equal(result.ok, true, JSON.stringify(result.errors))
})

test('validateImport: 有效记录的错误仍被精确拦截', () => {
  const result = validateImport(JSON.stringify(payloadWith({
    projects: [project(1, '项目甲')],
    todos: [{ ...todo(1, 1, '待办甲'), title: 123 }]
  })))
  assert.equal(result.ok, false)
  assert.ok(result.errors.some((error) => error.path === 'todos[0].title'), JSON.stringify(result.errors))
})

test('validateImport: JSON 语法错误与根类型错误', () => {
  const broken = validateImport('{"app":')
  assert.equal(broken.ok, false)
  assert.equal(broken.errors[0].path, '文件')
  const root = validateImport('[]')
  assert.equal(root.ok, false)
  assert.equal(root.errors[0].path, '根')
})

test('validateImport: 旧备份可缺 categories', () => {
  const { categories: _ignored, ...legacy } = base
  const result = validateImport(JSON.stringify({ ...legacy, projects: [], todos: [] }))
  assert.equal(result.ok, true, JSON.stringify(result.errors))
  assert.deepEqual(result.snapshot.categories, [])
})

test('validateImport: 重复 id / 重名 / 非法优先级均报错', () => {
  const result = validateImport(JSON.stringify(payloadWith({
    projects: [project(1, '项目甲'), project(1, '项目甲')],
    todos: [todo(1, 1, '待办甲'), { ...todo(2, 1, '待办乙'), priority: 'unknown' }]
  })))
  assert.equal(result.ok, false)
  const paths = result.errors.map((error) => error.path)
  assert.ok(paths.includes('projects[1].id'))
  assert.ok(paths.includes('projects[1].name'))
  assert.ok(paths.includes('todos[1].priority'))
})

test('validateImport: 拒绝不支持的版本号', () => {
  const result = validateImport(JSON.stringify(payloadWith({ version: 2, projects: [], todos: [] })))
  assert.equal(result.ok, false)
  assert.ok(result.errors.some((error) => error.path === 'version'))
})
