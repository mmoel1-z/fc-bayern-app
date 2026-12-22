/* Prüft die App ohne Handarbeit: Tests im unsichtbaren Browser, auf Wunsch Bilder von Handy und PC.
   Aufruf im Projektordner:
     node tests/pruefen.mjs                    alle Tests
     node tests/pruefen.mjs --nur Vorrat       nur Tests, deren Name „Vorrat“ enthält
     node tests/pruefen.mjs --bilder           Tests und Bilder aller Ansichten
     node tests/pruefen.mjs --bilder start     Bilder nur von Ansichten, deren Name „start“ enthält (ohne Tests)
   Ergebnis: Text in der Konsole, Bilder in pruefung/ (nicht im Repository).
   Braucht nur Node ab Version 22 und Edge oder Chrome. Keine Zusatzpakete, keine echten Daten. */
import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { dirname, extname, join, resolve, sep } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const hier = dirname(fileURLToPath(import.meta.url))
const wurzel = resolve(hier, '..')
const cfg = (await import(pathToFileURL(join(hier, 'pruefen.config.mjs')).href)).default
const args = process.argv.slice(2)
const wert = (name) => { const i = args.indexOf(name); return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : '' }
const nur = wert('--nur'), bilder = args.includes('--bilder'), nurBild = wert('--bilder')
const schlaf = (ms) => new Promise((r) => setTimeout(r, ms))
if (typeof WebSocket === 'undefined') { console.error('Node ist zu alt, bitte Version 22 oder neuer installieren.'); process.exit(2) }

/* ---------- Kleiner Webserver, nur auf diesem Rechner ---------- */
const typen = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.wasm': 'application/wasm' }
const server = createServer((req, res) => {
  const pfad = decodeURIComponent(new URL(req.url, 'http://x').pathname)
  let datei = resolve(wurzel, '.' + (cfg.pfad ? cfg.pfad(pfad) : pfad))
  if (datei !== wurzel && !datei.startsWith(wurzel + sep)) { res.writeHead(403).end(); return }
  if (existsSync(datei) && statSync(datei).isDirectory()) datei = join(datei, 'index.html')
  if (!existsSync(datei)) { res.writeHead(404).end('404'); return }
  let inhalt = readFileSync(datei)
  if (cfg.html && extname(datei) === '.html' && !pfad.startsWith('/tests/') && req.url.includes('vorschau')) inhalt = cfg.html(inhalt.toString('utf8'))
  const typ = typen[extname(datei)] || 'application/octet-stream'
  res.writeHead(200, { 'Content-Type': /text|json/.test(typ) ? typ + '; charset=utf-8' : typ, 'Cache-Control': 'no-store' }).end(inhalt)
})
await new Promise((r) => server.listen(0, '127.0.0.1', r))
const basis = 'http://127.0.0.1:' + server.address().port

/* ---------- Browser starten und fernsteuern ---------- */
function browserPfad() {
  const w = [process.env['ProgramFiles(x86)'], process.env.ProgramFiles, process.env.LOCALAPPDATA].filter(Boolean)
  const alle = [process.env.PRUEF_BROWSER,
    ...w.map((p) => join(p, 'Microsoft/Edge/Application/msedge.exe')), ...w.map((p) => join(p, 'Google/Chrome/Application/chrome.exe')),
    '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome']
  const da = alle.find((p) => p && existsSync(p))
  if (da) return da
  const pw = process.env.PLAYWRIGHT_BROWSERS_PATH || '/opt/pw-browsers'
  if (existsSync(pw)) for (const d of readdirSync(pw)) { const p = join(pw, d, 'chrome-linux/chrome'); if (d.startsWith('chromium-') && existsSync(p)) return p }
  throw new Error('Weder Edge noch Chrome gefunden. Pfad in der Umgebungsvariable PRUEF_BROWSER angeben.')
}
const profil = mkdtempSync(join(tmpdir(), 'pruefen-'))
let browser, ws, code = 0
async function ende(c) {
  try { ws?.send(JSON.stringify({ id: 0, method: 'Browser.close' })) } catch { /* schon zu */ }
  await schlaf(300)
  try { browser?.kill() } catch { /* schon zu */ }
  server.close()
  for (let i = 0; i < 5; i++) { try { rmSync(profil, { recursive: true, force: true }); break } catch { await schlaf(300) } }
  process.exit(c)
}
const notbremse = setTimeout(() => { console.error('Abbruch: Prüfung dauert länger als 3 Minuten.'); ende(2) }, 180000)

