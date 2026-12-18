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

export function ErrorBox({ error, onRetry }: { error: Error; onRetry: () => void }) {
  return (
    <div className="error" role="alert">
      <strong>Daten konnten nicht geladen werden.</strong>
      <span>{error.message === 'Failed to fetch' ? 'Keine Verbindung zur OpenLigaDB.' : error.message}</span>
      <button type="button" className="button" onClick={onRetry}>
        Erneut laden
      </button>
    </div>
  )
}
