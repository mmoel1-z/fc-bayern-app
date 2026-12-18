# FC Bayern Fan-App – Projektnotizen für Claude

Private, inoffizielle Fan-Web-App von Marcel (nur er nutzt sie). Sprache mit Marcel: Deutsch – immer, auch in kurzen Zwischenmeldungen, Rückfragen und Zusammenfassungen nach langen Prüfschritten (Marcel musste mehrfach daran erinnern).

- Live: https://mmoel1-z.github.io/fc-bayern-app/
- Repo: https://github.com/mmoel1-z/fc-bayern-app (öffentlich, Branch `main`, jeder Push deployt automatisch über `.github/workflows/deploy.yml`)

## Stand (18.12.2026, Version 0.6.8)

| Phase | Inhalt | Stand |
|---|---|---|
| 1 | Grundgerüst, Navigation, GitHub-Pages-Deployment | fertig |
| 2 | Spiele, Ergebnisse, Tabelle live aus OpenLigaDB | fertig |
| 2b | Design Variante D, Seite „Saison“ (Spiele + Tabelle als zwei Kacheln) | fertig |
| 3 | Kader + Spielerprofile, Torschützen | fertig |
| 4 | News-Feed per GitHub Action, Paywall-Angabe pro Artikel | fertig |
| 5 | Neue Seitenstruktur Variante C (Start, Saison, Kader) | fertig |
| 5c | App-Symbol + Home-Bildschirm (v0.6.2) | fertig, auf dem iPhone bestätigt |
| 5d | Live-Ansicht: Tabelle lädt mit (v0.6.3), Torschützen (v0.6.4) | fertig |
| 5e | Feinschliff „Paket A“ aus der Frontend-Bewertung (v0.6.5) | fertig |
| 5f | Statusleiste wie bei der Bücher App (v0.6.6) | fertig, auf dem iPhone bestätigt |
| 5g | Feinschliff „Paket B“: Kader zweispaltig, Kennzahlen-Leiste, Pfeil; Spieldetails D1 und Streamer (v0.6.7) | fertig |
| 5h | Feinschliff „Paket C“: Torschützen beim letzten Spiel, weniger Kästen in Kästen (v0.6.8) | fertig |

Offene Punkte:
- Live-Modus (minütliches Nachladen, geschätzte Spielminute in `src/lib/match.ts`): Spielstand und Spielminute hat Marcel beim Bremen-Spiel am 18.12.2026 auf dem iPhone bestätigt. Seit 0.6.3 lädt auch die Tabelle auf der Startseite jede Minute mit (am laufenden Spiel geprüft).
- Kader in `src/data/kader.json` muss bei Transfers von Hand gepflegt werden (Quellen: DFB-Datencenter, Wikipedia). Die Kadernamen dienen auch dem Bayern-Filter der News.
- Free-TV-Spiele und Champions-League-Spiele bei Prime Video in `src/data/uebertragung.json` von Hand nachtragen (siehe „Streamer“).
- GitHub schaltet den Zeitplan der Action nach 60 Tagen ohne Aktivität im Repo ab; dann unter Actions wieder einschalten.

## News (Phase 4)

- `scripts/fetch-news.mjs` (lokal: `npm run news`) holt die Feeds und schreibt `public/data/news.json` (nicht eingecheckt, `.gitignore`). Nur Titel, Link, Datum, Quelle, `paywall` (true/false/null) – keine Artikeltexte, wegen Urheberrecht.
- Quellen: kicker-Bayern-Feed, Abendzeitung (FC Bayern), tz (FC Bayern), Spiegel (Thema Bayern München), Mia san rot. kicker und Spiegel enthalten auch Allgemeines und werden nach Bayern-Bezug gefiltert (Vereinsbegriffe + Kadernamen). Geprüft und verworfen: Merkur (wie tz), fcbinside (zu viele Klickmeldungen), Google News, Sportschau/SZ/Transfermarkt (kein Bayern-Feed), fcbayern.com/Sport1/Zeit/BR24 (kein nutzbarer Feed).
- Paywall: Für jeden neuen Artikel wird einmal die Seite geladen. Spiegel: Objekt `"paywall":{"attributes":{… "is_active"}` (die Strukturdaten sagen bei Spiegel immer „nicht frei“). Abendzeitung/tz: `isAccessibleForFree`. Mia san rot hat keine Paywall. kicker blockt Artikelabrufe (CloudFront-Browserprüfung) → immer „Unklar“; nicht umgehen.
- Ablauf: Kein Commit durch die Action. `deploy.yml` läuft bei Push und per Zeitplan (`7,37 * * * *`), ruft die News ab und veröffentlicht beim Zeitplan nur bei geänderten Meldungen oder neuem Commit (`commit` steht in news.json). Der vorherige Stand inkl. Paywall-Angaben kommt von der Live-Seite (`NEWS_PREVIOUS_URL`).
- Oberfläche: `src/pages/News.tsx` (Filter „Nur frei“ und Quelle), Kachel „Neueste Meldungen“ auf der Startseite, gemeinsame Liste `src/components/NewsList.tsx`.

