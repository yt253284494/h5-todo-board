import { createHarness } from './harness.mjs'

const h = createHarness('project-group')
let failed = false

const seed = `(() => {
  const projects = [{ id: 1, name: '两级分组项目', description: '', colorKey: 'blue', createdAt: '2026-12-01 09:00:00', sortOrder: 0, deletedAt: null }]
  const t = (id, title, category, priority, plannedEnd, isDone, completedAt) => ({
    id, projectId: 1, title, notes: '', category, priority,
    plannedStart: '', plannedEnd, isDone, completedAt,
    createdAt: '2026-12-01 09:00:00', deletedAt: null
  })
  const todos = [
    t(1, '本周任务A', '开发', 'urgent', '2026-12-10 18:00:00', false, ''),
    t(2, '本周任务B', '文档', 'high', '2026-12-11 18:00:00', false, ''),
    t(3, '本周任务C', '', 'low', '2026-12-12 18:00:00', false, ''),
    t(4, '下周任务A', '开发', 'urgent', '2026-12-15 18:00:00', false, ''),
    t(5, '无排期任务', '运维', 'medium', '', false, ''),
    t(6, '本周已完成1', '开发', 'high', '2026-12-08 18:00:00', true, '2026-12-09 10:00:00'),
    t(7, '本周已完成2', '文档', 'low', '2026-12-08 18:00:00', true, '2026-12-10 11:00:00')
  ]
  const req = indexedDB.open('todo-board', 7)
  req.onsuccess = () => {
    const db = req.result
    const tx = db.transaction(['projects','todos','categories'], 'readwrite')
    const ps = tx.objectStore('projects'), ts = tx.objectStore('todos'), cs = tx.objectStore('categories')
    ps.clear(); ts.clear(); cs.clear()
    for (const p of projects) ps.add(p)
    for (const item of todos) ts.add(item)
    tx.oncomplete = () => { window.__seeded = true }
  }
  localStorage.setItem('todo-board-theme', 'light')
  return true
})()`

try {
  await h.boot()
  await h.seed(seed)

  const opened = await h.evaluate(`(() => {
    const el = Array.from(document.querySelectorAll('button, [role=button], div')).find(n => n.textContent.includes('两级分组项目') && n.className.includes('cursor-pointer'))
    if (el) { el.click(); return true }
    const heading = Array.from(document.querySelectorAll('h3, h2')).find(n => n.textContent.includes('两级分组项目'))
    if (heading) { heading.parentElement.click(); return true }
    return false
  })()`)
  h.check('打开项目详情', opened)
  await h.sleep(700)
  await h.evaluate(`(() => { const b = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('查看已完成')); if (b) b.click(); return !!b })()`)
  await h.sleep(500)

  let t = await h.dialogText()
  h.check('详情弹窗打开', t.includes('添加待办') && !t.includes('为该项目添加待办'))
  h.check('一级时间切换器存在（周/月）', t.includes('时间') && t.includes('周') && t.includes('月'))
  h.check('二级切换器存在且无「组内细分」文案', !t.includes('组内细分') && t.includes('优先级') && t.includes('标签'))
  h.check('时间分组标题存在', /12\/\d+/.test(t) || /第\s*\d+\s*周/.test(t), t.slice(0, 200))
  h.check('默认按标签细分：出现开发/文档组', /开发\s*\d+/.test(t) && /文档\s*\d+/.test(t))

  await h.evaluate(`(() => { const bs = Array.from(document.querySelectorAll('button')).filter(b => b.textContent.trim() === '优先级'); const b = bs.at(-1); if (b) b.click(); return !!b })()`)
  await h.sleep(500)
  t = await h.dialogText()
  h.check('优先级细分：组内出现紧急组', /紧急\s*\d+/.test(t))
  h.check('优先级细分：仍保留时间组标题', /12\/\d+/.test(t) || /第\s*\d+\s*周/.test(t))
  h.check('优先级细分：未完成任务仍在', t.includes('本周任务A'))

  await h.evaluate(`(() => { const b = Array.from(document.querySelectorAll('button')).find(b => b.textContent.trim() === '标签'); if (b) b.click(); return !!b })()`)
  await h.sleep(500)
  t = await h.dialogText()
  h.check('标签细分：组内出现开发/文档组', /开发\s*\d+/.test(t) && /文档\s*\d+/.test(t))
  h.check('标签细分：仍保留时间组标题', /12\/\d+/.test(t) || /第\s*\d+\s*周/.test(t))

  await h.evaluate(`(() => { const bs = Array.from(document.querySelectorAll('button')).filter(b => b.textContent.trim() === '月'); const b = bs.at(-1); if (b) b.click(); return !!b })()`)
  await h.sleep(500)
  t = await h.dialogText()
  h.check('时间切月：标题含年份', /2026/.test(t))

  await h.setViewport(390, 844, true)
  const over = await h.overflow()
  h.check('手机端零横向溢出', over <= 0, `overflow=${over}`)
} catch (error) {
  failed = true
  process.stderr.write(`ERROR ${error.stack || error.message}\n`)
} finally {
  const ok = await h.finish()
  failed = failed || !ok
}
process.exit(failed ? 1 : 0)
