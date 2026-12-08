<script setup>
defineProps({
  open: { type: Boolean, default: false },
  title: { type: String, default: '' },
  width: { type: String, default: 'max-w-lg' },
  allowOverflow: { type: Boolean, default: false }
})
const emit = defineEmits(['close'])
</script>

<template>
  <Teleport to="body">
    <div v-if="open" class="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div class="absolute inset-0 bg-slate-900/50 backdrop-blur-sm" @click="emit('close')"></div>
      <div
        :class="[
          'relative flex max-h-[88vh] w-full flex-col rounded-2xl bg-white shadow-2xl ring-1 ring-slate-200',
          allowOverflow ? 'overflow-visible' : 'overflow-hidden',
          width
        ]"
        role="dialog"
        aria-modal="true"
      >
        <header class="flex shrink-0 items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 class="text-lg font-semibold text-slate-900">{{ title }}</h2>
          <button
            type="button"
            class="rounded-lg px-2 py-1 text-2xl leading-none text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            aria-label="关闭"
            @click="emit('close')"
          >
            &times;
          </button>
        </header>
        <div :class="['min-h-0 flex-1 px-6 py-5', allowOverflow ? 'overflow-visible' : 'overflow-y-auto']">
          <slot />
        </div>
        <footer v-if="$slots.footer" class="flex shrink-0 justify-end gap-3 border-t border-slate-100 px-6 py-4">
          <slot name="footer" />
        </footer>
      </div>
    </div>
  </Teleport>
</template>
