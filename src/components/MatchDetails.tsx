import { BAYERN_ID, competitionOf, type Match } from '../api/openligadb'
import { matchGoals, type MatchGoal } from '../lib/kader'
import { halftime } from '../lib/match'
import { broadcasters } from '../lib/tv'

/** Wo das Spiel live läuft, Free-TV hervorgehoben */
function Watch({ match }: { match: Match }) {
  const list = broadcasters(match)
  if (list.length === 0) {
    return (
      <p className="watch watch--open">
        {match.provisional ? 'Termin vorläufig, der Sender steht noch nicht fest.' : 'Der Sender steht noch nicht fest.'}
      </p>
    )
  }
  return (
    <div className="watch">
      <p className="watch__title">Live bei</p>
      <ul>
        {list.map((b) => (
          <li key={b.name} className={b.free ? 'watch__free' : undefined}>
            <b>{b.name}</b>
            <span>{b.note}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Tore auf der Seite des Teams, für das sie zählen; Spielstand in der Mitte, Halbzeit als Trennlinie */
function Goals({ match }: { match: Match }) {
  const goals = matchGoals(match)
  const ht = halftime(match)
  // Am Spielstand ablesen, nicht an der Minute (Nachspielzeit)
  const beforeBreak = (g: MatchGoal) => !ht || g.home + g.away <= ht.home + ht.away
  const line = (g: MatchGoal) => {
    const fcb = (g.forTeam1 ? match.team1 : match.team2).teamId === BAYERN_ID
    const info = [g.minute != null && `${g.minute}. Minute`, g.isOwnGoal ? 'Eigentor' : g.isPenalty && 'Elfmeter'].filter(Boolean)
    return (
      <li key={g.id} className={`goal goal--${g.forTeam1 ? 'home' : 'away'}${fcb ? ' goal--fcb' : ''}`}>
        <span className="goal__who">
          <b>{g.name || 'Tor'}</b>
          {info.length > 0 && <small>{info.join(', ')}</small>}
        </span>
        <span className="goal__score">
          {g.home}:{g.away}
        </span>
      </li>
    )
  }
  return (
    <ol className="goals">
      {goals.filter(beforeBreak).map(line)}
      {ht && (
        <li className="goals__break">
          Halbzeit {ht.home}:{ht.away}
        </li>
      )}
      {goals.filter((g) => !beforeBreak(g)).map(line)}
    </ol>
  )
}

/** Aufgeklappter Teil einer Spielzeile */
export default function MatchDetails({ match }: { match: Match }) {
  const { location, numberOfViewers } = match
  const facts: [string, string][] = [[competitionOf(match.leagueShortcut).name, match.group?.groupName ?? '']]
  if (location?.locationStadium) facts.push([location.locationStadium, location.locationCity ?? ''])
  if (numberOfViewers) facts.push([numberOfViewers.toLocaleString('de-DE'), 'Zuschauer'])
  return (
    <div className="row__details">
      {match.goals.length > 0 && <Goals match={match} />}
      {!match.matchIsFinished && <Watch match={match} />}
      <ul className="row__facts">
        {facts.map(([title, sub]) => (
          <li key={title}>
            <b>{title}</b>
            <span>{sub}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
