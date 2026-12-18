import { Link } from 'react-router-dom'

const TILES = [
  { to: '/spiele', title: 'Spiele', text: 'Spielplan, Ergebnisse und das nächste Spiel mit Countdown.', phase: 2 },
  { to: '/tabelle', title: 'Tabelle', text: 'Die aktuelle Bundesliga-Tabelle.', phase: 2 },
  { to: '/kader', title: 'Kader', text: 'Alle Spieler nach Positionen mit Profilen.', phase: 3 },
  { to: '/news', title: 'News', text: 'Die neuesten Meldungen rund um den FC Bayern.', phase: 4 },
]

export default function Start() {
  return (
    <section className="page">
      <div className="hero">
        <p className="hero__kicker">Servus!</p>
        <h1 className="hero__title">Alles rund um den FC Bayern</h1>
        <p className="hero__text">Spiele, Tabelle, Kader und News an einem Ort.</p>
      </div>

      <div className="tiles">
        {TILES.map((t) => (
          <Link key={t.to} to={t.to} className="card tile">
            <h2>{t.title}</h2>
            <p>{t.text}</p>
            <span className="badge">Phase {t.phase}</span>
          </Link>
        ))}
      </div>
    </section>
  )
}
