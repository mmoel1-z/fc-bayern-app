import { useState } from 'react'
import { BAYERN_ID, competitionOf, type Match } from '../api/openligadb'
import { broadcasters } from '../lib/tv'
import Crest from './Crest'
import MatchDetails from './MatchDetails'
import {
  formatTime,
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

/** Eine Spielzeile, aufklappbar: gespielte Spiele mit Toren oder Stadion, kommende mit Sendern. */
export default function MatchRow({ match }: { match: Match }) {
  const [open, setOpen] = useState(false)
  const date = kickoff(match)
  const s = score(match)
  const live = isLive(match)
  const res = outcome(match)
  const comp = competitionOf(match.leagueShortcut)
  // Bei kommenden Spielen stehen in den Details die Sender
  const canOpen = !match.matchIsFinished || match.goals.length > 0 || !!match.location?.locationStadium
  const tv = match.matchIsFinished ? undefined : broadcasters(match)[0]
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
          <span className="row__tag">
            <span className={`comp comp--${comp.shortcut.toLowerCase()}`} title={comp.name}>
              {comp.tag ?? comp.short}
            </span>
            {canOpen && <span className="row__chevron" aria-hidden="true" />}
          </span>
        </span>
        {team(match.team1, true)}
        <span className={`row__score${showTime ? ' row__score--time' : ''}`}>
          {showTime ? formatTime(date) : s ? `${s.home}:${s.away}` : '–:–'}
          {s?.label && <small>{/elfmeter/i.test(s.label) ? 'i.E.' : 'n.V.'}</small>}
          {tv && <small className={`row__tv${tv.free ? ' row__tv--free' : ''}`}>{tv.name}</small>}
        </span>
        {team(match.team2, false)}
        <span className="row__end">
          {live && <span className="live">{liveMinute(match).replace('Halbzeit', 'HZ')}</span>}
          {res && (
            <span className={`res res--${res}`} title={WORD[res]}>
              {res}
            </span>
          )}
        </span>
      </button>

      {open && <MatchDetails match={match} />}
    </li>
  )
}
