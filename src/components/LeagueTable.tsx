import { BAYERN_ID, type TableRow } from '../api/openligadb'
import Crest from './Crest'

/** Markierung der Tabellenplätze (übliche Verteilung, kann je Saison abweichen). */
function zone(rank: number, total: number): string | undefined {
  if (rank <= 4) return 'cl'
  if (rank <= 6) return 'europa'
  if (rank === total - 2) return 'rel'
  if (rank > total - 2) return 'abs'
  return undefined
}

type Props = {
  rows: TableRow[]
  /** Nur die ersten Plätze zeigen; der FC Bayern ist immer dabei. */
  limit?: number
  /** Nur einen Ausschnitt zeigen: [von, bis) als Index. */
  window?: [number, number]
}

export default function LeagueTable({ rows, limit, window }: Props) {
  const ranked = rows.map((row, i) => ({ row, rank: i + 1 }))
  let shown = ranked
  if (window) {
    shown = ranked.slice(window[0], window[1])
  } else if (limit && limit < rows.length) {
    shown = ranked.slice(0, limit)
    const bayern = ranked.find((r) => r.row.teamInfoId === BAYERN_ID)
    if (bayern && bayern.rank > limit) shown = [...ranked.slice(0, limit - 1), bayern]
  }

  return (
    <table className="league">
      <thead>
        <tr>
          <th scope="col" className="league__rank">
            <span className="visually-hidden">Platz</span>
          </th>
          <th scope="col">Verein</th>
          <th scope="col" title="Spiele">Sp</th>
          <th scope="col" className="opt" title="Siege, Unentschieden, Niederlagen">S-U-N</th>
          <th scope="col" className="opt">Tore</th>
          <th scope="col" title="Tordifferenz">Diff</th>
          <th scope="col" title="Punkte">Pkt</th>
        </tr>
      </thead>
      <tbody>
        {shown.map(({ row, rank }) => {
          const z = zone(rank, rows.length)
          const bayern = row.teamInfoId === BAYERN_ID
          return (
            <tr key={row.teamInfoId} className={`${z ? `zone--${z}` : ''}${bayern ? ' is-fcb' : ''}`}>
              <td className="league__rank">{rank}</td>
              <td>
                <span className="club">
                  <Crest url={row.teamIconUrl} name={row.teamName} size={20} />
                  <span>{row.shortName || row.teamName}</span>
                </span>
              </td>
              <td>{row.matches}</td>
              <td className="opt">
                {row.won}-{row.draw}-{row.lost}
              </td>
              <td className="opt">
                {row.goals}:{row.opponentGoals}
              </td>
              <td>{row.goalDiff > 0 ? `+${row.goalDiff}` : row.goalDiff}</td>
              <td className="league__pts">{row.points}</td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}

export function TableLegend() {
  return (
    <ul className="legend">
      <li>
        <span className="legend__bar zone--cl" aria-hidden="true" />
        Champions League
      </li>
      <li>
        <span className="legend__bar zone--europa" aria-hidden="true" />
        Europa/Conference League
      </li>
      <li>
        <span className="legend__bar zone--rel" aria-hidden="true" />
        Relegation
      </li>
      <li>
        <span className="legend__bar zone--abs" aria-hidden="true" />
        Abstieg
      </li>
    </ul>
  )
}
