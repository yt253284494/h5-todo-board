import type {
  Project,
  Todo,
  Category,
  ProjectView,
  BackupSnapshot,
  ColorKey,
  GanttData,
  MonthStatsData,
  ProjectInput,
  TodoInput,
} from '../types/index.ts'
import { t } from '../i18n/index.ts'

// 纯浏览器模式：IndexedDB 作为本地存储引擎
//   projects:   keyPath=id(autoIncrement), index name(unique), index createdAt（sortOrder 用于卡片排序）
//   todos:      keyPath=id(autoIncrement), index projectId, index completedAt, index category, index priority, index plannedStart
//   categories: keyPath=name，用户添加的自定义标签，独立于待办持久化，可复用并随备份导出
// 删除采用软删除（deletedAt），回收站可恢复或彻底删除；常规查询自动过滤已删除记录。

import { nowText, normalizeDateTime, pad } from '../utils/datetime.ts'
import { normalizePriority, priorityRank } from '../utils/priority.ts'
import {
  PRESET_CATEGORIES,
  UNCATEGORIZED,
  CUSTOM_COLOR_KEYS,
  CATEGORY_COLOR_KEYS,
  defaultCategoryColor
} from '../utils/category.ts'

const DB_NAME = 'todo-board'
const DB_VERSION = 7
const PROJECTS = 'projects'
const TODOS = 'todos'
const CATEGORIES = 'categories'

let dbPromise: Promise<IDBDatabase> | null = null

function openDatabase(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise
  dbPromise = new Promise<IDBDatabase>((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error(t('err.noIndexedDB')))
      return
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION)
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(PROJECTS)) {
        const projects = db.createObjectStore(PROJECTS, { keyPath: 'id', autoIncrement: true })
        projects.createIndex('name', 'name', { unique: true })
        projects.createIndex('createdAt', 'createdAt')
      }
      if (!db.objectStoreNames.contains(TODOS)) {
        const todos = db.createObjectStore(TODOS, { keyPath: 'id', autoIncrement: true })
        todos.createIndex('projectId', 'projectId')
        todos.createIndex('completedAt', 'completedAt')
        todos.createIndex('category', 'category')
        todos.createIndex('priority', 'priority')
        todos.createIndex('plannedStart', 'plannedStart')
      }
      if (!db.objectStoreNames.contains(CATEGORIES)) {
        db.createObjectStore(CATEGORIES, { keyPath: 'name' })
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error(t('err.openDB')))
    request.onblocked = () => reject(new Error(t('err.dbBlocked')))
  })
  return dbPromise
}

// 统一事务封装：callback 返回 IDBRequest 时取其 result，否则事务完成后返回 undefined。
// 两个重载让读取调用直接得到 T，避免把事务结果误当作可能缺失的值。
function run<T>(
  storeNames: string | string[],
  mode: IDBTransactionMode,
  callback: (tx: IDBTransaction) => IDBRequest<T>,
): Promise<T>
function run(
  storeNames: string | string[],
  mode: IDBTransactionMode,
  callback: (tx: IDBTransaction) => void,
): Promise<void>
function run<T>(
  storeNames: string | string[],
  mode: IDBTransactionMode,
  callback: (tx: IDBTransaction) => IDBRequest<T> | void,
): Promise<T | undefined> {
  return openDatabase().then((db) => new Promise<T | undefined>((resolve, reject) => {
    const transaction = db.transaction(storeNames, mode)
    const request = callback(transaction) as IDBRequest<T> | undefined
    transaction.oncomplete = () => resolve(request?.result)
    transaction.onerror = () => reject(transaction.error ?? new Error(t('err.op')))
    transaction.onabort = () => reject(transaction.error ?? new Error(t('err.abort')))
  }))
}

const getProject = (id: number | string): Promise<Project | undefined> =>
  run<Project | undefined>([PROJECTS], 'readonly', (tx) => tx.objectStore(PROJECTS).get(Number(id)))
const getTodo = (id: number | string): Promise<Todo | undefined> =>
  run<Todo | undefined>([TODOS], 'readonly', (tx) => tx.objectStore(TODOS).get(Number(id)))

