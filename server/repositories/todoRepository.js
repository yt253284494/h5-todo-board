import { pool } from '../db.js'

const TODO_FIELDS = `
  SELECT t.id,
         t.project_id AS projectId,
         t.title,
         t.notes,
         t.category,
         t.is_done AS isDone,
         DATE_FORMAT(t.completed_at, '%Y-%m-%d %H:%i') AS completedAt,
         DATE_FORMAT(t.created_at, '%Y-%m-%d %H:%i') AS createdAt
  FROM todos t
`

function normalize(row) {
  return row ? { ...row, isDone: Boolean(row.isDone) } : null
}

export async function findByProjectId(projectId) {
  const [rows] = await pool.execute(
    `${TODO_FIELDS}
     WHERE t.project_id = :projectId
     ORDER BY t.is_done ASC, t.created_at DESC, t.id DESC`,
    { projectId }
  )
  return rows.map(normalize)
}

export async function findById(id) {
  const [rows] = await pool.execute(`${TODO_FIELDS} WHERE t.id = :id`, { id })
  return normalize(rows[0])
}

export async function create({ projectId, title, notes, category = '' }) {
  const [result] = await pool.execute(
    `INSERT INTO todos (project_id, title, notes, category)
     VALUES (:projectId, :title, :notes, :category)`,
    { projectId, title, notes, category }
  )
  return findById(result.insertId)
}

// 完成时间由数据库 NOW() 生成，取消完成时清空，保证时间基准统一
export async function setCompletion(id, isDone) {
  const flag = isDone ? 1 : 0
  await pool.execute(
    `UPDATE todos
     SET is_done = :done, completed_at = IF(:flag = 1, NOW(), NULL)
     WHERE id = :id`,
    { done: flag, flag, id }
  )
  return findById(id)
}

export async function remove(id) {
  const [result] = await pool.execute('DELETE FROM todos WHERE id = :id', { id })
  return result.affectedRows > 0
}
