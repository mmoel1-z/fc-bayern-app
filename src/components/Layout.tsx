import { NavLink, Outlet } from 'react-router-dom'
import { Icon, type IconName } from './Icon'

const NAV: { to: string; label: string; icon: IconName }[] = [
  { to: '/', label: 'Start', icon: 'home' },
  { to: '/spiele', label: 'Spiele', icon: 'calendar' },
  { to: '/tabelle', label: 'Tabelle', icon: 'table' },
  { to: '/kader', label: 'Kader', icon: 'shirt' },
  { to: '/news', label: 'News', icon: 'news' },
]

export default function Layout() {
  return (
    <div className="app">
      <header className="topbar">
        <div className="topbar__inner">
          <NavLink to="/" className="brand" aria-label="Zur Startseite">
            <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" width={32} height={32} />
            <span className="brand__text">
              <strong>FC Bayern</strong>
              <small>Fan-App</small>
            </span>
          </NavLink>
          <nav className="nav nav--top" aria-label="Hauptnavigation">
            {NAV.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.to === '/'} className="nav__link">
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>

      <main className="content">
        <Outlet />
      </main>

      <footer className="footer">
        Inoffizielle Fanseite, nicht verbunden mit der FC Bayern München AG.
        Spieldaten: <a href="https://www.openligadb.de" target="_blank" rel="noreferrer">OpenLigaDB</a>
      </footer>

      <nav className="nav nav--bottom" aria-label="Hauptnavigation">
        {NAV.map((item) => (
          <NavLink key={item.to} to={item.to} end={item.to === '/'} className="nav__tab">
            <Icon name={item.icon} />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
