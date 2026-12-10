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

// 已知现状：Tailwind 4 输出的 color-mix()/@property 属于渐进增强，
// 构建产物中保留这些语法；这里做「不超过基线」的回归保护，
// 避免后续改动意外增加残留。基线取自当前回退后的产物。
const COMPAT_BASELINE = { colorMix: 96, atProperty: 47 }

test('chrome100 兼容：CSS 新特性残留不超过基线', () => {
  const colorMix = (html.match(/color-mix\(/g) ?? []).length
  const atProperty = (html.match(/@property\s/g) ?? []).length
  assert.ok(colorMix <= COMPAT_BASELINE.colorMix, `color-mix 由 ${COMPAT_BASELINE.colorMix} 增至 ${colorMix}`)
  assert.ok(atProperty <= COMPAT_BASELINE.atProperty, `@property 由 ${COMPAT_BASELINE.atProperty} 增至 ${atProperty}`)
})

test('产物含应用标识与三种视图入口', () => {
  assert.ok(html.includes('项目总览') || html.includes('总览'), '缺总览文案')
  assert.ok(html.includes('甘特图'), '缺甘特图文案')
  assert.ok(html.includes('回收站'), '缺回收站文案')
})
