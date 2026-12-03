<script setup>
import { computed } from 'vue'
import { themeFor } from '../utils/theme.js'

const props = defineProps({
  project: { type: Object, required: true }
})
const emit = defineEmits(['open'])

const theme = computed(() => themeFor(props.project.colorKey))
</script>

<template>
  <button
    type="button"
    class="group flex w-full flex-col rounded-2xl bg-white p-6 text-left shadow-sm ring-1 ring-slate-200 transition hover:-translate-y-0.5 hover:shadow-lg hover:ring-slate-300"
    @click="emit('open', project)"
  >
    <div class="flex items-start justify-between gap-4">
      <span :class="['inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium', theme.soft]">
        <span :class="['h-2 w-2 rounded-full', theme.dot]"></span>
        项目
      </span>
      <span class="text-xs text-slate-400">{{ project.createdAt }}</span>
    </div>

    <h3 class="mt-4 truncate text-lg font-semibold text-slate-900">{{ project.name }}</h3>
    <p class="mt-1 min-h-10 text-sm leading-5 text-slate-500 line-clamp-2">
      {{ project.description || '暂无描述' }}
    </p>

    <div class="mt-6 flex items-end justify-between">
      <div>
        <div class="text-3xl font-bold tracking-tight text-slate-900">{{ project.remaining }}</div>
        <div class="mt-1 text-xs text-slate-400">剩余待办 · 共 {{ project.total }} 项</div>
      </div>
      <span class="text-sm font-medium text-slate-400 transition group-hover:text-blue-600">查看 &rarr;</span>
    </div>
  </button>
</template>
