import type { ReactNode } from 'react'

type Props = {
  title: string
  phase: number
  children: ReactNode
}

/** Platzhalter für Bereiche, die in einer späteren Phase gebaut werden. */
export default function Placeholder({ title, phase, children }: Props) {
  return (
    <section className="page">
      <h1 className="page__title">{title}</h1>
      <div className="card card--empty">
        <span className="badge">Kommt in Phase {phase}</span>
        <p>{children}</p>
      </div>
    </section>
  )
}
