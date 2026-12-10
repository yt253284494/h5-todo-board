import { spawn } from 'node:child_process'
import http from 'node:http'
import fs from 'node:fs/promises'
import path from 'node:path'

const ROOT = path.resolve(import.meta.dirname, '../..')
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

// 每个测试文件用独立端口与 profile，避免并发互相干扰
export function createHarness(name, { htmlPath = 'dist-single/todo-board.html', viewport = { width: 1440, height: 900 } } = {}) {
  const html = path.join(ROOT, htmlPath)
  const suffix = name.replace(/[^a-z0-9]/gi, '')
  let hash = 0
  for (const char of suffix) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  const httpPort = 19000 + (hash % 500)
  const cdpPort = httpPort + 500
  const profile = `/tmp/todo-e2e-${suffix}`
  const results = []
  const check = (label, ok, detail = '') => {
    results.push({ label, ok })
    process.stderr.write(`${ok ? 'PASS' : 'FAIL'} ${label}${detail ? ' ' + detail : ''}\n`)
  }

  let server, chrome, ws, send, evaluate

  async function boot() {
    server = http.createServer((_req, res) => {
      fs.readFile(html).then((data) => {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
        res.end(data)
      }, (error) => {
        res.writeHead(500)
        res.end(String(error))
      })
    })
    await new Promise((resolve) => server.listen(httpPort, '127.0.0.1', resolve))
    await fs.rm(profile, { recursive: true, force: true })
    chrome = spawn(CHROME, [
      '--headless=new', '--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage',
      `--remote-debugging-port=${cdpPort}`, `--user-data-dir=${profile}`,
      '--no-first-run', '--no-default-browser-check', '--disable-gpu', '--hide-scrollbars',
      `http://127.0.0.1:${httpPort}/`
    ], { stdio: 'ignore' })

    let target
    for (let i = 0; i < 80; i++) {
      try {
        const targets = await (await fetch(`http://127.0.0.1:${cdpPort}/json`)).json()
        target = targets.find((item) => item.type === 'page' && item.url.includes('127.0.0.1'))
        if (target) break
      } catch {}
      await sleep(200)
    }
    if (!target) throw new Error('Chrome CDP 目标不可用')

    ws = new WebSocket(target.webSocketDebuggerUrl)
    await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject })
    let id = 0
    const pending = new Map()
    ws.onmessage = (event) => {
      const message = JSON.parse(event.data)
      if (message.id && pending.has(message.id)) {
        pending.get(message.id)(message)
        pending.delete(message.id)
      }
    }
    send = (method, params = {}) => new Promise((resolve) => {
      const seq = ++id
      pending.set(seq, resolve)
      ws.send(JSON.stringify({ id: seq, method, params }))
    })
    evaluate = async (expression) => {
      const response = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
      if (response.result?.exceptionDetails) throw new Error(JSON.stringify(response.result.exceptionDetails).slice(0, 400))
      return response.result?.result?.value
    }
    await send('Page.enable')
    await sleep(1200)
    await send('Emulation.setDeviceMetricsOverride', { ...viewport, deviceScaleFactor: 1, mobile: false })
  }

  async function seed(expression) {
    await evaluate(expression)
    for (let i = 0; i < 50; i++) {
      if (await evaluate('Boolean(window.__seeded)')) break
      await sleep(100)
    }
    await send('Page.reload', { ignoreCache: true })
    await sleep(1500)
  }

  async function dialogText() {
    return evaluate(`Array.from(document.querySelectorAll('[role=dialog]')).map(n => n.innerText).join('\\n')`)
  }

  async function closeDialog() {
    return evaluate(`(() => { const b = Array.from(document.querySelectorAll('[role=dialog] button')).find(b => b.textContent.trim() === '关闭'); if (b) b.click(); return !!b })()`)
  }

  async function clickStat(mode) {
    return evaluate(`(() => { const b = Array.from(document.querySelectorAll('button')).find(b => (b.getAttribute('aria-label') || '').includes('${mode}明细')); if (b) b.click(); return Boolean(b) })()`)
  }

  async function setViewport(width, height, mobile = false) {
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile })
    await sleep(300)
  }

  async function overflow() {
    return evaluate(`document.documentElement.scrollWidth - window.innerWidth`)
  }

  async function screenshot(targetPath) {
    const data = (await send('Page.captureScreenshot', { format: 'png' })).result.data
    await fs.writeFile(targetPath, Buffer.from(data, 'base64'))
  }

  async function finish() {
    const passed = results.filter((item) => item.ok).length
    process.stderr.write(`RESULT ${passed}/${results.length} passed\n`)
    try { ws?.close() } catch {}
    try { chrome?.kill('SIGTERM') } catch {}
    try { server?.close() } catch {}
    return passed === results.length && results.length > 0
  }

  return {
    boot,
    seed,
    evaluate: (expression) => evaluate(expression),
    check,
    dialogText,
    closeDialog,
    clickStat,
    setViewport,
    overflow,
    screenshot,
    finish,
    sleep,
    ROOT
  }
}
