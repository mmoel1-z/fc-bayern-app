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

/** Wird von der GitHub Action alle 30 Minuten erzeugt (scripts/fetch-news.mjs). */
export async function fetchNews(): Promise<News> {
  const res = await fetch(`${import.meta.env.BASE_URL}data/news.json`, { cache: 'no-cache' })
  if (res.status === 404) throw new Error('Es wurden noch keine News abgerufen.')
  if (!res.ok) throw new Error(`News konnten nicht geladen werden (HTTP ${res.status}).`)
  return res.json() as Promise<News>
}

/** News, alle 15 Minuten im Hintergrund nachgeladen. */
export function useNews() {
  return useData('news', fetchNews, 15 * 60_000)
}
