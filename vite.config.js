import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

export default defineConfig(({ mode }) => {
  // single 模式：JS/CSS 全部内联到 index.html，单文件可直接分享
  const single = mode === 'single'

  return {
    base: './',
    plugins: [vue(), tailwindcss(), ...(single ? [viteSingleFile()] : [])],
    server: {
      port: 5173
    },
    build: {
      outDir: single ? 'dist-single' : 'dist'
    }
  }
})
