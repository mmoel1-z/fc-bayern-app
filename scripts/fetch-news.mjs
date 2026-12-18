// Holt die RSS-Feeds zum FC Bayern und schreibt public/data/news.json.
// Gespeichert werden nur Titel, Link, Datum, Quelle und ob der Artikel hinter einer Paywall liegt
// (keine Artikeltexte, wegen Urheberrecht). Läuft in der GitHub Action und lokal mit `npm run news`.
import { appendFile, mkdir, readFile, writeFile } from 'node:fs/promises'

const OUT = new URL('../public/data/news.json', import.meta.url)
const KADER = new URL('../src/data/kader.json', import.meta.url)
// Vorheriger Stand: lokal die Datei, in der Action die Live-Seite (damit Paywall-Prüfungen nicht wiederholt werden)
const PREVIOUS_URL = process.env.NEWS_PREVIOUS_URL
const UA = 'fan-app-news/1.0'
const MAX_AGE_DAYS = 7
const MAX_ITEMS = 150
const TIMEOUT = 15_000
const MAX_REDIRECTS = 5
// Größenlimits, damit ein kaputter oder böswilliger Server den Lauf nicht lahmlegt
const MAX_FEED_BYTES = 5_000_000
const MAX_PAGE_BYTES = 3_000_000
const MAX_PREVIOUS_BYTES = 2_000_000
const MAX_TITLE = 300

/**
 * paywall: 'seite' = Artikelseite abrufen und Kennzeichnung lesen,
 *          'frei'  = Quelle hat keine Paywall,
 *          'unbekannt' = Artikelseiten blocken automatische Abrufe.
 * filter:  nur Meldungen mit Bayern-Bezug übernehmen (Feed enthält auch Allgemeines).
 * domain:  Feed, Artikel-Links und Weiterleitungen müssen auf dieser Domain (oder einer Subdomain) liegen.
 */
const SOURCES = [
  { id: 'kicker', name: 'kicker', url: 'https://newsfeed.kicker.de/team/fc-bayern-muenchen', domain: 'kicker.de', filter: true, paywall: 'unbekannt' },
  { id: 'az', name: 'Abendzeitung', url: 'https://www.abendzeitung-muenchen.de/storage/rss/rss/fc-bayern-news-abendzeitung.xml', domain: 'abendzeitung-muenchen.de', filter: false, paywall: 'seite' },
  { id: 'tz', name: 'tz', url: 'https://www.tz.de/sport/fc-bayern/rssfeed.rdf', domain: 'tz.de', filter: false, paywall: 'seite' },
  { id: 'spiegel', name: 'Spiegel', url: 'https://www.spiegel.de/thema/bayern_muenchen/index.rss', domain: 'spiegel.de', filter: true, paywall: 'seite' },
  { id: 'miasanrot', name: 'Mia san rot', url: 'https://miasanrot.de/feed/', domain: 'miasanrot.de', filter: false, paywall: 'frei' },
]
const SOURCE_BY_ID = new Map(SOURCES.map((s) => [s.id, s]))

// ---------- Abruf ----------

/** Nur https, kein Port, keine Zugangsdaten in der Adresse und nur die erlaubte Domain samt Subdomains. */
function allowedUrl(u, domain) {
  return (
    u.protocol === 'https:' &&
    !u.port &&
    !u.username &&
    !u.password &&
    (u.hostname === domain || u.hostname.endsWith(`.${domain}`))
  )
}

/** Liest die Antwort höchstens bis maxBytes ein. */
async function readLimited(res, maxBytes) {
  if (Number(res.headers.get('content-length')) > maxBytes) throw new Error('Antwort zu groß')
  if (!res.body) return ''
  const reader = res.body.getReader()
  const chunks = []
  let size = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > maxBytes) {
      await reader.cancel()
      throw new Error('Antwort zu groß')
    }
    chunks.push(value)
  }
  return Buffer.concat(chunks).toString('utf8')
}

/** Lädt eine Seite; Weiterleitungen nur auf dieselbe Domain, mit Zeit- und Größenlimit. */
async function get(url, { domain, maxBytes }) {
  const signal = AbortSignal.timeout(TIMEOUT)
  let current = new URL(url)
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    if (!allowedUrl(current, domain)) throw new Error(`Adresse nicht erlaubt (${current.protocol}//${current.host})`)
    const res = await fetch(current, { headers: { 'User-Agent': UA }, signal, redirect: 'manual' })
    const location = res.headers.get('location')
    if (res.status >= 300 && res.status < 400 && location) {
      await res.body?.cancel()
      current = new URL(location, current)
      continue
    }
    if (!res.ok) {
      await res.body?.cancel()
      throw new Error(`HTTP ${res.status}`)
    }
    return readLimited(res, maxBytes)
  }
  throw new Error('Zu viele Weiterleitungen')
}

