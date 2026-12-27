import { BAYERN_ID, type Match } from '../api/openligadb'

const TZ = 'Europe/Berlin'

/** Wie lange ein Spiel nach Anpfiff höchstens als "läuft" gilt; K.-o.-Spiele länger wegen Verlängerung und Elfmeterschießen. */
const LIVE_WINDOW_MS = 150 * 60 * 1000
const LIVE_WINDOW_KO_MS = 200 * 60 * 1000

/** Alles außer Bundesliga und Champions-League-Ligaphase (dort heißen die Runden „1.Spieltag“ usw.) */
function isKnockout(m: Match): boolean {
  const id = m.leagueShortcut.toLowerCase()
  return id !== 'bl1' && !(id === 'ucl' && /spieltag/i.test(m.group?.groupName ?? ''))
}

export type Score = { home: number; away: number; label?: string }

export function kickoff(m: Match): Date {
  return new Date(m.matchDateTimeUTC)
}

export function isLive(m: Match, now = Date.now()): boolean {
  const start = kickoff(m).getTime()
  return !m.matchIsFinished && now >= start && now - start < (isKnockout(m) ? LIVE_WINDOW_KO_MS : LIVE_WINDOW_MS)
}

export function isUpcoming(m: Match, now = Date.now()): boolean {
  return !m.matchIsFinished && kickoff(m).getTime() > now
}

/**
 * Ergebnis eines Spiels: das Ergebnis mit der höchsten Reihenfolge
 * (Endergebnis, ggf. nach Verlängerung/Elfmeterschießen). Während eines
 * Spiels ohne Ergebnis zählt das letzte Tor.
 */
export function score(m: Match): Score | undefined {
  // Laufendes Spiel: Ab der Pause steht oft nur der Halbzeitstand in den Ergebnissen, dann zählen die Tore
  if (!m.matchIsFinished && m.goals.length > 0) {
    const total = (s: Score) => s.home + s.away
    const states: Score[] = [
      ...m.goals.map((g) => ({ home: g.scoreTeam1, away: g.scoreTeam2 })),
      ...m.matchResults.map((r) => ({ home: r.pointsTeam1, away: r.pointsTeam2 })),
    ]
    return states.reduce((best, s) => (total(s) > total(best) ? s : best))
  }
  if (m.matchResults.length > 0) {
    const r = [...m.matchResults].sort((a, b) => b.resultOrderID - a.resultOrderID)[0]
    const label = /elfmeter|verl/i.test(r.resultName) ? r.resultName : undefined
    return { home: r.pointsTeam1, away: r.pointsTeam2, label }
  }
  if (m.goals.length > 0) {
    const g = m.goals[m.goals.length - 1]
    return { home: g.scoreTeam1, away: g.scoreTeam2 }
  }
  if (isLive(m)) return { home: 0, away: 0 }
  return undefined
}

export function halftime(m: Match): Score | undefined {
  const r = m.matchResults.find((x) => /halbzeit/i.test(x.resultName))
  return r ? { home: r.pointsTeam1, away: r.pointsTeam2 } : undefined
}

export type Outcome = 'S' | 'U' | 'N'

/** Sieg, Unentschieden oder Niederlage aus Bayern-Sicht. */
export function outcome(m: Match): Outcome | undefined {
  if (!m.matchIsFinished) return undefined
  const s = score(m)
  if (!s) return undefined
  const bayernHome = m.team1.teamId === BAYERN_ID
  const own = bayernHome ? s.home : s.away
  const other = bayernHome ? s.away : s.home
  return own > other ? 'S' : own < other ? 'N' : 'U'
}

export function opponent(m: Match) {
  return m.team1.teamId === BAYERN_ID ? m.team2 : m.team1
}

export function isHome(m: Match): boolean {
  return m.team1.teamId === BAYERN_ID
}

export function teamLabel(t: { shortName: string; teamName: string }): string {
  return t.shortName?.trim() || t.teamName
}

/** Enthält der Name ein langes Wort ("Hoffenheim")? Dann wird er auf dem Handy etwas kleiner gesetzt statt im Wort umgebrochen. */
export function hasLongWord(name: string): boolean {
  return name.split(/[\s/]+/).some((w) => w.length >= 9)
}

export function formatDate(d: Date): string {
  return d.toLocaleDateString('de-DE', { timeZone: TZ, weekday: 'short', day: '2-digit', month: '2-digit', year: '2-digit' })
}

export function formatTime(d: Date): string {
  return d.toLocaleTimeString('de-DE', { timeZone: TZ, hour: '2-digit', minute: '2-digit' })
}

export function formatLong(d: Date): string {
  return d.toLocaleString('de-DE', {
    timeZone: TZ,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function monthKey(d: Date): string {
  return d.toLocaleDateString('de-DE', { timeZone: TZ, month: 'long', year: 'numeric' })
}

/** Spielminute grob aus der Anpfiffzeit geschätzt (mit 15 Minuten Halbzeitpause). */
export function liveMinute(m: Match, now = Date.now()): string {
  const min = Math.floor((now - kickoff(m).getTime()) / 60000)
  if (min <= 45) return `${Math.max(1, min)}'`
  if (min <= 60) return 'Halbzeit'
  return `${Math.min(90, min - 15)}'`
}

/** Kurzes Datum wie "Fr 18.12." */
export function shortDate(d: Date): string {
  const wd = d.toLocaleDateString('de-DE', { timeZone: TZ, weekday: 'short' }).replace('.', '')
  const dm = d.toLocaleDateString('de-DE', { timeZone: TZ, day: '2-digit', month: '2-digit' })
  return `${wd} ${dm}`
}

function dayKey(d: Date): string {
  return d.toLocaleDateString('de-DE', { timeZone: TZ })
}

/** "Heute", "Morgen" oder kurzes Datum. */
export function dayLabel(d: Date, now = Date.now()): string {
  if (dayKey(d) === dayKey(new Date(now))) return 'Heute'
  if (dayKey(d) === dayKey(new Date(now + 86_400_000))) return 'Morgen'
  return shortDate(d)
}
