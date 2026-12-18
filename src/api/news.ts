import { useData } from './useData'

/** true = hinter einer Paywall, false = frei lesbar, null = nicht feststellbar */
export type Paywall = boolean | null

export type NewsItem = {
  title: string
  link: string
  date: string
  source: string
  paywall: Paywall
}

export type NewsSource = {
  id: string
  name: string
  ok: boolean
  count: number
}

export type News = {
  updated: string
  sources: NewsSource[]
  items: NewsItem[]
}

const isString = (v: unknown): v is string => typeof v === 'string'

/** Nur https-Links, damit aus fremden Feeds weder javascript:- noch data:-Links in die Seite gelangen. */
function isHttpsUrl(v: unknown): v is string {
  if (!isString(v)) return false
  try {
    return new URL(v).protocol === 'https:'
  } catch {
    return false
  }
}

function isNewsItem(v: unknown): v is NewsItem {
  if (!v || typeof v !== 'object') return false
  const i = v as Record<string, unknown>
  return (
    isString(i.title) &&
    isHttpsUrl(i.link) &&
    isString(i.date) &&
    !isNaN(Date.parse(i.date)) &&
    isString(i.source) &&
    (i.paywall === true || i.paywall === false || i.paywall === null)
  )
}

function isNewsSource(v: unknown): v is NewsSource {
  if (!v || typeof v !== 'object') return false
  const s = v as Record<string, unknown>
  return isString(s.id) && isString(s.name) && typeof s.ok === 'boolean' && typeof s.count === 'number'
}

/** Übernimmt nur Einträge in der erwarteten Form; alles andere wird verworfen statt die Seite abstürzen zu lassen. */
export function parseNews(raw: unknown): News {
  const d = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  return {
    updated: isString(d.updated) ? d.updated : '',
    sources: Array.isArray(d.sources) ? d.sources.filter(isNewsSource) : [],
    items: Array.isArray(d.items) ? d.items.filter(isNewsItem) : [],
  }
}

/** Wird von der GitHub Action alle 30 Minuten erzeugt (scripts/fetch-news.mjs). */
export async function fetchNews(): Promise<News> {
  const res = await fetch(`${import.meta.env.BASE_URL}data/news.json`, { cache: 'no-cache' })
  if (res.status === 404) throw new Error('Es wurden noch keine News abgerufen.')
  if (!res.ok) throw new Error(`News konnten nicht geladen werden (HTTP ${res.status}).`)
  return parseNews(await res.json())
}

/** News, alle 15 Minuten im Hintergrund nachgeladen. */
export function useNews() {
  return useData('news', fetchNews, 15 * 60_000)
}
