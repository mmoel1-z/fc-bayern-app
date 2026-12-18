import { Component, type ReactNode } from 'react'

type Props = { children: ReactNode }
type State = { error: Error | undefined }

/**
 * Fängt Fehler beim Darstellen ab (z. B. unerwartete Daten von der OpenLigaDB),
 * damit nicht die ganze App leer bleibt. Wird beim Seitenwechsel über `key` zurückgesetzt.
 */
export default class ErrorBoundary extends Component<Props, State> {
  state: State = { error: undefined }

  static getDerivedStateFromError(error: unknown): State {
    return { error: error instanceof Error ? error : new Error(String(error)) }
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="error" role="alert">
        <strong>Diese Seite konnte nicht angezeigt werden.</strong>
        <span>Vermutlich kamen unerwartete Daten an. Neu laden hilft oft.</span>
        <button type="button" className="button" onClick={() => window.location.reload()}>
          Neu laden
        </button>
      </div>
    )
  }
}
