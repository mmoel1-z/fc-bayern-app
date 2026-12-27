import { useMemo, useState, type CSSProperties, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useBayernMatches } from '../api/hooks'
import { ErrorBox, Skeleton } from '../components/Status'
import Tile from '../components/Tile'
import { KADER, POSITIONS, bayernGoals, scorerTable, splitName, type Player, type Scorer } from '../lib/kader'

const posClass = (position: string | undefined) => `pos--${(position ?? 'none').toLowerCase()}`
const goalsWord = (n: number) => (n === 1 ? 'Tor' : 'Tore')

/** Kompakte Spielerkarte: Vorname klein, Nachname fett, damit alle Karten gleich hoch sind */
function PlayerCard({ player, goals }: { player: Player; goals: number }) {
  const { first, last } = splitName(player.name)
  // Auf dem Handy teilen sich langer Nachname und Tore die Zeile, dann etwas kleinere Schrift
  const size = goals > 0 && last.length >= 12 ? ' player__name--xlong' : goals > 0 && last.length >= 9 ? ' player__name--long' : ''
  return (
    <li>
      <Link to={`/kader/${player.slug}`} className={`player ${posClass(player.position)}`}>
        <span className="player__nr">{player.nummer}</span>
        <span className="player__body">
          <span className="player__meta">{first || '\u00A0'}</span>
          <span className={`player__name${size}`}>{last}</span>
        </span>
        {goals > 0 && (
          <span className="player__goals" title={`${goals} ${goalsWord(goals)} in dieser Saison`}>
            {goals}
            <small>{goalsWord(goals)}</small>
          </span>
        )}
      </Link>
    </li>
  )
}

/** Link zum Spielerprofil, falls der Torschütze im Kader steht */
function ScorerLink({ scorer, className, children }: { scorer: Scorer; className: string; children: ReactNode }) {
  return scorer.player ? (
    <Link to={`/kader/${scorer.player.slug}`} className={className}>
      {children}
    </Link>
  ) : (
    <span className={className}>{children}</span>
  )
}

/**
 * Plätze 1–3 als Gold, Silber und Bronze. Bei Gleichstand steht nur der erste Spieler auf der Medaille,
 * mit Hinweis auf die übrigen; diese erscheinen mit „Alle Torschützen anzeigen“ in der Liste darunter.
 */
function Scorers({ scorers, loading, error, reload }: {
  scorers: Scorer[]
  loading: boolean
  error?: Error
  reload: () => void
}) {
  const [all, setAll] = useState(false)

  const podium = useMemo(() => {
    const groups: { goals: number; players: Scorer[] }[] = []
    for (const s of scorers) {
      const g = groups.at(-1)
      if (g && g.goals === s.goals) g.players.push(s)
      else groups.push({ goals: s.goals, players: [s] })
    }
    return groups.slice(0, 3)
  }, [scorers])

  const onMedal = new Set(podium.map((g) => g.players[0]))
  const rest = scorers.filter((s) => !onMedal.has(s))
  const rank = (s: Scorer) => 1 + scorers.filter((x) => x.goals > s.goals).length
  const max = scorers[0]?.goals ?? 1

  return (
    <Tile title="Torschützen" sub="alle Wettbewerbe" className="full">
      {loading && scorers.length === 0 && <Skeleton rows={3} label="Lade Torschützen" />}
      {error && scorers.length === 0 && <ErrorBox error={error} onRetry={reload} />}
      {!loading && !error && scorers.length === 0 && <p className="empty">Noch keine Tore in dieser Saison.</p>}

      {podium.length > 0 && (
        <div className="medals">
          {podium.map((g, i) => {
            const s = g.players[0]
            const others = g.players.length - 1
            return (
              <ScorerLink key={s.name} scorer={s} className={`medal medal--${i + 1}`}>
                <span className="medal__badge" aria-label={`Platz ${i + 1}`}>
                  {i + 1}
                </span>
                <span className="medal__goals">
                  <b>{g.goals}</b>
                  <small>{goalsWord(g.goals)}</small>
                </span>
                <span className="medal__names">
                  {s.name}
                  {others > 0 && (
                    <small>
                      und {others} {others === 1 ? 'weiterer' : 'weitere'} mit {g.goals} {g.goals === 1 ? 'Tor' : 'Toren'}
                    </small>
                  )}
                </span>
              </ScorerLink>
            )
          })}
        </div>
      )}

      {all && rest.length > 0 && (
        <ol className="scorers">
          {rest.map((s) => (
            <li key={s.name} className={posClass(s.player?.position)}>
              <ScorerLink scorer={s} className="scorers__row">
                <span className="scorers__rank">{rank(s)}.</span>
                <span className="scorers__name">
                  <span className="dot" aria-hidden="true" />
                  {s.name}
                </span>
                <span className="scorers__bar" aria-hidden="true">
                  <span style={{ width: `${(s.goals / max) * 100}%` }} />
                </span>
                <span className="scorers__goals">{s.goals}</span>
              </ScorerLink>
            </li>
          ))}
        </ol>
      )}

      {rest.length > 0 && (
        <button type="button" className="more" aria-expanded={all} onClick={() => setAll((a) => !a)}>
          {all ? 'Weniger anzeigen' : `Alle ${scorers.length} Torschützen anzeigen`}
        </button>
      )}
    </Tile>
  )
}