## Sicherheit (Check vom 18.12.2026, Version 0.6.1)

- `fetch-news.mjs`: Links nur `https:` auf der Domain der Quelle (`domain` in `SOURCES`, http wird gehoben), Weiterleitungen nur innerhalb dieser Domain (max. 5), Größenlimits (Feed 5 MB, Artikelseite 3 MB, vorheriger Stand 2 MB), Titel max. 300 Zeichen, ungültige `&#…;` werden verworfen. Der vorherige Stand wird beim Laden genauso geprüft. Neue Quelle → `domain` setzen.
- Browser: `parseNews()` in `src/api/news.ts` übernimmt nur gültige Einträge mit https-Links; `ErrorBoundary` um die Seiten in `Layout.tsx`.
- CSP als `<meta>` nur beim Build (Plugin in `vite.config.ts`; im Dev-Server keine CSP wegen HMR). Neue fremde Datenquelle → `connect-src` ergänzen. `img-src https:` bleibt offen wegen der Wappen-Hosts der OpenLigaDB. Referrer: `no-referrer` in `index.html`.
- Action: Build-Job nur `contents: read`; `pages`/`id-token` nur im deploy-Job.
- Commit-Adresse: Repo-lokal `368526946+mmoel1-z@users.noreply.github.com`. Bei GitHub sind „Keep my email private“ und die Push-Sperre an (Push mit privater Adresse wird mit GH007 abgelehnt). Die Historie wurde am 18.12.2026 umgeschrieben (Force-Push); die alten Commits sind über ihre SHA bei GitHub noch abrufbar, bis GitHub sie aufräumt. Lokale Sicherung: Branch `backup-vor-umschreiben`.
- Offen (Marcels Entscheidung): Actions per Tag statt SHA.

## App-Symbol und Home-Bildschirm (Version 0.6.2)

- Marcel hat Variante A gewählt: rotes Markenzeichen (Kreis mit weißem Fünfeck, wie in der Kopfzeile) auf Grafit mit hellerem Schein oben. Entwürfe A–C in `design/icon.html` (nicht eingecheckt).
- PNGs `public/apple-touch-icon.png` (180), `icon-192.png`, `icon-512.png` zeichnet `scripts/app-symbole.ps1` (System.Drawing, wie bei der Bücher App). Ändern: Skript anpassen und neu ausführen.
- `public/manifest.webmanifest` (`display: standalone`, Name „FC Bayern“). In `index.html`: `apple-mobile-web-app-capable`, seit 0.6.6 wie bei der Bücher App ohne `apple-mobile-web-app-status-bar-style` (vorher `black-translucent`, siehe „Frontend-Bewertung“).
- Verhalten wie die Bücher App: Vollbild ohne Safari-Leisten, untere Leiste fest unten mit Abstand zum Home-Strich. Am 18.12.2026 von Marcel auf dem iPhone bestätigt („optimal“). Nach Änderungen am Symbol das Lesezeichen auf dem iPhone entfernen und neu hinzufügen.

## Technik

