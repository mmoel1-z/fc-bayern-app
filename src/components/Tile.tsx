import { useId, type ReactNode } from 'react'

type Props = {
  title: ReactNode
  /** Kleiner Text rechts neben der Überschrift */
  sub?: ReactNode
  className?: string
  children: ReactNode
}

/** Kachel mit Überschrift; „Mehr“-Knöpfe (.more) am Ende sitzen unten bündig. */
export default function Tile({ title, sub, className = '', children }: Props) {
  const id = useId()
  return (
    <section className={`tile ${className}`.trim()} aria-labelledby={id}>
      <div className="tile__head">
        <h2 className="tile__title" id={id}>
          {title}
        </h2>
        {sub && <span className="tile__sub">{sub}</span>}
      </div>
      {children}
    </section>
  )
}
