import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync, statSync } from 'node:fs'
import { resolve } from 'node:path'

const ROOT = resolve(import.meta.dirname, '../..')
const SINGLE = resolve(ROOT, 'dist-single/todo-board.html')

test('单文件产物存在且非空', () => {
  assert.equal(existsSync(SINGLE), true, '请先执行 pnpm build:single')
  assert.ok(statSync(SINGLE).size > 100_000, '产物体积异常')
})

const html = readFileSync(SINGLE, 'utf8')

test('单文件零外链：无 script src / link stylesheet / 模块 import', () => {
  assert.equal(/<script[^>]+src=/i.test(html), false, '存在外链 script')
  assert.equal(/<link[^>]+stylesheet/i.test(html), false, '存在外链样式')
  assert.equal(/<link[^>]+href=["']https?:/i.test(html), false, '存在外链资源')
})

test('单文件内联了 JS 与 CSS', () => {
  assert.equal(/<script[\s>]/i.test(html), true, '未内联脚本')
  assert.ok(html.includes('tailwind') || html.includes('--tw-') || html.includes('box-sizing'), '未内联样式')
})

// Tailwind 4 输出的 color-mix()/@property 属于 Chrome 100 不支持的渐进增强：
// 构建时已剥离 color-mix 的 @supports 增强块（保留静态回退）与 @property 注册，
// 产物中不应再出现这两种语法，否则就是兼容性回退。
test('chrome100 兼容：产物无 color-mix / @property 残留', () => {
  const colorMix = (html.match(/color-mix\(/g) ?? []).length
  const atProperty = (html.match(/@property\s/g) ?? []).length
  assert.equal(colorMix, 0, `存在 ${colorMix} 处 color-mix()`)
  assert.equal(atProperty, 0, `存在 ${atProperty} 处 @property`)
})

test('产物含应用标识与三种视图入口', () => {
  assert.ok(html.includes('项目总览') || html.includes('总览'), '缺总览文案')
  assert.ok(html.includes('甘特图'), '缺甘特图文案')
  assert.ok(html.includes('回收站'), '缺回收站文案')
})
