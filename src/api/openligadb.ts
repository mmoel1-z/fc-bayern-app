// Zugriff auf die kostenlose OpenLigaDB (https://www.openligadb.de).
// Die API braucht keinen Schlüssel und erlaubt Aufrufe direkt aus dem Browser.

const API = 'https://api.openligadb.de'

/** Team-ID des FC Bayern in der OpenLigaDB. */
export const BAYERN_ID = 40

export type Team = {
  teamId: number
  teamName: string
  shortName: string
  teamIconUrl: string | null
}

export type MatchResult = {
  resultName: string
  pointsTeam1: number
  pointsTeam2: number
  resultOrderID: number
  resultTypeID: number
}

export type Goal = {
  goalID: number
  scoreTeam1: number
  scoreTeam2: number
  matchMinute: number | null
  goalGetterName: string
  isPenalty: boolean
  isOwnGoal: boolean
  isOvertime: boolean
}

export type Match = {
  matchID: number
  matchDateTimeUTC: string
  leagueShortcut: string
  leagueName: string
  group: { groupName: string; groupOrderID: number } | null
  team1: Team
  team2: Team
  matchIsFinished: boolean
  matchResults: MatchResult[]
  goals: Goal[]
  location: { locationCity: string | null; locationStadium: string | null } | null
  numberOfViewers: number | null
  /** Von uns ergänzt: Termin nur vorläufig, der Spieltag ist noch nicht zeitgenau angesetzt */
  provisional?: boolean
}

export type TableRow = {
  teamInfoId: number
  teamName: string
  shortName: string
  teamIconUrl: string | null
  points: number
  goals: number
  opponentGoals: number
  goalDiff: number
  matches: number
  won: number
  draw: number
  lost: number
}

export type Competition = {
  shortcut: string
  name: string
  short: string
  /** Noch kürzer, für die schmale Spalte der Spielzeilen */
  tag?: string
}

/**
 * Wettbewerbe, die wir laden. In der OpenLigaDB gibt es teils doppelte,
 * von Nutzern gepflegte Ligen (z. B. "ucl2026"); diese Kürzel sind die gepflegten.
 */
export const COMPETITIONS: Competition[] = [
  { shortcut: 'bl1', name: 'Bundesliga', short: 'BL' },
  { shortcut: 'dfb', name: 'DFB-Pokal', short: 'Pokal' },
  { shortcut: 'ucl', name: 'Champions League', short: 'CL' },
  { shortcut: 'BLSupercup', name: 'Supercup', short: 'Supercup', tag: 'S-Cup' },
]

export function competitionOf(shortcut: string): Competition {
  return (
    COMPETITIONS.find((c) => c.shortcut.toLowerCase() === shortcut.toLowerCase()) ?? {
      shortcut,
      name: shortcut,
      short: shortcut,
    }
  )
}

/** Saison-Jahr: Ab Juli zählt das neue Jahr (Saison 2026/27 = 2026). */
export function currentSeason(now = new Date()): number {
  return now.getMonth() >= 6 ? now.getFullYear() : now.getFullYear() - 1
}

async function getJson<T>(path: string): Promise<T> {
  const res = await fetch(API + path)
  if (!res.ok) throw new Error(`OpenLigaDB antwortet mit ${res.status}`)
  return (await res.json()) as T
}

const involvesBayern = (m: Match) => m.team1.teamId === BAYERN_ID || m.team2.teamId === BAYERN_ID

const LAST_MATCHDAY = 34

/**
 * Noch nicht zeitgenau angesetzte Bundesliga-Spieltage erkennen: Dort haben alle Spiele dieselbe Anstoßzeit.
 * Nur am letzten Spieltag ist das wirklich so.
 */
function markProvisional(matches: Match[]): Match[] {
  const times = new Map<number, Set<string>>()
  for (const m of matches) {
    const day = m.group?.groupOrderID ?? 0
    times.set(day, (times.get(day) ?? new Set()).add(m.matchDateTimeUTC))
  }
  return matches.map((m) => {
    const day = m.group?.groupOrderID ?? 0
    return !m.matchIsFinished && day !== LAST_MATCHDAY && times.get(day)?.size === 1 ? { ...m, provisional: true } : m
  })
}

/** Alle Bayern-Spiele der Saison aus allen Wettbewerben, nach Datum sortiert. */
export async function fetchBayernMatches(season = currentSeason()): Promise<Match[]> {
  const results = await Promise.allSettled(
    COMPETITIONS.map((c) => getJson<Match[]>(`/getmatchdata/${c.shortcut}/${season}`)),
  )
  // Bundesliga muss klappen, die anderen Wettbewerbe sind optional.
  const bl = results[0]
  if (bl.status === 'rejected') throw bl.reason
  const all = results.flatMap((r, i) => {
    if (r.status !== 'fulfilled' || !Array.isArray(r.value)) return []
    return i === 0 ? markProvisional(r.value) : r.value
  })
  return all
    .filter(involvesBayern)
    .sort((a, b) => a.matchDateTimeUTC.localeCompare(b.matchDateTimeUTC))
}

export function fetchTable(season = currentSeason()): Promise<TableRow[]> {
  return getJson<TableRow[]>(`/getbltable/bl1/${season}`)
}

/** Champions League, Ligaphase (36 Teams). Leer, solange die OpenLigaDB keine Tabelle führt. */
export async function fetchUclTable(season = currentSeason()): Promise<TableRow[]> {
  const rows = await getJson<TableRow[]>(`/getbltable/ucl/${season}`)
  return Array.isArray(rows) ? rows : []
}
