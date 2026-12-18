export type ZoneOf = (rank: number, total: number) => string | undefined

/** Markierung der Bundesliga-Plätze (übliche Verteilung, kann je Saison abweichen). */
export const blZone: ZoneOf = (rank, total) => {
  if (rank <= 4) return 'cl'
  if (rank <= 6) return 'europa'
  if (rank === total - 2) return 'rel'
  if (rank > total - 2) return 'abs'
  return undefined
}

/** Champions League, Ligaphase: 1–8 Achtelfinale, 9–24 Playoffs, ab 25 ausgeschieden. */
export const uclZone: ZoneOf = (rank) => (rank <= 8 ? 'cl' : rank <= 24 ? 'europa' : 'abs')
