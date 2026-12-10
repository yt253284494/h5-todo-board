<script setup lang="ts">
import BaseDialog from './BaseDialog.vue'

defineProps({
  open: { type: Boolean, default: false },
  title: { type: String, default: '确认操作' },
  message: { type: String, default: '' },
  confirmText: { type: String, default: '确认删除' },
  danger: { type: Boolean, default: true },
  busy: { type: Boolean, default: false }
})
const emit = defineEmits(['confirm', 'cancel'])
</script>

<template>
  <BaseDialog :open="open" :title="title" width="max-w-md" @close="emit('cancel')">
    <p class="text-sm leading-6 text-slate-600 dark:text-slate-300">{{ message }}</p>
    <template #footer>
      <button
        type="button"
        :disabled="busy"
        class="rounded-xl px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50"
        @click="emit('cancel')"
      >取消</button>
      <button
        type="button"
        :disabled="busy"
        :class="[
          'rounded-xl px-5 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50',
          danger ? 'bg-rose-600 text-white hover:bg-rose-700' : 'bg-slate-900 dark:bg-blue-600 text-white dark:text-white hover:bg-slate-700 dark:hover:bg-blue-500'
        ]"
        @click="emit('confirm')"
      >{{ busy ? '处理中…' : confirmText }}</button>
    </template>
  </BaseDialog>
</template>
