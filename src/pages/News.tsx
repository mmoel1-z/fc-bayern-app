import { useMemo, useState } from 'react'
import { useNews } from '../api/news'
import { useNow } from '../api/useData'
import NewsList from '../components/NewsList'
import { ErrorBox, Skeleton } from '../components/Status'
import { newsTime } from '../lib/news'

const PAGE = 30

export default function News() {
  const { data, error, loading, reload } = useNews()
  const now = useNow()
  const [source, setSource] = useState('alle')
  const [onlyFree, setOnlyFree] = useState(false)
  const [limit, setLimit] = useState(PAGE)

  const list = useMemo(
    () =>
      (data?.items ?? []).filter(
        (i) => (source === 'alle' || i.source === source) && (!onlyFree || i.paywall === false),
      ),
    [data, source, onlyFree],
  )
  const shown = list.slice(0, limit)
  const sources = data?.sources.filter((s) => s.count > 0) ?? []
  const down = data?.sources.filter((s) => !s.ok) ?? []
  const hasUnknown = shown.some((i) => i.paywall === null)

  const pickSource = (id: string) => {
    setSource(id)
    setLimit(PAGE)
  }

  return (
    <section className="page">
      <header className="page__head">
        <h1 className="page__title">News</h1>
        <p className="page__sub">
          {data ? `Aus ${data.sources.length} Quellen, aktualisiert ${newsTime(new Date(data.updated), now)}` : 'Meldungen zum FC Bayern'}
        </p>
      </header>

      <section className="tile" aria-label="Meldungen">
        {loading && !data && <Skeleton rows={8} label="Lade News" />}
        {error && !data && <ErrorBox error={error} onRetry={reload} offline="Keine Verbindung." />}

        {data && (
          <>
            <div className="chips" aria-label="Filter">
              <button
                type="button"
                className="chip"
                aria-pressed={onlyFree}
                onClick={() => {
                  setOnlyFree((v) => !v)
                  setLimit(PAGE)
                }}
              >
                Nur frei
              </button>
              <span className="chips__sep" aria-hidden="true" />
              <button type="button" className="chip" aria-pressed={source === 'alle'} onClick={() => pickSource('alle')}>
                Alle
              </button>
              {sources.map((s) => (
                <button key={s.id} type="button" className="chip" aria-pressed={source === s.id} onClick={() => pickSource(s.id)}>
                  {s.name}
                </button>
              ))}
            </div>

            {shown.length > 0 ? (
              <NewsList items={shown} sources={data.sources} now={now} />
            ) : (
              <p className="empty">Keine Meldungen für diese Auswahl.</p>
            )}

            {list.length > limit && (
              <button type="button" className="more" onClick={() => setLimit((l) => l + PAGE)}>
                Weitere Meldungen
              </button>
            )}

            {hasUnknown && <p className="hint">„Unklar“: kicker lässt keine automatische Prüfung der Artikel zu.</p>}
            {down.length > 0 && (
              <p className="hint">Zurzeit nicht erreichbar: {down.map((s) => s.name).join(', ')}. Es werden die zuletzt geladenen Meldungen gezeigt.</p>
            )}
          </>
        )}
      </section>
    </section>
  )
}
