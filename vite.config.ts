import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

/**
 * Content Security Policy für die veröffentlichte Seite. GitHub Pages kann keine Header setzen,
 * deshalb als <meta>. Nur beim Build, weil der Dev-Server (HMR) Inline-Skripte und WebSockets braucht.
 * img-src bleibt für https offen, weil die Wappen-URLs der OpenLigaDB auf beliebigen Hosts liegen.
 */
const CSP = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' https: data:",
  "font-src 'self' data:",
  "connect-src 'self' https://api.openligadb.de",
  "manifest-src 'self'",
  "base-uri 'none'",
  "form-action 'none'",
  'upgrade-insecure-requests',
].join('; ')

function contentSecurityPolicy(): Plugin {
  return {
    name: 'content-security-policy',
    apply: 'build',
    transformIndexHtml: () => [
      { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP }, injectTo: 'head-prepend' },
    ],
  }
}

// GitHub Pages liefert die Seite unter /fc-bayern-app/ aus.
// Lokal (npm run dev) bleibt der Pfad "/"; `vite preview` zeigt den Build unter demselben Pfad wie live.
export default defineConfig(({ command, isPreview }) => ({
  base: command === 'build' || isPreview ? '/fc-bayern-app/' : '/',
  plugins: [react(), contentSecurityPolicy()],
}))
