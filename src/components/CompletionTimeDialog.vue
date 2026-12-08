<script setup>
import { computed, ref, watch } from 'vue'
import BaseDialog from './BaseDialog.vue'
import { normalizeDateTime, nowText, splitDateTime } from '../utils/datetime.js'

const props = defineProps({
  open: { type: Boolean, default: false },
  todo: { type: Object, default: null },
  busy: { type: Boolean, default: false }
})
const emit = defineEmits(['close', 'confirm'])

const date = ref('')
const time = ref('')
const error = ref('')

watch(
  () => [props.open, props.todo?.id],
  ([open]) => {
    if (!open) return
    const parts = splitDateTime(props.todo?.completedAt)
    date.value = parts.date
    time.value = parts.time
    error.value = ''
  },
  { immediate: true }
)

const preview = computed(() => normalizeDateTime(`${date.value} ${time.value}`))

function useNow() {
  const parts = splitDateTime(nowText())
  date.value = parts.date
  time.value = parts.time
  error.value = ''
}

function submit() {
  const value = normalizeDateTime(`${date.value} ${time.value}`)
  if (!value) {
    error.value = '请选择有效的完成时间，格式为 yyyy-mm-dd hh:mm:ss'
    return
  }
  emit('confirm', value)
}
</script>

<template>
  <BaseDialog :open="open" :title="todo?.completedAt ? '修改完成时间' : '设置完成时间'" width="max-w-md" @close="emit('close')">
    <div class="mb-5 rounded-xl bg-slate-50 px-4 py-3">
      <p class="text-xs text-slate-400">待办</p>
      <p class="mt-1 truncate text-sm font-medium text-slate-800">{{ todo?.title || '未命名待办' }}</p>
    </div>

    <div class="grid grid-cols-2 gap-4">
      <div>
        <label class="mb-2 block text-sm font-medium text-slate-700" for="completion-date">完成日期</label>
        <input
          id="completion-date"
          v-model="date"
          type="date"
          class="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
        />
      </div>
      <div>
        <label class="mb-2 block text-sm font-medium text-slate-700" for="completion-time">完成时间（时:分:秒）</label>
        <input
          id="completion-time"
          v-model="time"
          type="time"
          step="1"
          class="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
        />
      </div>
    </div>

    <div class="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-100 px-4 py-3">
      <div class="text-xs text-slate-400">
        将记录为
        <span class="ml-1 font-mono text-sm font-medium text-slate-800">{{ preview || '—' }}</span>
      </div>
      <button type="button" class="text-xs font-medium text-blue-600 transition hover:text-blue-700" @click="useNow">使用当前时间</button>
    </div>

    <p v-if="error" class="mt-3 text-xs text-rose-600">{{ error }}</p>

    <template #footer>
      <button
        type="button"
        :disabled="busy"
        class="rounded-xl px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 disabled:opacity-50"
        @click="emit('close')"
      >取消</button>
      <button
        type="button"
        :disabled="busy || !preview"
        class="rounded-xl bg-slate-900 px-5 py-2 text-sm font-medium text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
        @click="submit"
      >{{ busy ? '处理中…' : '确认完成' }}</button>
    </template>
  </BaseDialog>
</template>
