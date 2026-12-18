# FC Bayern Fan-App – Projektnotizen für Claude

Private, inoffizielle Fan-Web-App von Marcel (nur er nutzt sie). Sprache mit Marcel: Deutsch.

- Live: https://mmoel1-z.github.io/fc-bayern-app/
- Repo: https://github.com/mmoel1-z/fc-bayern-app (öffentlich, Branch `main`, jeder Push deployt automatisch über `.github/workflows/deploy.yml`)

## Stand (18.12.2026, Version 0.4.0)

| Phase | Inhalt | Stand |
|---|---|---|
| 1 | Grundgerüst, Navigation, GitHub-Pages-Deployment | fertig |
| 2 | Spiele, Ergebnisse, Tabelle live aus OpenLigaDB | fertig |
| 2b | Design Variante D, Seite „Saison“ (Spiele + Tabelle als zwei Kacheln) | fertig |
| 3 | Kader + Spielerprofile, Torschützen | fertig |
| 4 | News-Feed per GitHub Action | **offen, als Nächstes** |

Offene Punkte:
- Live-Modus (minütliches Nachladen, geschätzte Spielminute in `src/lib/match.ts`) ist noch nie in einem echten Spiel getestet worden.
- Kader in `src/data/kader.json` muss bei Transfers von Hand gepflegt werden (Quellen: DFB-Datencenter, Wikipedia).

## Plan für Phase 4 (News)

- GitHub Action mit Zeitplan (alle 30 Min.) holt RSS-Feeds zum FC Bayern und schreibt `public/data/news.json` (nur Titel, Link, Datum, Quelle – keine Artikeltexte, wegen Urheberrecht).
- Der Browser lädt RSS fremder Seiten wegen CORS nicht direkt, deshalb der Umweg über die Action.
- News-Seite `src/pages/News.tsx` (ersetzt den Platzhalter) und die neuesten Meldungen auf der Startseite.
- Feeds vorher prüfen, ob sie existieren und Bayern-bezogen sind (z. B. kicker, Sportschau, tz/Abendzeitung).
- Bei geplanten Actions: der Deploy-Workflow muss nach dem Commit der Action laufen (z. B. Commit mit Token oder `workflow_run`/gleicher Job).

## Technik

- React 19 + Vite + TypeScript, React Router mit `HashRouter` (wegen GitHub Pages), Vite-`base` = `/fc-bayern-app/` nur beim Build.
- Kein Backend. Appwrite wird bewusst nicht genutzt: Free-Plan erlaubt nur 2 Projekte, beide belegt (Kaffee App, Bücher App).
- Daten: OpenLigaDB (`src/api/openligadb.ts`), FC Bayern = Team-ID 40. Wettbewerbe: `bl1`, `dfb`, `ucl`, `BLSupercup` (nicht `ucl2026`, das ist eine leere Doppel-Liga).
- `src/api/useData.ts`: Laden mit Zwischenspeicher (5 Min.) und optionalem Nachladen; `useNow()` für Zeitabhängiges im Render.
- `src/lib/kader.ts`: ordnet OpenLigaDB-Torschützen („M. Olise“) Kaderspielern zu; welches Team getroffen hat, wird am Spielstand abgelesen, nicht an `scoringTeamId`.

## Design (Variante D, von Marcel gewählt)

- Dunkel: Grafit `#17191d`, Fläche `#212429`, Silber `#c9ced5`, Rot `#e3062c` (nur als Akzent). Tokens in `src/index.css`.
- Schriften: Unbounded (Überschriften, Zahlen) + Manrope (Text), lokal über `@fontsource-variable/*` – keine Google-Fonts-Anfragen.
- Stil: Kacheln (`.tile`) mit Rahmen statt Schatten, Überschriften normal geschrieben (keine Großbuchstaben-Labels), Platzhalterzeilen (`Skeleton`) statt Spinner, Container-Queries für schmale Kacheln.
- Navigation: Start, Saison, Kader, News. Hinweis „inoffizielle Fanseite“ im Footer, kein Vereinswappen als App-Logo.
- Entwürfe A–D liegen in `design/varianten.html`.

## Arbeitsweise auf diesem PC (Windows)

- Node.js und GitHub CLI sind per winget installiert. In Shells fehlt der PATH oft – vorher neu laden:
  `$env:Path = [Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User')`
  (in Bash: `"/c/Program Files/nodejs/node.exe"`, `"/c/Program Files/GitHub CLI/gh.exe"`).
- Prüfen: `npm run build` und `npm run lint` müssen sauber sein; danach im Browser auf PC- und Handy-Breite ansehen.
- Dev-Server: `.claude/launch.json` → `fc-bayern-dev` auf Port 5173.
- Veröffentlichen: Version in `package.json` erhöhen, README-Fahrplan aktualisieren, committen, pushen, `gh run watch` abwarten, Live-Seite prüfen.
- Commits auf Deutsch, mit `Co-Authored-By`-Zeile.
