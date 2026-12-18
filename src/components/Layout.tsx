import { useEffect } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import ErrorBoundary from './ErrorBoundary'
import { Icon, type IconName } from './Icon'

const NAV: { to: string; label: string; icon: IconName }[] = [
  { to: '/', label: 'Start', icon: 'start' },
  { to: '/saison', label: 'Saison', icon: 'saison' },
  { to: '/kader', label: 'Kader', icon: 'kader' },
  { to: '/news', label: 'News', icon: 'news' },
]

export default function Layout() {
  const { pathname } = useLocation()
  // Beim Seitenwechsel nach oben springen
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  return (
    <div className="app">
      <header className="topbar">
        <div className="topbar__inner">
          <NavLink to="/" className="brand" aria-label="Zur Startseite">
            <span className="brand__mark" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="currentColor">
                <polygon points="12,4 20,10 17,20 7,20 4,10" />
              </svg>
            </span>
            FC Bayern Fan-App
          </NavLink>
          <nav className="topnav" aria-label="Hauptnavigation">
            {NAV.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.to === '/'} className="topnav__link">
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>

      <main className="content">
        <ErrorBoundary key={pathname}>
          <Outlet />
        </ErrorBoundary>
      </main>

      <footer className="footer">
        Inoffizielle Fanseite, nicht verbunden mit der FC Bayern München AG. Spieldaten von{' '}
        <a href="https://www.openligadb.de" target="_blank" rel="noreferrer">
          OpenLigaDB
        </a>
        .
      </footer>

      <nav className="tabbar" aria-label="Hauptnavigation">
        {NAV.map((item) => (
          <NavLink key={item.to} to={item.to} end={item.to === '/'} className="tabbar__link">
            <Icon name={item.icon} />
            <span>{item.label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
