// 领域类型：与 IndexedDB 记录、导入备份格式一一对应。
// 时间统一为 'yyyy-MM-dd HH:mm:ss' 文本；deletedAt / completedAt 为 null 表示未设置。

export type Priority = 'urgent' | 'high' | 'medium' | 'low'

export type ColorKey =
  | 'rose' | 'orange' | 'amber' | 'emerald' | 'cyan' | 'blue' | 'violet'
  | 'indigo' | 'red' | 'pink' | 'fuchsia' | 'lime' | 'teal' | 'sky'
  | 'slate'

export type PeriodDim = 'week' | 'month'

export interface Project {
  id?: number
  name: string
  description: string
  colorKey: ColorKey
  createdAt: string
  sortOrder: number
  deletedAt: string | null
}

export interface Todo {
  id?: number
  projectId: number
  title: string
  notes: string
  category: string
  priority: Priority
  plannedStart: string
  plannedEnd: string
  isDone: boolean
  completedAt: string | null
  createdAt: string
  deletedAt: string | null
}

export interface Category {
  name: string
  color: ColorKey
  createdAt?: string
}

// store 中的项目视图：在 Project 基础上附加统计字段
export interface ProjectView extends Project {
  id: number
  total: number
  remaining: number
}

// period.js / gantt / stats 共用的分组结构
export interface TodoGroup {
  key: string
  label: string
  items: Todo[]
}

// 备份/导入格式：app + version + 三个集合 + 可选导出时间
export interface BackupSnapshot {
  projects: Project[]
  todos: Todo[]
  categories: Category[]
}

export interface BackupPayload extends BackupSnapshot {
  app: 'Todo Board'
  version: 1
  exportedAt?: string
}

export interface ImportSummary {
  projectCount: number
  todoCount: number
  categoryCount: number
  exportedAt: string
}

export interface ImportError {
  path: string
  message: string
}

export interface ImportValidation {
  ok: boolean
  errors: ImportError[]
  snapshot: BackupSnapshot | null
  summary: ImportSummary | null
}

export interface PeriodRange {
  start: string
  end: string
}

// 总览周期明细弹窗的项目内聚合维度
export type AggregateMode = 'priority' | 'category'

// 数据层新增/更新入参：可选字段由 data 层清洗并补默认值
export interface ProjectInput {
  name: string
  description?: string
  colorKey?: ColorKey
}

export interface TodoInput {
  projectId: number | string
  title: string
  notes?: string
  category?: string
  priority: Priority
  plannedStart: string
  plannedEnd: string
}

// 统计图表的甘特数据（按项目分组，条形区间为计划或完成时间）
export interface GanttTodo {
  id?: number
  title: string
  projectId: number
  category: string
  priority: Priority
  isDone: boolean
  plannedStart: string
  plannedEnd: string
  completedAt: string
}

export interface GanttGroup {
  id: number
  name: string
  colorKey: ColorKey
  todos: GanttTodo[]
}

export interface GanttData {
  year: number
  month: number
  daysInMonth: number
  prefix: string
  groups: GanttGroup[]
}

// 统计页：某天完成项（含所属项目名），字段与 getMonthStats 输出一致
export interface CompletionItem {
  id?: number
  title: string
  category: string
  priority: Priority
  plannedStart: string
  plannedEnd: string
  projectId: number
  projectName: string
  date: string
  completedAt: string
}

// 统计页：日历格子
export interface CalendarDay {
  date: string
  day: number
  count: number
  byCategory?: Record<string, number>
  byPriority?: Record<string, number>
}

// 统计页：折线图每日完成数
export interface DayCount {
  date: string
  count: number
}

export interface MonthStatsData {
  year: number
  month: number
  days: CalendarDay[]
  completions: CompletionItem[]
}
