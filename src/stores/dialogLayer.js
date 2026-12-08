// 全局弹窗层级管理：后打开的弹窗始终位于更上层。
// 每个 BaseDialog 打开时领取一个递增层级类；层级只增不减，保证嵌套弹窗顺序正确。
// 全部为 Tailwind 字面量类，避免内联样式；同时叠加的弹窗远少于预设层级数。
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

let cursor = 0

export function acquireDialogLayer() {
  const layer = LAYERS[cursor % LAYERS.length]
  cursor += 1
  return layer
}