export async function listProjects(): Promise<ProjectView[]> {
  const [projects, todos] = await Promise.all([
    run<Project[]>([PROJECTS], 'readonly', (tx) => tx.objectStore(PROJECTS).getAll()),
    run<Todo[]>([TODOS], 'readonly', (tx) => tx.objectStore(TODOS).getAll())
  ])

  const counts = new Map<number | undefined, { total: number; remaining: number }>()
  for (const todo of todos) {
    if (todo.deletedAt) continue
    const current = counts.get(todo.projectId) ?? { total: 0, remaining: 0 }
    current.total += 1
    if (!todo.isDone) current.remaining += 1
    counts.set(todo.projectId, current)
  }

  return projects
    .filter((project) => !project.deletedAt)
    .map((project): ProjectView => ({
      id: project.id ?? 0,
      name: project.name,
      description: project.description,
      colorKey: project.colorKey,
      createdAt: project.createdAt,
      deletedAt: project.deletedAt ?? null,
      sortOrder: project.sortOrder,
      total: counts.get(project.id)?.total ?? 0,
      remaining: counts.get(project.id)?.remaining ?? 0
    }))
    .sort((a, b) => a.sortOrder - b.sortOrder || (b.id ?? 0) - (a.id ?? 0))
}

// 读取全部未删除待办，供周期统计在内存中按维度切分，避免翻页时反复查库
export async function listAllTodos(): Promise<Todo[]> {
  const rows = await run<Todo[]>([TODOS], 'readonly', (tx) => tx.objectStore(TODOS).getAll())
  return rows
    .filter((row) => !row.deletedAt)
    // 保留原归一化字段，并补全展示字段供周期明细弹窗按项目列出 todo
    .map((row) => ({
      ...row,
      isDone: Boolean(row.isDone),
      completedAt: row.completedAt ?? '',
      plannedEnd: row.plannedEnd ?? ''
    }))
}

export async function listProjectTodos(projectId: number | string): Promise<Todo[]> {
  const rows = await run<Todo[]>([TODOS], 'readonly', (tx) =>
    tx.objectStore(TODOS).index('projectId').getAll(Number(projectId))
  )
  return rows
    .filter((row) => !row.deletedAt)
    .map((row) => ({ ...row }))
    .sort((a, b) =>
      Number(a.isDone) - Number(b.isDone) ||
      priorityRank(a.priority) - priorityRank(b.priority) ||
      b.createdAt.localeCompare(a.createdAt) ||
      (b.id ?? 0) - (a.id ?? 0)
    )
}

export async function createProject({ name, description = '', colorKey = 'rose' }: ProjectInput): Promise<Project> {
  const cleanName = String(name ?? '').trim()
  const cleanDescription = String(description ?? '').trim().slice(0, 255)
  if (!cleanName || cleanName.length > 100) throw new Error(t('err.projectNameLen'))

  const rows = await run<Project[]>([PROJECTS], 'readonly', (tx) => tx.objectStore(PROJECTS).getAll())
  const duplicate = rows.find((row) => row.name === cleanName && !row.deletedAt)
  if (duplicate) throw new Error(t('err.projectExists'))

  const sortOrder = rows.reduce((min, row) => Math.min(min, row.sortOrder), 0) - 1
  const createdAt = nowText()
  const id = await run<IDBValidKey>([PROJECTS], 'readwrite', (tx) =>
    tx.objectStore(PROJECTS).add({
      name: cleanName,
      description: cleanDescription,
      colorKey,
      createdAt,
      sortOrder,
      deletedAt: null
    })
  )
  return { id: Number(id), name: cleanName, description: cleanDescription, colorKey, createdAt, sortOrder, deletedAt: null }
}

// 拖拽排序：按传入顺序重写 sortOrder
export async function reorderProjects(orderedIds: number[]): Promise<void> {
  const ids = orderedIds.map(Number)
  await run([PROJECTS], 'readwrite', (tx) => {
    const projects = tx.objectStore(PROJECTS)
    ids.forEach((id, index) => {
      const request = projects.get(id)
      request.onsuccess = () => {
        if (request.result) projects.put({ ...request.result, sortOrder: index })
      }
    })
  })
}