// ---------- Bayern-Bezug ----------

/** Ohne Akzente vergleichen (Pavlović = Pavlovic) */
const fold = (s) => s.normalize('NFD').replace(/\p{M}/gu, '')

function wordRegex(words, flags) {
  const escaped = words.map((w) => fold(w).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  return new RegExp(`(^|[^\\p{L}])(${escaped.join('|')})(?![\\p{L}])`, flags)
}

/** Prüft, ob ein Text Bayern-Bezug hat: Vereinsbegriffe beliebig geschrieben, Namen aus dem Kader mit großem Anfangsbuchstaben („Neuer“, nicht „neuer“). */
async function bayernMatcher() {
  const kader = JSON.parse(await readFile(KADER, 'utf8'))
  const names = [...kader.spieler.map((s) => s.name), kader.trainer]
    .map((n) => n.split(' ').pop())
    .filter((n) => n.length >= 3)
  const terms = wordRegex(['bayern', 'fcb', 'säbener', 'allianz arena', 'eberl', 'hoeneß', 'hoeness', 'dreesen'], 'iu')
  const players = wordRegex(names, 'u')
  return { test: (text) => terms.test(fold(text)) || players.test(fold(text)) }
}

// ---------- RSS lesen ----------

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }

/** Zeichen aus einer numerischen Entity; ungültige Werte (z. B. &#99999999;) werden verworfen, statt den Feed abzubrechen. */
function fromCodePoint(n) {
  return Number.isInteger(n) && n > 0 && n <= 0x10ffff && (n < 0xd800 || n > 0xdfff) ? String.fromCodePoint(n) : ''
}

function clean(s = '') {
  return s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
      if (e[0] === '#') return fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : +e.slice(1))
      return ENTITIES[e.toLowerCase()] ?? m
    })
    .replace(/\s+/g, ' ')
    .trim()
}

