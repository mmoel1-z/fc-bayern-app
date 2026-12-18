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
      <header className="page__head">
        <h1 className="page__title">{title}</h1>
        <p className="page__sub">Kommt in Phase {phase}</p>
      </header>
      <div className="tile">
        <p className="empty">{children}</p>
      </div>
    </section>
  )
}
