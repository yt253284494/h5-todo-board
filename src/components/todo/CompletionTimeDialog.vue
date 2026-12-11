<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import BaseDialog from '../base/BaseDialog.vue'
import DateTimePicker from '../base/DateTimePicker.vue'
import { normalizeDateTime, nowText } from '../../utils/datetime.ts'
import type { Todo } from '../../types/index.ts'
import { t } from '../../i18n/index.ts'

const props = withDefaults(defineProps<{
  open?: boolean
  todo?: Todo | null
  busy?: boolean
}>(), { open: false, todo: null, busy: false })
const emit = defineEmits<{ close: []; confirm: [value: string] }>()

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

const isValid = computed(() => Boolean(normalizeDateTime(value.value)))

function submit() {
  const text = normalizeDateTime(value.value)
  if (!text) {
    error.value = t('ctl.invalid')
    return
  }
  emit('confirm', text)
}
</script>

<template>
  <BaseDialog
    :open="open"
    :title="todo?.completedAt ? t('ctl.editTitle') : t('ctl.setTitle')"
    width="max-w-md"
    @close="emit('close')"
  >
    <div class="mb-5 rounded-xl bg-slate-50 dark:bg-slate-800/60 px-4 py-3">
      <p class="text-xs text-slate-400 dark:text-slate-400">{{ t('ctl.todo') }}</p>
      <p class="mt-1 truncate text-sm font-medium text-slate-800 dark:text-slate-200">{{ todo?.title || t('ctl.unnamed') }}</p>
    </div>

    <DateTimePicker v-model="value" />

    <p v-if="error" class="mt-3 text-xs text-rose-600 dark:text-rose-300">{{ error }}</p>

    <template #footer>
      <button
        type="button"
        :disabled="busy"
        class="rounded-xl px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50"
        @click="emit('close')"
      >{{ t('common.cancel') }}</button>
      <button
        type="button"
        :disabled="busy || !isValid"
        class="rounded-xl bg-slate-900 dark:bg-blue-600 px-5 py-2 text-sm font-medium text-white dark:text-white transition-colors hover:bg-slate-700 dark:hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
        @click="submit"
      >{{ busy ? t('common.processing') : t('ctl.confirm') }}</button>
    </template>
  </BaseDialog>
</template>