let nr = 0
const offen = new Map(), hoerer = new Set()
function cdp(method, params = {}, sessionId) {
  return new Promise((ok, nein) => { const id = ++nr; offen.set(id, { ok, nein, method }); ws.send(JSON.stringify({ id, method, params, sessionId })) })
}
async function seite() {
  const { targetId } = await cdp('Target.createTarget', { url: 'about:blank' })
  const { sessionId } = await cdp('Target.attachToTarget', { targetId, flatten: true })
  const s = (m, p) => cdp(m, p, sessionId)
  const fehler = []
  const h = (m) => {
    if (m.sessionId !== sessionId) return
    if (m.method === 'Runtime.exceptionThrown') fehler.push((m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text).split('\n')[0])
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') fehler.push(m.params.args.map((a) => a.value ?? a.description ?? '').join(' '))
    if (m.method === 'Fetch.requestPaused') cfg.netz(m.params, s, basis).catch(() => {})
  }
  hoerer.add(h)
  await s('Page.enable'); await s('Runtime.enable')
  if (cfg.netz) await s('Fetch.enable', { patterns: [{ urlPattern: 'https://*' }] })
  const js = async (ausdruck) => {
    const r = await s('Runtime.evaluate', { expression: ausdruck, awaitPromise: true, returnByValue: true })
    if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception?.description || r.exceptionDetails.text).split('\n')[0])
    return r.result.value
  }
  const warte = async (ausdruck, was, ms = 15000) => {
    for (const bis = Date.now() + ms; Date.now() < bis; await schlaf(60)) if (await js(ausdruck).catch(() => false)) return
    throw new Error('Zeit abgelaufen: ' + was)
  }
  return { s, js, warte, fehler, zu: async () => { hoerer.delete(h); await cdp('Target.closeTarget', { targetId }) } }
}

/* Was ragt seitlich aus dem Bild? */
const UEBERLAUF = `(() => { const b = document.documentElement.clientWidth, aus = [];
  for (const e of document.querySelectorAll('body *')) { const r = e.getBoundingClientRect(); if (!r.width || !r.height) continue;
    if (r.right > b + 1 || r.left < -1) { let p = e.parentElement, geklemmt = false; while (p && p !== document.body) { if (/auto|scroll|hidden|clip/.test(getComputedStyle(p).overflowX)) { geklemmt = true; break } p = p.parentElement }
      if (!geklemmt) aus.push(e.tagName.toLowerCase() + (e.id ? '#' + e.id : e.classList[0] ? '.' + e.classList[0] : '') + ' (' + Math.round(Math.max(r.right - b, -r.left)) + ' px)') } }
  return aus.slice(0, 5) })()`

async function tests() {
  const p = await seite()
  await p.s('Page.navigate', { url: basis + '/tests/index.html' + (nur ? '?nur=' + encodeURIComponent(nur) : '') })
  await p.warte('!!window.RESULT', 'Testseite', 120000)
  const r = await p.js('window.RESULT')
  await p.zu()
  if (!r.total) { console.log('Kein Test passt zu „' + nur + '“.'); code = 1; return }
  console.log(r.failed.length ? '✗ ' + r.failed.length + ' von ' + r.total + ' Tests fehlgeschlagen' : '✓ ' + r.total + ' Tests bestanden')
  r.failed.forEach((f) => console.log('  ' + f))
  if (r.failed.length) code = 1
}