- React 19 + Vite + TypeScript, React Router mit `HashRouter` (wegen GitHub Pages), Vite-`base` = `/fc-bayern-app/` nur beim Build.
- Kein Backend. Appwrite wird bewusst nicht genutzt: Free-Plan erlaubt nur 2 Projekte, beide belegt (Kaffee App, Bücher App).
- Daten: OpenLigaDB (`src/api/openligadb.ts`), FC Bayern = Team-ID 40. Wettbewerbe: `bl1`, `dfb`, `ucl`, `BLSupercup` (nicht `ucl2026`, das ist eine leere Doppel-Liga).
- `src/api/useData.ts`: Laden mit Zwischenspeicher (5 Min.) und optionalem Nachladen; `useNow()` für Zeitabhängiges im Render.
- Torschützen in der Live-Ansicht (Start): `matchScorers()` in `src/lib/kader.ts`, Anzeige `Scorers` in `Start.tsx`. Nur Nachnamen, mehrere Tore in einem Eintrag, (E) = Elfmeter, (ET) = Eigentor (steht beim Team, für das es zählt), fehlt der Name noch: „Tor“. Im Kader wird nur bei Bayern-Schützen gesucht. Tore trägt die OpenLigaDB von Hand ein, sie kommen teils einige Minuten verspätet (18.12.2026: rund 5 Min.).
- `src/lib/kader.ts`: ordnet OpenLigaDB-Torschützen („M. Olise“) Kaderspielern zu; welches Team getroffen hat, wird am Spielstand abgelesen, nicht an `scoringTeamId`.

## Design (Variante D, von Marcel gewählt)

- Dunkel: Grafit `#17191d`, Fläche `#212429`, Silber `#c9ced5`, Rot `#e3062c` (nur als Akzent). Tokens in `src/index.css`.
- Schriften: Unbounded (Überschriften, Zahlen) + Manrope (Text), lokal über `@fontsource-variable/*` – keine Google-Fonts-Anfragen.
- Stil: Kacheln (`.tile`) mit Rahmen statt Schatten, Überschriften normal geschrieben (keine Großbuchstaben-Labels), Platzhalterzeilen (`Skeleton`) statt Spinner, Container-Queries für schmale Kacheln.
- Navigation: Start, Saison, Kader, News. Hinweis „inoffizielle Fanseite“ im Footer, kein Vereinswappen als App-Logo.
- Entwürfe A–D liegen in `design/varianten.html`.

## Seitenstruktur „Variante C“ (seit Version 0.6.0 in der App)

Marcel fand Start, Saison und Kader unruhig (Kacheln nicht symmetrisch). Entwurf mit drei Vorschlägen A/B/C in `design/struktur.html` + `design/struktur.js` (nicht eingecheckt). Ansehen über den laufenden Dev-Server: http://localhost:5173/design/struktur.html (Variante C ist voreingestellt; oben Seite und PC/Handy wählbar). Der Entwurf nutzt echte Daten und die echten Module aus `src/`, OpenLigaDB-Antworten werden 30 Min. im localStorage zwischengespeichert (sonst HTTP 429).

Marcel hat **Variante C** gewählt (Raster `.lay` mit `--cols`, Container-Abfragen auf `.page` ab 760 px). Inhalt:
- Raster mit gleich breiten Spalten (`--cols`), Kacheln einer Reihe gleich hoch, „Mehr“-Knöpfe unten bündig.
- **Start:** Bühne (nächstes Spiel mit Countdown links, rechts „Letztes Spiel“ in einer Zeile: Datum/Wettbewerb auf einer Höhe mit Teams und Ergebnis, kein doppeltes S/U/N-Kürzel, darunter Form) + drei Kacheln: Tabelle (Platz 1–5, Bayern ersetzt sonst die letzte Zeile), Termine (einzeilig: Datum, „gegen/bei“ Gegner, Wettbewerb), Neueste Meldungen.
- **Saison:** Wettbewerbsauswahl oben (Bundesliga, DFB-Pokal, Champions League, Supercup; je mit Kurzstand wie „Platz 4“, „im Viertelfinale“). Darunter wechseln mit: „Auf einen Blick“ (Kennzahlen), Spiele (Ausschnitt: letzte Ergebnisse + nächste Spiele) und rechts Bundesliga-Tabelle / CL-Ligaphase (`getbltable/ucl/{saison}`, Plätze 1–8, „…“, Bayern ±2, Zonen 1–8 Achtelfinale, 9–24 Playoffs, ab 25 raus) / beim Pokal statt Tabelle ein „Pokalweg“ über die ganze Breite (Runden als Zeitleiste). Pokal-„Tabelle“ von OpenLigaDB ist sinnlos.
- **Kader:** Positionsfarben (Tor `#b48cff`, Abwehr `#4d9fff`, Mittelfeld `#2ec4a0`, Sturm `#ff8f3f`; Linie oben an der Kachel, Rückennummer, Legende). Torschützen mit Gold `#e9c25c` / Silber `#cdd3da` / Bronze `#cf8a56`; Plätze nach Toranzahl gruppiert, Gleichstand in einer Medaille („4 Spieler gleichauf“), Rest mit Rang und Positionspunkt. Vier Positionsspalten mit kompakten Karten (Vorname klein, Nachname fett), Nachwuchs volle Breite.

