import { Fragment, type CSSProperties } from 'react'
import { Link } from 'react-router-dom'
import { useBayernMatches, useTable } from '../api/hooks'
import { useNews } from '../api/news'
import { useNow } from '../api/useData'
import { competitionOf, type Match } from '../api/openligadb'
import Countdown from '../components/Countdown'
import Crest from '../components/Crest'
import LeagueTable from '../components/LeagueTable'
import MatchRow from '../components/MatchRow'
import NewsList from '../components/NewsList'
import { ErrorBox, Skeleton } from '../components/Status'
import Tile from '../components/Tile'
import {
  dayLabel,
  formatTime,
  hasLongWord,
  isHome,
  isLive,
  isUpcoming,
  kickoff,
  liveMinute,
  opponent,
  outcome,
  score,
  shortDate,
  teamLabel,
} from '../lib/match'
import { matchScorers, type MatchScorer } from '../lib/kader'
import { bayernIndex } from '../lib/season'
import { broadcasters } from '../lib/tv'

const WORD = { S: 'Sieg', U: 'Unentschieden', N: 'Niederlage' } as const
const FIXTURES = 4
const TEASER = 3

/** Sender des nächsten oder laufenden Spiels in einer Zeile */
function LiveOn({ match }: { match: Match }) {
  const list = broadcasters(match)
  if (list.length === 0) return null
  return (
    <p className="hero__tv">
      Live bei{' '}
      {list.map((b, i) => (
        <Fragment key={b.name}>
          {i > 0 && (i === list.length - 1 ? ' und ' : ', ')}
          <b className={b.free ? 'hero__tv-free' : undefined}>{b.name}</b>
          {list.length === 1 ? `, ${b.note}` : b.free || b.note === 'nur Konferenz' ? ` (${b.note})` : ''}
        </Fragment>
      ))}
    </p>
  )
}

/** Torschützen des laufenden oder letzten Spiels, je Team unter dem Wappen */
function Scorers({ match }: { match: Match }) {
  const { team1, team2 } = matchScorers(match)
  if (team1.length + team2.length === 0) return null
  const list = (scorers: MatchScorer[], team: Match['team1']) => (
    <ul className="scored" aria-label={`Tore ${teamLabel(team)}`}>
      {scorers.map((s) => (
        <li key={s.key}>
          <b>{s.name}</b>
          {s.goals.map((g, i) => (
            <Fragment key={g.id}>
              {' '}
              <span>
                {g.text}
                {i < s.goals.length - 1 && ','}
              </span>
            </Fragment>
          ))}
        </li>
      ))}
    </ul>
  )
  return (
    <>
      {list(team1, match.team1)}
      {list(team2, match.team2)}
    </>
  )
}

/** Nächstes (oder laufendes) Spiel mit Countdown */
function NextMatch({ match, now, onKickoff }: { match: Match; now: number; onKickoff: () => void }) {
  const live = isLive(match, now)
  const comp = competitionOf(match.leagueShortcut)
  const s = score(match)
  const date = kickoff(match)
  const team = (t: Match['team1']) => (
    <div className="hero__team">
      <Crest url={t.teamIconUrl} name={t.teamName} size={60} />
      <span>{teamLabel(t)}</span>
    </div>
  )
  return (
    <div className="stage__main">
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
        {team(match.team1)}
        <div className="hero__mid">{live && s ? `${s.home}:${s.away}` : 'vs'}</div>
        {team(match.team2)}
        {live && <Scorers match={match} />}
      </div>
      {!live && <Countdown to={date} onDone={onKickoff} />}
      <LiveOn match={match} />
    </div>
  )
}

/** Letztes Spiel in einer Zeile: Datum und Wettbewerb oben, darunter Teams, Ergebnis und Torschützen */
function LastMatch({ match }: { match: Match }) {
  const comp = competitionOf(match.leagueShortcut)
  const s = score(match)
  const r = outcome(match)
  const team = (t: Match['team1']) => (
    <div className="last__team">
      <Crest url={t.teamIconUrl} name={t.teamName} size={40} />
      <span>{teamLabel(t)}</span>
    </div>
  )
  return (
    <div className="stage__last">
      <div className="hero__meta">
        <span>Letztes Spiel</span>
        <span>
          {shortDate(kickoff(match))}, {comp.name}
        </span>
      </div>
      <div className="last">
        {team(match.team1)}
        <div className="last__score">
          {s ? `${s.home}:${s.away}` : '–:–'}
          {s?.label && <small>{/elfmeter/i.test(s.label) ? 'i.E.' : 'n.V.'}</small>}
          {r && <span className="visually-hidden">, {WORD[r]}</span>}
        </div>
        {team(match.team2)}
        <Scorers match={match} />
      </div>
    </div>
  )
}

