import { teamSummary } from '../stats.js'
import { todayString } from './validation.js'

export function goalProgress(goal, matches) {
  const seasonMatches = matches.filter(match => match.date.startsWith(`${goal.season}-`))
  const current = teamSummary(seasonMatches)[goal.metric] ?? 0
  const percent = goal.target ? Math.min(100, Math.round((current / goal.target) * 100)) : 0
  return { current, percent, done: current >= goal.target }
}

export function daysUntil(date, today = todayString()) {
  return Math.round((Date.parse(date) - Date.parse(today)) / 86400000)
}

export function dDayLabel(days) {
  if (days === 0) return 'D-day'
  return days > 0 ? `D-${days}` : `D+${-days}`
}
