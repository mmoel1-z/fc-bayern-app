import type { Match } from '../api/openligadb'
import { formatTime, kickoff } from './match'
import DATA from '../data/uebertragung.json'

/** Sender oder Streamer in Deutschland; `free` = kostenlos empfangbar */
export type Broadcaster = { name: string; note: string; free?: boolean }

type Exception = {
  datum: string
  wettbewerb: string
  /** kommt zu den Sendern aus der Regel dazu (Free-TV) */
  zusaetzlich?: Broadcaster[]
  /** ersetzt die Regel (z. B. Champions League bei Prime Video) */
  stattdessen?: Broadcaster[]
}

const TZ = 'Europe/Berlin'
const EXCEPTIONS = DATA.ausnahmen as Exception[]
const VALID_UNTIL = DATA.gueltigBis as Record<string, string>

const SKY: Broadcaster = { name: 'Sky', note: 'Stream über WOW' }

/** Feste Regel je Wettbewerb und Wochentag (Rechte ab 2025/26, siehe CLAUDE.md) */
function byRule(id: string, date: Date): Broadcaster[] {
  const day = date.toLocaleDateString('en-US', { timeZone: TZ, weekday: 'short' })
  const midweek = day === 'Tue' || day === 'Wed'
  switch (id) {
    case 'bl1': {
      if (day === 'Sun') return [{ name: 'DAZN', note: 'Einzelspiel' }]
      const konferenz = midweek || (day === 'Sat' && formatTime(date).startsWith('15:30'))
      return konferenz ? [SKY, { name: 'DAZN', note: 'nur Konferenz' }] : [SKY]
    }
    case 'dfb':
      return [SKY, { name: 'RTL+', note: 'Stream im Abo' }]
    case 'ucl':
      // Dienstags zeigt Prime Video ein Topspiel; welches, steht erst kurz vorher fest (dann als Ausnahme eintragen)
      return [{ name: 'DAZN', note: day === 'Tue' ? 'oder Prime Video' : 'Einzelspiel' }]
    case 'blsupercup':
      return [{ name: 'Sat.1', note: 'Free-TV', free: true }, SKY]
    default:
      return []
  }
}

/** Wer das Spiel überträgt, Free-TV zuerst. Leer, solange Termin oder Sender nicht feststehen. */
export function broadcasters(m: Match): Broadcaster[] {
  if (m.provisional) return []
  const id = m.leagueShortcut.toLowerCase()
  const date = kickoff(m)
  // sv-SE liefert JJJJ-MM-TT
  const day = date.toLocaleDateString('sv-SE', { timeZone: TZ })
  const special = EXCEPTIONS.find((e) => e.datum === day && e.wettbewerb === id)
  const rule = day <= (VALID_UNTIL[id] ?? '') ? byRule(id, date) : []
  return [...(special?.zusaetzlich ?? []), ...(special?.stattdessen ?? rule)]
}
