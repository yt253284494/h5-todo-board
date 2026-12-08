import { pool } from '../db.js'

const pad = (value) => String(value).padStart(2, '0')

// 查询某月全部完成记录；时间左闭右开，避免 DATETIME 边界漏数据
export async function findMonthCompletions(year, month) {
  const startDate = `${year}-${pad(month)}-01`
  const next = new Date(Date.UTC(year, month, 1))
  const endDate = `${next.getUTCFullYear()}-${pad(next.getUTCMonth() + 1)}-01`

  const [rows] = await pool.execute(
    `SELECT t.id,
            t.title,
            t.category,
            t.project_id AS projectId,
            p.name AS projectName,
            DATE_FORMAT(t.completed_at, '%Y-%m-%d') AS date,
            DATE_FORMAT(t.completed_at, '%Y-%m-%d %H:%i') AS completedAt
     FROM todos t
     JOIN projects p ON p.id = t.project_id
     WHERE t.is_done = 1
       AND t.completed_at >= :startDate
       AND t.completed_at < :endDate
     ORDER BY t.completed_at DESC, t.id DESC`,
    { startDate, endDate }
  )
  return rows
}

// 生成该月每一天，计数默认 0，前端折线图无需补点
export function buildMonthDays(year, month) {
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate()
  return Array.from({ length: daysInMonth }, (_, index) => {
    const day = index + 1
    return { date: `${year}-${pad(month)}-${pad(day)}`, day, count: 0 }
  })
}
