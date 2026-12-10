import { renameSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { cssCompatPlugin } from './vite.css-compat.ts'

// single 模式：内联完成后把 index.html 在磁盘上改名为 todo-board.html
function renameBuiltHtml(outDir: string, from: string, to: string): Plugin {
  return {
    name: 'rename-built-html',
    apply: 'build',
    closeBundle() {
      const source = resolve(outDir, from)
      const target = resolve(outDir, to)
      if (existsSync(source)) renameSync(source, target)
    }
  }
}

export default defineConfig(({ mode }) => {
  // single 模式：JS/CSS 全部内联到 todo-board.html，单文件可直接分享
  const single = mode === 'single'
  const outDir = single ? 'dist-single' : 'dist'

  return {
    base: './',
    plugins: [
      vue(),
      tailwindcss(),
      // singlefile 先把 CSS 内联进 HTML，兼容插件再（order:post）降级内联样式
      ...(single ? [viteSingleFile()] : []),
      cssCompatPlugin(),
      ...(single ? [renameBuiltHtml(outDir, 'index.html', 'todo-board.html')] : [])
    ],
    server: {
      port: 5173
    },
    build: {
      outDir,
      // 产物兼容 Chrome >= 100（JS 语法降级目标）
      target: 'chrome100',
      cssTarget: 'chrome100'
    }
  }
})
