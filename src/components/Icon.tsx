export type IconName = 'start' | 'saison' | 'kader' | 'news'

const PATHS: Record<IconName, string> = {
  start: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z',
  saison: 'M4 6h16M4 12h16M4 18h10M18 16a2 2 0 1 1 0 4 2 2 0 0 1 0-4z',
  kader: 'M8 3 3 6l2 4 2-1v12h10V9l2 1 2-4-5-3a4 4 0 0 1-8 0z',
  news: 'M5 4h11a1 1 0 0 1 1 1v14a2 2 0 0 0 2 2H6a2 2 0 0 1-2-2V5a1 1 0 0 1 1-1zM17 9h3v10a2 2 0 0 1-2 2M8 8h5M8 12h5M8 16h3',
}

export function Icon({ name }: { name: IconName }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="22"
      height="22"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={PATHS[name]} />
    </svg>
  )
}