Abweichungen vom Entwurf auf Marcels Wunsch (so veröffentlicht in 0.6.0):
- Saison: Ohne gewählten Wettbewerb nur die Kachel „Anstehende Spiele“ (alle Wettbewerbe, keine Tabelle). Auswahl steht in der Adresse (`#/saison?w=bl1`), erneutes Antippen bzw. das × hebt sie auf.
- Kader: Auf jeder Medaille nur der erste Torschütze, Hinweis „und 3 weitere mit 5 Toren“. Zuerst nur Plätze 1–3; „Alle N Torschützen anzeigen“ zeigt die übrigen untereinander (geteilter Rang, Positionsfarbe).
- Spielzeilen (`MatchRow`): auch auf dem Handy einzeilig, Datum und Wettbewerb links auf einer Höhe mit der Paarung; lange Vereinsnamen werden dort zweizeilig statt abgeschnitten (Umbruch nach „/“ erlaubt).
Code: `src/components/Tile.tsx`, `src/lib/season.ts` (Kennzahlen, Pokalweg, Status), `src/lib/table.ts` (Zonen BL/CL), `useUclTable()`.

## Frontend-Bewertung (18.12.2026) und Feinschliff (0.6.5)

Paket A (umgesetzt):
- Vereinsnamen: `hasLongWord()` (ab 9 Buchstaben) setzt lange Namen auf dem Handy kleiner (`.row__name--long`, Größe in `cqi`), damit nichts im Wort umbricht. Geprüft auf 375, 390 und 393 Breite.
- `splitName()` in `src/lib/kader.ts`: Vor-/Nachname, Sonderfall Kim Min-jae (Nachname vorn).
- „Saison“: laufendes Spiel in eigener Kachel „Läuft gerade“, in den Kennzahlen und im Pokalweg mit Spielstand aus Bayern-Sicht. Nur mit simulierten Spielen geprüft.
- S/U/N-Kreise mit dunkler Schrift (`--on-result`), Kleinsttexte 12 px.
- Kopfzeile deckend ohne `backdrop-filter`. Gegen die Unschärfe unter der iOS-Statusleiste hat das nicht geholfen (Screenshot vom 18.12.2026: unscharfer Streifen bis etwa 30 Punkte unter der Statusleiste).
- 0.6.6: `black-translucent` entfernt, damit die App wie die Bücher App erst unter der Statusleiste beginnt. Wirkt nur nach Entfernen und neuem Hinzufügen auf dem Homescreen. Am 18.12.2026 von Marcel auf dem iPhone bestätigt (Kopfzeile scharf, Statusleiste dunkel). `black-translucent` nicht wieder einbauen.

Paket B (0.6.7, Entwurf mit Varianten in `design/paket-b.html`, nicht eingecheckt; Marcel wählte K1, L2, P2):
- Kader auf dem Handy: Karten zu zweit (`.players` ab 280 px Kachelbreite, kompakt bis 480 px). Tore stehen rechts als Zahl über „Tore“, mittig zur Höhe von Vor- und Nachname (Marcels Wunsch). Lange Nachnamen mit Toren bekommen kleinere Schrift (`player__name--long` ab 9, `--xlong` ab 12 Zeichen).
- „Auf einen Blick“ unter 760 px: schmale Leiste ohne sichtbare Überschrift, nächstes bzw. laufendes Spiel als Zeile darunter, kurze Beschriftungen über `short` in `stats()`. Am PC unverändert mit Überschrift und Kacheln.
- Pfeil (`.row__chevron`) links neben dem Wettbewerb, nur an aufklappbaren Spielen, auch am PC. Supercup heißt in den Spielzeilen „S-Cup“ (`tag` in `COMPETITIONS`), weil das lange Schild an den Vereinsnamen stieß.

