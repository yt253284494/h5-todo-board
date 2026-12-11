<script setup lang="ts">
import { computed, ref } from 'vue'
import BaseDialog from '../base/BaseDialog.vue'
import { validateImport } from '../../utils/import.ts'
import { useTodoStore } from '../../stores/todoStore.ts'
import type { BackupSnapshot, ImportError, ImportSummary } from '../../types/index.ts'
import { t } from '../../i18n/index.ts'

withDefaults(defineProps<{ open?: boolean }>(), { open: false })
const emit = defineEmits<{ close: [] }>()

const store = useTodoStore()
type ImportResult = Awaited<ReturnType<typeof store.importAll>>
const fileInput = ref<HTMLInputElement | null>(null)
const stage = ref<'select' | 'error' | 'preview' | 'done'>('select')
const fileName = ref('')
const errors = ref<ImportError[]>([])
const summary = ref<ImportSummary | null>(null)
const snapshot = ref<BackupSnapshot | null>(null)
const result = ref<ImportResult | null>(null)
const busy = ref(false)
const actionError = ref('')

const visibleErrors = computed(() => errors.value.slice(0, 50))

function reset() {
  stage.value = 'select'
  fileName.value = ''
  errors.value = []
  summary.value = null
  snapshot.value = null
  result.value = null
  busy.value = false
  actionError.value = ''
  if (fileInput.value) fileInput.value.value = ''
}

function pickFile() {
  actionError.value = ''
  fileInput.value?.click()
}

async function onFile(event: Event) {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (!file) return
  fileName.value = file.name
  busy.value = true
  actionError.value = ''
  try {
    const validation = validateImport(await file.text())
    if (!validation.ok) {
      errors.value = validation.errors
      stage.value = 'error'
      return
    }
    summary.value = validation.summary
    snapshot.value = validation.snapshot
    stage.value = 'preview'
  } catch (caught: unknown) {
    actionError.value = caught instanceof Error ? caught.message : t('import.readFail')
  } finally {
    busy.value = false
  }
}

async function confirmImport() {
  busy.value = true
  actionError.value = ''
  try {
    result.value = await store.importAll(snapshot.value!)
    stage.value = 'done'
  } catch (caught: unknown) {
    actionError.value = caught instanceof Error ? caught.message : t('import.fail')
  } finally {
    busy.value = false
  }
}

function closeDialog() {
  if (busy.value) return
  emit('close')
  reset()
}
</script>

<template>
  <BaseDialog :open="open" :title="t('import.title')" width="max-w-2xl" @close="closeDialog">
    <input ref="fileInput" type="file" accept=".json,application/json" class="hidden" @change="onFile" />

    <p v-if="actionError" class="mb-4 rounded-xl bg-rose-50 dark:bg-rose-500/20 px-4 py-3 text-sm text-rose-600 dark:text-rose-300">{{ actionError }}</p>

    <div v-if="stage === 'select'" class="space-y-3 text-sm leading-6 text-slate-600 dark:text-slate-300">
      <p>{{ t('import.selectHint') }}</p>
      <p>{{ t('import.mergeHint') }}</p>
      <p class="rounded-xl bg-slate-50 dark:bg-slate-800 px-4 py-3 text-xs">
        {{ t('import.beforeHint') }}
      </p>
    </div>

    <div v-else-if="stage === 'error'" class="space-y-3">
      <p class="text-sm font-medium text-rose-600 dark:text-rose-300">
        {{ t('import.errorHeading', { name: fileName, n: errors.length }) }}
      </p>
      <ul class="max-h-80 space-y-2 overflow-y-auto rounded-xl bg-rose-50 dark:bg-rose-500/15 px-4 py-3">
        <li v-for="(item, index) in visibleErrors" :key="index" class="text-sm leading-6">
          <span class="font-medium text-rose-700 dark:text-rose-200">{{ item.path }}</span>
          <span class="text-rose-600 dark:text-rose-300"> — {{ item.message }}</span>
        </li>
      </ul>
      <p v-if="errors.length > visibleErrors.length" class="text-xs text-slate-500 dark:text-slate-300">
        {{ t('import.onlyFirst', { n: visibleErrors.length, total: errors.length }) }}
      </p>
      <p class="text-xs text-slate-500 dark:text-slate-300">{{ t('import.fixHint') }}</p>
    </div>

    <div v-else-if="stage === 'preview'" class="space-y-3 text-sm leading-6 text-slate-600 dark:text-slate-300">
      <p class="font-medium text-slate-800 dark:text-slate-100">{{ t('import.passed', { name: fileName }) }}</p>
      <p>{{ t('import.summary', { projects: summary?.projectCount ?? 0, todos: summary?.todoCount ?? 0, categories: summary?.categoryCount ? t('import.categoriesPart', { n: summary.categoryCount }) : '' }) }}</p>
      <p v-if="summary?.exportedAt" class="text-xs">{{ t('import.backupTime', { time: summary.exportedAt }) }}</p>
      <p class="rounded-xl bg-slate-50 dark:bg-slate-800 px-4 py-3 text-xs">
        {{ t('import.sameNameHint') }}
      </p>
    </div>

    <div v-else-if="stage === 'done'" class="space-y-3 text-sm leading-6 text-slate-600 dark:text-slate-300">
      <p class="font-medium text-emerald-600 dark:text-emerald-300">{{ t('import.complete') }}</p>
      <p>{{ t('import.appended', { projects: result?.projectCount ?? 0, todos: result?.todoCount ?? 0 }) }}</p>
      <p v-if="result?.renamed.length" class="text-xs">
        {{ t('import.renamed', { n: result.renamed.length }) }}
      </p>
      <ul v-if="result?.renamed.length" class="max-h-40 space-y-1 overflow-y-auto rounded-xl bg-slate-50 dark:bg-slate-800 px-4 py-3 text-xs">
        <li v-for="(item, index) in result?.renamed" :key="index">{{ item.from }} → {{ item.to }}</li>
      </ul>
    </div>

    <template #footer>
      <button
        type="button"
        :disabled="busy"
        class="rounded-xl px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-50"
        @click="closeDialog"
      >{{ stage === 'done' ? t('common.done') : t('common.cancel') }}</button>
      <button
        v-if="stage === 'select'"
        type="button"
        :disabled="busy"
        class="rounded-xl bg-slate-900 dark:bg-blue-600 px-5 py-2 text-sm font-medium text-white dark:text-white transition-colors hover:bg-slate-700 dark:hover:bg-blue-500 disabled:opacity-50"
        @click="pickFile"
      >{{ t('import.chooseFile') }}</button>
      <button
        v-else-if="stage === 'error'"
        type="button"
        class="rounded-xl bg-slate-900 dark:bg-blue-600 px-5 py-2 text-sm font-medium text-white dark:text-white transition-colors hover:bg-slate-700 dark:hover:bg-blue-500"
        @click="pickFile"
      >{{ t('import.rechoose') }}</button>
      <button
        v-else-if="stage === 'preview'"
        type="button"
        :disabled="busy"
        class="rounded-xl bg-slate-900 dark:bg-blue-600 px-5 py-2 text-sm font-medium text-white dark:text-white transition-colors hover:bg-slate-700 dark:hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
        @click="confirmImport"
      >{{ busy ? t('import.importing') : t('import.confirm') }}</button>
    </template>
  </BaseDialog>
</template>
