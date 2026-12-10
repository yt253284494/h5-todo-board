import { transform, type CustomAtRules, type Visitor } from 'lightningcss'

// 将构建产物的 CSS 按 Chrome 100 目标降级：
// Tailwind 4 默认输出 color-mix() / @property 等新特性，Chrome 100 不支持，需降级。
const targets = { chrome: 100 }

// Tailwind 4 会输出两类 Chrome 100 用不到的渐进增强语法：
// 1) @property 注册 --tw-* 内部变量 —— 旧浏览器直接忽略该 at-rule，
//    去掉不影响 var() 读取，产物更干净。
// 2) @supports (color: color-mix(...)) 内的 oklab 增强声明 —— 块外
//    已有等价的 rgba()/hex 静态回退，去掉后各浏览器统一走回退值。
const visitor: Visitor<CustomAtRules> = {
  Rule(rule) {
    if (rule.type === 'property') return []
    if (rule.type === 'supports' && /color-mix/.test(JSON.stringify(rule.value.condition))) return []
  }
}

function downgradeCss(source: string, fileName: string): string {
  const result = transform({
    filename: fileName,
    code: Buffer.from(source),
    targets,
    minify: false,
    visitor
  })
  return result.code.toString()
}

export function cssCompatPlugin() {
  return {
    name: 'css-compat-chrome100',
    apply: 'build' as const,
    // 必须等 vite-plugin-singlefile（同样 order:post）把 CSS 内联进 HTML 之后再处理，
    // 否则 single 模式下只能看到独立 CSS、处理不到 HTML 里的 <style>。
    generateBundle: {
      order: 'post' as const,
      handler(_options: unknown, bundle: Record<string, { type: string; fileName: string; source?: string | Uint8Array }>) {
        for (const item of Object.values(bundle)) {
          if (item.type !== 'asset' || typeof item.source !== 'string') continue
          if (item.fileName.endsWith('.css')) {
            item.source = downgradeCss(item.source, item.fileName)
          } else if (/\.html?$/.test(item.fileName)) {
            // singlefile 产物：CSS 已内联为 <style>，逐块降级
            item.source = item.source.replace(
              /(<style[^>]*>)([\s\S]*?)(<\/style>)/gi,
              (_m, open: string, css: string, close: string) => open + downgradeCss(css, item.fileName) + close
            )
          }
        }
      }
    }
  }
}
