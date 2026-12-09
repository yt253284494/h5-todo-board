<script setup>
import BaseDialog from '../base/BaseDialog.vue'

defineProps({
  open: { type: Boolean, default: false }
})
const emit = defineEmits(['close'])

const steps = [
  {
    key: 'project',
    no: '01',
    title: '创建项目',
    desc: '点击右上角「操作 → 新建项目」，填写名称、描述并挑一个标识色，项目会出现在总览卡片中。'
  },
  {
    key: 'todo',
    no: '02',
    title: '录入待办',
    desc: '在弹窗中「新建待办」，可设置类别标签、紧急/高/中/低优先级，以及预计起止时间（默认当天 08:30–18:00）。'
  },
  {
    key: 'stats',
    no: '03',
    title: '查看统计',
    desc: '「统计」页按月展示完成日历与折线图，格子按当日最高优先级着色，点击日期可查看当天完成详情。'
  },
  {
    key: 'gantt',
    no: '04',
    title: '甘特图排期',
    desc: '「甘特图」页按月展示各项目待办的预计区间，颜色对应优先级，竖线为日期网格与今天参照，已完成项在左侧标注 (已完成)。'
  },
  {
    key: 'maintain',
    no: '05',
    title: '备份与恢复',
    desc: '待办可编辑、指定精确到秒的完成时间、软删除；「回收站」可恢复；「操作」中导出 JSON 备份，或用「导入数据」合并还原。'
  }
]
</script>

