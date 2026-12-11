<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { normalizeDateTime, nowText, pad, splitDateTime } from '../../utils/datetime.ts'
import { t } from '../../i18n/index.ts'
import type { MessageKey } from '../../i18n/index.ts'

const props = withDefaults(defineProps<{ modelValue?: string }>(), { modelValue: '' })
const emit = defineEmits<{ 'update:modelValue': [value: string] }>()

const root = ref<HTMLElement | null>(null)
const open = ref(false)
const date = ref('')
const hour = ref('00')
const minute = ref('00')
const second = ref('00')
const viewYear = ref(0)
const viewMonth = ref(0)

const weekdayKeys: MessageKey[] = ['weekday.mon', 'weekday.tue', 'weekday.wed', 'weekday.thu', 'weekday.fri', 'weekday.sat', 'weekday.sun']
const timeFields = { hour, minute, second }
const limits = { hour: 23, minute: 59, second: 59 }
type TimeField = keyof typeof timeFields
interface DateCell {
  date: string
  day: number
  inMonth: boolean
}

function sync(value: string) {
  const parts = splitDateTime(value || nowText())
  const [year, month] = parts.date.split('-').map(Number)
  date.value = parts.date
  ;[hour.value, minute.value, second.value] = parts.time.split(':')
  viewYear.value = year
  viewMonth.value = month
}

watch(() => props.modelValue, sync, { immediate: true })

const value = computed(() =>
  normalizeDateTime(`${date.value} ${pad(hour.value)}:${pad(minute.value)}:${pad(second.value)}`)
)

watch(value, (next) => { if (next) emit('update:modelValue', next) })

const cells = computed(() => {
  const first = new Date(viewYear.value, viewMonth.value - 1, 1)
  const leading = (first.getDay() + 6) % 7
  const start = new Date(viewYear.value, viewMonth.value - 1, 1 - leading)
  return Array.from({ length: 42 }, (_, index) => {
    const current = new Date(start)
    current.setDate(start.getDate() + index)
    return {
      date: `${current.getFullYear()}-${pad(current.getMonth() + 1)}-${pad(current.getDate())}`,
      day: current.getDate(),
      inMonth: current.getMonth() === viewMonth.value - 1
    }
  })
})

function shiftMonth(delta: number) {
  const next = new Date(viewYear.value, viewMonth.value - 1 + delta, 1)
  viewYear.value = next.getFullYear()
  viewMonth.value = next.getMonth() + 1
}

function selectDate(cell: DateCell) {
  date.value = cell.date
  viewYear.value = Number(cell.date.slice(0, 4))
  viewMonth.value = Number(cell.date.slice(5, 7))
}

function useNow() {
  sync(nowText())
}

function onTimeInput(field: TimeField, event: Event) {
  const input = event.target as HTMLInputElement
  const digits = input.value.replace(/\D/g, '').slice(0, 2)
  timeFields[field].value = digits
  input.value = digits
}

function onTimeBlur(field: TimeField, event: Event) {
  const input = event.target as HTMLInputElement
  const parsed = Number(timeFields[field].value || 0)
  const normalized = pad(Math.min(limits[field], Math.max(0, parsed)))
  timeFields[field].value = normalized
  input.value = normalized
}

function onPointerDown(event: PointerEvent) {
  if (open.value && !root.value?.contains(event.target as Node | null)) open.value = false
}

onMounted(() => document.addEventListener('pointerdown', onPointerDown))
onBeforeUnmount(() => document.removeEventListener('pointerdown', onPointerDown))
</script>

<template>
  <div ref="root" class="relative">
    <button
      type="button"
      :class="[
        'flex w-full items-center justify-between gap-3 rounded-xl border bg-white dark:bg-slate-900 px-4 py-3 text-left transition-colors',
        open ? 'border-blue-500 ring-2 ring-blue-100' : 'border-slate-200 dark:border-slate-600 hover:border-slate-300 dark:hover:border-slate-600'
      ]"
      @click="open = !open"
    >
      <span class="font-mono text-sm font-medium text-slate-800 dark:text-slate-200">{{ value || t('dt.placeholder') }}</span>
      <span class="text-xs text-slate-400 dark:text-slate-400">{{ open ? t('dt.collapse') : t('dt.select') }}</span>
    </button>

    <div v-if="open" class="mt-2 rounded-2xl border border-slate-200 dark:border-slate-600 bg-slate-50/60 dark:bg-slate-800/60 p-4">
      <div class="mb-3 flex items-center justify-between">
        <button type="button" class="rounded-lg px-2 py-1 text-sm text-slate-500 dark:text-slate-300 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800" @click="shiftMonth(-1)">&larr;</button>
        <span class="text-sm font-semibold text-slate-800 dark:text-slate-200">{{ t('dt.yearMonth', { year: viewYear, month: viewMonth }) }}</span>
        <button type="button" class="rounded-lg px-2 py-1 text-sm text-slate-500 dark:text-slate-300 transition-colors hover:bg-slate-100 dark:hover:bg-slate-800" @click="shiftMonth(1)">&rarr;</button>
      </div>

      <div class="grid grid-cols-7 gap-1">
        <span v-for="key in weekdayKeys" :key="key" class="pb-1 text-center text-[11px] text-slate-400 dark:text-slate-400">{{ t(key) }}</span>
        <button
          v-for="cell in cells"
          :key="cell.date"
          type="button"
          :data-date="cell.date"
          :class="[
            'h-9 rounded-lg text-xs transition-colors',
            cell.date === date
              ? 'bg-slate-900 dark:bg-blue-600 font-semibold text-white dark:text-white'
              : cell.inMonth
                ? 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                : 'text-slate-300 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
          ]"
          @click="selectDate(cell)"
        >{{ cell.day }}</button>
      </div>

      <div class="mt-4 border-t border-slate-100 dark:border-slate-700 pt-3">
        <div class="mb-2 flex items-center justify-between gap-3">
          <p class="text-xs font-medium text-slate-500 dark:text-slate-300">{{ t('dt.completedTime') }}</p>
          <button type="button" class="text-xs font-medium text-blue-600 dark:text-blue-300 transition-colors hover:text-blue-700 dark:hover:text-blue-200" @click="useNow">{{ t('dt.useNow') }}</button>
        </div>
        <div class="flex items-center gap-2">
          <label v-for="field in ['hour', 'minute', 'second']" :key="field" class="flex flex-1 flex-col items-center gap-1">
            <span class="text-[11px] text-slate-400 dark:text-slate-400">{{ t(field === 'hour' ? 'dt.hour' : field === 'minute' ? 'dt.minute' : 'dt.second') }}</span>
            <input
              :value="timeFields[field].value"
              type="text"
              inputmode="numeric"
              maxlength="2"
              class="w-full rounded-lg border border-slate-200 dark:border-slate-600 px-2 py-1.5 text-center font-mono text-sm text-slate-800 dark:text-slate-200 outline-none transition-colors focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              @input="onTimeInput(field, $event)"
              @blur="onTimeBlur(field, $event)"
            />
          </label>
        </div>
      </div>

      <div class="mt-4 flex items-center justify-end">
        <button type="button" class="rounded-lg bg-slate-900 dark:bg-blue-600 px-4 py-1.5 text-xs font-medium text-white dark:text-white transition-colors hover:bg-slate-700 dark:hover:bg-blue-500" @click="open = false">{{ t('dt.done') }}</button>
      </div>
    </div>
  </div>
</template>
