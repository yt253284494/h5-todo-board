<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import BaseDialog from '../base/BaseDialog.vue'
import PriorityBars from '../base/PriorityBars.vue'
import ProjectPicker from '../base/ProjectPicker.vue'
import DateTimePicker from '../base/DateTimePicker.vue'
import { useTodoStore } from '../../stores/todoStore.ts'
import {
  PRESET_CATEGORIES,
  CUSTOM_COLOR_KEYS,
  CUSTOM_COLOR_PALETTE,
  categoryColor,
  categoryLabel
} from '../../utils/category.ts'
import { PRIORITIES, priorityColor, normalizePriority, priorityLabel } from '../../utils/priority.ts'
import type { Priority, Todo } from '../../types/index.ts'
import { nowText } from '../../utils/datetime.ts'
import { t } from '../../i18n/index.ts'

const props = withDefaults(defineProps<{
  open?: boolean
  projectId?: number | string | null
  todo?: Todo | null
}>(), { open: false, projectId: null, todo: null })
const emit = defineEmits<{ close: [] }>()
const store = useTodoStore()

const selectedProjectId = ref<string | number>('')
const title = ref('')
const notes = ref('')
const selectedCategory = ref('')
const customCategory = ref('')
const newTagOpen = ref(false)
const newTagInput = ref('')
const newTagColor = ref(CUSTOM_COLOR_KEYS[0])
const categoryError = ref('')
const selectedPriority = ref<Priority>('medium')
const plannedStart = ref('')
const plannedEnd = ref('')
const error = ref('')
const saving = ref(false)

const categoryValue = computed(() => customCategory.value.trim() || selectedCategory.value)
const allCategories = computed(() => [
  ...PRESET_CATEGORIES.map((item) => ({ name: item.name, preset: true })),
  ...store.state.categories.map((item) => ({ name: item.name, preset: false }))
])
const existingTag = computed(() => {
  const name = newTagInput.value.trim().slice(0, 30)
  return name ? store.state.categories.find((item) => item.name === name) : null
})

