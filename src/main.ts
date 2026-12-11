import { createApp } from 'vue'
import App from './App.vue'
import { useThemeStore } from './stores/themeStore.ts'
import { initI18n } from './i18n/index.ts'
import './style.css'

initI18n()
useThemeStore().initTheme()

createApp(App).mount('#app')
