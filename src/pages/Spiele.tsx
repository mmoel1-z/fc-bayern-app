import { useMemo, useState } from 'react'
import { useBayernMatches } from '../api/hooks'
import { COMPETITIONS, competitionOf, type Match } from '../api/openligadb'
import MatchRow from '../components/MatchRow'
import { ErrorBox, Loading } from '../components/Status'
import { kickoff, monthKey } from '../lib/match'

type View = 'kommend' | 'ergebnisse'

/** Spiele nach Monat gruppieren, Reihenfolge bleibt erhalten. */
function byMonth(matches: Match[]) {
  const groups: { month: string; matches: Match[] }[] = []
  for (const m of matches) {
    const month = monthKey(kickoff(m))
    const last = groups[groups.length - 1]
    if (last?.month === month) last.matches.push(m)
    else groups.push({ month, matches: [m] })
  }
  return groups
}

export default function Spiele() {
  const { data, error, loading, reload } = useBayernMatches()
  const [view, setView] = useState<View>('kommend')
  const [comp, setComp] = useState<string>('alle')

  const comps = useMemo(() => {
    const set = new Set((data ?? []).map((m) => m.leagueShortcut))
    // Reihenfolge wie in COMPETITIONS (Bundesliga zuerst)
    return COMPETITIONS.filter((c) => set.has(c.shortcut)).concat(
      [...set].filter((s) => !COMPETITIONS.some((c) => c.shortcut === s)).map(competitionOf),
    )
  }, [data])

  const { upcoming, finished } = useMemo(() => {
    const list = (data ?? []).filter((m) => comp === 'alle' || m.leagueShortcut === comp)
    return {
      upcoming: list.filter((m) => !m.matchIsFinished),
      finished: list.filter((m) => m.matchIsFinished).reverse(),
    }
  }, [data, comp])

  const shown = view === 'kommend' ? upcoming : finished

  return (
    <section className="page">
      <h1 className="page__title">Spiele</h1>

      <div className="controls">
        <div className="segmented" role="tablist" aria-label="Ansicht">
          <button type="button" role="tab" aria-selected={view === 'kommend'} onClick={() => setView('kommend')}>
            Kommende{data ? ` (${upcoming.length})` : ''}
          </button>
          <button type="button" role="tab" aria-selected={view === 'ergebnisse'} onClick={() => setView('ergebnisse')}>
            Ergebnisse{data ? ` (${finished.length})` : ''}
          </button>
        </div>

        {comps.length > 1 && (
          <div className="chips" aria-label="Wettbewerb">
            <button type="button" className="chip" aria-pressed={comp === 'alle'} onClick={() => setComp('alle')}>
              Alle
            </button>
            {comps.map((c) => (
              <button
                key={c.shortcut}
                type="button"
                className="chip"
                aria-pressed={comp === c.shortcut}
                onClick={() => setComp(c.shortcut)}
              >
                {c.name}
              </button>
            ))}
          </div>
        )}
      </div>

      {loading && !data && <Loading text="Lade Spielplan …" />}
      {error && !data && <ErrorBox error={error} onRetry={reload} />}

      {data && shown.length === 0 && (
        <div className="card card--empty">
          <p>{view === 'kommend' ? 'Keine weiteren Spiele angesetzt.' : 'Noch keine Ergebnisse in dieser Saison.'}</p>
        </div>
      )}

      {byMonth(shown).map((g) => (
        <div key={g.month} className="month">
          <h2 className="month__title">{g.month}</h2>
          <ul className="matches card">
            {g.matches.map((m) => (
              <MatchRow key={m.matchID} match={m} />
            ))}
          </ul>
        </div>
      ))}

      {data && view === 'ergebnisse' && finished.length > 0 && (
        <p className="hint">Tipp: Spiel antippen, um Torschützen und Stadion zu sehen.</p>
      )}
    </section>
  )
}