Paket C (0.6.8, Entwurf mit Varianten in `design/paket-c.html`, nicht eingecheckt; Marcel wählte T1, W2):
- Torschützen beim „Letzten Spiel“ auf Start wie in der Live-Ansicht unter dem Wappen (`Scorers` in `Start.tsx`, für beide).
- Keine Kästen mehr in Kacheln: „Mehr“-Knöpfe (`.more`) sind die letzte Zeile der Kachel mit Pfeil (rechts = andere Seite, unten/oben = auf-/zuklappen über `aria-expanded`), Tore und Sender in den Spieldetails ohne Fläche, Medaillen der Torschützen und „Auf einen Blick“ am PC mit Trennlinien. Die Spielerkarten im Kader bleiben (Marcels Wahl K1).

Testen: Viele Seitenaufrufe hintereinander lösen bei der OpenLigaDB HTTP 429 aus, dann etwa eine Minute warten.

## Spieldetails und Streamer (0.6.7)

- Entwurf mit D1/D2 in `design/details.html` (nicht eingecheckt), Marcel wählte D1: Tore auf der Seite des Teams, Spielstand in der Mitte, Halbzeit als Trennlinie (`src/components/MatchDetails.tsx`, Daten aus `matchGoals()` in `src/lib/kader.ts`).
- Sender: `broadcasters()` in `src/lib/tv.ts`. Keine Datenquelle, sondern feste Regel: Bundesliga Fr/Sa/Di/Mi Sky (WOW), So DAZN, Konferenz Sa 15:30 und englische Wochen DAZN; DFB-Pokal Sky + RTL+; Champions League DAZN (dienstags ein Spiel bei Prime Video); Supercup Sat.1 + Sky. Am 18.12.2026 gegen das DFB-Datencenter geprüft (14. und 15. Spieltag, alle 18 Spiele). Das Datencenter nennt nur Sky/DAZN, kein Free-TV, deshalb kein Abruf von dort.
- Ausnahmen in `src/data/uebertragung.json`: `zusaetzlich` (Free-TV, `free: true`) oder `stattdessen` (z. B. Prime Video), je Datum und Wettbewerb. `gueltigBis` je Wettbewerb: danach zeigt die App keinen Sender, bis die Regel für die neue Saison geprüft ist (Champions-League-Rechte wechseln ab 2027/28).
- Noch nicht angesetzte Bundesliga-Spieltage (alle Spiele zur gleichen Zeit, außer Spieltag 34) bekommen `provisional` und zeigen keinen Sender.
- Angezeigt in der Spielzeile unter der Anstoßzeit, in den Details und auf Start unter dem Countdown.
- `score()`: Bei laufenden Spielen zählt der höchste Stand aus Toren und Ergebnissen, weil ab der Pause nur der Halbzeitstand in `matchResults` stehen kann (nur simuliert geprüft).

## Arbeitsweise auf diesem PC (Windows)

- Node.js und GitHub CLI sind per winget installiert. In Shells fehlt der PATH oft – vorher neu laden:
  `$env:Path = [Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User')`
  (in Bash: `"/c/Program Files/nodejs/node.exe"`, `"/c/Program Files/GitHub CLI/gh.exe"`).
- Prüfen: `npm run build` und `npm run lint` müssen sauber sein; danach im Browser auf PC- und Handy-Breite ansehen.
- Dev-Server: `.claude/launch.json` → `fc-bayern-dev` auf Port 5173. Build mit CSP ansehen: erst `npm run build`, dann `fc-bayern-build` (vite preview, Port 4173, http://localhost:4173/fc-bayern-app/).
- Python ist auf diesem PC nur der Store-Platzhalter (hängt) – Skripte mit Node schreiben.
- Veröffentlichen: Version in `package.json` erhöhen, README-Fahrplan aktualisieren, committen, pushen, `gh run watch` abwarten, Live-Seite prüfen.
- Commits auf Deutsch, mit `Co-Authored-By`-Zeile.
