<script setup>
import { computed, ref, watch } from 'vue'
import BaseDialog from './BaseDialog.vue'
import DateTimePicker from './DateTimePicker.vue'
import { normalizeDateTime, nowText } from '../utils/datetime.js'

const props = defineProps({
  open: { type: Boolean, default: false },
  todo: { type: Object, default: null },
  busy: { type: Boolean, default: false }
})
const emit = defineEmits(['close', 'confirm'])

const value = ref('')
const error = ref('')

watch(
  () => [props.open, props.todo?.id],
  ([open]) => {
    if (!open) return
    value.value = normalizeDateTime(props.todo?.completedAt) || nowText()
    error.value = ''
  },
  { immediate: true }
)

const preview = computed(() => normalizeDateTime(value.value))

function useNow() {
  value.value = nowText()
  error.value = ''
}

function submit() {
  if (!preview.value) {
    error.value = '请选择有效的完成时间，格式为 yyyy-mm-dd hh:mm:ss'
    return
  }
  emit('confirm', preview.value)
}
</script>

<template>
  <BaseDialog
    :open="open"
    :title="todo?.completedAt ? '修改完成时间' : '设置完成时间'"
    width="max-w-md"
    @close="emit('close')"
  >
    <div class="mb-5 rounded-xl bg-slate-50 dark:bg-slate-800/60 px-4 py-3">
      <p class="text-xs text-slate-400 dark:text-slate-500">待办</p>
      <p class="mt-1 truncate text-sm font-medium text-slate-800 dark:text-slate-200">{{ todo?.title || '未命名待办' }}</p>
    </div>

    <DateTimePicker v-model="value" />

    <div class="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 dark:border-slate-800 px-4 py-3">
      <div class="text-xs text-slate-400 dark:text-slate-500">
        将记录为
        <span class="ml-1 font-mono text-sm font-medium text-slate-800 dark:text-slate-200">{{ preview || '—' }}</span>
      </div>
      <button type="button" class="text-xs font-medium text-blue-600 dark:text-blue-400 transition hover:text-blue-700 dark:hover:text-blue-300" @click="useNow">使用当前时间</button>
    </div>

    <p v-if="error" class="mt-3 text-xs text-rose-600 dark:text-rose-400">{{ error }}</p>

    <template #footer>
      <button
        type="button"
        :disabled="busy"
        class="rounded-xl px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-400 transition hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50"
        @click="emit('close')"
      >取消</button>
      <button
        type="button"
        :disabled="busy || !preview"
        class="rounded-xl bg-slate-900 dark:bg-slate-100 px-5 py-2 text-sm font-medium text-white dark:text-slate-900 transition hover:bg-slate-700 dark:hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-50"
        @click="submit"
      >{{ busy ? '处理中…' : '确认完成' }}</button>
    </template>
  </BaseDialog>
</template>
