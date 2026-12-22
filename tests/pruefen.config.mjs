/* Einstellungen für tests/pruefen.mjs. Diese App hat keine Ablauf-Tests: geprüft werden Build, Lint und die Ansichten.
   Antworten der OpenLigaDB werden 6 Stunden in tests/.daten/ gemerkt, damit viele Aufrufe kein HTTP 429 auslösen. */
import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const ablage = join(dirname(fileURLToPath(import.meta.url)), '.daten')
const laufend = new Map()
async function holen(url) {
  mkdirSync(ablage, { recursive: true })
  const datei = join(ablage, createHash('sha1').update(url).digest('hex').slice(0, 16) + '.json')
  if (existsSync(datei) && Date.now() - statSync(datei).mtimeMs < 6 * 3600e3) return readFileSync(datei)
  const res = await fetch(url)
  if (!res.ok) throw new Error('HTTP ' + res.status)
  const inhalt = Buffer.from(await res.arrayBuffer())
  writeFileSync(datei, inhalt)
  return inhalt
}
let gewarnt = false

export default {
  start: '/fc-bayern-app/',
  ohneTests: true,
  modi: ['dunkel'],
  pfad: (p) => p.replace(/^\/fc-bayern-app/, '/dist'),
  async vorbereiten(wurzel) {
    const news = join(wurzel, 'public/data/news.json')
    if (!existsSync(news)) {
      try {
        const r = await fetch('https://mmoel1-z.github.io/fc-bayern-app/data/news.json')
        if (r.ok) { mkdirSync(dirname(news), { recursive: true }); writeFileSync(news, await r.text()) }
      } catch { console.log('Hinweis: News nicht erreichbar, die Ansicht „news“ zeigt nur die Fehlermeldung') }
    }
    const node = (...a) => {
      const r = spawnSync(process.execPath, a, { cwd: wurzel, encoding: 'utf8' })
      if (r.status !== 0) throw new Error(a[0].split('/').pop() + ' meldet Fehler:\n' + (r.stdout + r.stderr).slice(-2500))
    }
    node('node_modules/typescript/bin/tsc', '-b')
    node('node_modules/vite/bin/vite.js', 'build')
    // Entwürfe in design/ liegen nur lokal und gehören nicht zur App
    node('node_modules/oxlint/bin/oxlint', '--deny-warnings', '--ignore-pattern', 'design/**')
    console.log('✓ Build und Lint sauber')
  },
  async netz(p, s) {
    const { url } = p.request
    if (!url.startsWith('https://api.openligadb.de/')) return s('Fetch.continueRequest', { requestId: p.requestId })
    try {
      if (!laufend.has(url)) laufend.set(url, holen(url))
      const body = await laufend.get(url)
      return s('Fetch.fulfillRequest', { requestId: p.requestId, responseCode: 200, responseHeaders: [{ name: 'Access-Control-Allow-Origin', value: '*' }, { name: 'Content-Type', value: 'application/json' }], body: body.toString('base64') })
    } catch (e) {
      if (!gewarnt) { gewarnt = true; console.log('Hinweis: OpenLigaDB nicht erreichbar (' + e.message + '), die Bilder zeigen Fehlermeldungen') }
      return s('Fetch.failRequest', { requestId: p.requestId, errorReason: 'Failed' })
    }
  },
  bereit: `document.querySelector('#root').children.length > 0 && !document.querySelector('.skeleton')`,
  ansichten: [
    { name: 'start' },
    { name: 'saison', adresse: '#/saison' },
    { name: 'saison-bundesliga', adresse: '#/saison?w=bl1' },
    { name: 'kader', adresse: '#/kader' },
    { name: 'news', adresse: '#/news' },
  ],
}
