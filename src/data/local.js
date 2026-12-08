// 纯浏览器模式：IndexedDB 作为本地存储引擎
// Schema（对应 db/schema.sql 的关系结构，由 onupgradeneeded 建库）：
//   projects: keyPath=id(autoIncrement), index name(unique), index createdAt
//   todos:    keyPath=id(autoIncrement), index projectId, index completedAt, index category
// 删除项目时在同一事务内级联删除其待办，模拟 InnoDB 外键 ON DELETE CASCADE。
// v2：新增 todos.category 字段与索引（无需迁移数据，旧记录按空类别处理）。

const DB_NAME = 'todo-board'
const DB_VERSION = 2
const PROJECTS = 'projects'
const TODOS = 'todos'

const pad = (value) => String(value).padStart(2, '0')

function nowText(date = new Date()) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ` +
    `${pad(date.getHours())}:${pad(date.getMinutes())}`
}

let dbPromise = null

function openDatabase() {
  if (dbPromise) return dbPromise
  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('当前浏览器不支持 IndexedDB'))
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
      } else {
        const todos = request.transaction.objectStore(TODOS)
        if (!todos.indexNames.contains('category')) todos.createIndex('category', 'category')
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('打开本地数据库失败'))
    request.onblocked = () => reject(new Error('本地数据库被其他标签页占用，请关闭后重试'))
  })
  return dbPromise
}

function run(storeNames, mode, callback) {
  return openDatabase().then((db) => new Promise((resolve, reject) => {
    const transaction = db.transaction(storeNames, mode)
    const request = callback(transaction)
    transaction.oncomplete = () => resolve(request ? request.result : undefined)
    transaction.onerror = () => reject(transaction.error ?? new Error('本地数据库操作失败'))
    transaction.onabort = () => reject(transaction.error ?? new Error('本地数据库操作已中止'))
  }))
}

const getProject = (id) => run([PROJECTS], 'readonly', (tx) => tx.objectStore(PROJECTS).get(Number(id)))
const getTodo = (id) => run([TODOS], 'readonly', (tx) => tx.objectStore(TODOS).get(Number(id)))

function normalizeTodo(row) {
  return {
    id: row.id,
    projectId: row.projectId,
    title: row.title,
    notes: row.notes ?? '',
    category: row.category ?? '',
    isDone: Boolean(row.isDone),
    completedAt: row.completedAt ?? null,
    createdAt: row.createdAt
  }
}

export async function listProjects() {
  const [projects, todos] = await Promise.all([
    run([PROJECTS], 'readonly', (tx) => tx.objectStore(PROJECTS).getAll()),
    run([TODOS], 'readonly', (tx) => tx.objectStore(TODOS).getAll())
  ])

  const counts = new Map()
  for (const todo of todos) {
    const current = counts.get(todo.projectId) ?? { total: 0, remaining: 0 }
    current.total += 1
    if (!todo.isDone) current.remaining += 1
    counts.set(todo.projectId, current)
  }

  return projects
    .map((project) => ({
      id: project.id,
      name: project.name,
      description: project.description ?? '',
      colorKey: project.colorKey ?? 'blue',
      createdAt: project.createdAt,
      total: counts.get(project.id)?.total ?? 0,
      remaining: counts.get(project.id)?.remaining ?? 0
    }))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id - a.id)
}

export async function listProjectTodos(projectId) {
  const rows = await run([TODOS], 'readonly', (tx) =>
    tx.objectStore(TODOS).index('projectId').getAll(Number(projectId))
  )
  return rows
    .map(normalizeTodo)
    .sort((a, b) =>
      Number(a.isDone) - Number(b.isDone) ||
      b.createdAt.localeCompare(a.createdAt) ||
      b.id - a.id
    )
}

export async function createProject({ name, description = '', colorKey = 'blue' }) {
  const cleanName = String(name ?? '').trim()
  const cleanDescription = String(description ?? '').trim().slice(0, 255)
  if (!cleanName || cleanName.length > 100) throw new Error('项目名称需为 1-100 个字符')

  const duplicate = await run([PROJECTS], 'readonly', (tx) =>
    tx.objectStore(PROJECTS).index('name').get(cleanName)
  )
  if (duplicate) throw new Error('项目名称已存在')

  const createdAt = nowText()
  const id = await run([PROJECTS], 'readwrite', (tx) =>
    tx.objectStore(PROJECTS).add({
      name: cleanName,
      description: cleanDescription,
      colorKey,
      createdAt
    })
  )
  return { id, name: cleanName, description: cleanDescription, colorKey, createdAt }
}

export async function deleteProject(id) {
  const numericId = Number(id)
  if (!(await getProject(numericId))) throw new Error('项目不存在')

  await run([PROJECTS, TODOS], 'readwrite', (tx) => {
    tx.objectStore(PROJECTS).delete(numericId)
    const keys = tx.objectStore(TODOS).index('projectId').getAllKeys(numericId)
    keys.onsuccess = () => {
      for (const key of keys.result) tx.objectStore(TODOS).delete(key)
    }
  })
}

export async function createTodo({ projectId, title, notes = '', category = '' }) {
  const numericProjectId = Number(projectId)
  const cleanTitle = String(title ?? '').trim()
  const cleanNotes = String(notes ?? '').trim().slice(0, 500)
  const cleanCategory = String(category ?? '').trim().slice(0, 30)
  if (!cleanTitle || cleanTitle.length > 200) throw new Error('待办标题需为 1-200 个字符')
  if (!numericProjectId || !(await getProject(numericProjectId))) throw new Error('所属项目不存在')

  const createdAt = nowText()
  const id = await run([TODOS], 'readwrite', (tx) =>
    tx.objectStore(TODOS).add({
      projectId: numericProjectId,
      title: cleanTitle,
      notes: cleanNotes,
      category: cleanCategory,
      isDone: false,
      completedAt: null,
      createdAt
    })
  )
  return {
    id,
    projectId: numericProjectId,
    title: cleanTitle,
    notes: cleanNotes,
    category: cleanCategory,
    isDone: false,
    completedAt: null,
    createdAt
  }
}

export async function updateTodoCompletion(id, isDone) {
  const existing = await getTodo(id)
  if (!existing) throw new Error('待办不存在')

  const updated = {
    ...normalizeTodo(existing),
    isDone: Boolean(isDone),
    completedAt: isDone ? nowText() : null
  }
  await run([TODOS], 'readwrite', (tx) => tx.objectStore(TODOS).put(updated))
  return updated
}

export async function deleteTodo(id) {
  const numericId = Number(id)
  if (!(await getTodo(numericId))) throw new Error('待办不存在')
  await run([TODOS], 'readwrite', (tx) => tx.objectStore(TODOS).delete(numericId))
}

export async function getMonthStats(year, month) {
  const [projects, todos] = await Promise.all([
    run([PROJECTS], 'readonly', (tx) => tx.objectStore(PROJECTS).getAll()),
    run([TODOS], 'readonly', (tx) => tx.objectStore(TODOS).getAll())
  ])

  const projectNames = new Map(projects.map((project) => [project.id, project.name]))
  const prefix = `${year}-${pad(month)}-`

  const completions = todos
    .filter((todo) => todo.isDone && todo.completedAt?.startsWith(prefix))
    .map((todo) => ({
      id: todo.id,
      title: todo.title,
      category: todo.category ?? '',
      projectId: todo.projectId,
      projectName: projectNames.get(todo.projectId) ?? '',
      date: todo.completedAt.slice(0, 10),
      completedAt: todo.completedAt
    }))
    .sort((a, b) => b.completedAt.localeCompare(a.completedAt) || b.id - a.id)

  const counts = new Map()
  const byCategory = new Map()
  for (const item of completions) {
    counts.set(item.date, (counts.get(item.date) ?? 0) + 1)
    const buckets = byCategory.get(item.date) ?? Object.create(null)
    byCategory.set(item.date, buckets)
    const category = item.category || '未分类'
    buckets[category] = (buckets[category] ?? 0) + 1
  }

  const daysInMonth = new Date(year, month, 0).getDate()
  const days = Array.from({ length: daysInMonth }, (_, index) => {
    const date = `${prefix}${pad(index + 1)}`
    return {
      date,
      day: index + 1,
      count: counts.get(date) ?? 0,
      byCategory: byCategory.get(date) ?? {}
    }
  })

  return { year, month, days, completions }
}
