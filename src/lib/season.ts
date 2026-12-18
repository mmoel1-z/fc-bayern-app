import { BAYERN_ID, type Match, type TableRow } from '../api/openligadb'
import { isHome, opponent, outcome, score, teamLabel } from './match'

/** Runden des DFB-Pokals, wie sie in der OpenLigaDB heißen */
export const DFB_ROUNDS = ['1. Runde', '2. Runde', 'Achtelfinale', 'Viertelfinale', 'Halbfinale', 'Endspiel']

/** Kleingeschriebenes Kürzel, z. B. "blsupercup" */
export const compId = (shortcut: string) => shortcut.toLowerCase()

export const matchesOf = (matches: Match[], id: string) => matches.filter((m) => compId(m.leagueShortcut) === id)

export const bayernIndex = (table: TableRow[] | undefined) => table?.findIndex((r) => r.teamInfoId === BAYERN_ID) ?? -1

export type Bilanz = { w: number; d: number; l: number; gf: number; ga: number; n: number }

/** Bilanz der beendeten Spiele aus Bayern-Sicht */
export function record(list: Match[]): Bilanz {
  const rec = { w: 0, d: 0, l: 0, gf: 0, ga: 0, n: 0 }
  for (const m of list) {
    const s = m.matchIsFinished ? score(m) : undefined
    if (!s) continue
    const home = isHome(m)
    rec.gf += home ? s.home : s.away
    rec.ga += home ? s.away : s.home
    const o = outcome(m)
    if (o === 'S') rec.w++
    else if (o === 'U') rec.d++
    else rec.l++
    rec.n++
  }
  return rec
}

/** Ergebnis aus Bayern-Sicht, z. B. "4:1" oder "5:4 i.E." */
export function bayernScore(m: Match | undefined): string {
  const s = m ? score(m) : undefined
  if (!m || !s) return '–:–'
  const res = isHome(m) ? `${s.home}:${s.away}` : `${s.away}:${s.home}`
  return /elfmeter/i.test(s.label ?? '') ? `${res} i.E.` : res
}

/** "gegen Bremen" bei Heimspielen, "bei Gladbach" auswärts */
export const vs = (m: Match) => `${isHome(m) ? 'gegen' : 'bei'} ${teamLabel(opponent(m))}`

/** Ausschnitt aus dem Spielplan: letzte Ergebnisse und nächste Spiele, zusammen höchstens n */
export function windowed(list: Match[], n: number): Match[] {
  const done = list.filter((m) => m.matchIsFinished)
  const open = list.filter((m) => !m.matchIsFinished)
  const o = Math.min(open.length, n - Math.min(done.length, Math.ceil(n / 2)))
  const p = Math.min(done.length, n - o)
  return [...done.slice(done.length - p), ...open.slice(0, o)]
}

/** Kurzer Stand je Wettbewerb, z. B. "Platz 4" oder "im Viertelfinale" */
export function compStatus(id: string, list: Match[], blTable?: TableRow[], uclTable?: TableRow[]): string {
  const done = list.filter((m) => m.matchIsFinished)
  const open = list.filter((m) => !m.matchIsFinished)
  const lastM = done.at(-1)
  if (id === 'bl1') {
    const i = bayernIndex(blTable)
    return i >= 0 ? `Platz ${i + 1}` : `${done.length} Spiele`
  }
  if (id === 'ucl') {
    const i = bayernIndex(uclTable)
    return i >= 0 ? `Platz ${i + 1} der Ligaphase` : `${done.length} Spiele`
  }
  if (id === 'blsupercup') {
    if (open.length) return 'steht noch aus'
    return lastM && outcome(lastM) === 'S' ? 'Sieger' : 'Finalist'
  }
  if (lastM && outcome(lastM) === 'N') return `ausgeschieden (${lastM.group?.groupName ?? ''})`
  if (open[0]) return `im ${open[0].group?.groupName ?? 'Wettbewerb'}`
  if (lastM) return /final|endspiel/i.test(lastM.group?.groupName ?? '') ? 'Sieger' : `${done.length} Spiele`
  return ''
}

export type CupStep = { round: string; state: 'S' | 'U' | 'N' | 'next' | 'future' | 'off'; match?: Match }

/** Pokalweg: je Runde gespielt (S/U/N), als Nächstes, noch offen oder nach dem Ausscheiden entfallen */
export function cupPath(list: Match[]): CupStep[] {
  let out = false
  let nextShown = false
  return DFB_ROUNDS.map((round): CupStep => {
    const m = list.find((x) => x.group?.groupName === round)
    if (out) return { round, state: 'off' }
    if (m?.matchIsFinished) {
      const o = outcome(m) ?? 'U'
      if (o === 'N') out = true
      return { round, state: o, match: m }
    }
    if (m && !nextShown) {
      nextShown = true
      return { round, state: 'next', match: m }
    }
    return { round, state: 'future' }
  })
}
