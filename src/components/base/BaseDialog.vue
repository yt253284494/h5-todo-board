<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue'
import { acquireDialogLayer } from '../../stores/dialogLayer.ts'
import type { DialogLayer } from '../../stores/dialogLayer.ts'
import { t } from '../../i18n/index.ts'

const props = withDefaults(defineProps<{
  open?: boolean
  title?: string
  width?: string
}>(), { open: false, title: '', width: 'max-w-lg' })
const emit = defineEmits<{ close: [] }>()

const layer = ref('z-50')
let currentLayer: DialogLayer | null = null

function releaseLayer() {
  currentLayer?.release()
  currentLayer = null
}

watch(
  () => props.open,
  (open) => {
    releaseLayer()
    if (open) {
      currentLayer = acquireDialogLayer()
      layer.value = currentLayer.layer
    }
  },
  { immediate: true }
)

onBeforeUnmount(releaseLayer)
</script>

<template>
  <Teleport to="body">
    <div v-if="open" :class="['fixed inset-0 flex items-center justify-center p-4', layer]">
      <div class="absolute inset-0 bg-slate-900/50" @click="emit('close')"></div>
      <div
        :class="[
          'relative flex max-h-[92vh] w-full flex-col overflow-hidden rounded-2xl bg-white dark:bg-slate-900 shadow-2xl ring-1 ring-slate-200 dark:ring-slate-600 sm:max-h-[88vh]',
          width
        ]"
        role="dialog"
        aria-modal="true"
      >
        <header class="flex shrink-0 items-center justify-between border-b border-slate-100 dark:border-slate-700 px-4 py-3 sm:px-6 sm:py-4">
          <h2 class="text-lg font-semibold text-slate-900 dark:text-slate-100">{{ title }}</h2>
          <button
            type="button"
            class="rounded-lg px-2 py-1 text-2xl leading-none text-slate-400 dark:text-slate-400 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-300"
            :aria-label="t('common.close')"
            @click="emit('close')"
          >
            &times;
          </button>
        </header>
        <div class="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6 sm:py-5">
          <slot />
        </div>
        <footer v-if="$slots.footer" class="flex shrink-0 flex-wrap justify-end gap-3 border-t border-slate-100 dark:border-slate-700 px-4 py-3 sm:px-6 sm:py-4">
          <slot name="footer" />
        </footer>
      </div>
    </div>
  </Teleport>
</template>
