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
      if (!bayernScored || g.isOwnGoal) continue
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
