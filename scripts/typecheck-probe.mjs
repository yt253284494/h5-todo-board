/**
 * 类型严格度探针：分别测量 noImplicitAny / strictNullChecks / 两者全开时的错误数量与分布。
 *
 * 用法：
 *   pnpm typecheck:probe                 打印当前探针结果（如有基线则显示增量）
 *   pnpm typecheck:probe -- --save       将当前结果写入 report/ts-strict-baseline.json
 *   pnpm typecheck:probe -- --details all
 *   pnpm typecheck:probe -- --details implicitAny --filter src/utils
 */
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const baselinePath = join(root, 'report', 'ts-strict-baseline.json')

const PROBES = [
  {
    key: 'implicitAny',
    label: 'noImplicitAny',
    args: ['--noImplicitAny', 'true', '--strictNullChecks', 'false'],
  },
  {
    key: 'nullChecks',
    label: 'strictNullChecks',
    args: ['--noImplicitAny', 'false', '--strictNullChecks', 'true'],
  },
  {
    key: 'all',
    label: '两者全开',
    args: ['--noImplicitAny', 'true', '--strictNullChecks', 'true'],
  },
]

function runProbe(probe) {
  const result = spawnSync(
    'pnpm',
    ['exec', 'vue-tsc', '--noEmit', '--pretty', 'false', ...probe.args],
    { cwd: root, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 },
  )
  const output = `${result.stdout || ''}${result.stderr || ''}`
  const errors = []
  const pattern = /^(.+?)\((\d+),(\d+)\): error (TS\d+): (.*)$/
  for (const line of output.split(/\r?\n/)) {
    const match = line.match(pattern)
    if (match) {
      errors.push({
        file: match[1],
        line: Number(match[2]),
        column: Number(match[3]),
        code: match[4],
        message: match[5],
      })
    }
  }
  return errors
}

function rank(counts) {
  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([name, count]) => ({ name, count }))
}

function summarize(errors) {
  const byCode = {}
  const byDir = {}
  const byFile = {}
  for (const error of errors) {
    byCode[error.code] = (byCode[error.code] || 0) + 1
    const segments = error.file.split('/')
    const dir = segments.length > 1 ? segments.slice(0, -1).join('/') : '(root)'
    byDir[dir] = (byDir[dir] || 0) + 1
    byFile[error.file] = (byFile[error.file] || 0) + 1
  }
  return {
    total: errors.length,
    byCode: rank(byCode),
    byDir: rank(byDir),
    byFile: rank(byFile),
  }
}

function formatTop(items, limit = 6) {
  if (!items.length) return '  （无）'
  return items
    .slice(0, limit)
    .map((item) => `    ${item.name}: ${item.count}`)
    .join('\n')
}

function main() {
  const args = process.argv.slice(2)
  const save = args.includes('--save')
  const detailsIndex = args.indexOf('--details')
  const details = detailsIndex >= 0 ? args[detailsIndex + 1] : null
  const filterIndex = args.indexOf('--filter')
  const filter = filterIndex >= 0 ? args[filterIndex + 1] : null

  const baseline = existsSync(baselinePath)
    ? JSON.parse(readFileSync(baselinePath, 'utf8'))
    : null

  const snapshot = { generatedAt: new Date().toISOString(), probes: {} }
  const detailSets = {}

  console.log('TypeScript 严格度探针')
  if (baseline) console.log(`基线：${baseline.generatedAt}`)
  console.log('')

  for (const probe of PROBES) {
    const errors = runProbe(probe)
    const summary = summarize(errors)
    snapshot.probes[probe.key] = summary
    detailSets[probe.key] = errors

    const previous = baseline?.probes?.[probe.key]?.total
    const delta = previous == null ? '' : `（基线 ${previous}，Δ${summary.total - previous >= 0 ? '+' : ''}${summary.total - previous}）`
    console.log(`[${probe.label}] ${summary.total} 处错误${delta}`)
    console.log('  按目录：')
    console.log(formatTop(summary.byDir))
    console.log('  按错误码：')
    console.log(formatTop(summary.byCode, 8))
    console.log('')
  }

  if (details) {
    const probe = PROBES.find((item) => item.key === details || item.label === details)
    if (!probe) {
      console.error(`未知探针：${details}（可选 ${PROBES.map((item) => item.key).join(' / ')}）`)
      process.exitCode = 1
      return
    }
    const errors = detailSets[probe.key].filter(
      (error) => !filter || error.file.includes(filter),
    )
    console.log(`--- ${probe.label} 明细（${errors.length} 处${filter ? `，过滤 "${filter}"` : ''}）---`)
    for (const error of errors) {
      console.log(`${error.file}(${error.line},${error.column}): ${error.code}: ${error.message}`)
    }
    return
  }

  if (save) {
    mkdirSync(dirname(baselinePath), { recursive: true })
    writeFileSync(baselinePath, `${JSON.stringify(snapshot, null, 2)}\n`, 'utf8')
    console.log(`基线已保存：report/ts-strict-baseline.json`)
  } else if (!baseline) {
    console.log('提示：运行 pnpm typecheck:probe -- --save 保存基线。')
  }
}

main()
