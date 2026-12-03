import express from 'express'
import cors from 'cors'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import projectRoutes from './routes/projects.js'
import todoRoutes from './routes/todos.js'
import statsRoutes from './routes/stats.js'

const app = express()
const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

app.use(cors())
app.use(express.json())

app.get('/api/health', (req, res) => {
  res.json({ success: true, data: { status: 'ok' } })
})
app.use('/api/projects', projectRoutes)
app.use('/api/todos', todoRoutes)
app.use('/api/stats', statsRoutes)
app.use('/api', (req, res) => {
  res.status(404).json({ success: false, message: '接口不存在' })
})

// 生产模式：同一端口托管构建产物
app.use(express.static(path.join(rootDir, 'dist')))

app.use((error, req, res, next) => {
  console.error(error)
  res.status(500).json({ success: false, message: '服务器内部错误' })
})

const port = Number(process.env.PORT || 3000)
app.listen(port, () => {
  console.log(`Todo API ready at http://127.0.0.1:${port}`)
})
