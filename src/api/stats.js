import { http } from './client.js'

export const getMonthStats = (year, month) => http.get(`/stats/month?year=${year}&month=${month}`)
