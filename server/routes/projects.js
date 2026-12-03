import { Router } from 'express'
import * as projects from '../repositories/projectRepository.js'
import * as todos from '../repositories/todoRepository.js'

const router = Router()
const COLOR_KEYS = new Set(['blue', 'violet', 'emerald', 'amber', 'rose', 'cyan', 'indigo'])

router.get('/', async (req, res) => {
  res.json({ success: true, data: await projects.findAllWithStats() })
})

router.get('/:id/todos', async (req, res) => {
  if (!(await projects.findById(req.params.id))) {
    return res.status(404).json({ success: false, message: '项目不存在' })
  }
  res.json({ success: true, data: await todos.findByProjectId(req.params.id) })
})

router.post('/', async (req, res) => {
  const { name, description = '', colorKey = 'blue' } = req.body ?? {}
  const cleanName = typeof name === 'string' ? name.trim() : ''

  if (!cleanName || cleanName.length > 100) {
    return res.status(400).json({ success: false, message: '项目名称需为 1-100 个字符' })
  }
  if (!COLOR_KEYS.has(colorKey)) {
    return res.status(400).json({ success: false, message: '配色不合法' })
  }

  try {
    const created = await projects.create({
      name: cleanName,
      description: String(description).trim().slice(0, 255),
      colorKey
    })
    res.status(201).json({ success: true, data: created })
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ success: false, message: '项目名称已存在' })
    }
    throw error
  }
})

router.delete('/:id', async (req, res) => {
  const removed = await projects.remove(req.params.id)
  if (!removed) {
    return res.status(404).json({ success: false, message: '项目不存在' })
  }
  res.json({ success: true })
})

export default router
