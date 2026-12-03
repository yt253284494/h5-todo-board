import { createApp } from 'vue'
import App from './App.vue'
import { initMode } from './data/mode.js'
import './style.css'

initMode()
  .catch(() => {})
  .then(() => createApp(App).mount('#app'))
