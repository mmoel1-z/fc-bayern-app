import { useMemo, useState, type CSSProperties, type ReactNode } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useBayernMatches, useTable, useUclTable } from '../api/hooks'
import { useNow } from '../api/useData'
import { COMPETITIONS, competitionOf, currentSeason, type Match, type TableRow } from '../api/openligadb'
import Crest from '../components/Crest'
import LeagueTable, { TableLegend } from '../components/LeagueTable'
import MatchRow from '../components/MatchRow'
import { ErrorBox, Skeleton } from '../components/Status'
import Tile from '../components/Tile'
import { uclZone } from '../lib/table'
import { dayLabel, formatTime, isLive, isUpcoming, kickoff, opponent, outcome, shortDate, teamLabel } from '../lib/match'
import {
  cupPath,
  bayernIndex,
  bayernScore,
  compId,
  compStatus,
  matchesOf,
  record,
  vs,
  windowed,
} from '../lib/season'

const PREVIEW_MATCHES = 8
const PREVIEW_TABLE = 8

type Comp = { id: string; name: string }
/** short: kürzere Beschriftung für die schmale Leiste auf dem Handy */
type Stat = { value: ReactNode; label: string; short?: string; cls?: string }

/** Auswahl oben; ein zweiter Klick auf den gewählten Wettbewerb hebt die Auswahl auf. */
function CompSelect({ comps, selected, status, onSelect }: {
  comps: Comp[]
  selected: string | undefined
  status: (id: string) => string
  onSelect: (id: string | undefined) => void
}) {
  return (
    <div className="compsel" style={{ '--n': comps.length } as CSSProperties} aria-label="Wettbewerb">
      {comps.map((c) => {
        const on = c.id === selected
        return (
          <button
            key={c.id}
            type="button"
            aria-pressed={on}
            title={on ? 'Auswahl aufheben' : undefined}
            onClick={() => onSelect(on ? undefined : c.id)}
          >
            <span className="compsel__name">{c.name}</span>
            <span className="compsel__status">{status(c.id)}</span>
            {on && (
              <span className="compsel__clear" aria-hidden="true">
                ×
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}

/** Laufendes Spiel, steht über den anstehenden Spielen */
function Running({ matches }: { matches: Match[] }) {
  return (
    <Tile title="Läuft gerade" sub={competitionOf(matches[0].leagueShortcut).name}>
      <ul className="rows">
        {matches.map((m) => (
          <MatchRow key={m.matchID} match={m} />
        ))}
      </ul>
    </Tile>
  )
}

/** Ohne Auswahl: alle anstehenden Spiele aus allen Wettbewerben */
function Upcoming({ matches, now }: { matches: Match[]; now: number }) {
  const list = matches.filter((m) => isUpcoming(m, now))
  return (
    <Tile title="Anstehende Spiele" sub={`alle Wettbewerbe, ${list.length} ${list.length === 1 ? 'Spiel' : 'Spiele'}`}>
      {list.length === 0 ? (
        <p className="empty">Keine weiteren Spiele angesetzt.</p>
      ) : (
        <ul className="rows">
          {list.map((m) => (
            <MatchRow key={m.matchID} match={m} />
          ))}
        </ul>
      )}
    </Tile>
  )
}

function stats(id: string, list: Match[], now: number, bl?: TableRow[], ucl?: TableRow[]): Stat[] {
  const rec = record(list)
  const open = list.find((m) => !m.matchIsFinished)
  const running = list.find((m) => isLive(m, now))
  const coming = list.find((m) => isUpcoming(m, now))
  const next: Stat = running ? {
    value: (
      <>
        {bayernScore(running)} <br />
        {vs(running)}
      </>
    ),
    label: 'Läuft gerade',
    cls: 'stat--next stat--live',
  } : {
    value: coming ? (
      <>
        {dayLabel(kickoff(coming), now)} {formatTime(kickoff(coming))} <br />
        {vs(coming)}
      </>
    ) : (
      '–'
    ),
    label: 'Nächstes Spiel',
    cls: 'stat--next',
  }
  const bilanz = (w: number, d: number, l: number): Stat => ({ value: `${w}-${d}-${l}`, label: 'Siege, Remis, Niederlagen', short: 'S-U-N' })
  const table = id === 'bl1' ? bl : id === 'ucl' ? ucl : undefined
  const idx = bayernIndex(table)
  if (table && idx >= 0) {
    const t = table[idx]
    return [
      { value: `${idx + 1}.`, label: id === 'ucl' ? 'Platz in der Ligaphase' : 'Platz', short: 'Platz' },
      { value: t.points, label: 'Punkte' },
      { value: `${t.goals}:${t.opponentGoals}`, label: 'Tore' },
      bilanz(t.won, t.draw, t.lost),
      next,
    ]
  }
  if (id === 'blsupercup') {
    const m = list.at(-1)
    if (m?.matchIsFinished) {
      return [
        { value: outcome(m) === 'S' ? 'Sieger' : 'Finalist', label: 'Titel', cls: 'stat--word' },
        { value: bayernScore(m), label: 'Ergebnis' },
        { value: teamLabel(opponent(m)), label: 'Gegner', cls: 'stat--word' },
        { value: shortDate(kickoff(m)), label: 'Finale' },
      ]
    }
  }
  const lastM = list.filter((m) => m.matchIsFinished).at(-1)
  const out = id === 'dfb' && lastM && outcome(lastM) === 'N'
  const round = open?.group?.groupName ?? (out ? 'ausgeschieden' : rec.n ? 'beendet' : '–')
  return [
    { value: round, label: running ? 'Aktuelle Runde' : open ? 'Nächste Runde' : 'Stand', cls: 'stat--word' },
    { value: rec.n, label: 'Spiele' },
    { value: `${rec.gf}:${rec.ga}`, label: 'Tore' },
    bilanz(rec.w, rec.d, rec.l),
    next,
  ]
}

/** Kennzahlen: am PC Kacheln mit Überschrift, auf dem Handy eine schmale Leiste ohne Überschrift */
function Overview({ comp, list, now, bl, ucl }: { comp: Comp; list: Match[]; now: number; bl?: TableRow[]; ucl?: TableRow[] }) {
  const items = stats(comp.id, list, now, bl, ucl)
  return (
    <Tile title="Auf einen Blick" sub={comp.name} className="full tile--stats">
      <div className={`stats${items.some((s) => s.cls?.includes('stat--next')) ? '' : ' stats--words'}`} style={{ '--n': items.length } as CSSProperties}>
        {items.map((s) => (
          <div key={s.label} className={`stat ${s.cls ?? ''}`.trim()}>
            <b>{s.value}</b>
            {s.short && s.short !== s.label ? (
              <>
                <span className="stat__long">{s.label}</span>
                <span className="stat__short">{s.short}</span>
              </>
            ) : (
              <span>{s.label}</span>
            )}
          </div>
        ))}
      </div>
    </Tile>
  )
}

/** Spiele eines Wettbewerbs: zuerst ein Ausschnitt (letzte Ergebnisse und nächste Spiele) */
function CompMatches({ list }: { list: Match[] }) {
  const [all, setAll] = useState(false)
  const preview = windowed(list, PREVIEW_MATCHES)
  const shown = all ? list : preview
  const cut = list.length > preview.length
  return (
    <Tile title="Spiele" sub={cut && !all ? `${preview.length} von ${list.length}, zuletzt und als Nächstes` : `alle ${list.length}`}>
      <ul className="rows">
        {shown.map((m) => (
          <MatchRow key={m.matchID} match={m} />
        ))}
      </ul>
      {cut && (
        <button type="button" className="more" aria-expanded={all} onClick={() => setAll((a) => !a)}>
          {all ? 'Weniger anzeigen' : `Alle ${list.length} Spiele anzeigen`}
        </button>
      )}
    </Tile>
  )
}

function BundesligaTable({ live }: { live: Match[] }) {
  const { data, error, loading, reload } = useTable(live)
  const [all, setAll] = useState(false)
  const played = data?.length ? Math.max(...data.map((r) => r.matches)) : 0
  return (
    <Tile title="Tabelle" sub={data ? `Bundesliga, ${played} Spieltage` : undefined} className="tile--table">
      {live.length > 0 && <p className="hint hint--live">Bayern spielt gerade, die Tabelle aktualisiert sich jede Minute.</p>}
      {loading && !data && <Skeleton rows={PREVIEW_TABLE} label="Lade Tabelle" />}
      {error && !data && <ErrorBox error={error} onRetry={reload} />}
      {data && (
        <>
          <LeagueTable rows={data} limit={all ? undefined : PREVIEW_TABLE} />
          {all && <TableLegend />}
          <button type="button" className="more" aria-expanded={all} onClick={() => setAll((a) => !a)}>
            {all ? 'Weniger anzeigen' : 'Ganze Tabelle anzeigen'}
          </button>
        </>
      )}
    </Tile>
  )
}

/** Ligaphase: Plätze 1–8, dann Bayern mit zwei Plätzen davor und danach */
function UclTable({ rows }: { rows: TableRow[] }) {
  const [all, setAll] = useState(false)
  const idx = bayernIndex(rows)
  const top = [...Array(Math.min(8, rows.length)).keys()]
  const around = [idx - 2, idx - 1, idx, idx + 1, idx + 2].filter((i) => i >= 8 && i < rows.length)
  const indices = around.length && around[0] > 8 ? [...top, null, ...around] : [...top, ...around]
  return (
    <Tile title="Tabelle" sub={`Ligaphase, ${rows.length} Teams`} className="tile--table">
      <LeagueTable rows={rows} indices={all ? undefined : indices} zoneOf={uclZone} />
      <TableLegend kind="ucl" />
      <button type="button" className="more" aria-expanded={all} onClick={() => setAll((a) => !a)}>
        {all ? 'Weniger anzeigen' : 'Ganze Tabelle anzeigen'}
      </button>
    </Tile>
  )
}

/** DFB-Pokal: alle Runden als Zeitleiste, statt einer (sinnlosen) Tabelle */
function CupPath({ list, now }: { list: Match[]; now: number }) {
  return (
    <Tile title="Pokalweg" sub="DFB-Pokal">
      <ol className="path">
        {cupPath(list).map(({ round, state, match: m }) => (
          <li key={round} className={`path__step path__step--${state}`}>
            <span className="path__dot" aria-hidden="true" />
            <span className="path__round">{round}</span>
            <span className="path__detail">
              {m ? (
                <>
                  <Crest url={opponent(m).teamIconUrl} name={opponent(m).teamName} size={22} />
                  <span className="path__vs">{vs(m)}</span>
                  {m.matchIsFinished ? (
                    <b className="path__score">{bayernScore(m)}</b>
                  ) : isLive(m, now) ? (
                    <b className="path__score path__score--live" title="Läuft gerade">
                      {bayernScore(m)}
                    </b>
                  ) : (
                    <span className="path__when">
                      {shortDate(kickoff(m))}, {formatTime(kickoff(m))}
                    </span>
                  )}
                </>
              ) : (
                state === 'future' &&<span className="path__vs">{round === 'Endspiel' ? 'in Berlin' : 'noch offen'}</span>
              )}
            </span>
          </li>
        ))}
      </ol>
    </Tile>
  )
}

export default function Saison() {
  const season = currentSeason()
  const now = useNow()
  const { data, error, loading, reload } = useBayernMatches()
  const live = useMemo(() => (data ?? []).filter((m) => isLive(m, now)), [data, now])
  const bl = useTable(live)
  const ucl = useUclTable()
  const [params, setParams] = useSearchParams()

  const comps = useMemo<Comp[]>(
    () => COMPETITIONS.map((c) => ({ id: compId(c.shortcut), name: c.name })).filter((c) => matchesOf(data ?? [], c.id).length > 0),
    [data],
  )
  const comp = comps.find((c) => c.id === params.get('w'))
  const list = comp ? matchesOf(data ?? [], comp.id) : []
  const hasUclTable = bayernIndex(ucl.data) >= 0

  const right =
    comp?.id === 'bl1' ? <BundesligaTable live={live} /> : comp?.id === 'ucl' && hasUclTable ? <UclTable rows={ucl.data!} /> : null

  return (
    <section className="page">
      <header className="page__head">
        <h1 className="page__title">Saison</h1>
        <p className="page__sub">
          {season}/{String(season + 1).slice(2)}
          {comps.length > 0 && `, ${comps.length} Wettbewerbe`}
        </p>
      </header>

      {loading && !data && <Skeleton rows={6} label="Lade Spiele" />}
      {error && !data && <ErrorBox error={error} onRetry={reload} />}

      {data && (
        <>
          <CompSelect
            comps={comps}
            selected={comp?.id}
            status={(id) => compStatus(id, matchesOf(data, id), bl.data, ucl.data)}
            onSelect={(id) => setParams(id ? { w: id } : {}, { replace: true })}
          />
          {comp ? (
            <div key={comp.id} className="lay" style={{ '--cols': right ? 2 : 1 } as CSSProperties}>
              <Overview comp={comp} list={list} now={now} bl={bl.data} ucl={ucl.data} />
              {comp.id === 'dfb' ? <CupPath list={list} now={now} /> : <CompMatches list={list} />}
              {right}
            </div>
          ) : (
            <>
              <p className="hint">Wettbewerb antippen für Kennzahlen, Ergebnisse und Tabelle.</p>
              {live.length > 0 && <Running matches={live} />}
              <Upcoming matches={data} now={now} />
            </>
          )}
        </>
      )}
    </section>
  )
}
