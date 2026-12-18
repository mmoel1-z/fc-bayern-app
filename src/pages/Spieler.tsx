import { useMemo } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import { useBayernMatches } from '../api/hooks'
import { competitionOf } from '../api/openligadb'
import Crest from '../components/Crest'
import { ErrorBox, Skeleton } from '../components/Status'
import { KADER, age, bayernGoals, formatBirth } from '../lib/kader'
import { kickoff, opponent, shortDate, teamLabel } from '../lib/match'

export default function Spieler() {
  const { slug } = useParams()
  const player = KADER.spieler.find((p) => p.slug === slug)
  const { data, loading, error, reload } = useBayernMatches()

  const goals = useMemo(
    () => bayernGoals(data ?? []).filter((g) => g.player?.slug === player?.slug).reverse(),
    [data, player],
  )
  const perComp = useMemo(() => {
    const m = new Map<string, number>()
    for (const g of goals) {
      const c = competitionOf(g.match.leagueShortcut).name
      m.set(c, (m.get(c) ?? 0) + 1)
    }
    return [...m.entries()]
  }, [goals])

  if (!player) return <Navigate to="/kader" replace />
  const a = age(player.geboren)
  const penalties = goals.filter((g) => g.isPenalty).length

  return (
    <section className="page">
      <Link to="/kader" className="back">
        Zurück zum Kader
      </Link>

      <header className="profile">
        <span className="profile__nr" aria-label={`Rückennummer ${player.nummer}`}>
          {player.nummer}
        </span>
        <div className="profile__head">
          <h1 className="page__title">{player.name}</h1>
          <p className="page__sub">
            {player.position === 'Tor' ? 'Torwart' : player.position}
            {player.nachwuchs ? ', aus dem Nachwuchs' : ''}
          </p>
        </div>
      </header>

      <div className="split">
        <section className="tile" aria-labelledby="t-tore">
          <div className="tile__head">
            <h2 className="tile__title" id="t-tore">
              Tore {KADER.saison}
            </h2>
            {goals.length > 0 && (
              <span className="tile__sub">
                {perComp.map(([c, n]) => `${n} ${c}`).join(', ')}
              </span>
            )}
          </div>

          {loading && !data && <Skeleton rows={4} label="Lade Tore" />}
          {error && !data && <ErrorBox error={error} onRetry={reload} />}

          {data && (
            <>
              <div className="bigstat">
                <span className="bigstat__value">{goals.length}</span>
                <span className="bigstat__label">
                  {goals.length === 1 ? 'Tor' : 'Tore'} in allen Wettbewerben
                  {penalties > 0 ? `, davon ${penalties} per Elfmeter` : ''}
                </span>
              </div>

              {goals.length > 0 ? (
                <ol className="goallist">
                  {goals.map((g) => {
                    const opp = opponent(g.match)
                    const comp = competitionOf(g.match.leagueShortcut)
                    return (
                      <li key={g.key}>
                        <span className="goallist__when">
                          <b>{shortDate(kickoff(g.match))}</b>
                          <span className={`comp comp--${comp.shortcut.toLowerCase()}`}>{comp.short}</span>
                        </span>
                        <span className="goallist__opp">
                          <Crest url={opp.teamIconUrl} name={opp.teamName} size={20} />
                          gegen {teamLabel(opp)}
                        </span>
                        <span className="goallist__min">
                          {g.minute != null ? `${g.minute}'` : ''}
                          {g.isPenalty ? ' (Elfmeter)' : ''}
                        </span>
                        <span className="goallist__score" title="Spielstand nach dem Tor aus Bayern-Sicht">
                          {g.standing}
                        </span>
                      </li>
                    )
                  })}
                </ol>
              ) : (
                <p className="empty">In dieser Saison noch kein Tor.</p>
              )}
            </>
          )}
        </section>

        <section className="tile" aria-labelledby="t-steckbrief">
          <h2 className="tile__title" id="t-steckbrief">
            Steckbrief
          </h2>
          <dl className="facts">
            <div>
              <dt>Rückennummer</dt>
              <dd>{player.nummer}</dd>
            </div>
            <div>
              <dt>Position</dt>
              <dd>{player.position === 'Tor' ? 'Torwart' : player.position}</dd>
            </div>
            <div>
              <dt>Nation</dt>
              <dd>{player.nation}</dd>
            </div>
            <div>
              <dt>Geboren</dt>
              <dd>{player.geboren ? `${formatBirth(player.geboren)} (${a} Jahre)` : 'nicht bekannt'}</dd>
            </div>
          </dl>
          <p className="hint">Einsätze und Spielminuten liefert die OpenLigaDB nicht, deshalb fehlen sie hier.</p>
        </section>
      </div>
    </section>
  )
}
