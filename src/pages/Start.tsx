import { Link } from 'react-router-dom'
import { useBayernMatches, useTable } from '../api/hooks'
import { useNow } from '../api/useData'
import { BAYERN_ID, competitionOf, type Match } from '../api/openligadb'
import Countdown from '../components/Countdown'
import Crest from '../components/Crest'
import { ErrorBox, Loading } from '../components/Status'
import {
  formatLong,
  isHome,
  isLive,
  kickoff,
  liveMinute,
  outcome,
  score,
  teamLabel,
} from '../lib/match'

function Fixture({ match }: { match: Match }) {
  const s = score(match)
  return (
    <div className="fixture">
      <div className="fixture__team">
        <Crest url={match.team1.teamIconUrl} name={match.team1.teamName} size={48} />
        <span>{teamLabel(match.team1)}</span>
      </div>
      <div className="fixture__score">{s ? `${s.home}:${s.away}` : 'vs.'}</div>
      <div className="fixture__team">
        <Crest url={match.team2.teamIconUrl} name={match.team2.teamName} size={48} />
        <span>{teamLabel(match.team2)}</span>
      </div>
    </div>
  )
}

function NextMatch({ match, now, onKickoff }: { match: Match; now: number; onKickoff: () => void }) {
  const live = isLive(match, now)
  const comp = competitionOf(match.leagueShortcut)
  return (
    <div className={`card spotlight${live ? ' spotlight--live' : ''}`}>
      <div className="spotlight__head">
        <span className="spotlight__label">{live ? 'Läuft gerade' : 'Nächstes Spiel'}</span>
        {live ? <span className="live">{liveMinute(match, now)}</span> : <span className="badge">{comp.name}</span>}
      </div>
      <Fixture match={match} />
      <p className="spotlight__when">
        {formatLong(kickoff(match))} · {isHome(match) ? 'Heimspiel' : 'Auswärtsspiel'}
        {match.group?.groupName ? ` · ${match.group.groupName}` : ''}
      </p>
      {!live && <Countdown to={kickoff(match)} onDone={onKickoff} />}
    </div>
  )
}

function LastMatch({ match }: { match: Match }) {
  const res = outcome(match)
  const comp = competitionOf(match.leagueShortcut)
  const word = { S: 'Sieg', U: 'Unentschieden', N: 'Niederlage' }
  return (
    <div className="card spotlight spotlight--small">
      <div className="spotlight__head">
        <span className="spotlight__label">Letztes Spiel</span>
        {res && <span className={`result result--${res} result--wide`}>{word[res]}</span>}
      </div>
      <Fixture match={match} />
      <p className="spotlight__when">
        {comp.name}
        {match.group?.groupName ? ` · ${match.group.groupName}` : ''}
      </p>
    </div>
  )
}

function Form({ matches }: { matches: Match[] }) {
  return (
    <div className="card form">
      <span className="spotlight__label">Form (letzte 5 Spiele)</span>
      <div className="form__list">
        {matches.map((m) => {
          const r = outcome(m)!
          const s = score(m)
          const opp = m.team1.teamId === BAYERN_ID ? m.team2 : m.team1
          return (
            <span key={m.matchID} className={`result result--${r}`} title={`${teamLabel(m.team1)} ${s?.home}:${s?.away} ${teamLabel(m.team2)}`}>
              {r}
              <span className="visually-hidden"> gegen {teamLabel(opp)}</span>
            </span>
          )
        })}
      </div>
    </div>
  )
}

function TableExcerpt() {
  const { data } = useTable()
  if (!data) return null
  const idx = data.findIndex((r) => r.teamInfoId === BAYERN_ID)
  if (idx < 0) return null
  const from = Math.max(0, Math.min(idx - 2, data.length - 5))
  const rows = data.slice(from, from + 5)
  return (
    <Link to="/tabelle" className="card excerpt">
      <div className="spotlight__head">
        <span className="spotlight__label">Bundesliga</span>
        <span className="excerpt__more">Ganze Tabelle →</span>
      </div>
      <ol className="excerpt__list" start={from + 1}>
        {rows.map((r, i) => (
          <li key={r.teamInfoId} className={r.teamInfoId === BAYERN_ID ? 'is-bayern' : undefined}>
            <span className="excerpt__rank">{from + i + 1}.</span>
            <Crest url={r.teamIconUrl} name={r.teamName} size={20} />
            <span className="excerpt__name">{r.shortName || r.teamName}</span>
            <span className="excerpt__pts">{r.points} Pkt</span>
          </li>
        ))}
      </ol>
    </Link>
  )
}

const LATER = [
  { to: '/kader', title: 'Kader', text: 'Alle Spieler nach Positionen mit Profilen.', phase: 3 },
  { to: '/news', title: 'News', text: 'Die neuesten Meldungen rund um den FC Bayern.', phase: 4 },
]

export default function Start() {
  const { data, error, loading, reload } = useBayernMatches()
  const now = useNow()
  const next = data?.find((m) => isLive(m, now)) ?? data?.find((m) => !m.matchIsFinished && kickoff(m).getTime() > now)
  const finished = data?.filter((m) => m.matchIsFinished) ?? []
  const last = finished[finished.length - 1]
  const form = finished.slice(-5)

  return (
    <section className="page">
      <div className="hero">
        <p className="hero__kicker">Servus!</p>
        <h1 className="hero__title">Alles rund um den FC Bayern</h1>
      </div>

      {loading && !data && <Loading text="Lade Spiele …" />}
      {error && !data && <ErrorBox error={error} onRetry={reload} />}

      {data && (
        <div className="dashboard">
          <div className="dashboard__col">
            {next ? (
              <NextMatch match={next} now={now} onKickoff={reload} />
            ) : (
              <div className="card card--empty">
                <p>Aktuell ist kein weiteres Spiel angesetzt.</p>
              </div>
            )}
            <TableExcerpt />
          </div>
          <div className="dashboard__col">
            {last && <LastMatch match={last} />}
            {form.length > 0 && <Form matches={form} />}
            <Link to="/spiele" className="card excerpt excerpt--link">
              <span className="spotlight__label">Spielplan</span>
              <span>Alle Spiele und Ergebnisse der Saison →</span>
            </Link>
          </div>
        </div>
      )}

      <div className="tiles">
        {LATER.map((t) => (
          <Link key={t.to} to={t.to} className="card tile">
            <h2>{t.title}</h2>
            <p>{t.text}</p>
            <span className="badge">Phase {t.phase}</span>
          </Link>
        ))}
      </div>
    </section>
  )
}
