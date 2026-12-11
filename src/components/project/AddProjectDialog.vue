<script setup lang="ts">
import { ref, watch } from 'vue'
import BaseDialog from '../base/BaseDialog.vue'
import { useTodoStore } from '../../stores/todoStore.ts'
import { COLOR_KEYS, themeFor, colorLabel } from '../../utils/theme.ts'
import type { ColorKey, ProjectView } from '../../types/index.ts'
import { t } from '../../i18n/index.ts'

const props = withDefaults(defineProps<{
  open?: boolean
  project?: ProjectView | null
}>(), { open: false, project: null })
const emit = defineEmits<{ close: [] }>()
const store = useTodoStore()

const name = ref('')
const description = ref('')
const colorKey = ref<ColorKey>(COLOR_KEYS[0])
const error = ref('')
const saving = ref(false)

watch(() => props.open, (open) => {
  if (!open) return
  name.value = props.project?.name ?? ''
  description.value = props.project?.description ?? ''
  colorKey.value = props.project?.colorKey ?? COLOR_KEYS[0]
  error.value = ''
})

async function submit() {
  if (saving.value || !name.value.trim()) return
  saving.value = true
  error.value = ''
  try {
    const payload = {
      name: name.value,
      description: description.value,
      colorKey: colorKey.value
    }
    if (props.project) await store.editProject(props.project.id, payload)
    else await store.addProject(payload)
    emit('close')
  } catch (caught: any) {
    error.value = caught.message
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <BaseDialog :open="open" :title="project ? t('project.edit') : t('project.new')" @close="emit('close')">
    <form class="space-y-5" @submit.prevent="submit">
      <div>
        <label class="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300" for="project-name">{{ t('project.name') }}</label>
        <input
          id="project-name"
          v-model="name"
          type="text"
          maxlength="100"
          :placeholder="t('project.namePlaceholder')"
          class="w-full rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm text-slate-800 dark:text-slate-200 outline-none transition-colors placeholder:text-slate-400 dark:placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
        />
      </div>

      <div>
        <label class="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300" for="project-desc">{{ t('project.desc') }}</label>
        <textarea
          id="project-desc"
          v-model="description"
          rows="3"
          maxlength="255"
          :placeholder="t('project.descPlaceholder')"
          class="w-full resize-none rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 px-4 py-2.5 text-sm text-slate-800 dark:text-slate-200 outline-none transition-colors placeholder:text-slate-400 dark:placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
        ></textarea>
      </div>

      <div>
        <span class="mb-3 block text-sm font-medium text-slate-700 dark:text-slate-300">{{ t('project.color') }}</span>
        <div class="flex flex-wrap items-center gap-3">
          <button
            v-for="key in COLOR_KEYS"
            :key="key"
            type="button"
            :aria-label="colorLabel(key)"
            :class="[
              'h-8 w-8 rounded-full ring-2 ring-offset-2 dark:ring-offset-slate-900 transition-colors',
              themeFor(key).dot,
              colorKey === key ? 'ring-slate-800' : 'ring-transparent hover:ring-slate-300'
            ]"
            @click="colorKey = key"
          ></button>
        </div>
      </div>

      <p v-if="error" class="rounded-lg bg-rose-50 dark:bg-rose-500/20 px-3 py-2 text-sm text-rose-600 dark:text-rose-300">{{ error }}</p>

      <div class="flex justify-end gap-3 pt-1">
        <button type="button" class="rounded-xl px-4 py-2.5 text-sm font-medium text-slate-600 dark:text-slate-300 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800" @click="emit('close')">{{ t('common.cancel') }}</button>
        <button type="submit" :disabled="saving" class="rounded-xl bg-slate-900 dark:bg-blue-600 px-5 py-2.5 text-sm font-medium text-white dark:text-white transition-colors hover:bg-slate-700 dark:hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50">
          {{ saving ? t('common.saving') : project ? t('common.saveChanges') : t('common.create') }}
        </button>
      </div>
    </form>
  </BaseDialog>
</template>