export async function updateProject(id: number | string, { name, description = '', colorKey = 'rose' }: ProjectInput): Promise<Project> {
  const numericId = Number(id)
  const existing = await getProject(numericId)
  if (!existing || existing.deletedAt) throw new Error(t('err.projectNotFound'))

  const cleanName = String(name ?? '').trim()
  const cleanDescription = String(description ?? '').trim().slice(0, 255)
  if (!cleanName || cleanName.length > 100) throw new Error(t('err.projectNameLen'))

  const duplicate = await run<Project | undefined>([PROJECTS], 'readonly', (tx) =>
    tx.objectStore(PROJECTS).index('name').get(cleanName)
  )
  if (duplicate && duplicate.id !== numericId && !duplicate.deletedAt) throw new Error(t('err.projectExists'))

  const updated = {
    ...existing,
    name: cleanName,
    description: cleanDescription,
    colorKey
  }
  await run<IDBValidKey>([PROJECTS], 'readwrite', (tx) => tx.objectStore(PROJECTS).put(updated))
  return updated
}

// 软删除：项目及其下所有待办标记 deletedAt，数据保留在回收站
export async function deleteProject(id: number | string): Promise<void> {
  const numericId = Number(id)
  const project = await getProject(numericId)
  if (!project || project.deletedAt) throw new Error(t('err.projectNotFound'))

  const deletedAt = nowText()
  await run([PROJECTS, TODOS], 'readwrite', (tx) => {
    const projects = tx.objectStore(PROJECTS)
    const todos = tx.objectStore(TODOS)
    const projectRequest = projects.get(numericId)
    projectRequest.onsuccess = () => {
      if (projectRequest.result) projects.put({ ...projectRequest.result, deletedAt })
    }
    const rowsRequest = todos.index('projectId').getAll(numericId)
    rowsRequest.onsuccess = () => {
      for (const row of rowsRequest.result) {
        if (!row.deletedAt) todos.put({ ...row, deletedAt })
      }
    }
  })
}

function cleanPlanned(value: unknown): string {
  const text = String(value ?? '').trim()
  return text ? (normalizeDateTime(text) || '') : ''
}

export async function createTodo({
  projectId,
  title,
  notes = '',
  category = '',
  priority = 'medium',
  plannedStart = '',
  plannedEnd = ''
}: TodoInput): Promise<Todo> {
  const numericProjectId = Number(projectId)
  const cleanTitle = String(title ?? '').trim()
  const cleanNotes = String(notes ?? '').trim().slice(0, 500)
  const cleanCategory = String(category ?? '').trim().slice(0, 30)
  const cleanPriority = normalizePriority(priority)
  const cleanStart = cleanPlanned(plannedStart)
  const cleanEnd = cleanPlanned(plannedEnd)
  if (!cleanTitle || cleanTitle.length > 200) throw new Error(t('err.todoTitleLen'))
  if (cleanStart && cleanEnd && cleanEnd < cleanStart) throw new Error(t('err.timeOrder'))

  const project = await getProject(numericProjectId)
  if (!numericProjectId || !project || project.deletedAt) throw new Error(t('err.projectMissing'))

  const createdAt = nowText()
  const id = await run<IDBValidKey>([TODOS], 'readwrite', (tx) =>
    tx.objectStore(TODOS).add({
      projectId: numericProjectId,
      title: cleanTitle,
      notes: cleanNotes,
      category: cleanCategory,
      priority: cleanPriority,
      plannedStart: cleanStart,
      plannedEnd: cleanEnd,
      isDone: false,
      completedAt: null,
      createdAt,
      deletedAt: null
    })
  )
  return {
    id: Number(id),
    projectId: numericProjectId,
    title: cleanTitle,
    notes: cleanNotes,
    category: cleanCategory,
    priority: cleanPriority,
    plannedStart: cleanStart,
    plannedEnd: cleanEnd,
    isDone: false,
    completedAt: null,
    createdAt,
    deletedAt: null
  }
}

