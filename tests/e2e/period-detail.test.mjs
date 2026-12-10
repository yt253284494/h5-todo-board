import { createHarness } from './harness.mjs'

const h = createHarness('period-detail')
let failed = false

const seed = `(() => {
  const projects = [
    { id: 1, name: '项目甲', description: '', colorKey: 'blue', createdAt: '2026-12-01 09:00:00', sortOrder: 0, deletedAt: null },
    { id: 2, name: '项目乙', description: '', colorKey: 'rose', createdAt: '2026-12-01 09:00:00', sortOrder: 1, deletedAt: null }
  ]
  const t = (id, projectId, title, priority, category, plannedEnd, isDone, completedAt) => ({
    id, projectId, title, notes: '', category, priority,
    plannedStart: '', plannedEnd, isDone, completedAt,
    createdAt: '2026-12-01 09:00:00', deletedAt: null
  })
  const todos = [
    t(1, 1, '甲紧急', 'urgent', '开发', '2026-12-10 18:00:00', false, ''),
    t(2, 1, '甲高', 'high', '文档', '2026-12-11 18:00:00', false, ''),
    t(3, 1, '甲低', 'low', '开发', '2026-12-12 18:00:00', false, ''),
    t(4, 2, '乙中', 'medium', '', '2026-12-10 18:00:00', false, ''),
    t(5, 1, '甲已完成高', 'high', '文档', '2026-12-09 18:00:00', true, '2026-12-10 09:00:00'),
    t(6, 2, '乙已完成低', 'low', '', '2026-12-09 18:00:00', true, '2026-12-10 10:00:00')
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

  let t
  h.check('点击剩余待办按钮', await h.clickStat('剩余待办'))
  await h.sleep(600)
  t = await h.dialogText()
  h.check('弹窗提示文案已去掉', !t.includes('按项目分类') && !t.includes('项目内按优先级聚合'), t.slice(0, 120))
  const pressed = await h.evaluate(`(() => Array.from(document.querySelectorAll('[role=dialog] button[aria-pressed=true]')).map(b => b.textContent.trim()))()`)
  h.check('聚合切换器默认优先级', pressed.includes('优先级') && !pressed.includes('标签'), pressed.join(','))
  h.check('两个项目分组都在', t.includes('项目甲') && t.includes('项目乙'))
  h.check('项目甲优先级顺序 紧急→高→低', (() => {
    const a = t.indexOf('紧急'), b = t.indexOf('高'), c = t.indexOf('低')
    return a >= 0 && b > a && c > b
  })(), t.match(/紧急\s*\d+|高\s*\d+|低\s*\d+/g)?.join(' | '))
  h.check('优先级组显示数量', /紧急\s*1/.test(t) && /高\s*1/.test(t) && /低\s*1/.test(t))
  h.check('待办标题保留', t.includes('甲紧急') && t.includes('甲高') && t.includes('甲低') && t.includes('乙中'))
  h.check('行内不重复显示优先级徽标', !/甲紧急[\s\S]{0,60}紧急/.test(t))

  await h.evaluate(`(() => { const b = Array.from(document.querySelectorAll('[role=dialog] button')).find(b => b.textContent.trim() === '标签'); if (b) b.click(); return !!b })()`)
  await h.sleep(500)
  t = await h.dialogText()
  h.check('标签聚合：组内出现开发/未分类', /开发\s*\d+/.test(t) && t.includes('未分类'))
  h.check('标签聚合：项目分组保留', t.includes('项目甲') && t.includes('项目乙'))
  h.check('标签聚合：任务标题仍在', t.includes('甲紧急') && t.includes('乙中'))

  await h.closeDialog()
  await h.sleep(400)
  await h.clickStat('剩余待办')
  await h.sleep(600)
  const pressed2 = await h.evaluate(`(() => Array.from(document.querySelectorAll('[role=dialog] button[aria-pressed=true]')).map(b => b.textContent.trim()))()`)
  h.check('重新打开恢复默认优先级', pressed2.includes('优先级') && !pressed2.includes('标签'), pressed2.join(','))
  await h.closeDialog()
  await h.sleep(400)

  h.check('点击完成待办按钮', await h.clickStat('完成待办'))
  await h.sleep(600)
  t = await h.dialogText()
  h.check('完成弹窗按项目+优先级聚合', t.includes('项目甲') && t.includes('项目乙') && /高\s*1/.test(t) && /低\s*1/.test(t))
  h.check('完成待办标题都在', t.includes('甲已完成高') && t.includes('乙已完成低'))
  await h.closeDialog()
  await h.sleep(400)

  const opened = await h.evaluate(`(() => {
    const el = Array.from(document.querySelectorAll('button, [role=button], div')).find(n => n.textContent.includes('项目甲') && n.className.includes('cursor-pointer'))
    if (el) { el.click(); return true }
    const heading = Array.from(document.querySelectorAll('h3, h2')).find(n => n.textContent.includes('项目甲'))
    if (heading) { heading.parentElement.click(); return true }
    return false
  })()`)
  h.check('打开项目详情', opened)
  await h.sleep(600)
  t = await h.dialogText()
  h.check('文案：添加待办', t.includes('添加待办') && !t.includes('为该项目添加待办'))
  h.check('文案：组内细分已去掉', !t.includes('组内细分'))
  h.check('细分切换器仍在（标签/优先级）', t.includes('标签') && t.includes('优先级'))
  await h.closeDialog()
  await h.sleep(400)

  await h.setViewport(390, 844, true)
  await h.clickStat('剩余待办')
  await h.sleep(600)
  t = await h.dialogText()
  h.check('手机端弹窗正常显示', t.includes('项目甲') && t.includes('紧急'))
  const over = await h.overflow()
  h.check('390px 零横向溢出', over <= 0, `overflow=${over}`)
} catch (error) {
  failed = true
  process.stderr.write(`ERROR ${error.stack || error.message}\n`)
} finally {
  const ok = await h.finish()
  failed = failed || !ok
}
process.exit(failed ? 1 : 0)
