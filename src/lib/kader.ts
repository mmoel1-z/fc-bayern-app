import kaderJson from '../data/kader.json'
import { BAYERN_ID, type Match } from '../api/openligadb'

export type Position = 'Tor' | 'Abwehr' | 'Mittelfeld' | 'Sturm'

export type Player = {
  nummer: number
  name: string
  position: Position
  nation: string
  geboren: string | null
  nachwuchs?: boolean
  alias?: string[]
  slug: string
}

/** Kleinbuchstaben ohne Akzente: "Itō" -> "ito", "Pavlović" -> "pavlovic". */
export function normalize(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/ș/g, 's')
    .toLowerCase()
    .trim()
}

const slugify = (name: string) => normalize(name).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

export const KADER = {
  saison: kaderJson.saison,
  stand: kaderJson.stand,
  trainer: kaderJson.trainer,
  quellen: kaderJson.quellen,
  spieler: (kaderJson.spieler as Omit<Player, 'slug'>[]).map((p) => ({ ...p, slug: slugify(p.name) })) as Player[],
}

export const POSITIONS: { key: Position; label: string }[] = [
  { key: 'Tor', label: 'Tor' },
  { key: 'Abwehr', label: 'Abwehr' },
  { key: 'Mittelfeld', label: 'Mittelfeld' },
  { key: 'Sturm', label: 'Sturm' },
]

export function age(geboren: string | null, now = new Date()): number | undefined {
  if (!geboren) return undefined
  const b = new Date(geboren)
  let a = now.getFullYear() - b.getFullYear()
  const m = now.getMonth() - b.getMonth()
  if (m < 0 || (m === 0 && now.getDate() < b.getDate())) a--
  return a
}

export function formatBirth(geboren: string): string {
  return new Date(geboren).toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' })
}

/**
 * Ordnet einen Torschützen-Namen aus der OpenLigaDB ("M. Olise", "Luis Díaz")
 * einem Kaderspieler zu.
 */
export function findPlayer(scorer: string): Player | undefined {
  const n = normalize(scorer)
  const all = KADER.spieler
  const exact = all.find((p) => normalize(p.name) === n || p.alias?.some((a) => normalize(a) === n))
  if (exact) return exact

  const short = n.match(/^([a-z])\.\s*(.+)$/)
  const [initial, last] = short ? [short[1], short[2]] : [n[0], n.split(/\s+/).pop() ?? n]
  const candidates = all.filter((p) => {
    const parts = normalize(p.name).split(/\s+/)
    return parts[parts.length - 1] === last || parts.slice(1).join(' ') === last
  })
  if (candidates.length === 1) return candidates[0]
  return candidates.find((p) => normalize(p.name).startsWith(initial))
}

export type BayernGoal = {
  key: string
  scorer: string
  player: Player | undefined
  match: Match
  minute: number | null
  isPenalty: boolean
  /** Spielstand nach dem Tor aus Bayern-Sicht, z. B. "2:1" */
  standing: string
}

/** Alle Tore von Bayern-Spielern (ohne Eigentore des Gegners). */
export function bayernGoals(matches: Match[]): BayernGoal[] {
  const out: BayernGoal[] = []
  for (const m of matches) {
    const home = m.team1.teamId === BAYERN_ID
    let prev = { a: 0, b: 0 }
    for (const g of m.goals) {
      // Welches Team hat getroffen? Am Spielstand ablesen, der ist verlässlicher als scoringTeamId.
      const team1Scored = g.scoreTeam1 > prev.a
      prev = { a: g.scoreTeam1, b: g.scoreTeam2 }
      const bayernScored = team1Scored === home
      // Fehlt der Schütze noch, zählt das Tor hier erst, sobald er eingetragen ist
      if (!bayernScored || g.isOwnGoal || !g.goalGetterName?.trim()) continue
      const own = home ? g.scoreTeam1 : g.scoreTeam2
      const other = home ? g.scoreTeam2 : g.scoreTeam1
      const player = findPlayer(g.goalGetterName)
      out.push({
        key: `${m.matchID}-${g.goalID}`,
        scorer: g.goalGetterName,
        player,
        match: m,
        minute: g.matchMinute,
        isPenalty: g.isPenalty,
        standing: `${own}:${other}`,
      })
    }
  }
  return out
}

