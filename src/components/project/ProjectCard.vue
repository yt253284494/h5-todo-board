<script setup lang="ts">
import { computed } from 'vue'
import { projectInitial, themeFor } from '../../utils/theme.ts'
import { t } from '../../i18n/index.ts'

const props = defineProps({
  project: { type: Object, required: true },
  // 周期口径的 { done, remaining }；不传时回退到项目全量统计
  periodStats: { type: Object, default: null }
})
const emit = defineEmits(['open', 'handle-touchstart', 'handle-touchmove', 'handle-touchend'])

const theme = computed(() => themeFor(props.project.colorKey))
const initial = computed(() => projectInitial(props.project.name))
const doneCount = computed(() => props.periodStats?.done ?? props.project.total - props.project.remaining)
const remainCount = computed(() => props.periodStats?.remaining ?? props.project.remaining)
</script>

<template>
  <div
    draggable="true"
    :data-project-id="project.id"
    class="group flex cursor-grab flex-col rounded-2xl bg-white dark:bg-slate-900 shadow-sm ring-1 ring-slate-200 dark:ring-slate-600 transition hover:-translate-y-0.5 hover:shadow-lg hover:ring-slate-300 active:cursor-grabbing"
  >
    <button type="button" class="flex flex-1 flex-col p-6 pb-3 text-left" @click="emit('open', project)">
      <div class="flex items-start justify-between gap-4">
        <span :class="['flex h-10 w-10 items-center justify-center rounded-lg text-base font-bold text-white', theme.dot]">{{ initial }}</span>
        <span
          class="flex shrink-0 touch-none select-none items-center rounded-lg p-2 text-slate-400 dark:text-slate-400"
          :title="t('card.dragHint')"
          @touchstart.prevent.stop="emit('handle-touchstart', $event, project.id)"
          @touchmove.prevent.stop="emit('handle-touchmove', $event)"
          @touchend.prevent.stop="emit('handle-touchend', $event)"
          @touchcancel.prevent.stop="emit('handle-touchend', $event)"
        >
          <svg viewBox="0 0 10 16" class="h-4 w-2.5 fill-current" aria-hidden="true">
            <circle cx="2" cy="3" r="1.2" /><circle cx="8" cy="3" r="1.2" />
            <circle cx="2" cy="8" r="1.2" /><circle cx="8" cy="8" r="1.2" />
            <circle cx="2" cy="13" r="1.2" /><circle cx="8" cy="13" r="1.2" />
          </svg>
        </span>
      </div>

      <h3 class="mt-4 truncate text-lg font-semibold text-slate-900 dark:text-slate-100">{{ project.name }}</h3>
      <p class="mt-1 min-h-10 text-sm leading-5 text-slate-500 dark:text-slate-300 line-clamp-2">
        {{ project.description || t('card.noDesc') }}
      </p>
    </button>

    <div class="mt-auto flex items-end justify-between px-6 pb-6">
      <button type="button" class="text-left" @click="emit('open', project)">
        <div class="flex items-baseline gap-1.5">
          <div class="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">{{ remainCount }}</div>
          <span class="text-xs text-slate-400 dark:text-slate-400">{{ t('card.remaining') }}</span>
        </div>
        <div class="mt-1 text-xs text-slate-400 dark:text-slate-400">{{ t('card.completed', { n: doneCount }) }}</div>
      </button>
      <button
        type="button"
        class="rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-500 dark:text-slate-300 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-slate-200"
        @click="emit('open', project)"
      >{{ t('card.view') }}</button>
    </div>
  </div>
</template>
