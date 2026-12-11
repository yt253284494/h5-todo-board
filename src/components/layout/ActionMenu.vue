<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { t } from '../../i18n/index.ts'

withDefaults(defineProps<{ exporting?: boolean }>(), { exporting: false })
const emit = defineEmits<{ 'add-project': []; 'add-todo': []; export: []; import: [] }>()

const open = ref(false)
const root = ref<HTMLElement | null>(null)

function onPointerDown(event: PointerEvent) {
  if (open.value && !root.value?.contains(event.target as Node | null)) open.value = false
}

onMounted(() => document.addEventListener('pointerdown', onPointerDown))
onBeforeUnmount(() => document.removeEventListener('pointerdown', onPointerDown))
</script>

<template>
  <div ref="root" class="relative">
    <button
      type="button"
      :class="[
        'flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition-colors',
        open ? 'bg-slate-700 dark:bg-blue-500 text-white dark:text-white' : 'bg-slate-900 dark:bg-blue-600 text-white dark:text-white hover:bg-slate-700 dark:hover:bg-blue-500'
      ]"
      @click="open = !open"
    >{{ t('action.menu') }} <span class="text-xs text-slate-300 dark:text-slate-400">{{ open ? '▲' : '▼' }}</span></button>

    <div v-if="open" class="absolute right-0 top-full z-40 mt-2 w-40 overflow-hidden rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 py-1 shadow-xl">
      <button
        type="button"
        class="w-full px-4 py-2.5 text-left text-sm text-slate-700 dark:text-slate-300 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800"
        @click="emit('add-todo'); open = false"
      >{{ t('action.addTodo') }}</button>
      <button
        type="button"
        class="w-full px-4 py-2.5 text-left text-sm text-slate-700 dark:text-slate-300 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800"
        @click="emit('add-project'); open = false"
      >{{ t('action.addProject') }}</button>
      <div class="my-1 border-t border-slate-100 dark:border-slate-700"></div>
      <button
        type="button"
        :disabled="exporting"
        class="w-full px-4 py-2.5 text-left text-sm text-slate-700 dark:text-slate-300 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
        @click="emit('export'); open = false"
      >{{ exporting ? t('action.exporting') : t('action.export') }}</button>
      <button
        type="button"
        class="w-full px-4 py-2.5 text-left text-sm text-slate-700 dark:text-slate-300 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800"
        @click="emit('import'); open = false"
      >{{ t('action.import') }}</button>
    </div>
  </div>
</template>
