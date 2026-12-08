<script setup>
import { computed } from 'vue'
import { themeFor } from '../utils/theme.js'

const props = defineProps({
  project: { type: Object, required: true }
})
const emit = defineEmits(['open', 'edit'])

const theme = computed(() => themeFor(props.project.colorKey))
</script>

<template>
  <div class="group flex flex-col rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 transition hover:-translate-y-0.5 hover:shadow-lg hover:ring-slate-300">
    <button type="button" class="flex flex-1 flex-col p-6 pb-3 text-left" @click="emit('open', project)">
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
    </button>

    <div class="mt-auto flex items-end justify-between px-6 pb-6">
      <button type="button" class="text-left" @click="emit('open', project)">
        <div class="text-3xl font-bold tracking-tight text-slate-900">{{ project.remaining }}</div>
        <div class="mt-1 text-xs text-slate-400">剩余待办 · 共 {{ project.total }} 项</div>
      </button>
      <div class="flex items-center gap-2">
        <button
          type="button"
          class="rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
          @click="emit('edit', project)"
        >编辑</button>
        <button type="button" class="text-sm font-medium text-slate-400 transition group-hover:text-blue-600" @click="emit('open', project)">查看 &rarr;</button>
      </div>
    </div>
  </div>
</template>
