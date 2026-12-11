// 英文态 UI 溢出与文案检查：渲染英文界面，逐页检测横向溢出、元素越界与中文残留，并截图。
import { createHarness } from './harness.mjs'

const h = createHarness('i18n-overflow')
let failed = false

const seed = `(() => {
  const projects = [
    { id: 1, name: 'Website Redesign', description: 'A very long project description that could potentially cause layout overflow in the project card when rendered in English with more verbose text', colorKey: 'blue', createdAt: '2026-12-01 09:00:00', sortOrder: 0, deletedAt: null },
    { id: 2, name: 'Infrastructure Migration', description: 'Second project', colorKey: 'rose', createdAt: '2026-12-01 09:00:00', sortOrder: 1, deletedAt: null }
  ]
  const t = (id, projectId, title, priority, category, plannedEnd, isDone, completedAt) => ({
    id, projectId, title, notes: 'Some notes with extra detail', category, priority,
    plannedStart: '2026-12-01 08:30:00', plannedEnd, isDone, completedAt,
    createdAt: '2026-12-01 09:00:00', deletedAt: null
  })
  const todos = [
    t(1, 1, 'Finish the homepage prototype with all the new sections', 'urgent', '开发', '2026-12-10 18:00:00', false, ''),
    t(2, 1, 'Review documentation', 'high', '文档', '2026-12-11 18:00:00', false, ''),
    t(3, 2, 'Set up CI/CD pipeline', 'medium', '运维', '2026-12-12 18:00:00', false, ''),
    t(4, 1, 'Completed design review task', 'high', '调研', '2026-12-09 18:00:00', true, '2026-12-10 09:00:00'),
    t(5, 2, 'Completed optimization work', 'low', '优化', '2026-12-09 18:00:00', true, '2026-12-10 10:00:00')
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
  localStorage.setItem('todo-board-locale', 'en')
  localStorage.setItem('todo-board-theme', 'light')
  return true
})()`

// 溢出探针：返回横向溢出量与越界元素列表
const overflowProbe = `(() => {
  const vw = window.innerWidth
  const docOverflow = document.documentElement.scrollWidth - vw
  const offenders = []
  for (const el of document.querySelectorAll('body *')) {
    const r = el.getBoundingClientRect()
    if (r.width === 0 || r.height === 0) continue
    if (r.right > vw + 1 || r.left < -1) {
      const cs = getComputedStyle(el)
      if (cs.position === 'fixed') continue
      offenders.push((el.tagName || '').toLowerCase() + '.' + (el.className && typeof el.className === 'string' ? el.className.split(' ').slice(0,2).join('.') : '') + ' r=' + Math.round(r.right))
    }
  }
  return { docOverflow, offenders: offenders.slice(0, 12) }
})()`

// 中文残留探针：只扫描可见文本节点；语言切换按钮刻意显示目标语言标识（英文态显示「中」），不算未翻译残留。
const chineseProbe = `(() => {
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  const zh = []
  let node
  while ((node = walker.nextNode())) {
    const value = node.nodeValue || ''
    if (!value.trim()) continue
    const el = node.parentElement
    if (!el || el.closest('[data-i18n-switch], script, style')) continue
    if (!el.getClientRects().length) continue
    zh.push(...(value.match(/[\\u4e00-\\u9fff]+/g) || []))
  }
  return zh.slice(0, 20)
})()`

async function switchTab(label) {
  return h.evaluate(`(() => { const b = Array.from(document.querySelectorAll('nav button')).find(b => b.textContent.trim() === '${label}'); if (b) b.click(); return !!b })()`)
}

async function clickContains(selector, text) {
  return h.evaluate(`(() => { const b = Array.from(document.querySelectorAll(${JSON.stringify(selector)})).find(b => b.textContent.includes(${JSON.stringify(text)})); if (b) b.click(); return !!b })()`)
}

async function openAction(label) {
  if (!await clickContains('header button', 'Actions')) return false
  await h.sleep(200)
  return clickContains('button', label)
}

async function closeDialog() {
  return h.evaluate(`(() => { const b = document.querySelector('[role=dialog] button[aria-label="Close"]'); if (b) b.click(); return !!b })()`)
}

async function checkDialog(name, screenshot) {
  await h.sleep(500)
  const o = await h.evaluate(overflowProbe)
  h.check(`${name}: 无横向溢出`, o.docOverflow <= 0, `overflow=${o.docOverflow}`)
  const zh = await h.evaluate(chineseProbe)
  h.check(`${name}: 无中文 UI 残留`, zh.length === 0, zh.join(','))
  await h.screenshot(screenshot)
  await closeDialog()
  await h.sleep(250)
}

