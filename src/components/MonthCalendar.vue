<script setup>
import { computed } from 'vue'

const props = defineProps({
  year: { type: Number, required: true },
  month: { type: Number, required: true },
  days: { type: Array, default: () => [] },
  completionsByDate: { type: Map, default: () => new Map() }
})
const emit = defineEmits(['select-date', 'prev', 'next'])

const weekdays = ['一', '二', '三', '四', '五', '六', '日']
const leadingBlanks = computed(() =>
  (new Date(Date.UTC(props.year, props.month - 1, 1)).getUTCDay() + 6) % 7
)

function itemsOf(date) {
  return props.completionsByDate.get(date) ?? []
}
</script>

<template>
  <div class="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
    <div class="mb-5 flex items-center justify-between">
      <h2 class="text-base font-semibold text-slate-900">完成日历</h2>
      <div class="flex items-center gap-2">
        <button type="button" class="rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm text-slate-600 transition hover:bg-slate-50" @click="emit('prev')">&larr;</button>
        <span class="min-w-28 text-center text-sm font-semibold text-slate-800">{{ year }} 年 {{ month }} 月</span>
        <button type="button" class="rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm text-slate-600 transition hover:bg-slate-50" @click="emit('next')">&rarr;</button>
      </div>
    </div>

    <div class="grid grid-cols-7 gap-2">
      <div v-for="day in weekdays" :key="day" class="pb-2 text-center text-xs font-medium text-slate-400">{{ day }}</div>
      <div v-for="blank in leadingBlanks" :key="`blank-${blank}`" class="min-h-28 rounded-xl bg-slate-50/60"></div>

      <button
        v-for="day in days"
        :key="day.date"
        type="button"
        :class="[
          'flex min-h-28 flex-col rounded-xl border p-2.5 text-left transition',
          day.count > 0
            ? 'border-blue-200 bg-blue-50/60 hover:border-blue-400 hover:bg-blue-50'
            : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
        ]"
        :aria-label="`${day.date}，完成 ${day.count} 项`"
        @click="emit('select-date', day.date)"
      >
        <div class="flex items-center justify-between">
          <span class="text-sm font-medium text-slate-700">{{ day.day }}</span>
          <span v-if="day.count" class="rounded-full bg-blue-600 px-2 py-0.5 text-xs font-semibold text-white">{{ day.count }}</span>
        </div>
        <div class="mt-2 min-w-0 space-y-1">
          <p v-for="item in itemsOf(day.date).slice(0, 2)" :key="item.id" class="truncate text-xs text-slate-600">&middot; {{ item.title }}</p>
          <p v-if="itemsOf(day.date).length > 2" class="text-xs text-slate-400">还有 {{ itemsOf(day.date).length - 2 }} 项</p>
        </div>
      </button>
    </div>
  </div>
</template>
