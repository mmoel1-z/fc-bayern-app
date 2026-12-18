import { Fragment, useEffect, useState } from 'react'

/** Countdown bis zum Anpfiff, aktualisiert sich jede Sekunde. */
export default function Countdown({ to, onDone }: { to: Date; onDone?: () => void }) {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(t)
  }, [])

  const diff = Math.max(0, to.getTime() - now)

  useEffect(() => {
    if (diff === 0) onDone?.()
  }, [diff, onDone])

  const days = Math.floor(diff / 86_400_000)
  const pad = (n: number) => String(n).padStart(2, '0')
  const parts = [
    ...(days > 0 ? [{ value: String(days), label: days === 1 ? 'Tag' : 'Tage' }] : []),
    { value: pad(Math.floor((diff / 3_600_000) % 24)), label: 'Std' },
    { value: pad(Math.floor((diff / 60_000) % 60)), label: 'Min' },
    { value: pad(Math.floor((diff / 1000) % 60)), label: 'Sek' },
  ]

  return (
    <div className="countdown" role="timer" aria-label="Zeit bis zum Anpfiff">
      {parts.map((p, i) => (
        <Fragment key={p.label}>
          {i > 0 && (
            <span className="countdown__sep" aria-hidden="true">
              :
            </span>
          )}
          <span className="countdown__part">
            {p.value}
            <small>{p.label}</small>
          </span>
        </Fragment>
      ))}
    </div>
  )
}