export async function updateTodo(id: number | string, {
  projectId,
  title,
  notes = '',
  category = '',
  priority,
  plannedStart,
  plannedEnd
}: TodoInput): Promise<{ updated: Todo; previousProjectId: number | undefined }> {
  const numericId = Number(id)
  const existing = await getTodo(numericId)
  if (!existing || existing.deletedAt) throw new Error(t('err.todoNotFound'))

  const numericProjectId = Number(projectId ?? existing.projectId)
  const project = await getProject(numericProjectId)
  if (!numericProjectId || !project || project.deletedAt) throw new Error(t('err.projectMissing'))

  const cleanTitle = String(title ?? '').trim()
  if (!cleanTitle || cleanTitle.length > 200) throw new Error(t('err.todoTitleLen'))

  const cleanPriority = normalizePriority(priority ?? existing.priority)
  const cleanStart = plannedStart === undefined ? existing.plannedStart : cleanPlanned(plannedStart)
  const cleanEnd = plannedEnd === undefined ? existing.plannedEnd : cleanPlanned(plannedEnd)
  if (cleanStart && cleanEnd && cleanEnd < cleanStart) throw new Error(t('err.timeOrder'))

  const updated = {
    ...existing,
    projectId: numericProjectId,
    title: cleanTitle,
    notes: String(notes ?? '').trim().slice(0, 500),
    category: String(category ?? '').trim().slice(0, 30),
    priority: cleanPriority,
    plannedStart: cleanStart,
    plannedEnd: cleanEnd
  }
  await run<IDBValidKey>([TODOS], 'readwrite', (tx) => tx.objectStore(TODOS).put(updated))
  return { updated, previousProjectId: existing.projectId }
}

export async function updateTodoCompletion(id: number | string, isDone: boolean, completedAt?: string): Promise<{ updated: Todo; previousIsDone: boolean }> {
  const existing = await getTodo(id)
  if (!existing || existing.deletedAt) throw new Error(t('err.todoNotFound'))

  let cleanCompletedAt: string | null = null
  if (isDone) {
    cleanCompletedAt = normalizeDateTime(completedAt ?? nowText())
    if (!cleanCompletedAt) throw new Error(t('err.completedFormat'))
  }

  const updated = {
    ...existing,
    isDone: Boolean(isDone),
    completedAt: cleanCompletedAt
  }
  await run<IDBValidKey>([TODOS], 'readwrite', (tx) => tx.objectStore(TODOS).put(updated))
  return { updated, previousIsDone: Boolean(existing.isDone) }
}

// 软删除：单条待办标记 deletedAt
export async function deleteTodo(id: number | string): Promise<{ projectId: number; isDone: boolean }> {
  const numericId = Number(id)
  const existing = await getTodo(numericId)
  if (!existing || existing.deletedAt) throw new Error(t('err.todoNotFound'))
  await run([TODOS], 'readwrite', (tx) =>
    tx.objectStore(TODOS).put({ ...existing, deletedAt: nowText() })
  )
  return { projectId: existing.projectId, isDone: Boolean(existing.isDone) }
}

// 回收站：已删除项目（含其下已删除待办）+ 项目仍存在但被单独删除的待办
export async function listDeleted(): Promise<{
  projects: Array<Project & { todos: Todo[] }>
  todos: Todo[]
}> {
  const [projects, todos] = await Promise.all([
    run<Project[]>([PROJECTS], 'readonly', (tx) => tx.objectStore(PROJECTS).getAll()),
    run<Todo[]>([TODOS], 'readonly', (tx) => tx.objectStore(TODOS).getAll())
  ])

  const deletedProjects = projects
    .filter((project) => project.deletedAt)
    .map((project) => ({
      ...project,
      todos: todos
        .filter((todo) => todo.projectId === project.id && todo.deletedAt)
        .map((row) => ({ ...row }))
        .sort((a, b) => (b.deletedAt ?? '').localeCompare(a.deletedAt ?? ''))
    }))
    .sort((a, b) => (b.deletedAt ?? '').localeCompare(a.deletedAt ?? ''))

  const activeProjectIds = new Set(projects.filter((project) => !project.deletedAt).map((project) => project.id))
  const orphanTodos = todos
    .filter((todo) => todo.deletedAt && activeProjectIds.has(todo.projectId))
    .map((row) => ({ ...row }))
    .sort((a, b) => (b.deletedAt ?? '').localeCompare(a.deletedAt ?? ''))

  return { projects: deletedProjects, todos: orphanTodos }
}

