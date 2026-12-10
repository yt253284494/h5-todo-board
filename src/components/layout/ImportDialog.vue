<script setup lang="ts">
import { computed, ref } from 'vue'
import BaseDialog from '../base/BaseDialog.vue'
import { validateImport } from '../../utils/import.ts'
import { useTodoStore } from '../../stores/todoStore.ts'
import type { BackupSnapshot, ImportError, ImportSummary } from '../../types/index.ts'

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
    actionError.value = caught instanceof Error ? caught.message : '读取文件失败'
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
    actionError.value = caught instanceof Error ? caught.message : '导入失败'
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
  <BaseDialog :open="open" title="导入数据" width="max-w-2xl" @close="closeDialog">
    <input ref="fileInput" type="file" accept=".json,application/json" class="hidden" @change="onFile" />

    <p v-if="actionError" class="mb-4 rounded-xl bg-rose-50 dark:bg-rose-500/20 px-4 py-3 text-sm text-rose-600 dark:text-rose-300">{{ actionError }}</p>

    <div v-if="stage === 'select'" class="space-y-3 text-sm leading-6 text-slate-600 dark:text-slate-300">
      <p>选择由「操作 → 导出数据」生成的 JSON 备份文件。</p>
      <p>导入采用合并方式：现有数据全部保留，备份中的项目和待办重新分配编号后追加，不会覆盖原内容。备份中的已删除记录会被跳过。</p>
      <p class="rounded-xl bg-slate-50 dark:bg-slate-800 px-4 py-3 text-xs">
        导入前会完整校验文件结构，任何字段问题都会逐条列出，确认无误后才会写入。
      </p>
    </div>

    <div v-else-if="stage === 'error'" class="space-y-3">
      <p class="text-sm font-medium text-rose-600 dark:text-rose-300">
        文件「{{ fileName }}」结构校验未通过，共 {{ errors.length }} 处问题：
      </p>
      <ul class="max-h-80 space-y-2 overflow-y-auto rounded-xl bg-rose-50 dark:bg-rose-500/15 px-4 py-3">
        <li v-for="(item, index) in visibleErrors" :key="index" class="text-sm leading-6">
          <span class="font-medium text-rose-700 dark:text-rose-200">{{ item.path }}</span>
          <span class="text-rose-600 dark:text-rose-300"> — {{ item.message }}</span>
        </li>
      </ul>
      <p v-if="errors.length > visibleErrors.length" class="text-xs text-slate-500 dark:text-slate-300">
        仅显示前 {{ visibleErrors.length }} 条，共 {{ errors.length }} 条。
      </p>
      <p class="text-xs text-slate-500 dark:text-slate-300">修正文件或重新导出后再试，当前数据未被修改。</p>
    </div>

    <div v-else-if="stage === 'preview'" class="space-y-3 text-sm leading-6 text-slate-600 dark:text-slate-300">
      <p class="font-medium text-slate-800 dark:text-slate-100">文件校验通过：{{ fileName }}</p>
      <p>将合并导入 {{ summary?.projectCount }} 个项目、{{ summary?.todoCount }} 条待办<span v-if="summary?.categoryCount">、{{ summary?.categoryCount }} 个自定义标签</span>。</p>
      <p v-if="summary?.exportedAt" class="text-xs">备份时间：{{ summary?.exportedAt }}</p>
      <p class="rounded-xl bg-slate-50 dark:bg-slate-800 px-4 py-3 text-xs">
        同名项目会自动添加「(导入)」后缀以避免冲突；同名标签自动跳过；所有记录使用新编号，与现有数据互不覆盖。
      </p>
    </div>

    <div v-else-if="stage === 'done'" class="space-y-3 text-sm leading-6 text-slate-600 dark:text-slate-300">
      <p class="font-medium text-emerald-600 dark:text-emerald-300">导入完成</p>
      <p>已追加 {{ result?.projectCount }} 个项目、{{ result?.todoCount }} 条待办。</p>
      <p v-if="result?.renamed.length" class="text-xs">
        其中 {{ result?.renamed.length }} 个同名项目已自动改名：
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
      >{{ stage === 'done' ? '完成' : '取消' }}</button>
      <button
        v-if="stage === 'select'"
        type="button"
        :disabled="busy"
        class="rounded-xl bg-slate-900 dark:bg-blue-600 px-5 py-2 text-sm font-medium text-white dark:text-white transition-colors hover:bg-slate-700 dark:hover:bg-blue-500 disabled:opacity-50"
        @click="pickFile"
      >选择文件</button>
      <button
        v-else-if="stage === 'error'"
        type="button"
        class="rounded-xl bg-slate-900 dark:bg-blue-600 px-5 py-2 text-sm font-medium text-white dark:text-white transition-colors hover:bg-slate-700 dark:hover:bg-blue-500"
        @click="pickFile"
      >重新选择</button>
      <button
        v-else-if="stage === 'preview'"
        type="button"
        :disabled="busy"
        class="rounded-xl bg-slate-900 dark:bg-blue-600 px-5 py-2 text-sm font-medium text-white dark:text-white transition-colors hover:bg-slate-700 dark:hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
        @click="confirmImport"
      >{{ busy ? '导入中…' : '确认导入' }}</button>
    </template>
  </BaseDialog>
</template>
