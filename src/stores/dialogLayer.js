// 全局弹窗层级管理：后打开的弹窗始终位于更上层。
// 采用「占用 / 释放」模型：打开时领取当前最小的空闲层级，关闭时归还。
// 层级不会被无限消耗，避免预设层级循环回绕造成后打开的弹窗被盖住。
// 全部为 Tailwind 字面量类，避免内联样式。
const LAYERS = [
  'z-50',
  'z-[60]',
  'z-[70]',
  'z-[80]',
  'z-[90]',
  'z-[100]',
  'z-[110]',
  'z-[120]',
  'z-[130]',
  'z-[140]',
  'z-[150]',
  'z-[160]'
]

const occupied = new Set()

export function acquireDialogLayer() {
  let index = 0
  while (occupied.has(index)) index += 1
  const slot = Math.min(index, LAYERS.length - 1)
  occupied.add(slot)

  let released = false
  return {
    layer: LAYERS[slot],
    release() {
      if (released) return
      released = true
      occupied.delete(slot)
    }
  }
}