watch(() => props.open, (open) => {
  if (!open) return
  const source = props.todo
  title.value = source?.title ?? ''
  notes.value = source?.notes ?? ''
  const category = source?.category ?? ''
  const known = allCategories.value.some((item) => item.name === category)
  selectedCategory.value = known ? category : ''
  customCategory.value = known ? '' : category
  newTagOpen.value = false
  newTagInput.value = ''
  newTagColor.value = CUSTOM_COLOR_KEYS[0]
  categoryError.value = ''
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

function pickCategory(name: string) {
  selectedCategory.value = selectedCategory.value === name ? '' : name
  customCategory.value = ''
  categoryError.value = ''
}

async function addNewTag() {
  const name = newTagInput.value.trim().slice(0, 30)
  if (!name) {
    categoryError.value = t('todo.tagNameRequired')
    return
  }
  if (PRESET_CATEGORIES.some((item) => item.name === name)) {
    categoryError.value = t('todo.builtinTagNoAdd')
    return
  }
  try {
    await store.addCategory(name, newTagColor.value)
    selectedCategory.value = name
    customCategory.value = ''
    newTagInput.value = ''
    newTagOpen.value = false
    categoryError.value = ''
  } catch (caught: unknown) {
    categoryError.value = caught instanceof Error ? caught.message : t('todo.opFail')
  }
}

async function removeTag(name: string) {
  try {
    await store.removeCategory(name)
    if (selectedCategory.value === name) selectedCategory.value = ''
    categoryError.value = ''
  } catch (caught: unknown) {
    categoryError.value = caught instanceof Error ? caught.message : t('todo.opFail')
  }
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
    if (props.todo) await store.editTodo(props.todo.id!, payload)
    else await store.addTodo(payload)
    emit('close')
  } catch (caught: unknown) {
    error.value = caught instanceof Error ? caught.message : t('todo.saveFail')
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <BaseDialog :open="open" :title="todo ? t('todo.edit') : t('todo.new')" @close="emit('close')">
    <form class="space-y-5" @submit.prevent="submit">
      <div>
        <span class="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">{{ t('todo.project') }}</span>
        <ProjectPicker v-model="selectedProjectId" :projects="store.state.projects" :placeholder="t('todo.projectPlaceholder')" />
        <p v-if="!store.state.projects.length" class="mt-2 text-xs text-amber-600 dark:text-amber-300">{{ t('todo.needProject') }}</p>
      </div>

      <div>
        <label class="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300" for="todo-title">{{ t('todo.title') }}</label>
        <input
          id="todo-title"
          v-model="title"
          type="text"
          maxlength="200"
          :placeholder="t('todo.titlePlaceholder')"
          class="w-full rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm text-slate-800 dark:text-slate-200 outline-none transition-colors placeholder:text-slate-400 dark:placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
        />
      </div>

      <div>
        <div class="mb-2 flex items-center justify-between">
          <span class="text-sm font-medium text-slate-700 dark:text-slate-300">{{ t('todo.category') }}</span>
          <button
            type="button"
            class="rounded-lg px-2 py-1 text-xs font-medium text-blue-600 dark:text-blue-300 transition-colors hover:bg-blue-50 dark:hover:bg-blue-500/20"
            @click="newTagOpen = !newTagOpen"
          >
            {{ newTagOpen ? t('common.cancel') : t('todo.newTag') }}
          </button>
        </div>
        <div class="flex flex-wrap gap-2">
          <div
            v-for="item in allCategories"
            :key="item.name"
            :class="[
              'inline-flex items-center rounded-lg border transition-colors',
              !customCategory.trim() && selectedCategory === item.name
                ? [categoryColor(item.name).badge, 'ring-1']
                : 'border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
            ]"
          >
            <button
              type="button"
              class="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium"
              @click="pickCategory(item.name)"
            >
              <span :class="['h-2 w-2 rounded-full', categoryColor(item.name).dot]"></span>
              {{ categoryLabel(item.name) }}
            </button>
            <button
              v-if="!item.preset"
              type="button"
              :title="t('todo.deleteTag')"
              class="pr-1.5 text-sm leading-none text-slate-400 dark:text-slate-400 transition-colors hover:text-rose-500 dark:hover:text-rose-300"
              @click="removeTag(item.name)"
            >
              ×
            </button>
          </div>
        </div>
        <div v-if="newTagOpen" class="mt-2 space-y-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 p-3">
          <div class="flex flex-wrap items-center gap-2">
            <span class="shrink-0 text-xs text-slate-500 dark:text-slate-300">{{ t('todo.color') }}</span>
            <button
              v-for="item in CUSTOM_COLOR_PALETTE"
              :key="item.key"
              type="button"
              :aria-label="t('todo.tagColorAria', { name: item.key })"
              :class="[
                'h-6 w-6 rounded-full ring-2 ring-offset-2 dark:ring-offset-slate-900 transition-colors',
                item.dot,
                newTagColor === item.key
                  ? 'ring-slate-800 dark:ring-slate-200'
                  : 'ring-transparent hover:ring-slate-300'
              ]"
              @click="newTagColor = item.key"
            ></button>
          </div>
          <div class="flex gap-2">
            <input
              v-model="newTagInput"
              type="text"
              maxlength="30"
              :placeholder="t('todo.tagNamePlaceholder')"
              class="min-w-0 flex-1 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 px-3 py-2 text-sm text-slate-800 dark:text-slate-200 outline-none transition-colors placeholder:text-slate-400 dark:placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              @keyup.enter.prevent="addNewTag"
            />
            <button
              type="button"
              class="shrink-0 rounded-xl bg-slate-900 dark:bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-700 dark:hover:bg-blue-500"
              @click="addNewTag"
            >
              {{ existingTag ? t('todo.updateColor') : t('common.add') }}
            </button>
          </div>
          <p v-if="existingTag" class="text-xs text-amber-600 dark:text-amber-300">
            {{ t('todo.tagExists', { name: existingTag.name }) }}
          </p>
        </div>
        <p v-if="categoryError" class="mt-2 text-xs text-rose-600 dark:text-rose-300">{{ categoryError }}</p>
        <p v-if="customCategory.trim()" class="mt-2 text-xs text-slate-400 dark:text-slate-400">
          {{ t('todo.currentTag') }}<span :class="['font-medium', categoryColor(categoryValue).text]">{{ categoryLabel(categoryValue) }}</span>
        </p>
      </div>

      <div>
        <span class="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">{{ t('todo.priority') }}</span>
        <div class="flex flex-wrap gap-2">
          <button
            v-for="item in PRIORITIES"
            :key="item.key"
            type="button"
            :class="[
              'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors',
              selectedPriority === item.key
                ? [priorityColor(item.key).badge, 'ring-1']
                : 'border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
            ]"
            @click="selectedPriority = item.key"
          >
            <PriorityBars :priority="item.key" />
            {{ priorityLabel(item.key) }}
          </button>
        </div>
      </div>

      <div>
        <span class="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">{{ t('todo.planTime') }}</span>
        <div class="space-y-3">
          <div>
            <p class="mb-1.5 text-xs text-slate-400 dark:text-slate-400">{{ t('todo.plannedStart') }}</p>
            <DateTimePicker v-model="plannedStart" />
          </div>
          <div>
            <p class="mb-1.5 text-xs text-slate-400 dark:text-slate-400">{{ t('todo.plannedEnd') }}</p>
            <DateTimePicker v-model="plannedEnd" />
          </div>
        </div>
      </div>

      <div>
        <label class="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300" for="todo-notes">{{ t('todo.notes') }}</label>
        <textarea
          id="todo-notes"
          v-model="notes"
          rows="3"
          maxlength="500"
          :placeholder="t('todo.notesPlaceholder')"
          class="w-full resize-none rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm text-slate-800 dark:text-slate-200 outline-none transition-colors placeholder:text-slate-400 dark:placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
        ></textarea>
      </div>

      <p v-if="error" class="rounded-lg bg-rose-50 dark:bg-rose-500/20 px-3 py-2 text-sm text-rose-600 dark:text-rose-300">{{ error }}</p>

      <div class="flex justify-end gap-3 pt-1">
        <button type="button" class="rounded-xl px-4 py-2.5 text-sm font-medium text-slate-600 dark:text-slate-300 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800" @click="emit('close')">{{ t('common.cancel') }}</button>
        <button type="submit" :disabled="saving || !store.state.projects.length" class="rounded-xl bg-slate-900 dark:bg-blue-600 px-5 py-2.5 text-sm font-medium text-white dark:text-white transition-colors hover:bg-slate-700 dark:hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50">
          {{ saving ? t('common.saving') : todo ? t('common.saveChanges') : t('todo.addTodo') }}
        </button>
      </div>
    </form>
  </BaseDialog>
</template>