const GERAETE = [{ name: 'handy', breite: 390, hoehe: 844, mobil: true }, { name: 'pc', breite: 1280, hoehe: 800, mobil: false }]
async function aufnahmen() {
  const ziel = join(wurzel, 'pruefung')
  rmSync(ziel, { recursive: true, force: true }); mkdirSync(ziel, { recursive: true })
  const liste = cfg.ansichten.filter((a) => a.name.includes(nurBild)), fertig = []
  if (!liste.length) { console.log('Keine Ansicht passt zu „' + nurBild + '“. Es gibt: ' + cfg.ansichten.map((a) => a.name).join(', ')); code = 1; return }
  for (const g of GERAETE) for (const modus of cfg.modi || ['hell', 'dunkel']) for (const a of liste) {
    const name = [a.name, g.name, modus].join('-'), p = await seite()
    try {
      const groesse = (h) => p.s('Emulation.setDeviceMetricsOverride', { width: g.breite, height: h, deviceScaleFactor: g.mobil ? 2 : 1, mobile: g.mobil })
      await groesse(g.hoehe)
      await p.s('Emulation.setTouchEmulationEnabled', { enabled: g.mobil })
      await p.s('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: modus === 'dunkel' ? 'dark' : 'light' }, { name: 'prefers-reduced-motion', value: 'reduce' }] })
      await p.s('Emulation.setLocaleOverride', { locale: 'de-DE' })
      if (cfg.vorher) await p.s('Page.addScriptToEvaluateOnNewDocument', { source: cfg.vorher })
      await p.s('Page.navigate', { url: basis + cfg.start + (a.adresse || '') })
      await p.warte(cfg.bereit, 'Ansicht ' + name)
      if (a.klick) { await p.js(a.klick); await schlaf(250) }
      if (a.bereit) await p.warte(a.bereit, 'Ansicht ' + name)
      await p.js('document.fonts.ready.then(() => 1)'); await schlaf(250)
      const breit = await p.js(UEBERLAUF)
      const { cssContentSize } = await p.s('Page.getLayoutMetrics')
      await groesse(Math.min(4000, Math.max(g.hoehe, Math.ceil(cssContentSize.height)))); await schlaf(150)
      const { data } = await p.s('Page.captureScreenshot', { format: 'png' })
      writeFileSync(join(ziel, name + '.png'), Buffer.from(data, 'base64'))
      fertig.push({ name, data, mobil: g.mobil })
      if (breit.length) { console.log('✗ ' + name + ': ragt seitlich heraus: ' + breit.join(', ')); code = 1 }
      if (p.fehler.length) { console.log('✗ ' + name + ': Fehler in der Konsole: ' + [...new Set(p.fehler)].slice(0, 3).join(' | ')); code = 1 }
    } catch (e) { console.log('✗ ' + name + ': ' + e.message); code = 1 }
    await p.zu()
  }
  /* Je Gerät eine Übersicht: ein Bild ansehen statt vieler */
  for (const g of GERAETE) {
    const teile = fertig.filter((f) => f.mobil === g.mobil); if (!teile.length) continue
    const p = await seite(), b = g.mobil ? 300 : 620, spalten = Math.min(teile.length, g.mobil ? 6 : 3)
    await p.s('Emulation.setDeviceMetricsOverride', { width: spalten * (b + 16) + 16, height: 800, deviceScaleFactor: 1, mobile: false })
    const { frameTree } = await p.s('Page.getFrameTree')
    await p.s('Page.setDocumentContent', { frameId: frameTree.frame.id, html: '<style>body{margin:16px;background:#777;display:flex;flex-wrap:wrap;gap:16px;align-items:flex-start;font:14px sans-serif;color:#fff}figure{margin:0;width:' + b + 'px}img{width:100%;display:block}</style>' + teile.map((t) => '<figure>' + t.name + '<img src="data:image/png;base64,' + t.data + '"></figure>').join('') })
    await p.warte('[...document.images].every((i) => i.complete)', 'Übersicht')
    const { cssContentSize } = await p.s('Page.getLayoutMetrics')
    const { data } = await p.s('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: cssContentSize.width, height: cssContentSize.height, scale: 1 } })
    writeFileSync(join(ziel, 'uebersicht-' + g.name + '.png'), Buffer.from(data, 'base64')); await p.zu()
  }
  console.log(fertig.length + ' Bilder in pruefung/ – zuerst uebersicht-handy.png und uebersicht-pc.png ansehen')
}

try {
  if (cfg.vorbereiten) await cfg.vorbereiten(wurzel)
  browser = spawn(browserPfad(), ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + profil, '--lang=de-DE', '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--hide-scrollbars', ...(process.getuid?.() === 0 ? ['--no-sandbox'] : []), 'about:blank'], { stdio: 'ignore', env: { ...process.env, LANGUAGE: 'de' } })
  const portDatei = join(profil, 'DevToolsActivePort')
  for (let i = 0; i < 200 && !(existsSync(portDatei) && readFileSync(portDatei, 'utf8').includes('\n')); i++) await schlaf(100)
  const [port, weg] = readFileSync(portDatei, 'utf8').trim().split('\n')
  ws = new WebSocket('ws://127.0.0.1:' + port + weg)
  await new Promise((ok, nein) => { ws.onopen = ok; ws.onerror = () => nein(new Error('Browser antwortet nicht')) })
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data)
    if (m.id && offen.has(m.id)) { const o = offen.get(m.id); offen.delete(m.id); if (m.error) o.nein(new Error(o.method + ': ' + m.error.message)); else o.ok(m.result) } else hoerer.forEach((h) => h(m))
  }
  if (!nurBild && !cfg.ohneTests) await tests()
  if (bilder) await aufnahmen()
} catch (e) { console.error('Prüfung abgebrochen: ' + e.message); code = 2 }
clearTimeout(notbremse)
await ende(code)