function Form({ matches }: { matches: Match[] }) {
  return (
    <div className="stage__form">
      <p className="sub-h">Form, letzte {matches.length} Spiele</p>
      <ol className="form">
        {matches.map((m) => {
          const r = outcome(m)!
          const s = score(m)
          return (
            <li key={m.matchID} className="form__item">
              <span className={`res res--${r} res--big`}>{r}</span>
              <span className={`form__label${hasLongWord(teamLabel(opponent(m))) ? ' form__label--long' : ''}`} title={`${teamLabel(m.team1)} ${s?.home}:${s?.away} ${teamLabel(m.team2)}`}>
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
    </div>
  )
}

/** Tabellenspitze, Platz 1–5; steht Bayern weiter unten, ersetzt Bayern die letzte Zeile. Lädt jede Minute nach, solange Bayern spielt. */
function TableExcerpt({ live }: { live: Match[] }) {
  const { data, error, reload } = useTable(live)
  const idx = bayernIndex(data)
  return (
    <Tile title="Tabelle" sub={idx >= 0 ? `Platz ${idx + 1} in der Bundesliga` : 'Bundesliga'}>
      {!data && !error && <Skeleton rows={5} label="Lade Tabelle" />}
      {error && !data && <ErrorBox error={error} onRetry={reload} />}
      {data && <LeagueTable rows={data} limit={5} />}
      <Link to="/saison?w=bl1" className="more">
        Zur Saison
      </Link>
    </Tile>
  )
}

/** Nächste Termine, je eine Zeile: Datum, Gegner, Wettbewerb */
function Fixtures({ matches }: { matches: Match[] }) {
  return (
    <Tile title="Termine" sub="nächste Spiele">
      {matches.length === 0 ? (
        <p className="empty">Keine weiteren Spiele angesetzt.</p>
      ) : (
        <ul className="fixtures">
          {matches.map((m) => {
            const comp = competitionOf(m.leagueShortcut)
            const date = kickoff(m)
            const opp = opponent(m)
            return (
              <li key={m.matchID} className="fix">
                <span className="fix__when">
                  <b>{shortDate(date)}</b>
                  <span>{formatTime(date)}</span>
                </span>
                <span className="fix__opp">
                  <Crest url={opp.teamIconUrl} name={opp.teamName} size={26} />
                  <span>
                    <span className="fix__pre">{isHome(m) ? 'gegen' : 'bei'}</span> {teamLabel(opp)}
                  </span>
                </span>
                <span className={`comp comp--${comp.shortcut.toLowerCase()}`} title={comp.name}>
                  {comp.short}
                </span>
              </li>
            )
          })}
        </ul>
      )}
      <Link to="/saison" className="more">
        Alle Spiele
      </Link>
    </Tile>
  )
}

function LatestNews({ now }: { now: number }) {
  const { data, error, loading, reload } = useNews()
  return (
    <Tile title="Neueste Meldungen">
      {loading && !data && <Skeleton rows={TEASER} label="Lade News" />}
      {error && !data && <ErrorBox error={error} onRetry={reload} offline="Keine Verbindung." />}
      {data &&
        (data.items.length > 0 ? (
          <NewsList items={data.items.slice(0, TEASER)} sources={data.sources} now={now} />
        ) : (
          <p className="empty">Gerade keine Meldungen.</p>
        ))}
      <Link to="/news" className="more">
        Alle News
      </Link>
    </Tile>
  )
}

export default function Start() {
  const { data, error, loading, reload } = useBayernMatches()
  const now = useNow()
  const next = data?.find((m) => isLive(m, now)) ?? data?.find((m) => !m.matchIsFinished && kickoff(m).getTime() > now)
  const finished = data?.filter((m) => m.matchIsFinished) ?? []
  const last = finished.at(-1)
  const form = finished.slice(-5)
  const upcoming = (data ?? []).filter((m) => isUpcoming(m, now) && m !== next).slice(0, FIXTURES)

  return (
    <section className="page">
      <h1 className="visually-hidden">FC Bayern Fan-App</h1>
      {loading && !data && <Skeleton rows={6} label="Lade Spiele" />}
      {error && !data && <ErrorBox error={error} onRetry={reload} />}
      {data && (
        <div className="lay" style={{ '--cols': 3 } as CSSProperties}>
          {next ? (
            <section
              className={`hero hero--stage full${isLive(next, now) ? ' hero--live' : ''}${last ? ' hero--side' : ''}`}
              aria-label={isLive(next, now) ? 'Laufendes Spiel' : 'Nächstes Spiel'}
            >
              <NextMatch match={next} now={now} onKickoff={reload} />
              {last && (
                <div className="stage__side">
                  <LastMatch match={last} />
                  {form.length > 0 && <Form matches={form} />}
                </div>
              )}
            </section>
          ) : last ? (
            <Tile title="Letztes Spiel" sub={outcome(last) ? WORD[outcome(last)!] : undefined} className="full">
              <ul className="rows">
                <MatchRow match={last} />
              </ul>
              {form.length > 0 && <Form matches={form} />}
            </Tile>
          ) : (
            <Tile title="Nächstes Spiel" className="full">
              <p className="empty">Aktuell ist kein Spiel angesetzt.</p>
            </Tile>
          )}
          <TableExcerpt live={data.filter((m) => isLive(m, now))} />
          <Fixtures matches={upcoming} />
          <LatestNews now={now} />
        </div>
      )}
    </section>
  )
}
