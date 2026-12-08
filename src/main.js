import { createApp } from 'vue'
import App from './App.vue'
import { useThemeStore } from './stores/themeStore.js'
import './style.css'

useThemeStore().initTheme()

createApp(App).mount('#app')
