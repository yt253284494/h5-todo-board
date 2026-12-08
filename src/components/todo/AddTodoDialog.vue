<script setup>
import { computed, ref, watch } from 'vue'
import BaseDialog from '../base/BaseDialog.vue'
import ProjectPicker from '../base/ProjectPicker.vue'
import DateTimePicker from '../base/DateTimePicker.vue'
import { useTodoStore } from '../../stores/todoStore.js'
import { PRESET_CATEGORIES, categoryColor, displayCategory } from '../../utils/category.js'
import { PRIORITIES, priorityColor, normalizePriority } from '../../utils/priority.js'
import { nowText } from '../../utils/datetime.js'

const props = defineProps({
  open: { type: Boolean, default: false },
  projectId: { type: [Number, String], default: null },
  todo: { type: Object, default: null }
})
const emit = defineEmits(['close'])
const store = useTodoStore()

const selectedProjectId = ref('')
const title = ref('')
const notes = ref('')
const selectedCategory = ref('')
const customCategory = ref('')
const selectedPriority = ref('medium')
const plannedStart = ref('')
const plannedEnd = ref('')
const error = ref('')
const saving = ref(false)

const categoryValue = computed(() => customCategory.value.trim() || selectedCategory.value)

watch(() => props.open, (open) => {
  if (!open) return
  const source = props.todo
  title.value = source?.title ?? ''
  notes.value = source?.notes ?? ''
  const category = source?.category ?? ''
  selectedCategory.value = PRESET_CATEGORIES.some((item) => item.name === category) ? category : ''
  customCategory.value = selectedCategory.value ? '' : category
  selectedPriority.value = normalizePriority(source?.priority)
  if (source) {
    plannedStart.value = source.plannedStart ?? ''
    plannedEnd.value = source.plannedEnd ?? ''
  } else {
    const today = nowText().slice(0, 10)
    plannedStart.value = `${today} 08:30:00`
    plannedEnd.value = `${today} 18:00:00`
  }
  error.value = ''
  selectedProjectId.value = props.projectId ?? source?.projectId ?? store.state.projects[0]?.id ?? ''
})

function pickCategory(name) {
  selectedCategory.value = selectedCategory.value === name ? '' : name
  customCategory.value = ''
}

async function submit() {
  if (saving.value || !title.value.trim() || !selectedProjectId.value) return
  saving.value = true
  error.value = ''
  try {
    const payload = {
      projectId: selectedProjectId.value,
      title: title.value,
      notes: notes.value,
      category: categoryValue.value,
      priority: selectedPriority.value,
      plannedStart: plannedStart.value,
      plannedEnd: plannedEnd.value
    }
    if (props.todo) await store.editTodo(props.todo.id, payload)
    else await store.addTodo(payload)
    emit('close')
  } catch (caught) {
    error.value = caught.message
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <BaseDialog :open="open" :title="todo ? '编辑待办' : '新建待办'" @close="emit('close')">
    <form class="space-y-5" @submit.prevent="submit">
      <div>
        <span class="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">所属项目</span>
        <ProjectPicker v-model="selectedProjectId" :projects="store.state.projects" placeholder="请选择所属项目" />
        <p v-if="!store.state.projects.length" class="mt-2 text-xs text-amber-600 dark:text-amber-400">请先创建一个项目</p>
      </div>

      <div>
        <label class="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300" for="todo-title">待办标题</label>
        <input
          id="todo-title"
          v-model="title"
          type="text"
          maxlength="200"
          placeholder="例如：完成首页原型"
          class="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm text-slate-800 dark:text-slate-200 outline-none transition-colors placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
        />
      </div>

      <div>
        <span class="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">类别 / 标签</span>
        <div class="flex flex-wrap gap-2">
          <button
            v-for="category in PRESET_CATEGORIES"
            :key="category.name"
            type="button"
            :class="[
              'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors',
              !customCategory.trim() && selectedCategory === category.name
                ? [categoryColor(category.name).badge, 'ring-1']
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
            ]"
            @click="pickCategory(category.name)"
          >
            <span :class="['h-2 w-2 rounded-full', categoryColor(category.name).dot]"></span>
            {{ category.name }}
          </button>
        </div>
        <input
          id="todo-category-custom"
          v-model="customCategory"
          type="text"
          maxlength="30"
          placeholder="或输入自定义标签（最多 30 字）"
          class="mt-3 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm text-slate-800 dark:text-slate-200 outline-none transition-colors placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
        />
        <p class="mt-2 text-xs text-slate-400 dark:text-slate-500">
          当前类别：<span :class="['font-medium', categoryColor(categoryValue).text]">{{ displayCategory(categoryValue) }}</span>
        </p>
      </div>

      <div>
        <span class="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">优先级</span>
        <div class="flex flex-wrap gap-2">
          <button
            v-for="item in PRIORITIES"
            :key="item.key"
            type="button"
            :class="[
              'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors',
              selectedPriority === item.key
                ? [priorityColor(item.key).badge, 'ring-1']
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
            ]"
            @click="selectedPriority = item.key"
          >
            <span :class="['h-2 w-2 rounded-full', priorityColor(item.key).dot]"></span>
            {{ item.label }}
          </button>
        </div>
      </div>

      <div>
        <span class="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">计划时间</span>
        <div class="space-y-3">
          <div>
            <p class="mb-1.5 text-xs text-slate-400 dark:text-slate-500">预计开始</p>
            <DateTimePicker v-model="plannedStart" />
          </div>
          <div>
            <p class="mb-1.5 text-xs text-slate-400 dark:text-slate-500">预计结束</p>
            <DateTimePicker v-model="plannedEnd" />
          </div>
        </div>
      </div>

      <div>
        <label class="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300" for="todo-notes">备注</label>
        <textarea
          id="todo-notes"
          v-model="notes"
          rows="3"
          maxlength="500"
          placeholder="补充说明（可选）"
          class="w-full resize-none rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm text-slate-800 dark:text-slate-200 outline-none transition-colors placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
        ></textarea>
      </div>

      <p v-if="error" class="rounded-lg bg-rose-50 dark:bg-rose-500/15 px-3 py-2 text-sm text-rose-600 dark:text-rose-400">{{ error }}</p>

      <div class="flex justify-end gap-3 pt-1">
        <button type="button" class="rounded-xl px-4 py-2.5 text-sm font-medium text-slate-600 dark:text-slate-400 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800" @click="emit('close')">取消</button>
        <button type="submit" :disabled="saving || !store.state.projects.length" class="rounded-xl bg-slate-900 dark:bg-blue-600 px-5 py-2.5 text-sm font-medium text-white dark:text-white transition-colors hover:bg-slate-700 dark:hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50">
          {{ saving ? '保存中…' : todo ? '保存修改' : '添加待办' }}
        </button>
      </div>
    </form>
  </BaseDialog>
</template>
