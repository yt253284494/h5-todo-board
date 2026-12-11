<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { projectInitial, themeFor } from '../../utils/theme.ts'
import type { ProjectView } from '../../types/index.ts'
import { t } from '../../i18n/index.ts'

const props = withDefaults(defineProps<{
  modelValue?: number | string
  projects?: ProjectView[]
  placeholder?: string
}>(), {
  modelValue: '',
  projects: () => [],
  placeholder: undefined
})

const placeholderText = computed(() => props.placeholder ?? t('picker.placeholder'))
const emit = defineEmits<{ 'update:modelValue': [value: number] }>()

const root = ref<HTMLElement | null>(null)
const open = ref(false)
const selected = computed(() => props.projects.find((project) => project.id === props.modelValue))

function toggle() {
  open.value = !open.value
}

function select(project: ProjectView) {
  emit('update:modelValue', project.id)
  open.value = false
}

function onDocumentClick(event: Event) {
  if (root.value && event.target instanceof Node && !root.value.contains(event.target)) open.value = false
}

onMounted(() => document.addEventListener('click', onDocumentClick))
onBeforeUnmount(() => document.removeEventListener('click', onDocumentClick))
</script>

<template>
  <div ref="root" class="relative">
    <button
      type="button"
      :aria-expanded="open"
      class="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 px-4 py-2.5 text-left text-sm text-slate-800 dark:text-slate-200 outline-none transition-colors hover:border-slate-300 dark:hover:border-slate-600 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
      @click.stop="toggle"
    >
      <span class="flex min-w-0 items-center gap-2">
        <template v-if="selected">
          <span :class="['flex h-5 w-5 shrink-0 items-center justify-center rounded text-[10px] font-bold text-white', themeFor(selected.colorKey).dot]">{{ projectInitial(selected.name) }}</span>
          <span class="truncate">{{ selected.name }}</span>
        </template>
        <span v-else class="text-slate-400 dark:text-slate-400">{{ placeholderText }}</span>
      </span>
      <span :class="['shrink-0 text-xs text-slate-400 dark:text-slate-400 transition-transform', open ? 'rotate-180' : '']">&#9660;</span>
    </button>

    <div
      v-if="open"
      class="absolute z-20 mt-2 max-h-56 w-full overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 p-1 shadow-lg"
    >
      <button
        v-for="project in projects"
        :key="project.id"
        type="button"
        :class="[
          'flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm transition-colors',
          modelValue === project.id ? 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
        ]"
        @click.stop="select(project)"
      >
        <span class="flex min-w-0 items-center gap-2">
          <span :class="['flex h-5 w-5 shrink-0 items-center justify-center rounded text-[10px] font-bold text-white', themeFor(project.colorKey).dot]">{{ projectInitial(project.name) }}</span>
          <span class="truncate">{{ project.name }}</span>
        </span>
        <span v-if="modelValue === project.id" class="shrink-0 text-blue-600 dark:text-blue-300">&#10003;</span>
      </button>
      <p v-if="!projects.length" class="px-3 py-4 text-center text-xs text-slate-400 dark:text-slate-400">{{ t('picker.none') }}</p>
    </div>
  </div>
</template>