function tag(xml, name) {
  return xml.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`))?.[1]
}

/**
 * Link ohne Sprungmarke und ohne utm-Parameter, damit derselbe Artikel nur einmal vorkommt.
 * Nur https-Links auf die Domain der Quelle (http wird auf https gehoben); alles andere
 * (javascript:, data:, fremde Seiten) fällt weg.
 */
function normalizeLink(raw, source) {
  try {
    const u = new URL(clean(raw))
    if (u.protocol === 'http:') u.protocol = 'https:'
    if (!allowedUrl(u, source.domain)) return undefined
    u.hash = ''
    for (const key of [...u.searchParams.keys()]) if (key.startsWith('utm_')) u.searchParams.delete(key)
    return u.toString()
  } catch {
    return undefined
  }
}

function parseFeed(xml, source, pattern) {
  const items = []
  for (const block of xml.match(/<item[\s>][\s\S]*?<\/item>/g) ?? []) {
    const title = clean(tag(block, 'title')).slice(0, MAX_TITLE)
    const link = normalizeLink(tag(block, 'link') ?? '', source)
    const date = new Date(clean(tag(block, 'pubDate') ?? tag(block, 'dc:date') ?? ''))
    if (!title || !link || isNaN(date)) continue
    if (source.filter && !pattern.test(`${title} ${clean(tag(block, 'description'))}`)) continue
    items.push({ title, link, date: date.toISOString(), source: source.id })
  }
  return items
}

// ---------- Paywall ----------

/** true = Paywall, false = frei, null = nicht feststellbar */
async function checkPaywall(link, source) {
  let html
  try {
    html = await get(link, { domain: source.domain, maxBytes: MAX_PAGE_BYTES })
  } catch {
    return null
  }
  // Spiegel kennzeichnet in den Strukturdaten jeden Artikel als nicht frei; maßgeblich ist das Paywall-Objekt.
  const spiegel = html.match(/"paywall":\{"attributes":\{[^}]*?"is_active":(true|false)/)
  if (spiegel) return spiegel[1] === 'true'
  // Übliche Kennzeichnung nach schema.org (Abendzeitung, tz)
  const flags = [...html.matchAll(/"isAccessibleForFree"\s*:\s*"?(true|false)"?/gi)].map((m) => m[1].toLowerCase())
  if (flags.includes('false')) return true
  return false
}

async function pool(tasks, size) {
  let next = 0
  const worker = async () => {
    while (next < tasks.length) await tasks[next++]()
  }
  await Promise.all(Array.from({ length: size }, worker))
}

// ---------- Ablauf ----------

/** Übernimmt aus dem vorherigen Stand nur Einträge, die auch ein frischer Abruf liefern dürfte. */
function validPrevious(data) {
  if (!data || typeof data !== 'object' || !Array.isArray(data.items)) return undefined
  const items = data.items.filter((i) => {
    const source = SOURCE_BY_ID.get(i?.source)
    return (
      source &&
      typeof i.title === 'string' &&
      i.title.length > 0 &&
      i.title.length <= MAX_TITLE &&
      typeof i.link === 'string' &&
      normalizeLink(i.link, source) === i.link &&
      typeof i.date === 'string' &&
      !isNaN(Date.parse(i.date)) &&
      (i.paywall === true || i.paywall === false || i.paywall === null)
    )
  })
  return {
    commit: typeof data.commit === 'string' ? data.commit : null,
    sources: Array.isArray(data.sources) ? data.sources : [],
    items: items.map(({ title, link, date, source, paywall }) => ({ title, link, date, source, paywall })),
  }
}

async function loadPrevious() {
  try {
    return validPrevious(JSON.parse(await readFile(OUT, 'utf8')))
  } catch {
    // keine lokale Datei
  }
  if (!PREVIOUS_URL) return undefined
  try {
    const url = new URL(PREVIOUS_URL)
    return validPrevious(JSON.parse(await get(url, { domain: url.hostname, maxBytes: MAX_PREVIOUS_BYTES })))
  } catch (e) {
    console.log(`Vorheriger Stand nicht geladen (${e.message}), starte leer.`)
    return undefined
  }
}

const pattern = await bayernMatcher()
const previous = await loadPrevious()
const known = new Map((previous?.items ?? []).map((i) => [i.link, i]))
const cutoff = Date.now() - MAX_AGE_DAYS * 86_400_000

const results = await Promise.all(
  SOURCES.map(async (source) => {
    try {
      const xml = await get(source.url, { domain: source.domain, maxBytes: MAX_FEED_BYTES })
      const items = parseFeed(xml, source, pattern)
      return { source, ok: true, items }
    } catch (e) {
      console.log(`${source.name}: Feed nicht erreichbar (${e.message}), behalte vorherige Meldungen.`)
      const items = (previous?.items ?? []).filter((i) => i.source === source.id)
      return { source, ok: false, items }
    }
  }),
)

const byLink = new Map()
for (const { items } of results) {
  for (const item of items) {
    if (Date.parse(item.date) < cutoff || byLink.has(item.link)) continue
    byLink.set(item.link, { ...item, paywall: known.get(item.link)?.paywall ?? null })
  }
}
const items = [...byLink.values()].sort((a, b) => b.date.localeCompare(a.date)).slice(0, MAX_ITEMS)

// Paywall nur für Artikel prüfen, die noch keine Angabe haben
const mode = Object.fromEntries(SOURCES.map((s) => [s.id, s.paywall]))
const failures = {}
const tasks = []
for (const item of items) {
  if (mode[item.source] === 'frei') item.paywall = false
  if (item.paywall !== null || mode[item.source] !== 'seite') continue
  tasks.push(async () => {
    // Blockt eine Seite mehrfach, in diesem Lauf nicht weiter versuchen
    if ((failures[item.source] ?? 0) >= 3) return
    item.paywall = await checkPaywall(item.link, SOURCE_BY_ID.get(item.source))
    if (item.paywall === null) failures[item.source] = (failures[item.source] ?? 0) + 1
  })
}
await pool(tasks, 4)

const sources = results.map(({ source, ok }) => ({
  id: source.id,
  name: source.name,
  ok,
  count: items.filter((i) => i.source === source.id).length,
}))
const commit = process.env.GITHUB_SHA ?? previous?.commit ?? null
const data = { updated: new Date().toISOString(), commit, sources, items }

await mkdir(new URL('.', OUT), { recursive: true })
await writeFile(OUT, JSON.stringify(data, null, 1) + '\n')

// Für die Action: neu veröffentlichen, wenn sich Meldungen oder der Code-Stand geändert haben
const changed =
  !previous ||
  previous.commit !== commit ||
  JSON.stringify(previous.items) !== JSON.stringify(items) ||
  JSON.stringify(previous.sources) !== JSON.stringify(sources)
if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, `changed=${changed}\n`)

const count = (v) => items.filter((i) => i.paywall === v).length
console.log(sources.map((s) => `${s.name}: ${s.count}${s.ok ? '' : ' (Feed-Fehler)'}`).join(', '))
console.log(`${items.length} Meldungen, frei ${count(false)}, Paywall ${count(true)}, unklar ${count(null)}, geprüft ${tasks.length}, geändert: ${changed}`)
