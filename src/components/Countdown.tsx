import { useEffect, useState } from 'react'

/** Countdown bis zu einem Zeitpunkt, aktualisiert sich jede Sekunde. */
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
  const hours = Math.floor((diff / 3_600_000) % 24)
  const minutes = Math.floor((diff / 60_000) % 60)
  const seconds = Math.floor((diff / 1000) % 60)

  const parts = [
    { value: days, label: days === 1 ? 'Tag' : 'Tage' },
    { value: hours, label: 'Std' },
    { value: minutes, label: 'Min' },
    { value: seconds, label: 'Sek' },
  ]

  return (
    <div className="countdown" role="timer" aria-label="Zeit bis zum Anpfiff">
      {parts.map((p) => (
        <div key={p.label} className="countdown__part">
          <span className="countdown__value">{String(p.value).padStart(2, '0')}</span>
          <span className="countdown__label">{p.label}</span>
        </div>
      ))}
    </div>
  )
}