export async function restoreProject(id: number | string): Promise<void> {
  const numericId = Number(id)
  const project = await getProject(numericId)
  if (!project?.deletedAt) throw new Error(t('err.projectNotInRecycle'))

  const conflict = await run<Project | undefined>([PROJECTS], 'readonly', (tx) =>
    tx.objectStore(PROJECTS).index('name').get(project.name)
  )
  if (conflict && conflict.id !== numericId) throw new Error(t('err.restoreNameConflict'))

  await run([PROJECTS, TODOS], 'readwrite', (tx) => {
    const projects = tx.objectStore(PROJECTS)
    const todos = tx.objectStore(TODOS)
    projects.put({ ...project, deletedAt: null })
    const rowsRequest = todos.index('projectId').getAll(numericId)
    rowsRequest.onsuccess = () => {
      for (const row of rowsRequest.result) {
        if (row.deletedAt) todos.put({ ...row, deletedAt: null })
      }
    }
  })
}

// 恢复待办时若所属项目仍在回收站，一并恢复项目，避免数据不可见
export async function restoreTodo(id: number | string): Promise<void> {
  const numericId = Number(id)
  const todo = await getTodo(numericId)
  if (!todo?.deletedAt) throw new Error(t('err.todoNotInRecycle'))
  const project = await getProject(todo.projectId)

  await run([PROJECTS, TODOS], 'readwrite', (tx) => {
    const todos = tx.objectStore(TODOS)
    const projects = tx.objectStore(PROJECTS)
    todos.put({ ...todo, deletedAt: null })
    if (project?.deletedAt) {
      const request = projects.get(project.id!)
      request.onsuccess = () => {
        if (request.result?.deletedAt) projects.put({ ...request.result, deletedAt: null })
      }
    }
  })
}

export async function purgeProject(id: number | string): Promise<void> {
  const numericId = Number(id)
  if (!(await getProject(numericId))) throw new Error(t('err.projectNotFound'))
  await run([PROJECTS, TODOS], 'readwrite', (tx) => {
    tx.objectStore(PROJECTS).delete(numericId)
    const request = tx.objectStore(TODOS).index('projectId').getAllKeys(numericId)
    request.onsuccess = () => {
      for (const key of request.result) tx.objectStore(TODOS).delete(key)
    }
  })
}

export async function purgeTodo(id: number | string): Promise<void> {
  const numericId = Number(id)
  if (!(await getTodo(numericId))) throw new Error(t('err.todoNotFound'))
  await run([TODOS], 'readwrite', (tx) => tx.objectStore(TODOS).delete(numericId))
}

// 自定义标签：名称即主键，独立于待办持久化；颜色由用户选择，旧记录按名称 hash 兜底
export async function listCategories(): Promise<Category[]> {
  const rows = await run<Category[]>([CATEGORIES], 'readonly', (tx) => tx.objectStore(CATEGORIES).getAll())
  return rows
    .map((row) => ({
      name: row.name,
      color: CATEGORY_COLOR_KEYS.includes(row.color) ? row.color : defaultCategoryColor(row.name),
      createdAt: row.createdAt
    }))
    .sort((a, b) => (a.createdAt ?? '').localeCompare(b.createdAt ?? '') || a.name.localeCompare(b.name))
}