try {
  await h.boot()
  await h.seed(seed)
  await h.sleep(500)

  const htmlLang = await h.evaluate(`document.documentElement.lang`)
  h.check('html lang=en', htmlLang === 'en', htmlLang)

  // 桌面 1440
  await h.setViewport(1440, 900)
  await h.sleep(400)

  const pages = [
    ['Overview', 'overview'],
    ['Stats', 'stats'],
    ['Gantt', 'gantt'],
    ['Recycle Bin', 'recycle']
  ]
  for (const [label, name] of pages) {
    h.check(`切到 ${label}`, await switchTab(label))
    await h.sleep(600)
    const o = await h.evaluate(overflowProbe)
    h.check(`${name}: 无横向溢出`, o.docOverflow <= 0, `overflow=${o.docOverflow}`)
    h.check(`${name}: 无越界元素`, o.offenders.length === 0, o.offenders.join(' | '))
    const zh = await h.evaluate(chineseProbe)
    h.check(`${name}: 无中文 UI 残留`, zh.length === 0, zh.join(','))
    await h.screenshot(`/tmp/i18n-en-${name}-desktop.png`)
  }

  // 非当前周期：Back to current 按钮在英文态曾因容器写死宽度被挤成两行
  await switchTab('Overview')
  await h.sleep(300)
  const weekX = `(() => { const b = Array.from(document.querySelectorAll('button')).find(b => b.textContent.trim() === 'Week'); return b ? Math.round(b.getBoundingClientRect().left) : -1 })()`
  const weekXCurrent = await h.evaluate(weekX)
  h.check('切到非当前周期', await h.evaluate(`(() => { const b = document.querySelector('button[aria-label="Next period"]'); if (b) b.click(); return !!b })()`))
  await h.sleep(600)
  const back = await h.evaluate(`(() => {
    const btn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.trim() === 'Back to current')
    if (!btn) return { found: false }
    const r = btn.getBoundingClientRect()
    const cs = getComputedStyle(btn)
    return { found: true, visible: cs.visibility !== 'hidden', nowrap: cs.whiteSpace === 'nowrap', height: Math.round(r.height) }
  })()`)
  h.check('Back to current 按钮可见', back.found && back.visible, JSON.stringify(back))
  h.check('Back to current 按钮单行显示', back.nowrap && back.height <= 32, JSON.stringify(back))
  const weekXOther = await h.evaluate(weekX)
  h.check('按钮显隐不引起后面控件跳动', Math.abs(weekXCurrent - weekXOther) <= 1, `${weekXCurrent} -> ${weekXOther}`)
  const n = await h.evaluate(overflowProbe)
  h.check('非当前周期: 无横向溢出', n.docOverflow <= 0, `overflow=${n.docOverflow}`)
  h.check('非当前周期: 无越界元素', n.offenders.length === 0, n.offenders.join(' | '))
  await h.screenshot('/tmp/i18n-en-overview-noncurrent.png')
  h.check('回到当前周期', await h.evaluate(`(() => { const b = Array.from(document.querySelectorAll('button')).find(b => b.textContent.trim() === 'Back to current'); if (b) b.click(); return !!b })()`))
  await h.sleep(400)

  // 弹窗检查：英文文案更长，逐个检查横向溢出与中文残留
  await switchTab('Overview')
  await h.sleep(400)
  h.check('打开 Guide 弹窗', await h.evaluate(`(() => { const b = Array.from(document.querySelectorAll('button')).find(b => (b.getAttribute('aria-label')||'') === 'Guide'); if (b) b.click(); return !!b })()`))
  await checkDialog('guide 弹窗', '/tmp/i18n-en-guide.png')

  h.check('打开 New Todo 弹窗', await openAction('New Todo'))
  await checkDialog('new todo 弹窗', '/tmp/i18n-en-dialog-todo.png')

  h.check('打开 New Project 弹窗', await openAction('New Project'))
  await checkDialog('new project 弹窗', '/tmp/i18n-en-dialog-project.png')

  h.check('打开 Import Data 弹窗', await openAction('Import Data'))
  await checkDialog('import 弹窗', '/tmp/i18n-en-dialog-import.png')

  h.check('打开 Project Todos 弹窗', await clickContains('button', 'View →'))
  await checkDialog('project todos 弹窗', '/tmp/i18n-en-dialog-project-todos.png')

  h.check('打开 Period Todos 弹窗', await clickContains('button', 'Completed'))
  await checkDialog('period todos 弹窗', '/tmp/i18n-en-dialog-period.png')

  await switchTab('Stats')
  await h.sleep(400)
  h.check('打开 Day Detail 弹窗', await h.evaluate(`(() => { const b = document.querySelector('button[aria-label^="2026-12-10"]'); if (b) b.click(); return !!b })()`))
  await checkDialog('day detail 弹窗', '/tmp/i18n-en-dialog-day.png')
  await switchTab('Overview')
  await h.sleep(300)

  // 移动端 390
  await h.setViewport(390, 844, true)
  await h.sleep(500)
  for (const [label, name] of pages) {
    h.check(`移动端切到 ${label}`, await switchTab(label))
    await h.sleep(600)
    const m = await h.evaluate(overflowProbe)
    h.check(`mobile ${name}: 无横向溢出`, m.docOverflow <= 0, `overflow=${m.docOverflow}`)
    await h.screenshot(`/tmp/i18n-en-${name}-mobile.png`)
  }
} catch (err) {
  failed = true
  process.stderr.write(`ERROR ${err?.stack || err}\n`)
}

const ok = await h.finish()
if (!ok || failed) process.exitCode = 1
