import { Router } from 'express'
import * as todos from '../repositories/todoRepository.js'
import * as projects from '../repositories/projectRepository.js'

const router = Router()

router.post('/', async (req, res) => {
  const { projectId, title, notes = '', category = '' } = req.body ?? {}
  const cleanTitle = typeof title === 'string' ? title.trim() : ''
  const cleanCategory = typeof category === 'string' ? category.trim().slice(0, 30) : ''

  if (!cleanTitle || cleanTitle.length > 200) {
    return res.status(400).json({ success: false, message: '待办标题需为 1-200 个字符' })
  }
  if (!projectId || Number.isNaN(Number(projectId))) {
    return res.status(400).json({ success: false, message: '请选择所属项目' })
  }
  if (!(await projects.findById(projectId))) {
    return res.status(404).json({ success: false, message: '所属项目不存在' })
  }

  const created = await todos.create({
    projectId,
    title: cleanTitle,
    notes: String(notes).trim().slice(0, 500),
    category: cleanCategory
  })
  res.status(201).json({ success: true, data: created })
})

router.patch('/:id/completion', async (req, res) => {
  const { isDone } = req.body ?? {}
  if (typeof isDone !== 'boolean') {
    return res.status(400).json({ success: false, message: 'isDone 必须为布尔值' })
  }
  if (!(await todos.findById(req.params.id))) {
    return res.status(404).json({ success: false, message: '待办不存在' })
  }

  const updated = await todos.setCompletion(req.params.id, isDone)
  res.json({ success: true, data: updated })
})

router.delete('/:id', async (req, res) => {
  const removed = await todos.remove(req.params.id)
  if (!removed) {
    return res.status(404).json({ success: false, message: '待办不存在' })
  }
  res.json({ success: true })
})

export default router
