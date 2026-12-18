import { fetchBayernMatches, fetchTable, fetchUclTable, currentSeason, type Match } from './openligadb'
import { useData } from './useData'
import { isLive } from '../lib/match'

const liveRefresh = (matches: Match[] | undefined) =>
  matches?.some((m) => isLive(m)) ? 60_000 : undefined

/** Bayern-Spiele der Saison. Lädt jede Minute nach, solange ein Spiel läuft. */
export function useBayernMatches() {
  const season = currentSeason()
  return useData(`matches-${season}`, () => fetchBayernMatches(season), liveRefresh)
}

/** Bundesliga-Tabelle. Lädt während eines Bayern-Spiels ebenfalls jede Minute nach. */
export function useTable(liveMatches?: Match[]) {
  const season = currentSeason()
  return useData(`table-${season}`, () => fetchTable(season), () => liveRefresh(liveMatches))
}

/** Tabelle der Champions-League-Ligaphase. */
export function useUclTable() {
  const season = currentSeason()
  return useData(`table-ucl-${season}`, () => fetchUclTable(season))
}
