import type { BackupSnapshot, ImportError, ImportValidation } from '../types/index.ts'
// 导入备份：结构校验与精确错误提示
// 校验只做结构判断，不修改数据；错误一次性全部收集，路径精确到字段。
import { PRIORITIES } from './priority.ts'
import { ALL_COLOR_KEYS } from './theme.ts'
import { PRESET_CATEGORIES, UNCATEGORIZED, CATEGORY_COLOR_KEYS } from './category.ts'
import { normalizeDateTime } from './datetime.ts'

type RawRow = Record<string, unknown>

const PRIORITY_KEYS: ReadonlySet<unknown> = new Set(PRIORITIES.map((item) => item.key))
const COLOR_KEY_SET: ReadonlySet<unknown> = new Set(ALL_COLOR_KEYS)
const CATEGORY_COLOR_SET: ReadonlySet<unknown> = new Set(CATEGORY_COLOR_KEYS)
const APP_NAME = 'Todo Board'
const SUPPORTED_VERSION = 1

function isRow(value: unknown): value is RawRow {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function isPositiveInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value > 0
}

function typeName(value: unknown): string {
  if (value === null) return 'null'
  if (Array.isArray(value)) return 'array'
  return typeof value
}

function brief(value: unknown): string {
  const text = JSON.stringify(value)
  if (text === undefined) return String(value)
  return text.length > 60 ? `${text.slice(0, 60)}…` : text
}