<template>
  <BaseDialog :open="open" title="使用指南" width="max-w-3xl" @close="emit('close')">
    <div class="space-y-6">
      <p class="text-sm leading-6 text-slate-500 dark:text-slate-400">
        这是一个完全运行在浏览器里的待办看板，数据保存在本机 IndexedDB，无需登录、无需服务器。五步上手：
      </p>

      <div class="grid gap-4 sm:grid-cols-2">
        <div
          v-for="step in steps"
          :key="step.key"
          class="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950/40 p-4"
        >
          <div class="mb-3 flex h-24 items-center justify-center rounded-xl bg-slate-50 dark:bg-slate-800/60">
            <svg viewBox="0 0 160 88" class="h-20 w-full" aria-hidden="true">
              <template v-if="step.key === 'project'">
                <rect x="14" y="14" width="132" height="60" rx="10" class="fill-white dark:fill-slate-900 stroke-slate-200 dark:stroke-slate-700" stroke-width="2" />
                <circle cx="36" cy="34" r="6" class="fill-blue-500" />
                <rect x="50" y="29" width="54" height="9" rx="4.5" class="fill-slate-300 dark:fill-slate-600" />
                <rect x="28" y="51" width="104" height="7" rx="3.5" class="fill-slate-200 dark:fill-slate-700" />
                <rect x="28" y="63" width="72" height="6" rx="3" class="fill-slate-100 dark:fill-slate-800" />
              </template>
              <template v-else-if="step.key === 'todo'">
                <rect x="14" y="12" width="132" height="64" rx="10" class="fill-white dark:fill-slate-900 stroke-slate-200 dark:stroke-slate-700" stroke-width="2" />
                <rect x="28" y="25" width="13" height="13" rx="4" class="fill-blue-600" />
                <path d="M31 31.5l3 3 5.5-6" class="stroke-white" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round" />
                <rect x="50" y="27" width="78" height="8" rx="4" class="fill-slate-300 dark:fill-slate-600" />
                <rect x="28" y="50" width="13" height="13" rx="4" class="fill-slate-200 dark:fill-slate-700" />
                <rect x="50" y="52" width="62" height="8" rx="4" class="fill-slate-200 dark:fill-slate-700" />
                <circle cx="128" cy="56" r="7" class="fill-emerald-500" />
              </template>
              <template v-else-if="step.key === 'stats'">
                <rect x="14" y="12" width="132" height="64" rx="10" class="fill-white dark:fill-slate-900 stroke-slate-200 dark:stroke-slate-700" stroke-width="2" />
                <rect x="28" y="25" width="18" height="16" rx="4" class="fill-blue-500" />
                <rect x="52" y="25" width="18" height="16" rx="4" class="fill-violet-500" />
                <rect x="76" y="25" width="18" height="16" rx="4" class="fill-slate-100 dark:fill-slate-800" />
                <rect x="100" y="25" width="18" height="16" rx="4" class="fill-amber-500" />
                <rect x="124" y="25" width="18" height="16" rx="4" class="fill-slate-100 dark:fill-slate-800" />
                <rect x="28" y="47" width="18" height="16" rx="4" class="fill-emerald-500" />
                <rect x="52" y="47" width="18" height="16" rx="4" class="fill-slate-100 dark:fill-slate-800" />
                <rect x="76" y="47" width="18" height="16" rx="4" class="fill-rose-500" />
                <rect x="100" y="47" width="18" height="16" rx="4" class="fill-blue-500" />
                <rect x="124" y="47" width="18" height="16" rx="4" class="fill-slate-100 dark:fill-slate-800" />
              </template>
              <template v-else-if="step.key === 'gantt'">
                <rect x="14" y="10" width="132" height="68" rx="10" class="fill-white dark:fill-slate-900 stroke-slate-200 dark:stroke-slate-700" stroke-width="2" />
                <rect x="28" y="20" width="104" height="4" rx="2" class="fill-slate-100 dark:fill-slate-800" />
                <line x1="52" y1="26" x2="52" y2="76" class="stroke-slate-100 dark:stroke-slate-800" stroke-width="1" />
                <line x1="80" y1="26" x2="80" y2="76" class="stroke-slate-100 dark:stroke-slate-800" stroke-width="1" />
                <line x1="108" y1="26" x2="108" y2="76" class="stroke-slate-100 dark:stroke-slate-800" stroke-width="1" />
                <rect x="28" y="38" width="62" height="7" rx="3.5" class="fill-blue-500" />
                <rect x="72" y="54" width="50" height="7" rx="3.5" class="fill-rose-500" />
                <rect x="34" y="70" width="44" height="7" rx="3.5" class="fill-emerald-500" />
                <line x1="94" y1="18" x2="94" y2="76" class="stroke-blue-400" stroke-width="1.5" stroke-dasharray="3 2" />
              </template>
              <template v-else>
                <rect x="14" y="12" width="132" height="64" rx="10" class="fill-white dark:fill-slate-900 stroke-slate-200 dark:stroke-slate-700" stroke-width="2" />
                <path d="M52 34h56v30a6 6 0 0 1-6 6H58a6 6 0 0 1-6-6z" class="fill-slate-100 dark:fill-slate-800 stroke-slate-300 dark:stroke-slate-600" stroke-width="2" />
                <path d="M46 34h68" class="stroke-slate-400 dark:stroke-slate-500" stroke-width="3" stroke-linecap="round" />
                <path d="M68 30v-8a8 8 0 0 1 16 0v8" class="stroke-slate-400 dark:stroke-slate-500" stroke-width="2.5" fill="none" />
                <path d="M80 44v14M74 52l6 6 6-6" class="stroke-blue-500" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round" />
                <circle cx="120" cy="24" r="9" class="fill-emerald-500/20" />
                <path d="M116 24l3 3 5-6" class="stroke-emerald-500" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round" />
              </template>
            </svg>
          </div>
          <div class="flex items-center gap-2">
            <span class="rounded-lg bg-slate-900 dark:bg-blue-600 px-2 py-0.5 text-xs font-bold text-white dark:text-white">{{ step.no }}</span>
            <h3 class="text-sm font-semibold text-slate-900 dark:text-slate-100">{{ step.title }}</h3>
          </div>
          <p class="mt-2 text-xs leading-5 text-slate-500 dark:text-slate-400">{{ step.desc }}</p>
        </div>
      </div>

      <div class="rounded-2xl bg-blue-50 dark:bg-blue-500/10 p-4 text-sm leading-6 text-blue-800 dark:text-blue-200">
        <p class="font-semibold">小贴士</p>
        <ul class="mt-1 list-disc space-y-1 pl-5">
          <li>自定义类别标签会自动着色，相同标签颜色固定不变。</li>
          <li>优先级分四档，统计分布与甘特图使用同一套配色。</li>
          <li>甘特图每 5 天一条竖向网格线，蓝色虚线标出今天；已完成项用文字标注，条形颜色不变。</li>
          <li>完成待办时可精确到秒指定完成时间，统计日历据此归类。</li>
          <li>预计起止时间默认当天 08:30–18:00，可在新建待办时调整。</li>
          <li>总览页可拖拽项目卡片调整顺序，甘特图分组顺序同步更新。</li>
          <li>删除的项目和待办先进入回收站，可恢复；清空前请导出备份。</li>
          <li>导入备份采用合并方式：现有数据保留，同名项目自动加后缀，结构有误会逐字段提示。</li>
          <li>页头可切换暗黑/浅色模式，偏好自动保存在本机。</li>
        </ul>
      </div>
    </div>
  </BaseDialog>
</template>