export async function createCategory(name: string, color?: ColorKey): Promise<Category & { existed: boolean }> {
  const cleanName = String(name ?? '').trim().slice(0, 30)
  if (!cleanName || cleanName === UNCATEGORIZED) throw new Error(t('err.tagNameLen'))
  if (PRESET_CATEGORIES.some((item) => item.name === cleanName)) throw new Error(t('err.builtinTag'))

  const cleanColor: ColorKey = color && CUSTOM_COLOR_KEYS.includes(color) ? color : defaultCategoryColor(cleanName) as ColorKey
  const existing = await run<Category | undefined>([CATEGORIES], 'readonly', (tx) => tx.objectStore(CATEGORIES).get(cleanName))
  if (existing) {
    // 同名再次添加视为改色，避免用户删掉重建而丢失标签引用
    const updated = { ...existing, color: cleanColor }
    if (existing.color !== cleanColor) {
      await run<IDBValidKey>([CATEGORIES], 'readwrite', (tx) => tx.objectStore(CATEGORIES).put(updated))
    }
    return { ...updated, existed: true }
  }

  const createdAt = nowText()
  await run<IDBValidKey>([CATEGORIES], 'readwrite', (tx) =>
    tx.objectStore(CATEGORIES).add({ name: cleanName, color: cleanColor, createdAt })
  )
  return { name: cleanName, color: cleanColor, createdAt, existed: false }
}

export async function deleteCategory(name: string): Promise<void> {
  await run([CATEGORIES], 'readwrite', (tx) => tx.objectStore(CATEGORIES).delete(String(name ?? '').trim()))
}

// 导出全部数据（含回收站记录），供用户备份
export async function exportSnapshot(): Promise<BackupSnapshot> {
  const [projects, todos, categories] = await Promise.all([
    run<Project[]>([PROJECTS], 'readonly', (tx) => tx.objectStore(PROJECTS).getAll()),
    run<Todo[]>([TODOS], 'readonly', (tx) => tx.objectStore(TODOS).getAll()),
    run<Category[]>([CATEGORIES], 'readonly', (tx) => tx.objectStore(CATEGORIES).getAll())
  ])
  return {
    projects: projects
      .map((row) => ({ ...row }))
      .sort((a, b) => a.sortOrder - b.sortOrder || (b.id ?? 0) - (a.id ?? 0)),
    todos: todos
      .map((row) => ({ ...row }))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || (b.id ?? 0) - (a.id ?? 0)),
    categories: categories
      .map((row) => ({
        name: row.name,
        color: CATEGORY_COLOR_KEYS.includes(row.color) ? row.color : defaultCategoryColor(row.name),
        createdAt: row.createdAt
      }))
      .sort((a, b) => (a.createdAt ?? '').localeCompare(b.createdAt ?? '') || a.name.localeCompare(b.name))
  }
}

