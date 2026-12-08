import { Router } from 'express'
import * as stats from '../repositories/statsRepository.js'

const router = Router()

router.get('/month', async (req, res) => {
  const year = Number(req.query.year)
  const month = Number(req.query.month)

  if (!Number.isInteger(year) || year < 1970 || year > 9999 ||
      !Number.isInteger(month) || month < 1 || month > 12) {
    return res.status(400).json({ success: false, message: '年月参数不合法' })
  }

  const completions = await stats.findMonthCompletions(year, month)
  const counts = new Map()
  const byCategory = new Map()
  for (const item of completions) {
    counts.set(item.date, (counts.get(item.date) ?? 0) + 1)
    const buckets = byCategory.get(item.date) ?? Object.create(null)
    byCategory.set(item.date, buckets)
    const category = item.category || '未分类'
    buckets[category] = (buckets[category] ?? 0) + 1
  }

  const days = stats.buildMonthDays(year, month).map((day) => ({
    ...day,
    count: counts.get(day.date) ?? 0,
    byCategory: byCategory.get(day.date) ?? {}
  }))

  res.json({ success: true, data: { year, month, days, completions } })
})

export default router
