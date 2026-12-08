<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'

defineProps({
  exporting: { type: Boolean, default: false }
})
const emit = defineEmits(['add-project', 'add-todo', 'export'])

const open = ref(false)
const root = ref(null)

function onPointerDown(event) {
  if (open.value && !root.value?.contains(event.target)) open.value = false
}

onMounted(() => document.addEventListener('pointerdown', onPointerDown))
onBeforeUnmount(() => document.removeEventListener('pointerdown', onPointerDown))
</script>

<template>
  <div ref="root" class="relative">
    <button
      type="button"
      :class="[
        'flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition',
        open ? 'bg-slate-800 text-white' : 'bg-slate-900 text-white hover:bg-slate-700'
      ]"
      @click="open = !open"
    >操作 <span class="text-xs text-slate-300">{{ open ? '▲' : '▼' }}</span></button>

    <div v-if="open" class="absolute right-0 top-full z-40 mt-2 w-40 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-xl">
      <button
        type="button"
        class="w-full px-4 py-2.5 text-left text-sm text-slate-700 transition hover:bg-slate-50"
        @click="emit('add-todo'); open = false"
      >新建待办</button>
      <button
        type="button"
        class="w-full px-4 py-2.5 text-left text-sm text-slate-700 transition hover:bg-slate-50"
        @click="emit('add-project'); open = false"
      >新建项目</button>
      <div class="my-1 border-t border-slate-100"></div>
      <button
        type="button"
        :disabled="exporting"
        class="w-full px-4 py-2.5 text-left text-sm text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
        @click="emit('export'); open = false"
      >{{ exporting ? '导出中…' : '导出数据' }}</button>
    </div>
  </div>
</template>
