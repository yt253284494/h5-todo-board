import { createHarness } from './harness.mjs'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const h = createHarness('import')
let failed = false

const backup = {
  app: 'Todo Board',
  version: 1,
  exportedAt: '2026-12-10 10:00:00',
  categories: [{ name: '自定义标签', color: 'rose', createdAt: '2026-12-01 09:00:00' }],
  projects: [
    { id: 1, name: '导入项目甲', description: '', colorKey: 'blue', createdAt: '2026-12-01 09:00:00', sortOrder: 0, deletedAt: null },
    { id: 2, name: '导入已删项目', description: '', colorKey: 'rose', createdAt: '2026-12-01 09:00:00', sortOrder: 1, deletedAt: '2026-12-02 09:00:00' }
  ],
  todos: [
    { id: 1, projectId: 1, title: '导入待办甲', notes: '', category: '自定义标签', priority: 'high', plannedStart: '', plannedEnd: '2026-12-20 18:00:00', isDone: false, completedAt: null, createdAt: '2026-12-01 09:00:00', deletedAt: null },
    { id: 2, projectId: 1, title: '导入已删待办', notes: '', category: '', priority: 'low', plannedStart: '', plannedEnd: '', isDone: false, completedAt: null, createdAt: '2026-12-01 09:00:00', deletedAt: '2026-12-02 09:00:00' },
    { id: 3, projectId: 2, title: '已删项目下的待办', notes: '', category: '', priority: 'low', plannedStart: '', plannedEnd: '', isDone: false, completedAt: null, createdAt: '2026-12-01 09:00:00', deletedAt: null }
  ]
}

try {
  await h.boot()
  // 清空初始库
  await h.seed(`(() => {
    const req = indexedDB.open('todo-board', 7)
    req.onsuccess = () => {
      const db = req.result
      const tx = db.transaction(['projects','todos','categories'], 'readwrite')
      tx.objectStore('projects').clear()
      tx.objectStore('todos').clear()
      tx.objectStore('categories').clear()
      tx.oncomplete = () => { window.__seeded = true }
    }
    localStorage.setItem('todo-board-theme', 'light')
    return true
  })()`)

  const backupPath = resolve(h.ROOT, 'tests/e2e/fixtures/import-backup.json')
  const { writeFile, mkdir } = await import('node:fs/promises')
  await mkdir(resolve(h.ROOT, 'tests/e2e/fixtures'), { recursive: true })
  await writeFile(backupPath, JSON.stringify(backup), 'utf8')
  h.check('备份夹具已生成', readFileSync(backupPath, 'utf8').includes('导入项目甲'))

  await h.evaluate(`(() => { const b = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('操作')); if (b) b.click(); return !!b })()`)
  await h.sleep(300)
  await h.evaluate(`(() => { const b = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('导入')); if (b) b.click(); return !!b })()`)
  await h.sleep(600)
  let t = await h.dialogText()
  h.check('导入弹窗打开', t.includes('导入') && (t.includes('文件') || t.includes('JSON')))

  // 通过 CDP 直接设置文件输入（dataTransfer 方式）
  const setFile = await h.evaluate(`(() => {
    const input = document.querySelector('input[type=file]')
    if (!input) return false
    const content = ${JSON.stringify(JSON.stringify(backup))}
    const file = new File([content], 'backup.json', { type: 'application/json' })
    const dt = new DataTransfer()
    dt.items.add(file)
    input.files = dt.files
    input.dispatchEvent(new Event('change', { bubbles: true }))
    return true
  })()`)
  h.check('选择备份文件', setFile)
  await h.sleep(700)
  t = await h.dialogText()
  h.check('预览只显示实际导入数量', !t.includes('回收站记录'), t.slice(0, 300))
  h.check('预览数量为 1 项目 / 1 待办 / 1 标签', /1 个项目、1 条待办、1 个自定义标签/.test(t), t.slice(0, 200))

  const confirm = await h.evaluate(`(() => { const b = Array.from(document.querySelectorAll('[role=dialog] button')).find(b => /确认导入|开始导入|导入/.test(b.textContent.trim())); if (b) b.click(); return b?.textContent.trim() || '' })()`)
  h.check('点击导入确认', Boolean(confirm), confirm)
  await h.sleep(1000)

  const stored = await h.evaluate(`(() => new Promise(resolve => {
    const req = indexedDB.open('todo-board', 7)
    req.onsuccess = () => {
      const db = req.result
      const tx = db.transaction(['projects','todos'], 'readonly')
      const ps = tx.objectStore('projects').getAll()
      const ts = tx.objectStore('todos').getAll()
      tx.oncomplete = () => resolve({
        projects: ps.result.map(r => r.name),
        todos: ts.result.map(r => r.title),
        deleted: [...ps.result, ...ts.result].filter(r => r.deletedAt).length
      })
    }
  }))()`)
  h.check('只落库未删除项目', stored.projects.length === 1 && stored.projects[0] === '导入项目甲', JSON.stringify(stored))
  h.check('只落库有效待办', stored.todos.length === 1 && stored.todos[0] === '导入待办甲', JSON.stringify(stored))
  h.check('无已删除记录落库', stored.deleted === 0, JSON.stringify(stored))
} catch (error) {
  failed = true
  process.stderr.write(`ERROR ${error.stack || error.message}\n`)
} finally {
  const ok = await h.finish()
  failed = failed || !ok
}
process.exit(failed ? 1 : 0)
