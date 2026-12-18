import { useState } from 'react'

type Props = {
  url: string | null | undefined
  name: string
  size?: number
}

/** Vereinswappen aus der OpenLigaDB, mit Kürzel als Ersatz, falls das Bild fehlt. */
export default function Crest({ url, name, size = 28 }: Props) {
  const [failed, setFailed] = useState(false)
  const initials = name
    .replace(/^(FC|SV|VfB|VfL|TSG|SC|1\.|FSV|RB|Borussia|Bayer 04|Eintracht|Hamburger)\s+/i, '')
    .slice(0, 3)
    .toUpperCase()

  if (!url || failed) {
    return (
      <span className="crest crest--fallback" style={{ width: size, height: size, fontSize: size * 0.34 }} aria-hidden="true">
        {initials}
      </span>
    )
  }
  return (
    <img
      className="crest"
      src={url}
      alt=""
      width={size}
      height={size}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
    />
  )
}
