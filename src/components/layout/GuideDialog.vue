<script setup lang="ts">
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
    desc: '「操作 → 新建项目」填写名称、描述与标识色；顶部按周/月切换并翻页（周标签带第几周），「回到当前」一键复位，总览指标与项目卡片数字同步更新，卡片可拖拽排序。'
  },
  {
    key: 'todo',
    no: '02',
    title: '录入待办',
    desc: '在项目弹窗「新建待办」，可用内置标签或「+ 新建标签」添加自定义标签（可选颜色、同名可改色），可设紧急/高/中/低优先级和预计起止时间（默认当天 08:30–18:00）。'
  },
  {
    key: 'stats',
    no: '03',
    title: '查看统计',
    desc: '「统计」页按月展示完成日历与折线图，格子按当日最高优先级着色，点击日期查看当天完成详情。'
  },
  {
    key: 'gantt',
    no: '04',
    title: '甘特图排期',
    desc: '「甘特图」页按月查看排期，条形颜色对应优先级、蓝色虚线为今天，已完成项标注 (已完成)，分组顺序与总览一致。'
  },
  {
    key: 'maintain',
    no: '05',
    title: '备份与恢复',
    desc: '待办可编辑、可精确到秒指定完成时间、软删除进回收站；「操作」导出 JSON 备份，或用「导入数据」合并还原。'
  }
]
</script>

