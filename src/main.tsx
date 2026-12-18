import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
// Schriften liegen in der App selbst (keine Anfrage an Google Fonts)
import '@fontsource-variable/unbounded'
import '@fontsource-variable/manrope'
import './index.css'
import App from './App.tsx'

// HashRouter, damit ein Neuladen auf GitHub Pages keine 404-Seite zeigt.
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HashRouter>
      <App />
    </HashRouter>
  </StrictMode>,
)