export default function Kader() {
  const { data, loading, error, reload } = useBayernMatches()
  const goals = useMemo(() => bayernGoals(data ?? []), [data])
  const scorers = useMemo(() => scorerTable(goals), [goals])
  const goalsBy = useMemo(() => {
    const m = new Map<string, number>()
    for (const g of goals) if (g.player) m.set(g.player.slug, (m.get(g.player.slug) ?? 0) + 1)
    return m
  }, [goals])

  const profis = KADER.spieler.filter((p) => !p.nachwuchs)
  const byNumber = (a: Player, b: Player) => a.nummer - b.nummer
  const nachwuchs = KADER.spieler.filter((p) => p.nachwuchs).sort(byNumber)
  const stand = new Date(KADER.stand).toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' })

  return (
    <section className="page">
      <header className="page__head">
        <h1 className="page__title">Kader</h1>
        <p className="page__sub">
          {profis.length} Profis, Trainer {KADER.trainer}
        </p>
      </header>
      <ul className="poslegend" aria-label="Positionsfarben">
        {POSITIONS.map((p) => (
          <li key={p.key} className={posClass(p.key)}>
            {p.label}
          </li>
        ))}
      </ul>

      <div className="lay lay--kader" style={{ '--cols': 4 } as CSSProperties}>
        <Scorers scorers={scorers} loading={loading} error={error} reload={reload} />

        {POSITIONS.map((pos) => {
          const list = profis.filter((p) => p.position === pos.key).sort(byNumber)
          return (
            <Tile key={pos.key} title={pos.label} sub={`${list.length} Spieler`} className={`pos ${posClass(pos.key)}`}>
              <ul className="players">
                {list.map((p) => (
                  <PlayerCard key={p.slug} player={p} goals={goalsBy.get(p.slug) ?? 0} />
                ))}
              </ul>
            </Tile>
          )
        })}

        {nachwuchs.length > 0 && (
          <Tile title="Aus dem Nachwuchs" sub="mit Profi-Rückennummer" className="full">
            <ul className="players players--wide">
              {nachwuchs.map((p) => (
                <PlayerCard key={p.slug} player={p} goals={goalsBy.get(p.slug) ?? 0} />
              ))}
            </ul>
          </Tile>
        )}
      </div>

      <p className="hint">
        Stand {stand}. Quellen: <a href={KADER.quellen[0]} target="_blank" rel="noreferrer">DFB-Datencenter</a> und{' '}
        <a href={KADER.quellen[1]} target="_blank" rel="noreferrer">Wikipedia</a>. Tore aus der OpenLigaDB.
      </p>
    </section>
  )
}
