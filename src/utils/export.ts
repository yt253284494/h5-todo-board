import type { BackupPayload } from '../types/index.ts'
import * as local from '../data/local.ts'

export async function exportAllData() {
  const snapshot = await local.exportSnapshot()
  return {
    app: 'Todo Board',
    version: 1,
    exportedAt: new Date().toISOString(),
    ...snapshot
  }
}

export function downloadJson(payload: BackupPayload): void {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `todo-board-${new Date().toISOString().slice(0, 10)}.json`
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
