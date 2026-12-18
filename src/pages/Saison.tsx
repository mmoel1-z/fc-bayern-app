import { useMemo, useState } from 'react'
import { useBayernMatches, useTable } from '../api/hooks'
import { COMPETITIONS, competitionOf, currentSeason } from '../api/openligadb'
import LeagueTable, { TableLegend } from '../components/LeagueTable'
import MatchRow from '../components/MatchRow'
import { ErrorBox, Skeleton } from '../components/Status'
import { isLive } from '../lib/match'

type View = 'kommend' | 'ergebnisse'

const PREVIEW_MATCHES = 5
const PREVIEW_TABLE = 8

function Spiele() {
  const { data, error, loading, reload } = useBayernMatches()
  const [view, setView] = useState<View>('kommend')
  const [comp, setComp] = useState('alle')
  const [all, setAll] = useState(false)

  const comps = useMemo(() => {
    const set = new Set((data ?? []).map((m) => m.leagueShortcut))
    return COMPETITIONS.filter((c) => set.has(c.shortcut)).concat(
      [...set].filter((s) => !COMPETITIONS.some((c) => c.shortcut === s)).map(competitionOf),
    )
  }, [data])

  const { upcoming, finished } = useMemo(() => {
    const list = (data ?? []).filter((m) => comp === 'alle' || m.leagueShortcut === comp)
    return {
      // laufende Spiele zählen zu "Kommende", damit sie oben stehen
      upcoming: list.filter((m) => !m.matchIsFinished),
      finished: list.filter((m) => m.matchIsFinished).reverse(),
    }
  }, [data, comp])

  const list = view === 'kommend' ? upcoming : finished
  const shown = all ? list : list.slice(0, PREVIEW_MATCHES)

  const switchView = (v: View) => {
    setView(v)
    setAll(false)
  }

  return (
    <section className="tile" aria-labelledby="t-spiele">
      <div className="tile__head">
        <h2 className="tile__title" id="t-spiele">
          Spiele
        </h2>
        <div className="seg" role="tablist" aria-label="Ansicht">
          <button type="button" role="tab" aria-selected={view === 'kommend'} onClick={() => switchView('kommend')}>
            Kommende
          </button>
          <button type="button" role="tab" aria-selected={view === 'ergebnisse'} onClick={() => switchView('ergebnisse')}>
            Ergebnisse
          </button>
        </div>
      </div>

      {all && comps.length > 1 && (
        <div className="chips" aria-label="Wettbewerb">
          <button type="button" className="chip" aria-pressed={comp === 'alle'} onClick={() => setComp('alle')}>
            Alle
          </button>
          {comps.map((c) => (
            <button key={c.shortcut} type="button" className="chip" aria-pressed={comp === c.shortcut} onClick={() => setComp(c.shortcut)}>
              {c.name}
            </button>
          ))}
        </div>
      )}

      {loading && !data && <Skeleton rows={PREVIEW_MATCHES} label="Lade Spiele" />}
      {error && !data && <ErrorBox error={error} onRetry={reload} />}

      {data && shown.length === 0 && (
        <p className="empty">{view === 'kommend' ? 'Keine weiteren Spiele angesetzt.' : 'Noch keine Ergebnisse in dieser Saison.'}</p>
      )}

      {shown.length > 0 && (
        <ul className="rows">
          {shown.map((m) => (
            <MatchRow key={m.matchID} match={m} />
          ))}
        </ul>
      )}

      {data && list.length > PREVIEW_MATCHES && (
        <button
          type="button"
          className="more"
          onClick={() => {
            setAll((a) => !a)
            if (all) setComp('alle')
          }}
        >
          {all ? 'Weniger anzeigen' : `Alle ${list.length} ${view === 'kommend' ? 'kommenden Spiele' : 'Ergebnisse'} anzeigen`}
        </button>
      )}
      {data && view === 'ergebnisse' && <p className="hint">Ergebnis antippen für Torschützen und Stadion.</p>}
    </section>
  )
}

function Tabelle() {
  const matches = useBayernMatches()
  const live = matches.data?.filter((m) => isLive(m))
  const { data, error, loading, reload } = useTable(live)
  const [all, setAll] = useState(false)
  const played = data ? Math.max(...data.map((r) => r.matches)) : 0

  return (
    <section className="tile tile--table" aria-labelledby="t-tabelle">
      <div className="tile__head">
        <h2 className="tile__title" id="t-tabelle">
          Tabelle
        </h2>
        {data && <span className="tile__sub">Bundesliga, {played} Spieltage</span>}
      </div>

      {live && live.length > 0 && <p className="hint hint--live">Bayern spielt gerade, die Tabelle aktualisiert sich jede Minute.</p>}
      {loading && !data && <Skeleton rows={PREVIEW_TABLE} label="Lade Tabelle" />}
      {error && !data && <ErrorBox error={error} onRetry={reload} />}

      {data && (
        <>
          <LeagueTable rows={data} limit={all ? undefined : PREVIEW_TABLE} />
          {all && <TableLegend />}
          <button type="button" className="more" onClick={() => setAll((a) => !a)}>
            {all ? 'Weniger anzeigen' : 'Ganze Tabelle anzeigen'}
          </button>
        </>
      )}
    </section>
  )
}

export default function Saison() {
  const season = currentSeason()
  return (
    <section className="page">
      <header className="page__head">
        <h1 className="page__title">Saison</h1>
        <p className="page__sub">
          {season}/{String(season + 1).slice(2)} mit Bundesliga, DFB-Pokal und Champions League
        </p>
      </header>
      <div className="split">
        <Spiele />
        <Tabelle />
      </div>
    </section>
  )
}