<template>
  <BaseDialog :open="open" title="使用指南" width="max-w-3xl" @close="emit('close')">
    <div class="space-y-6">
      <p class="text-sm leading-6 text-slate-500 dark:text-slate-300">
        这是一个完全运行在浏览器里的待办看板，数据保存在本机 IndexedDB，无需登录、无需服务器。五步上手：
      </p>

      <div class="grid gap-4 sm:grid-cols-2">
        <div
          v-for="step in steps"
          :key="step.key"
          class="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/40 p-4"
        >
          <div class="mb-3 flex h-24 items-center justify-center rounded-xl bg-slate-50 dark:bg-slate-800/60">
            <svg viewBox="0 0 160 88" class="h-20 w-full" aria-hidden="true">
              <template v-if="step.key === 'project'">
                <rect x="14" y="14" width="132" height="60" rx="10" class="fill-white dark:fill-slate-900 stroke-slate-200 dark:stroke-slate-600" stroke-width="2" />
                <circle cx="36" cy="34" r="6" class="fill-blue-500" />
                <rect x="50" y="29" width="54" height="9" rx="4.5" class="fill-slate-300 dark:fill-slate-500" />
                <rect x="28" y="51" width="104" height="7" rx="3.5" class="fill-slate-200 dark:fill-slate-600" />
                <rect x="28" y="63" width="72" height="6" rx="3" class="fill-slate-100 dark:fill-slate-700" />
              </template>
              <template v-else-if="step.key === 'todo'">
                <rect x="14" y="12" width="132" height="64" rx="10" class="fill-white dark:fill-slate-900 stroke-slate-200 dark:stroke-slate-600" stroke-width="2" />
                <rect x="28" y="25" width="13" height="13" rx="4" class="fill-blue-600" />
                <path d="M31 31.5l3 3 5.5-6" class="stroke-white" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round" />
                <rect x="50" y="27" width="78" height="8" rx="4" class="fill-slate-300 dark:fill-slate-500" />
                <rect x="28" y="50" width="13" height="13" rx="4" class="fill-slate-200 dark:fill-slate-600" />
                <rect x="50" y="52" width="62" height="8" rx="4" class="fill-slate-200 dark:fill-slate-600" />
                <circle cx="128" cy="56" r="7" class="fill-emerald-500" />
              </template>
              <template v-else-if="step.key === 'stats'">
                <rect x="14" y="12" width="132" height="64" rx="10" class="fill-white dark:fill-slate-900 stroke-slate-200 dark:stroke-slate-600" stroke-width="2" />
                <rect x="28" y="25" width="18" height="16" rx="4" class="fill-blue-500" />
                <rect x="52" y="25" width="18" height="16" rx="4" class="fill-violet-500" />
                <rect x="76" y="25" width="18" height="16" rx="4" class="fill-slate-100 dark:fill-slate-700" />
                <rect x="100" y="25" width="18" height="16" rx="4" class="fill-amber-500" />
                <rect x="124" y="25" width="18" height="16" rx="4" class="fill-slate-100 dark:fill-slate-700" />
                <rect x="28" y="47" width="18" height="16" rx="4" class="fill-emerald-500" />
                <rect x="52" y="47" width="18" height="16" rx="4" class="fill-slate-100 dark:fill-slate-700" />
                <rect x="76" y="47" width="18" height="16" rx="4" class="fill-rose-500" />
                <rect x="100" y="47" width="18" height="16" rx="4" class="fill-blue-500" />
                <rect x="124" y="47" width="18" height="16" rx="4" class="fill-slate-100 dark:fill-slate-700" />
              </template>
              <template v-else-if="step.key === 'gantt'">
                <rect x="14" y="10" width="132" height="68" rx="10" class="fill-white dark:fill-slate-900 stroke-slate-200 dark:stroke-slate-600" stroke-width="2" />
                <rect x="28" y="20" width="104" height="4" rx="2" class="fill-slate-100 dark:fill-slate-700" />
                <line x1="52" y1="26" x2="52" y2="76" class="stroke-slate-100 dark:stroke-slate-700" stroke-width="1" />
                <line x1="80" y1="26" x2="80" y2="76" class="stroke-slate-100 dark:stroke-slate-700" stroke-width="1" />
                <line x1="108" y1="26" x2="108" y2="76" class="stroke-slate-100 dark:stroke-slate-700" stroke-width="1" />
                <rect x="28" y="38" width="62" height="7" rx="3.5" class="fill-blue-500" />
                <rect x="72" y="54" width="50" height="7" rx="3.5" class="fill-rose-500" />
                <rect x="34" y="70" width="44" height="7" rx="3.5" class="fill-emerald-500" />
                <line x1="94" y1="18" x2="94" y2="76" class="stroke-blue-400" stroke-width="1.5" stroke-dasharray="3 2" />
              </template>
              <template v-else>
                <rect x="14" y="12" width="132" height="64" rx="10" class="fill-white dark:fill-slate-900 stroke-slate-200 dark:stroke-slate-600" stroke-width="2" />
                <path d="M52 34h56v30a6 6 0 0 1-6 6H58a6 6 0 0 1-6-6z" class="fill-slate-100 dark:fill-slate-700 stroke-slate-300 dark:stroke-slate-500" stroke-width="2" />
                <path d="M46 34h68" class="stroke-slate-400 dark:stroke-slate-400" stroke-width="3" stroke-linecap="round" />
                <path d="M68 30v-8a8 8 0 0 1 16 0v8" class="stroke-slate-400 dark:stroke-slate-400" stroke-width="2.5" fill="none" />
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
          <p class="mt-2 text-xs leading-5 text-slate-500 dark:text-slate-300">{{ step.desc }}</p>
        </div>
      </div>

      <div class="rounded-2xl bg-blue-50 dark:bg-blue-500/15 p-4 text-sm leading-6 text-blue-800 dark:text-blue-200">
        <p class="font-semibold">小贴士</p>
        <ul class="mt-1 list-disc space-y-1 pl-5">
          <li>自定义标签可选颜色、添加后长期保留并随 JSON 备份导出；标签与优先级自动着色，统计与甘特图共用一套配色。</li>
          <li>甘特图每 5 天一条网格线、蓝色虚线标出今天；条形起止为预计开始 → 预计结束 / 实际完成。</li>
          <li>完成待办可精确到秒指定完成时间；预计起止默认当天 08:30–18:00。</li>
          <li>顶部按周/月翻页查看任意周期（周标签带第几周），「回到当前」一键复位；完成/剩余待办与项目卡片数字都按所选周期统计。</li>
          <li>点击「完成待办」或「剩余待办」数字，弹窗按项目分类列出该周期内的具体待办，项目内可按优先级或标签聚合（默认优先级），可直接编辑某一条。</li>
          <li>项目详情中未完成与已完成待办先按时间（周/月）分组，组内默认按标签聚合，可切换为按优先级；标签用圆点、优先级用信号格标记分组头。</li>
          <li>项目详情「查看已完成」默认显示最近三个月，点「加载更早的三个月」逐段往前追溯；时间维度（周/月）独立于总览，互不干扰。</li>
          <li>删除先入回收站可恢复；导入为合并追加，结构有误逐字段提示；页头可切换暗黑模式。</li>
        </ul>
      </div>
    </div>
  </BaseDialog>
</template>