// 合并导入备份：重新分配 id 避免与现有数据冲突，同名项目加后缀保证 name 唯一索引成立。
// 自定义标签按名称去重追加；单事务写入全部仓库，失败则整体回滚。
export async function importSnapshot({ projects, todos, categories = [] }: BackupSnapshot) {
  // 双重保险：即使调用方传入已删除记录，也不写入数据库
  const activeProjects = projects.filter((row) => row && !row.deletedAt)
  const activeProjectIds = new Set(activeProjects.map((row) => row.id))
  const activeTodos = todos.filter(
    (row) => row && !row.deletedAt && activeProjectIds.has(row.projectId)
  )
  const [existingProjects, existingTodos, existingCategories] = await Promise.all([
    run<Project[]>([PROJECTS], 'readonly', (tx) => tx.objectStore(PROJECTS).getAll()),
    run<Todo[]>([TODOS], 'readonly', (tx) => tx.objectStore(TODOS).getAll()),
    run<Category[]>([CATEGORIES], 'readonly', (tx) => tx.objectStore(CATEGORIES).getAll())
  ])

  const usedNames = new Set(existingProjects.map((row) => row.name))
  let nextProjectId = existingProjects.reduce((max, row) => Math.max(max, Number(row.id) || 0), 0) + 1
  let nextTodoId = existingTodos.reduce((max, row) => Math.max(max, Number(row.id) || 0), 0) + 1
  const minSortOrder = existingProjects.reduce((min, row) => Math.min(min, row.sortOrder), 0)

  const idMap = new Map<number | undefined, number>()
  const renamed: Array<{ from: string; to: string }> = []
  const preparedProjects = activeProjects.map((row, index) => {
    let name = row.name
    if (usedNames.has(name)) {
      const base = `${name} (导入)`
      name = base
      let suffix = 2
      while (usedNames.has(name)) name = `${base}${suffix++}`
      renamed.push({ from: row.name, to: name })
    }
    usedNames.add(name)
    const id = nextProjectId++
    idMap.set(row.id, id)
    return {
      ...row,
      id,
      name,
      description: row.description ?? '',
      colorKey: row.colorKey ?? 'rose',
      sortOrder: minSortOrder - 1 - index,
      deletedAt: row.deletedAt ?? null
    }
  })

  const preparedTodos = activeTodos.map((row) => ({
    ...row,
    id: nextTodoId++,
    projectId: idMap.get(row.projectId) ?? row.projectId,
    notes: row.notes ?? '',
    category: row.category ?? '',
    priority: normalizePriority(row.priority),
    plannedStart: row.plannedStart ?? '',
    plannedEnd: row.plannedEnd ?? '',
    isDone: Boolean(row.isDone),
    completedAt: row.completedAt ?? null,
    deletedAt: row.deletedAt ?? null
  }))

  const usedCategoryNames = new Set([
    ...existingCategories.map((row) => row.name),
    ...PRESET_CATEGORIES.map((item) => item.name)
  ])
  const preparedCategories: Category[] = []
  for (const row of categories) {
    const name = String(row?.name ?? '').trim().slice(0, 30)
    if (!name || name === UNCATEGORIZED || usedCategoryNames.has(name)) continue
    usedCategoryNames.add(name)
    preparedCategories.push({
      name,
      color: CATEGORY_COLOR_KEYS.includes(row?.color) ? row.color : defaultCategoryColor(name),
      createdAt: row?.createdAt || nowText()
    })
  }

  await run([PROJECTS, TODOS, CATEGORIES], 'readwrite', (tx) => {
    const projectsStore = tx.objectStore(PROJECTS)
    const todosStore = tx.objectStore(TODOS)
    const categoriesStore = tx.objectStore(CATEGORIES)
    for (const project of preparedProjects) projectsStore.add(project)
    for (const todo of preparedTodos) todosStore.add(todo)
    for (const category of preparedCategories) categoriesStore.add(category)
  })

  return {
    projectCount: preparedProjects.length,
    todoCount: preparedTodos.length,
    categoryCount: preparedCategories.length,
    renamed
  }
}

// 甘特图：返回与指定月份有交集的待办，按项目分组。
// 条形区间为「预计开始 → 预计结束」，已完成的改用实际完成时间作为终点。
export async function getGanttData(year: number, month: number): Promise<GanttData> {
  const prefix = `${year}-${pad(month)}-`
  const daysInMonth = new Date(year, month, 0).getDate()
  const monthStart = `${prefix}01`
  const monthEnd = `${prefix}${pad(daysInMonth)}`

  // 两条索引范围查询取并集：
  //   plannedStart <= 月末 —— 覆盖有预计开始的待办（含跨月延续）
  //   completedAt 落在当月 —— 覆盖无预计开始、但当月完成的待办（索引不收录 undefined 字段）
  const [projects, byStart, byCompletion] = await Promise.all([
    run<Project[]>([PROJECTS], 'readonly', (tx) => tx.objectStore(PROJECTS).getAll()),
    run<Todo[]>([TODOS], 'readonly', (tx) =>
      tx.objectStore(TODOS).index('plannedStart').getAll(IDBKeyRange.upperBound(`${prefix}\uffff`))
    ),
    run<Todo[]>([TODOS], 'readonly', (tx) =>
      tx.objectStore(TODOS).index('completedAt').getAll(IDBKeyRange.bound(prefix, `${prefix}\uffff`))
    )
  ])

  const seen = new Set<number | undefined>()
  const todos = [...byStart, ...byCompletion].filter((todo) => {
    if (seen.has(todo.id)) return false
    seen.add(todo.id)
    return true
  })

  const relevant = todos
    .filter((todo) => {
      if (todo.deletedAt) return false
      const start = todo.plannedStart?.slice(0, 10) || ''
      const end = (todo.isDone ? todo.completedAt : todo.plannedEnd)?.slice(0, 10) || ''
      if (!start && !end) return false
      const rangeStart = start || end
      const rangeEnd = end || start
      return rangeStart <= monthEnd && rangeEnd >= monthStart
    })
    .map((todo) => ({
      id: todo.id,
      title: todo.title,
      projectId: todo.projectId,
      category: todo.category ?? '',
      priority: normalizePriority(todo.priority),
      isDone: Boolean(todo.isDone),
      plannedStart: todo.plannedStart ?? '',
      plannedEnd: todo.plannedEnd ?? '',
      completedAt: todo.completedAt ?? ''
    }))

  const groups = projects
    .filter((project) => !project.deletedAt)
    .sort((a, b) => a.sortOrder - b.sortOrder || (b.id ?? 0) - (a.id ?? 0))
    .map((project) => ({
      id: project.id ?? 0,
      name: project.name,
      colorKey: project.colorKey,
      todos: relevant
        .filter((todo) => todo.projectId === project.id)
        .sort((a, b) => {
          const aStart = a.plannedStart || a.completedAt || ''
          const bStart = b.plannedStart || b.completedAt || ''
          return aStart.localeCompare(bStart) || (a.id ?? 0) - (b.id ?? 0)
        })
    }))
    .filter((group) => group.todos.length > 0)

  return { year, month, daysInMonth, prefix, groups }
}

