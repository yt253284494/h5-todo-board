<script setup lang="ts">
import { computed } from 'vue'
import BaseDialog from './BaseDialog.vue'
import { t } from '../../i18n/index.ts'

const props = withDefaults(defineProps<{
  open?: boolean
  title?: string
  message?: string
  confirmText?: string
  danger?: boolean
  busy?: boolean
}>(), { open: false, title: undefined, message: '', confirmText: undefined, danger: true, busy: false })
const emit = defineEmits<{ confirm: []; cancel: [] }>()

const titleText = computed(() => props.title ?? t('common.confirmAction'))
const confirmLabel = computed(() => props.confirmText ?? t('common.confirmDelete'))
</script>

<template>
  <BaseDialog :open="open" :title="titleText" width="max-w-md" @close="emit('cancel')">
    <p class="text-sm leading-6 text-slate-600 dark:text-slate-300">{{ message }}</p>
    <template #footer>
      <button
        type="button"
        :disabled="busy"
        class="rounded-xl px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50"
        @click="emit('cancel')"
      >{{ t('common.cancel') }}</button>
      <button
        type="button"
        :disabled="busy"
        :class="[
          'rounded-xl px-5 py-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50',
          danger ? 'bg-rose-600 text-white hover:bg-rose-700' : 'bg-slate-900 dark:bg-blue-600 text-white dark:text-white hover:bg-slate-700 dark:hover:bg-blue-500'
        ]"
        @click="emit('confirm')"
      >{{ busy ? t('common.processing') : confirmLabel }}</button>
    </template>
  </BaseDialog>
</template>
