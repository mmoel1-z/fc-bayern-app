# FC Bayern Fan-App – Projektnotizen für Claude

Private, inoffizielle Fan-Web-App von Marcel (nur er nutzt sie). Sprache mit Marcel: Deutsch.

- Live: https://mmoel1-z.github.io/fc-bayern-app/
- Repo: https://github.com/mmoel1-z/fc-bayern-app (öffentlich, Branch `main`, jeder Push deployt automatisch über `.github/workflows/deploy.yml`)

## Stand (18.12.2026, Version 0.5.0)

| Phase | Inhalt | Stand |
|---|---|---|
| 1 | Grundgerüst, Navigation, GitHub-Pages-Deployment | fertig |
| 2 | Spiele, Ergebnisse, Tabelle live aus OpenLigaDB | fertig |
| 2b | Design Variante D, Seite „Saison“ (Spiele + Tabelle als zwei Kacheln) | fertig |
| 3 | Kader + Spielerprofile, Torschützen | fertig |
| 4 | News-Feed per GitHub Action, Paywall-Angabe pro Artikel | fertig |

Offene Punkte:
- Live-Modus (minütliches Nachladen, geschätzte Spielminute in `src/lib/match.ts`) ist noch nie in einem echten Spiel getestet worden.
- Kader in `src/data/kader.json` muss bei Transfers von Hand gepflegt werden (Quellen: DFB-Datencenter, Wikipedia). Die Kadernamen dienen auch dem Bayern-Filter der News.
- GitHub schaltet den Zeitplan der Action nach 60 Tagen ohne Aktivität im Repo ab; dann unter Actions wieder einschalten.

## News (Phase 4)

- `scripts/fetch-news.mjs` (lokal: `npm run news`) holt die Feeds und schreibt `public/data/news.json` (nicht eingecheckt, `.gitignore`). Nur Titel, Link, Datum, Quelle, `paywall` (true/false/null) – keine Artikeltexte, wegen Urheberrecht.
- Quellen: kicker-Bayern-Feed, Abendzeitung (FC Bayern), tz (FC Bayern), Spiegel (Thema Bayern München), Mia san rot. kicker und Spiegel enthalten auch Allgemeines und werden nach Bayern-Bezug gefiltert (Vereinsbegriffe + Kadernamen). Geprüft und verworfen: Merkur (wie tz), fcbinside (zu viele Klickmeldungen), Google News, Sportschau/SZ/Transfermarkt (kein Bayern-Feed), fcbayern.com/Sport1/Zeit/BR24 (kein nutzbarer Feed).
- Paywall: Für jeden neuen Artikel wird einmal die Seite geladen. Spiegel: Objekt `"paywall":{"attributes":{… "is_active"}` (die Strukturdaten sagen bei Spiegel immer „nicht frei“). Abendzeitung/tz: `isAccessibleForFree`. Mia san rot hat keine Paywall. kicker blockt Artikelabrufe (CloudFront-Browserprüfung) → immer „Unklar“; nicht umgehen.
- Ablauf: Kein Commit durch die Action. `deploy.yml` läuft bei Push und per Zeitplan (`7,37 * * * *`), ruft die News ab und veröffentlicht beim Zeitplan nur bei geänderten Meldungen oder neuem Commit (`commit` steht in news.json). Der vorherige Stand inkl. Paywall-Angaben kommt von der Live-Seite (`NEWS_PREVIOUS_URL`).
- Oberfläche: `src/pages/News.tsx` (Filter „Nur frei“ und Quelle), Kachel „Neueste Meldungen“ auf der Startseite, gemeinsame Liste `src/components/NewsList.tsx`.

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
