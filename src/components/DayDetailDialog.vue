<script setup>
import BaseDialog from './BaseDialog.vue'
import { categoryColor, displayCategory } from '../utils/category.js'

defineProps({
  open: { type: Boolean, default: false },
  date: { type: String, default: '' },
  items: { type: Array, default: () => [] }
})
const emit = defineEmits(['close'])
</script>

<template>
  <BaseDialog :open="open" :title="`${date} 完成详情`" width="max-w-xl" @close="emit('close')">
    <div v-if="!items.length" class="py-10 text-center text-sm text-slate-400">这一天没有完成记录</div>
    <ul v-else class="divide-y divide-slate-100">
      <li v-for="item in items" :key="item.id" class="flex items-start justify-between gap-4 py-3.5">
        <div class="min-w-0">
          <p class="truncate text-sm font-medium text-slate-800">{{ item.title }}</p>
          <p class="mt-1 text-xs text-slate-500">{{ item.projectName }}</p>
          <p v-if="item.completedAt" class="mt-1 text-xs text-emerald-600">完成于 {{ item.completedAt }}</p>
        </div>
        <div class="flex shrink-0 flex-col items-end gap-1">
          <span :class="['rounded-lg px-2.5 py-1 text-xs font-medium ring-1', categoryColor(item.category).badge]">
            {{ displayCategory(item.category) }}
          </span>
          <span class="text-xs text-slate-400">#{{ item.id }}</span>
        </div>
      </li>
    </ul>

    <template #footer>
      <button type="button" class="rounded-xl bg-slate-100 px-5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-200" @click="emit('close')">关闭</button>
    </template>
  </BaseDialog>
</template>