export type MatchScorer = { key: string; name: string; goals: { id: number; text: string }[] }

/** Vor- und Nachname: "Luis Díaz" -> Luis + Díaz, "M. Olise" -> M. + Olise. Bei Kim Min-jae steht der Nachname vorn. */
export function splitName(name: string): { first: string; last: string } {
  const [head, ...rest] = name.trim().split(/\s+/)
  const tail = rest.join(' ')
  if (!tail) return { first: '', last: head }
  return /^kim$/i.test(head) ? { first: tail, last: head } : { first: head, last: tail }
}

export type MatchGoal = {
  id: number
  /** Team, für das das Tor zählt */
  forTeam1: boolean
  /** Name wie im Kader, sonst wie in der OpenLigaDB; leer, solange er fehlt */
  name: string
  minute: number | null
  home: number
  away: number
  isPenalty: boolean
  isOwnGoal: boolean
}

/** Alle Tore eines Spiels der Reihe nach, mit Team und vollem Namen der Bayern-Spieler */
export function matchGoals(m: Match): MatchGoal[] {
  const bayernHome = m.team1.teamId === BAYERN_ID
  const goals = [...m.goals].sort((a, b) => a.scoreTeam1 + a.scoreTeam2 - (b.scoreTeam1 + b.scoreTeam2))
  let prev1 = 0
  return goals.map((g) => {
    const forTeam1 = g.scoreTeam1 > prev1
    prev1 = g.scoreTeam1
    // Nur Bayern-Spieler im Kader suchen, sonst träfe z. B. ein gegnerischer "Brown" Nathaniel Brown
    const byBayern = (forTeam1 === bayernHome) !== g.isOwnGoal
    const raw = g.goalGetterName?.trim() ?? ''
    return {
      id: g.goalID,
      forTeam1,
      name: (raw && byBayern && findPlayer(raw)?.name) || raw,
      minute: g.matchMinute,
      home: g.scoreTeam1,
      away: g.scoreTeam2,
      isPenalty: g.isPenalty,
      isOwnGoal: g.isOwnGoal,
    }
  })
}

/**
 * Torschützen eines Spiels, getrennt nach dem Team, für das das Tor zählt
 * (Eigentore stehen also beim Gegner des Schützen). Mehrere Tore eines
 * Spielers stehen in einem Eintrag. Fehlt der Name noch, steht dort "Tor".
 */
export function matchScorers(m: Match): { team1: MatchScorer[]; team2: MatchScorer[] } {
  const out = { team1: [] as MatchScorer[], team2: [] as MatchScorer[] }
  for (const g of matchGoals(m)) {
    const name = g.name ? splitName(g.name).last : 'Tor'
    const key = g.name ? `${normalize(g.name)}-${g.isOwnGoal}` : String(g.id)
    const note = g.isOwnGoal ? ' (ET)' : g.isPenalty ? ' (E)' : ''
    const text = `${g.minute != null ? `${g.minute}'` : ''}${note}`.trim()
    const list = g.forTeam1 ? out.team1 : out.team2
    const entry = list.find((e) => e.key === key)
    if (entry) entry.goals.push({ id: g.id, text })
    else list.push({ key, name, goals: [{ id: g.id, text }] })
  }
  return out
}

export type Scorer = { name: string; player: Player | undefined; goals: number; penalties: number }

export function scorerTable(goals: BayernGoal[]): Scorer[] {
  const map = new Map<string, Scorer>()
  for (const g of goals) {
    const key = g.player?.slug ?? normalize(g.scorer)
    const entry = map.get(key) ?? { name: g.player?.name ?? g.scorer, player: g.player, goals: 0, penalties: 0 }
    entry.goals++
    if (g.isPenalty) entry.penalties++
    map.set(key, entry)
  }
  return [...map.values()].sort((a, b) => b.goals - a.goals || a.name.localeCompare(b.name))
}