export async function getMonthStats(year: number, month: number): Promise<MonthStatsData> {
  const prefix = `${year}-${pad(month)}-`

  // 只读取当月完成的待办，避免全表扫描。
  const [projects, todos] = await Promise.all([
    run<Project[]>([PROJECTS], 'readonly', (tx) => tx.objectStore(PROJECTS).getAll()),
    run<Todo[]>([TODOS], 'readonly', (tx) =>
      tx.objectStore(TODOS).index('completedAt').getAll(IDBKeyRange.bound(prefix, `${prefix}\uffff`))
    )
  ])

  const projectNames = new Map<number | undefined, string>(projects.map((project) => [project.id, project.name]))

  const completions = todos
    .filter((todo) => !todo.deletedAt && todo.isDone && todo.completedAt?.startsWith(prefix))
    .map((todo) => ({
      id: todo.id,
      title: todo.title,
      category: todo.category ?? '',
      priority: normalizePriority(todo.priority),
      plannedStart: todo.plannedStart ?? '',
      plannedEnd: todo.plannedEnd ?? '',
      projectId: todo.projectId,
      projectName: projectNames.get(todo.projectId) ?? '',
      date: (todo.completedAt ?? '').slice(0, 10),
      completedAt: todo.completedAt ?? ''
    }))
    .sort((a, b) => b.completedAt.localeCompare(a.completedAt) || (b.id ?? 0) - (a.id ?? 0))

  const counts = new Map<string, number>()
  const byCategory = new Map<string, Record<string, number>>()
  const byPriority = new Map<string, Record<string, number>>()
  for (const item of completions) {
    counts.set(item.date, (counts.get(item.date) ?? 0) + 1)
    const categoryBuckets = byCategory.get(item.date) ?? Object.create(null)
    byCategory.set(item.date, categoryBuckets)
    const category = item.category || '未分类'
    categoryBuckets[category] = (categoryBuckets[category] ?? 0) + 1

    const priorityBuckets = byPriority.get(item.date) ?? Object.create(null)
    byPriority.set(item.date, priorityBuckets)
    priorityBuckets[item.priority] = (priorityBuckets[item.priority] ?? 0) + 1
  }

  const daysInMonth = new Date(year, month, 0).getDate()
  const days = Array.from({ length: daysInMonth }, (_, index) => {
    const date = `${prefix}${pad(index + 1)}`
    return {
      date,
      day: index + 1,
      count: counts.get(date) ?? 0,
      byCategory: byCategory.get(date) ?? {},
      byPriority: byPriority.get(date) ?? {}
    }
  })

  return { year, month, days, completions }
}
