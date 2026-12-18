import { BAYERN_ID, type TableRow } from '../api/openligadb'
import Crest from './Crest'
import { blZone, type ZoneOf } from '../lib/table'

type Props = {
  rows: TableRow[]
  /** Nur die ersten Plätze zeigen; der FC Bayern ersetzt sonst die letzte Zeile. */
  limit?: number
  /** Nur diese Zeilen zeigen (Index); null steht für eine Lücke („…“). */
  indices?: (number | null)[]
  zoneOf?: ZoneOf
}

export default function LeagueTable({ rows, limit, indices, zoneOf = blZone }: Props) {
  let shown: (number | null)[] = rows.map((_, i) => i)
  if (indices) {
    shown = indices
  } else if (limit && limit < rows.length) {
    shown = shown.slice(0, limit)
    const bayern = rows.findIndex((r) => r.teamInfoId === BAYERN_ID)
    if (bayern >= limit) shown = [...shown.slice(0, limit - 1), bayern]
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
        {shown.map((i, n) => {
          if (i === null) {
            return (
              <tr key={`gap-${n}`} className="gap">
                <td colSpan={7}>…</td>
              </tr>
            )
          }
          const row = rows[i]
          const rank = i + 1
          const z = zoneOf(rank, rows.length)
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

const LEGENDS = {
  bl: [
    ['cl', 'Champions League'],
    ['europa', 'Europa/Conference League'],
    ['rel', 'Relegation'],
    ['abs', 'Abstieg'],
  ],
  ucl: [
    ['cl', '1–8: Achtelfinale'],
    ['europa', '9–24: Playoffs'],
    ['abs', 'ab 25: ausgeschieden'],
  ],
}

export function TableLegend({ kind = 'bl' }: { kind?: keyof typeof LEGENDS }) {
  return (
    <ul className="legend">
      {LEGENDS[kind].map(([zone, label]) => (
        <li key={zone}>
          <span className={`legend__bar zone--${zone}`} aria-hidden="true" />
          {label}
        </li>
      ))}
    </ul>
  )
}
