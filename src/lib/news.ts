import { dayLabel, formatTime, shortDate } from './match'

/** "vor 12 Min.", "14:30" (heute), "Gestern 18:05" oder "Mo 14.12." */
export function newsTime(date: Date, now: number): string {
  const min = Math.floor((now - date.getTime()) / 60_000)
  if (min < 1) return 'gerade eben'
  if (min < 60) return `vor ${min} Min.`
  if (dayLabel(date, now) === 'Heute') return formatTime(date)
  if (dayLabel(date, now - 86_400_000) === 'Heute') return `Gestern ${formatTime(date)}`
  return shortDate(date)
}
