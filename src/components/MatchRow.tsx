import { useState } from 'react'
import { BAYERN_ID, competitionOf, type Match } from '../api/openligadb'
import Crest from './Crest'
import {
  formatDate,
  formatTime,
  halftime,
  isLive,
  kickoff,
  liveMinute,
  outcome,
  score,
  teamLabel,
} from '../lib/match'

/** Eine Zeile im Spielplan. Beendete Spiele lassen sich für die Torschützen aufklappen. */
export default function MatchRow({ match }: { match: Match }) {
  const [open, setOpen] = useState(false)
  const date = kickoff(match)
  const s = score(match)
  const live = isLive(match)
  const res = outcome(match)
  const comp = competitionOf(match.leagueShortcut)
  const ht = halftime(match)
  const canOpen = match.goals.length > 0 || !!match.location?.locationStadium

  const team = (t: Match['team1']) => (
    <span className={`match__team${t.teamId === BAYERN_ID ? ' match__team--bayern' : ''}`}>
      <Crest url={t.teamIconUrl} name={t.teamName} size={24} />
      <span className="match__name">{teamLabel(t)}</span>
    </span>
  )

  return (
    <li className={`match${live ? ' match--live' : ''}`}>
      <button
        type="button"
        className="match__main"
        onClick={() => canOpen && setOpen((o) => !o)}
        aria-expanded={canOpen ? open : undefined}
        disabled={!canOpen}
      >
        <span className="match__meta">
          <span className={`comp comp--${comp.shortcut.toLowerCase()}`}>{comp.short}</span>
          <span>{formatDate(date)}</span>
          {!match.matchIsFinished && !live && <span>{formatTime(date)}</span>}
        </span>

        <span className="match__teams">
          {team(match.team1)}
          <span className="match__score">
            {s ? (
              <>
                {s.home}:{s.away}
                {s.label && <small>{/elfmeter/i.test(s.label) ? 'i.E.' : 'n.V.'}</small>}
              </>
            ) : (
              <span className="match__vs">–:–</span>
            )}
          </span>
          {team(match.team2)}
        </span>

        <span className="match__end">
          {live && <span className="live">{liveMinute(match)}</span>}
          {res && <span className={`result result--${res}`} title={{ S: 'Sieg', U: 'Unentschieden', N: 'Niederlage' }[res]}>{res}</span>}
        </span>
      </button>

      {open && (
        <div className="match__details">
          <p className="match__info">
            {match.group?.groupName && <span>{comp.name}, {match.group.groupName}</span>}
            {match.location?.locationStadium && (
              <span>
                {match.location.locationStadium}
                {match.location.locationCity ? `, ${match.location.locationCity}` : ''}
              </span>
            )}
            {match.numberOfViewers ? <span>{match.numberOfViewers.toLocaleString('de-DE')} Zuschauer</span> : null}
            {ht && <span>Halbzeit {ht.home}:{ht.away}</span>}
          </p>
          {match.goals.length > 0 && (
            <ol className="goals">
              {match.goals.map((g) => (
                <li key={g.goalID}>
                  <span className="goals__min">{g.matchMinute != null ? `${g.matchMinute}'` : ''}</span>
                  <span className="goals__score">{g.scoreTeam1}:{g.scoreTeam2}</span>
                  <span>
                    {g.goalGetterName}
                    {g.isPenalty && ' (Elfmeter)'}
                    {g.isOwnGoal && ' (Eigentor)'}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </div>
      )}
    </li>
  )
}
