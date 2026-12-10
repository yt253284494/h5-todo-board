import { transform } from 'lightningcss'

// 将构建产物的 CSS 按 Chrome 100 目标降级：
// Tailwind 4 默认输出 color-mix() / @property 等新特性，Chrome 100 不支持，需降级。
const targets = { chrome: 100 }

export function cssCompatPlugin() {
  return {
    name: 'css-compat-chrome100',
    apply: 'build' as const,
    generateBundle(
      _options: unknown,
      bundle: Record<string, { type: string; fileName: string; source?: string | Uint8Array }>
    ) {
      for (const item of Object.values(bundle)) {
        if (item.type !== 'asset' || !item.fileName.endsWith('.css') || item.source == null) continue
        const result = transform({
          filename: item.fileName,
          code: Buffer.from(item.source),
          targets,
          minify: false
        })
        item.source = result.code.toString()
      }
    }
  }
}
