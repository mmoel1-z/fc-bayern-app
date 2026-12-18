import type { NewsItem, NewsSource, Paywall } from '../api/news'
import { newsTime } from '../lib/news'

const PAYWALL = {
  free: { label: 'Frei', title: 'Frei lesbar' },
  pay: { label: 'Paywall', title: 'Nur mit Abo lesbar' },
  unknown: { label: 'Unklar', title: 'Die Quelle lässt keine automatische Prüfung zu' },
}

export function PaywallTag({ paywall }: { paywall: Paywall }) {
  const kind = paywall === null ? 'unknown' : paywall ? 'pay' : 'free'
  return (
    <span className={`tag tag--${kind}`} title={PAYWALL[kind].title}>
      {PAYWALL[kind].label}
    </span>
  )
}

type Props = {
  items: NewsItem[]
  sources: NewsSource[]
  now: number
}

export default function NewsList({ items, sources, now }: Props) {
  const names = new Map(sources.map((s) => [s.id, s.name]))
  return (
    <ul className="news">
      {items.map((item) => {
        const date = new Date(item.date)
        return (
          <li key={item.link} className="news__item">
            <a className="news__link" href={item.link} target="_blank" rel="noopener noreferrer">
              <span className="news__title">{item.title}</span>
              <span className="news__meta">
                <span className="news__source">{names.get(item.source) ?? item.source}</span>
                <time dateTime={item.date}>{newsTime(date, now)}</time>
                <PaywallTag paywall={item.paywall} />
              </span>
            </a>
          </li>
        )
      })}
    </ul>
  )
}
