import { useState } from 'react'
import { BAYERN_ID, competitionOf, type Match } from '../api/openligadb'
import Crest from './Crest'
import {
  formatTime,
  halftime,
  hasLongWord,
  isLive,
  kickoff,
  liveMinute,
  outcome,
  score,
  shortDate,
  teamLabel,
} from '../lib/match'

const WORD = { S: 'Sieg', U: 'Unentschieden', N: 'Niederlage' } as const

/** Eine Spielzeile. Spiele mit Toren oder Stadion lassen sich aufklappen. */
export default function MatchRow({ match }: { match: Match }) {
  const [open, setOpen] = useState(false)
  const date = kickoff(match)
  const s = score(match)
  const live = isLive(match)
  const res = outcome(match)
  const comp = competitionOf(match.leagueShortcut)
  const ht = halftime(match)
  const canOpen = match.goals.length > 0 || !!match.location?.locationStadium
  const showTime = !match.matchIsFinished && !live

  const team = (t: Match['team1'], home: boolean) => (
    <span className={`row__team${home ? ' row__team--home' : ''}${t.teamId === BAYERN_ID ? ' row__team--fcb' : ''}`}>
      <Crest url={t.teamIconUrl} name={t.teamName} size={22} />
      {/* Nach „/“ darf umbrochen werden („Bodö/ Glimt“) */}
      <span className={`row__name${hasLongWord(teamLabel(t)) ? ' row__name--long' : ''}`}>{teamLabel(t).replace(/\//g, '/\u200B')}</span>
    </span>
  )

  return (
    <li className={`row${live ? ' row--live' : ''}`}>
      <button
        type="button"
        className="row__main"
        onClick={() => canOpen && setOpen((o) => !o)}
        aria-expanded={canOpen ? open : undefined}
        disabled={!canOpen}
      >
        <span className="row__when">
          <b>{shortDate(date)}</b>
          <span className={`comp comp--${comp.shortcut.toLowerCase()}`} title={comp.name}>
            {comp.short}
          </span>
        </span>
        {team(match.team1, true)}
        <span className={`row__score${showTime ? ' row__score--time' : ''}`}>
          {showTime ? formatTime(date) : s ? `${s.home}:${s.away}` : '–:–'}
          {s?.label && <small>{/elfmeter/i.test(s.label) ? 'i.E.' : 'n.V.'}</small>}
        </span>
        {team(match.team2, false)}
        <span className="row__end">
          {live && <span className="live">{liveMinute(match)}</span>}
          {res && (
            <span className={`res res--${res}`} title={WORD[res]}>
              {res}
            </span>
          )}
        </span>
      </button>

      {open && (
        <div className="row__details">
          <p className="row__info">
            {match.group?.groupName && (
              <span>
                {comp.name}, {match.group.groupName}
              </span>
            )}
            {match.location?.locationStadium && (
              <span>
                {match.location.locationStadium}
                {match.location.locationCity ? `, ${match.location.locationCity}` : ''}
              </span>
            )}
            {match.numberOfViewers ? <span>{match.numberOfViewers.toLocaleString('de-DE')} Zuschauer</span> : null}
            {ht && (
              <span>
                Halbzeit {ht.home}:{ht.away}
              </span>
            )}
          </p>
          {match.goals.length > 0 && (
            <ol className="goals">
              {match.goals.map((g) => (
                <li key={g.goalID}>
                  <span className="goals__min">{g.matchMinute != null ? `${g.matchMinute}'` : ''}</span>
                  <span className="goals__score">
                    {g.scoreTeam1}:{g.scoreTeam2}
                  </span>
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