export function validateImport(text: string): ImportValidation {
  const errors: ImportError[] = []
  const fail = (path: string, expected: string, value: unknown): void => {
    const detail = value === undefined ? 'undefined（字段缺失）' : `${typeName(value)} ${brief(value)}`
    errors.push({ path, message: `应为${expected}，实际为 ${detail}` })
  }
  const complain = (path: string, message: string): void => {
    errors.push({ path, message })
  }

  let payload: RawRow | null = null
  try {
    payload = JSON.parse(text) as RawRow
  } catch (caught: unknown) {
    const message = caught instanceof Error ? caught.message : String(caught)
    return {
      ok: false,
      errors: [{ path: '文件', message: `JSON 语法错误：${message}` }],
      snapshot: null,
      summary: null
    }
  }

  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    return {
      ok: false,
      errors: [{ path: '根', message: `应为 JSON 对象，实际为 ${typeName(payload)}` }],
      snapshot: null,
      summary: null
    }
  }

  const checkTime = (
    path: string,
    value: unknown,
    { allowEmpty = false, allowNull = false }: { allowEmpty?: boolean; allowNull?: boolean } = {},
  ): void => {
    if (allowNull && value === null) return
    if (typeof value !== 'string') {
      fail(path, allowNull ? '时间字符串或 null' : '时间字符串', value)
      return
    }
    if (allowEmpty && value === '') return
    if (!normalizeDateTime(value)) complain(path, `时间格式应为 yyyy-MM-dd HH:mm:ss，实际为 ${brief(value)}`)
  }

  const checkString = (
    path: string,
    value: unknown,
    { min = 0, max = Infinity }: { min?: number; max?: number } = {},
  ): void => {
    if (typeof value !== 'string') {
      fail(path, '字符串', value)
      return
    }
    const upper = max === Infinity ? '不限' : String(max)
    if (value.length < min || value.length > max) {
      complain(path, `长度应为 ${min}-${upper} 个字符，实际为 ${value.length}`)
    }
  }

  const checkNumber = (path: string, value: unknown): void => {
    if (typeof value !== 'number' || !Number.isFinite(value)) fail(path, '数字', value)
  }

  const checkBoolean = (path: string, value: unknown): void => {
    if (typeof value !== 'boolean') fail(path, '布尔值', value)
  }

  const checkEnum = (path: string, value: unknown, set: ReadonlySet<unknown>, label: string): void => {
    if (!set.has(value)) complain(path, `应为${label}之一（${[...set].join(' / ')}），实际为 ${brief(value)}`)
  }

  // 顶层标识
  if (payload.app !== APP_NAME) fail('app', `"${APP_NAME}"`, payload.app)
  if (payload.version !== SUPPORTED_VERSION) {
    complain('version', `不支持的备份版本 ${brief(payload.version)}，当前仅支持 ${SUPPORTED_VERSION}`)
  }

  const projectsOk = Array.isArray(payload.projects)
  const todosOk = Array.isArray(payload.todos)
  const categoriesOk = payload.categories === undefined || Array.isArray(payload.categories)
  if (!projectsOk) fail('projects', '数组', payload.projects)
  if (!todosOk) fail('todos', '数组', payload.todos)
  if (!categoriesOk) fail('categories', '数组（可选，旧备份可缺失）', payload.categories)
  const allProjects: unknown[] = projectsOk ? (payload.projects as unknown[]) : []
  const allTodos: unknown[] = todosOk ? (payload.todos as unknown[]) : []
  const categories: unknown[] = categoriesOk ? ((payload.categories ?? []) as unknown[]) : []
  // 已删除记录不参与导入，也不参与校验；待办所属项目被删除时同样跳过
  const projects = allProjects.filter((row): row is RawRow => isRow(row) && !row.deletedAt)
  const activeProjectIds = new Set<unknown>(projects.map((row) => row.id))
  const todos = allTodos.filter(
    (row): row is RawRow => isRow(row) && !row.deletedAt && activeProjectIds.has(row.projectId),
  )

  // 项目
  const projectIdIndex = new Map<unknown, number>()
  const projectNames = new Map<string, number>()
  projects.forEach((row, index) => {
    const path = `projects[${index}]`
    if (!isRow(row)) {
      fail(path, '对象', row)
      return
    }
    if (!isPositiveInteger(row.id)) fail(`${path}.id`, '正整数', row.id)
    else if (projectIdIndex.has(row.id)) {
      complain(`${path}.id`, `与 projects[${projectIdIndex.get(row.id)}].id 重复（${row.id}）`)
    } else projectIdIndex.set(row.id, index)

    checkString(`${path}.name`, row.name, { min: 1, max: 100 })
    if (typeof row.name === 'string' && row.name) {
      if (projectNames.has(row.name)) complain(`${path}.name`, `与 projects[${projectNames.get(row.name)}].name 重名（${brief(row.name)}）`)
      else projectNames.set(row.name, index)
    }
    checkString(`${path}.description`, row.description, { max: 255 })
    checkEnum(`${path}.colorKey`, row.colorKey, COLOR_KEY_SET, '颜色')
    checkTime(`${path}.createdAt`, row.createdAt)
    checkNumber(`${path}.sortOrder`, row.sortOrder)
    checkTime(`${path}.deletedAt`, row.deletedAt, { allowNull: true })
  })

  // 待办
  const todoIdIndex = new Map<unknown, number>()
  todos.forEach((row, index) => {
    const path = `todos[${index}]`
    if (!isRow(row)) {
      fail(path, '对象', row)
      return
    }
    if (!isPositiveInteger(row.id)) fail(`${path}.id`, '正整数', row.id)
    else if (todoIdIndex.has(row.id)) {
      complain(`${path}.id`, `与 todos[${todoIdIndex.get(row.id)}].id 重复（${row.id}）`)
    } else todoIdIndex.set(row.id, index)

    if (!isPositiveInteger(row.projectId)) fail(`${path}.projectId`, '正整数', row.projectId)
    else if (!projectIdIndex.has(row.projectId)) {
      complain(`${path}.projectId`, `引用了不存在的项目 id ${row.projectId}（projects 中无此 id）`)
    }

    checkString(`${path}.title`, row.title, { min: 1, max: 200 })
    checkString(`${path}.notes`, row.notes, { max: 500 })
    checkString(`${path}.category`, row.category, { max: 30 })
    checkEnum(`${path}.priority`, row.priority, PRIORITY_KEYS, '优先级')
    checkTime(`${path}.plannedStart`, row.plannedStart, { allowEmpty: true })
    checkTime(`${path}.plannedEnd`, row.plannedEnd, { allowEmpty: true })
    if (typeof row.plannedStart === 'string' && row.plannedStart &&
        typeof row.plannedEnd === 'string' && row.plannedEnd && row.plannedEnd < row.plannedStart) {
      complain(`${path}.plannedEnd`, `早于预计开始时间 ${row.plannedStart}`)
    }
    checkBoolean(`${path}.isDone`, row.isDone)
    checkTime(`${path}.completedAt`, row.completedAt, { allowNull: true })
    checkTime(`${path}.createdAt`, row.createdAt)
    checkTime(`${path}.deletedAt`, row.deletedAt, { allowNull: true })
  })

  // 自定义标签（可选字段，旧备份可缺失）
  const categoryIndex = new Map<string, string>(PRESET_CATEGORIES.map((item) => [item.name, '内置标签']))
  categories.forEach((row, index) => {
    const path = `categories[${index}]`
    if (!isRow(row)) {
      fail(path, '对象', row)
      return
    }
    checkString(`${path}.name`, row.name, { min: 1, max: 30 })
    if (typeof row.name === 'string' && row.name) {
      if (row.name === UNCATEGORIZED) complain(`${path}.name`, `不能是保留名称「${UNCATEGORIZED}」`)
      else if (categoryIndex.has(row.name)) {
        complain(`${path}.name`, `与${categoryIndex.get(row.name)}重名（${brief(row.name)}）`)
      } else categoryIndex.set(row.name, `${path}.name`)
    }
    if (row.color !== undefined) checkEnum(`${path}.color`, row.color, CATEGORY_COLOR_SET, '标签颜色')
    checkTime(`${path}.createdAt`, row.createdAt)
  })

  // 校验通过时行结构已由上方逐字段确认，安全收窄为领域类型
  const snapshot = errors.length === 0
    ? ({ projects, todos, categories } as unknown as BackupSnapshot)
    : null

  return {
    ok: errors.length === 0,
    errors,
    snapshot,
    summary: {
      projectCount: projects.length,
      todoCount: todos.length,
      categoryCount: categories.length,
      exportedAt: typeof payload.exportedAt === 'string' ? payload.exportedAt : ''
    }
  }
}
