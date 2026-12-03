import { pool } from '../db.js'

const WITH_STATS = `
  SELECT p.id,
         p.name,
         p.description,
         p.color_key AS colorKey,
         DATE_FORMAT(p.created_at, '%Y-%m-%d %H:%i') AS createdAt,
         COUNT(t.id) AS total,
         SUM(CASE WHEN t.is_done = 0 THEN 1 ELSE 0 END) AS remaining
  FROM projects p
  LEFT JOIN todos t ON t.project_id = p.id
`

export async function findAllWithStats() {
  const [rows] = await pool.execute(`
    ${WITH_STATS}
    GROUP BY p.id, p.name, p.description, p.color_key, p.created_at
    ORDER BY p.created_at DESC, p.id DESC
  `)
  return rows.map((row) => ({
    ...row,
    total: Number(row.total),
    remaining: Number(row.remaining)
  }))
}

export async function findById(id) {
  const [rows] = await pool.execute(
    `SELECT id, name, description, color_key AS colorKey
     FROM projects WHERE id = :id`,
    { id }
  )
  return rows[0] ?? null
}

export async function create({ name, description, colorKey }) {
  const [result] = await pool.execute(
    `INSERT INTO projects (name, description, color_key)
     VALUES (:name, :description, :colorKey)`,
    { name, description, colorKey }
  )
  return findById(result.insertId)
}

export async function remove(id) {
  const [result] = await pool.execute('DELETE FROM projects WHERE id = :id', { id })
  return result.affectedRows > 0
}
