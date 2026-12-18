import { useBayernMatches, useTable } from '../api/hooks'
import { BAYERN_ID, currentSeason } from '../api/openligadb'
import Crest from '../components/Crest'
import { ErrorBox, Loading } from '../components/Status'
import { isLive } from '../lib/match'

/** Farbliche Markierung der Tabellenplätze (übliche Verteilung, kann je Saison abweichen). */
function zone(rank: number, total: number): string | undefined {
  if (rank <= 4) return 'cl'
  if (rank === 5) return 'el'
  if (rank === 6) return 'ecl'
  if (rank === total - 2) return 'rel'
  if (rank > total - 2) return 'abs'
  return undefined
}

const LEGEND = [
  { key: 'cl', label: 'Champions League' },
  { key: 'el', label: 'Europa League' },
  { key: 'ecl', label: 'Conference League' },
  { key: 'rel', label: 'Relegation' },
  { key: 'abs', label: 'Abstieg' },
]

export default function Tabelle() {
  const matches = useBayernMatches()
  const live = matches.data?.filter((m) => isLive(m))
  const { data, error, loading, reload } = useTable(live)
  const season = currentSeason()

  return (
    <section className="page">
      <div className="page__head">
        <h1 className="page__title">Tabelle</h1>
        <span className="page__sub">Bundesliga {season}/{String(season + 1).slice(2)}</span>
      </div>

      {live && live.length > 0 && <p className="hint hint--live">Bayern spielt gerade, die Tabelle aktualisiert sich jede Minute.</p>}

      {loading && !data && <Loading text="Lade Tabelle …" />}
      {error && !data && <ErrorBox error={error} onRetry={reload} />}

      {data && (
        <div className="card table-card">
          <table className="league">
            <thead>
              <tr>
                <th className="num" scope="col">#</th>
                <th scope="col">Verein</th>
                <th className="num" scope="col" title="Spiele">Sp</th>
                <th className="num opt" scope="col" title="Siege">S</th>
                <th className="num opt" scope="col" title="Unentschieden">U</th>
                <th className="num opt" scope="col" title="Niederlagen">N</th>
                <th className="num opt" scope="col">Tore</th>
                <th className="num" scope="col" title="Tordifferenz">Diff</th>
                <th className="num" scope="col" title="Punkte">Pkt</th>
              </tr>
            </thead>
            <tbody>
              {data.map((row, i) => {
                const rank = i + 1
                const z = zone(rank, data.length)
                const bayern = row.teamInfoId === BAYERN_ID
                return (
                  <tr key={row.teamInfoId} className={`${z ? `zone zone--${z}` : ''}${bayern ? ' is-bayern' : ''}`}>
                    <td className="num rank">{rank}</td>
                    <td>
                      <span className="club">
                        <Crest url={row.teamIconUrl} name={row.teamName} size={22} />
                        <span className="club__name club__name--long">{row.teamName}</span>
                        <span className="club__name club__name--short">{row.shortName || row.teamName}</span>
                      </span>
                    </td>
                    <td className="num">{row.matches}</td>
                    <td className="num opt">{row.won}</td>
                    <td className="num opt">{row.draw}</td>
                    <td className="num opt">{row.lost}</td>
                    <td className="num opt">{row.goals}:{row.opponentGoals}</td>
                    <td className="num">{row.goalDiff > 0 ? `+${row.goalDiff}` : row.goalDiff}</td>
                    <td className="num pts">{row.points}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {data && (
        <ul className="legend">
          {LEGEND.map((l) => (
            <li key={l.key}>
              <span className={`legend__dot zone--${l.key}`} aria-hidden="true" />
              {l.label}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
