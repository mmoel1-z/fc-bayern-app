/** Graue Platzhalterzeilen, solange Daten laden. */
export function Skeleton({ rows = 5, label = 'Lade Daten' }: { rows?: number; label?: string }) {
  return (
    <div className="skeleton" role="status" aria-label={label}>
      {Array.from({ length: rows }, (_, i) => (
        <span key={i} className="skeleton__row" />
      ))}
    </div>
  )
}

type ErrorProps = {
  error: Error
  onRetry: () => void
  /** Text, wenn gar keine Verbindung zustande kam */
  offline?: string
}

export function ErrorBox({ error, onRetry, offline = 'Keine Verbindung zur OpenLigaDB.' }: ErrorProps) {
  return (
    <div className="error" role="alert">
      <strong>Daten konnten nicht geladen werden.</strong>
      <span>{error.message === 'Failed to fetch' ? offline : error.message}</span>
      <button type="button" className="button" onClick={onRetry}>
        Erneut laden
      </button>
    </div>
  )
}
