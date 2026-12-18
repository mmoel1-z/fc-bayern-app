import { Link } from 'react-router-dom'
import { useBayernMatches, useTable } from '../api/hooks'
import { useNews } from '../api/news'
import { useNow } from '../api/useData'
import { BAYERN_ID, competitionOf, type Match } from '../api/openligadb'
import Countdown from '../components/Countdown'
import Crest from '../components/Crest'
import LeagueTable from '../components/LeagueTable'
import MatchRow from '../components/MatchRow'
import NewsList from '../components/NewsList'
import { ErrorBox, Skeleton } from '../components/Status'
import { dayLabel, formatTime, isLive, kickoff, liveMinute, opponent, outcome, score, teamLabel } from '../lib/match'

const WORD = { S: 'Sieg', U: 'Unentschieden', N: 'Niederlage' } as const

function Hero({ match, now, onKickoff }: { match: Match; now: number; onKickoff: () => void }) {
  const live = isLive(match, now)
  const comp = competitionOf(match.leagueShortcut)
  const s = score(match)
  const date = kickoff(match)
  return (
    <section className={`hero${live ? ' hero--live' : ''}`} aria-label={live ? 'Laufendes Spiel' : 'Nächstes Spiel'}>
      <div className="hero__meta">
        <span>
          {comp.name}
          {match.group?.groupName ? `, ${match.group.groupName}` : ''}
        </span>
        {live ? (
          <span className="live">{liveMinute(match, now)}</span>
        ) : (
          <span>
            {dayLabel(date, now)} {formatTime(date)}
          </span>
        )}
      </div>
      <div className="hero__teams">
        <div className="hero__team">
          <Crest url={match.team1.teamIconUrl} name={match.team1.teamName} size={60} />
          <span>{teamLabel(match.team1)}</span>
        </div>
        <div className="hero__mid">{live && s ? `${s.home}:${s.away}` : 'vs'}</div>
        <div className="hero__team">
          <Crest url={match.team2.teamIconUrl} name={match.team2.teamName} size={60} />
          <span>{teamLabel(match.team2)}</span>
        </div>
      </div>
      {!live && <Countdown to={date} onDone={onKickoff} />}
      {match.location?.locationStadium && <p className="hero__place">{match.location.locationStadium}</p>}
    </section>
  )
}

function TableExcerpt() {
  const { data } = useTable()
  if (!data) return null
  const idx = data.findIndex((r) => r.teamInfoId === BAYERN_ID)
  if (idx < 0) return null
  const from = Math.max(0, Math.min(idx - 2, data.length - 5))
  return (
    <section className="tile" aria-labelledby="t-auszug">
      <div className="tile__head">
        <h2 className="tile__title" id="t-auszug">
          Tabelle
        </h2>
        <span className="tile__sub">Platz {idx + 1} in der Bundesliga</span>
      </div>
      <LeagueTable rows={data} window={[from, from + 5]} />
      <Link to="/saison" className="more">
        Zur Saison
      </Link>
    </section>
  )
}

const TEASER = 5

function LatestNews({ now }: { now: number }) {
  const { data, error, loading, reload } = useNews()
  return (
    <section className="tile" aria-labelledby="t-news">
      <div className="tile__head">
        <h2 className="tile__title" id="t-news">
          Neueste Meldungen
        </h2>
      </div>
      {loading && !data && <Skeleton rows={TEASER} label="Lade News" />}
      {error && !data && <ErrorBox error={error} onRetry={reload} offline="Keine Verbindung." />}
      {data && (
        <>
          {data.items.length > 0 ? (
            <NewsList items={data.items.slice(0, TEASER)} sources={data.sources} now={now} />
          ) : (
            <p className="empty">Gerade keine Meldungen.</p>
          )}
          <Link to="/news" className="more">
            Alle News
          </Link>
        </>
      )}
    </section>
  )
}

export default function Start() {
  const { data, error, loading, reload } = useBayernMatches()
  const now = useNow()
  const next = data?.find((m) => isLive(m, now)) ?? data?.find((m) => !m.matchIsFinished && kickoff(m).getTime() > now)
  const finished = data?.filter((m) => m.matchIsFinished) ?? []
  const last = finished[finished.length - 1]
  const lastResult = last ? outcome(last) : undefined
  const form = finished.slice(-5)

  return (
    <section className="page">
      <h1 className="visually-hidden">FC Bayern Fan-App</h1>
      <div className="split">
        <div className="stack">
          {loading && !data && <Skeleton rows={6} label="Lade Spiele" />}
          {error && !data && <ErrorBox error={error} onRetry={reload} />}
          {data &&
            (next ? (
              <Hero match={next} now={now} onKickoff={reload} />
            ) : (
              <section className="tile">
                <p className="empty">Aktuell ist kein weiteres Spiel angesetzt.</p>
              </section>
            ))}
          {data && <TableExcerpt />}
        </div>

        <div className="stack">
          {last && (
            <section className="tile" aria-labelledby="t-letztes">
              <div className="tile__head">
                <h2 className="tile__title" id="t-letztes">
                  Letztes Spiel
                </h2>
                {lastResult && <span className="tile__sub">{WORD[lastResult]}</span>}
              </div>
              <ul className="rows">
                <MatchRow match={last} />
              </ul>
            </section>
          )}
          {form.length > 0 && (
            <section className="tile" aria-labelledby="t-form">
              <div className="tile__head">
                <h2 className="tile__title" id="t-form">
                  Form
                </h2>
                <span className="tile__sub">letzte {form.length} Spiele</span>
              </div>
              <ol className="form">
                {form.map((m) => {
                  const r = outcome(m)!
                  const s = score(m)
                  return (
                    <li key={m.matchID} className="form__item">
                      <span className={`res res--${r} res--big`}>{r}</span>
                      <span className="form__label" title={`${teamLabel(m.team1)} ${s?.home}:${s?.away} ${teamLabel(m.team2)}`}>
                        {teamLabel(opponent(m))}
                        <span className="visually-hidden">
                          {', '}
                          {s ? `${s.home}:${s.away}` : ''} {WORD[r]}
                        </span>
                      </span>
                    </li>
                  )
                })}
              </ol>
            </section>
          )}
          <LatestNews now={now} />
        </div>
      </div>
    </section>
  )
}
