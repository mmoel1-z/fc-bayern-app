import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useBayernMatches } from '../api/hooks'
import { ErrorBox, Skeleton } from '../components/Status'
import { KADER, POSITIONS, age, bayernGoals, scorerTable, type Player } from '../lib/kader'

function PlayerCard({ player, goals }: { player: Player; goals: number }) {
  const a = age(player.geboren)
  return (
    <li>
      <Link to={`/kader/${player.slug}`} className="player">
        <span className="player__nr">{player.nummer}</span>
        <span className="player__body">
          <span className="player__name">{player.name}</span>
          <span className="player__meta">
            {player.nation}
            {a !== undefined ? `, ${a} Jahre` : ''}
          </span>
        </span>
        {goals > 0 && (
          <span className="player__goals" title={`${goals} ${goals === 1 ? 'Tor' : 'Tore'} in dieser Saison`}>
            {goals}
            <small>{goals === 1 ? 'Tor' : 'Tore'}</small>
          </span>
        )}
      </Link>
    </li>
  )
}

function Scorers({ scorers, loading, error, reload }: {
  scorers: ReturnType<typeof scorerTable>
  loading: boolean
  error?: Error
  reload: () => void
}) {
  const [all, setAll] = useState(false)
  const shown = all ? scorers : scorers.slice(0, 6)
  const max = scorers[0]?.goals ?? 1
  return (
    <section className="tile kader__scorers" aria-labelledby="t-scorers">
      <div className="tile__head">
        <h2 className="tile__title" id="t-scorers">
          Torschützen
        </h2>
        <span className="tile__sub">alle Wettbewerbe</span>
      </div>
      {loading && scorers.length === 0 && <Skeleton rows={6} label="Lade Torschützen" />}
      {error && scorers.length === 0 && <ErrorBox error={error} onRetry={reload} />}
      {scorers.length > 0 && (
        <ol className="scorers">
          {shown.map((s, i) => {
            const content = (
              <>
                <span className="scorers__rank">{i + 1}</span>
                <span className="scorers__name">{s.name}</span>
                <span className="scorers__bar" aria-hidden="true">
                  <span style={{ width: `${(s.goals / max) * 100}%` }} />
                </span>
                <span className="scorers__goals">{s.goals}</span>
              </>
            )
            return (
              <li key={s.name}>
                {s.player ? (
                  <Link to={`/kader/${s.player.slug}`} className="scorers__row">
                    {content}
                  </Link>
                ) : (
                  <span className="scorers__row">{content}</span>
                )}
              </li>
            )
          })}
        </ol>
      )}
      {scorers.length > 6 && (
        <button type="button" className="more" onClick={() => setAll((a) => !a)}>
          {all ? 'Weniger anzeigen' : `Alle ${scorers.length} Torschützen anzeigen`}
        </button>
      )}
    </section>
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
  const nachwuchs = KADER.spieler.filter((p) => p.nachwuchs)
  const stand = new Date(KADER.stand).toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' })
  const byNumber = (a: Player, b: Player) => a.nummer - b.nummer

  return (
    <section className="page">
      <header className="page__head">
        <h1 className="page__title">Kader</h1>
        <p className="page__sub">
          {profis.length} Profis, Trainer {KADER.trainer}
        </p>
      </header>

      <div className="kader">
        <Scorers scorers={scorers} loading={loading} error={error} reload={reload} />

        <div className="kader__squad">
          {POSITIONS.map((pos) => {
            const list = profis.filter((p) => p.position === pos.key).sort(byNumber)
            return (
              <section key={pos.key} className="tile" aria-labelledby={`t-${pos.key}`}>
                <div className="tile__head">
                  <h2 className="tile__title" id={`t-${pos.key}`}>
                    {pos.label}
                  </h2>
                  <span className="tile__sub">{list.length} Spieler</span>
                </div>
                <ul className="players">
                  {list.map((p) => (
                    <PlayerCard key={p.slug} player={p} goals={goalsBy.get(p.slug) ?? 0} />
                  ))}
                </ul>
              </section>
            )
          })}

          {nachwuchs.length > 0 && (
            <section className="tile" aria-labelledby="t-nachwuchs">
              <div className="tile__head">
                <h2 className="tile__title" id="t-nachwuchs">
                  Aus dem Nachwuchs
                </h2>
                <span className="tile__sub">mit Profi-Rückennummer</span>
              </div>
              <ul className="players">
                {nachwuchs.sort(byNumber).map((p) => (
                  <PlayerCard key={p.slug} player={p} goals={goalsBy.get(p.slug) ?? 0} />
                ))}
              </ul>
            </section>
          )}

          <p className="hint">
            Stand {stand}. Quellen: <a href={KADER.quellen[0]} target="_blank" rel="noreferrer">DFB-Datencenter</a> und{' '}
            <a href={KADER.quellen[1]} target="_blank" rel="noreferrer">Wikipedia</a>. Tore aus der OpenLigaDB.
          </p>
        </div>
      </div>
    </section>
  )
}
