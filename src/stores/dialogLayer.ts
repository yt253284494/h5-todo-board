// 全局弹窗层级管理：后打开的弹窗始终位于更上层。
// 采用「占用 / 释放」模型：打开时领取当前最小的空闲层级，关闭时归还。
// 层级不会被无限消耗，避免预设层级循环回绕造成后打开的弹窗被盖住。
// 全部为 Tailwind 字面量类，避免内联样式。
const LAYERS = [
  'z-50',
  'z-60',
  'z-70',
  'z-80',
  'z-90',
  'z-100',
  'z-110',
  'z-120',
  'z-130',
  'z-140',
  'z-150',
  'z-160'
]

const occupied = new Set<number>()

// 滚动穿透防护：弹窗打开期间锁定页面滚动，多层弹窗用引用计数，全部关闭后恢复。
let scrollLocks = 0
let savedOverflow = ''
let touchBlockerAttached = false

function onTouchMove(event: TouchEvent) {
  // 触摸点在弹窗内容区内时允许滚动，否则阻止，避免遮罩/页面被带动
  const target = event.target
  const inDialog = target instanceof Element && target.closest('[role="dialog"]')
  if (!inDialog) event.preventDefault()
}

function lockScroll() {
  if (scrollLocks === 0) {
    savedOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.addEventListener('touchmove', onTouchMove, { passive: false })
    touchBlockerAttached = true
  }
  scrollLocks += 1
}

function unlockScroll() {
  if (scrollLocks === 0) return
  scrollLocks -= 1
  if (scrollLocks === 0 && touchBlockerAttached) {
    document.body.style.overflow = savedOverflow
    document.removeEventListener('touchmove', onTouchMove)
    touchBlockerAttached = false
  }
}

export interface DialogLayer {
  layer: string
  release(): void
}

export function acquireDialogLayer(): DialogLayer {
  let index = 0
  while (occupied.has(index)) index += 1
  const slot = Math.min(index, LAYERS.length - 1)
  occupied.add(slot)
  lockScroll()

  let released = false
  return {
    layer: LAYERS[slot],
    release() {
      if (released) return
      released = true
      occupied.delete(slot)
      unlockScroll()
    }
  }
}
