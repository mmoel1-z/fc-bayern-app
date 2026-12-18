export function Loading({ text = 'Lade Daten …' }: { text?: string }) {
  return (
    <div className="status" role="status">
      <span className="spinner" aria-hidden="true" />
      {text}
    </div>
  )
}

export function ErrorBox({ error, onRetry }: { error: Error; onRetry: () => void }) {
  return (
    <div className="status status--error" role="alert">
      <strong>Daten konnten nicht geladen werden.</strong>
      <span>{error.message === 'Failed to fetch' ? 'Keine Verbindung zur OpenLigaDB.' : error.message}</span>
      <button type="button" className="button" onClick={onRetry}>
        Erneut versuchen
      </button>
    </div>
  )
}
