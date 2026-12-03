<script setup>
import { ref, watch } from 'vue'
import BaseDialog from './BaseDialog.vue'
import { useTodoStore } from '../stores/todoStore.js'

const props = defineProps({
  open: { type: Boolean, default: false },
  projectId: { type: [Number, String], default: null }
})
const emit = defineEmits(['close'])
const store = useTodoStore()

const selectedProjectId = ref('')
const title = ref('')
const notes = ref('')
const error = ref('')
const saving = ref(false)

watch(() => props.open, (open) => {
  if (!open) return
  title.value = ''
  notes.value = ''
  error.value = ''
  selectedProjectId.value = props.projectId ?? store.state.projects[0]?.id ?? ''
})

async function submit() {
  if (saving.value || !title.value.trim() || !selectedProjectId.value) return
  saving.value = true
  error.value = ''
  try {
    await store.addTodo({
      projectId: selectedProjectId.value,
      title: title.value,
      notes: notes.value
    })
    emit('close')
  } catch (caught) {
    error.value = caught.message
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <BaseDialog :open="open" title="新建待办" @close="emit('close')">
    <form class="space-y-5" @submit.prevent="submit">
      <div>
        <label class="mb-2 block text-sm font-medium text-slate-700" for="todo-project">所属项目</label>
        <select
          id="todo-project"
          v-model="selectedProjectId"
          class="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
        >
          <option v-for="project in store.state.projects" :key="project.id" :value="project.id">{{ project.name }}</option>
        </select>
        <p v-if="!store.state.projects.length" class="mt-2 text-xs text-amber-600">请先创建一个项目</p>
      </div>

      <div>
        <label class="mb-2 block text-sm font-medium text-slate-700" for="todo-title">待办标题</label>
        <input
          id="todo-title"
          v-model="title"
          type="text"
          maxlength="200"
          placeholder="例如：完成首页原型"
          class="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
        />
      </div>

      <div>
        <label class="mb-2 block text-sm font-medium text-slate-700" for="todo-notes">备注</label>
        <textarea
          id="todo-notes"
          v-model="notes"
          rows="3"
          maxlength="500"
          placeholder="补充说明（可选）"
          class="w-full resize-none rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
        ></textarea>
      </div>

      <p v-if="error" class="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-600">{{ error }}</p>

      <div class="flex justify-end gap-3 pt-1">
        <button type="button" class="rounded-xl px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-100" @click="emit('close')">取消</button>
        <button type="submit" :disabled="saving || !store.state.projects.length" class="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-slate-700 disabled:cursor-not-allowed disabled:opacity-50">
          {{ saving ? '保存中…' : '添加待办' }}
        </button>
      </div>
    </form>
  </BaseDialog>
</template>
