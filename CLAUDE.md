# FC Bayern Fan-App – Regeln für Claude

Private, inoffizielle Fan-Web-App von Marcel (nur er nutzt sie), am PC und am iPhone.

- Live: https://mmoel1-z.github.io/fc-bayern-app/
- Repo: https://github.com/mmoel1-z/fc-bayern-app (**öffentlich**, Branch `main`, jeder Push ist sofort live)

Hintergründe stehen in `docs/projektnotizen.md`. Vor Arbeiten an einem Bereich den passenden Abschnitt dort lesen: Stand, Offene Punkte, Regelmäßig zu tun, News, Sicherheit, App-Symbol, Design, Seitenstruktur, Frontend-Bewertung, Spieldetails und Streamer. Neue Entscheidungen dort eintragen, nicht hier.

Offene Punkte stehen nur im Abschnitt „Offene Punkte“ der Projektnotizen, je Punkt eine Zeile mit „- “ am Zeilenanfang. Erledigtes wird im selben Commit entfernt. Jarvis OS zählt diese Zeilen.

## Zusammenarbeit
- Sprache: Deutsch, immer. Auch Zwischenmeldungen, Rückfragen und Zusammenfassungen. Marcel ist Business Analyst und programmiert nicht: Ergebnisse in Alltagssprache, Fachbegriffe kurz erklären.
- Vor dem Start in ein bis zwei Sätzen sagen, was du vorhast. Rückfragen gesammelt am Anfang stellen, höchstens drei, und nur, wenn die Antwort das Ergebnis ändert. Kleine umkehrbare Dinge selbst entscheiden und am Ende nennen.
- Aufträge als Ganzes erledigen, nicht nach jedem Teilschritt anhalten. Mehrere Wünsche an dieselbe Ansicht gehören in eine Version.
- Bei einer Gestaltungsfrage mit mehreren guten Lösungen: zwei bis drei Varianten als Bild zeigen, Marcel wählt. Danach nicht weiter nachfragen.
- Verweist ein Wunsch auf etwas Sichtbares und liegt kein Bild bei: selbst mit `node tests/pruefen.mjs --bilder <ansicht>` ansehen, statt um eine Beschreibung zu bitten.
- Was im Auftrag nicht erwähnt ist, bleibt, wie es ist. Fällt dir anderes auf, am Ende auflisten und nicht anfassen.
- Aussagen von Unteragenten und anderen Werkzeugen selbst prüfen, nicht blind übernehmen.

## Prüfen: so viel wie nötig, nicht mehr
| Änderung | Prüfung |
|---|---|
| Nur Text, Farbe oder Dokumentation | Kein Testlauf. Bei Sichtbarem ein Bild der betroffenen Ansicht |
| Kleine Änderung an einer Ansicht oder Funktion | Einmal den passenden Teil: `--nur <Wort>` und/oder `--bilder <ansicht>` |
| Neue Funktion, neue Version | Am Ende einmal `node tests/pruefen.mjs --bilder` |
| Daten, Sicherung, Anmeldung, Rechte, schwer nachstellbarer Fehler | So gründlich wie nötig, vorher sagen, was geprüft wird |

- Bestandene Prüfungen nicht wiederholen. Keine Vergleiche alt gegen neu und keine Zeitmessungen, außer Marcel fragt danach.
- Zuerst die Übersichtsbilder in `pruefung/` ansehen, Einzelbilder nur bei Verdacht.
- Ein behobener Fehler bekommt einen Test, wenn er mit wenigen Zeilen nachzustellen ist.
- Die Bilder kommen aus Edge/Chrome, nicht aus Safari. Marcel nur um einen Test am iPhone bitten, wenn es um Safari-Eigenheiten geht: Datums- und Zeitfelder, Statusleiste, Home-Bildschirm, Kamera, Teilen-Menü. Dann alles in einer kurzen Liste.

## Zweiter Blick bei Sichtbarem
Bei neuen Ansichten, Umbauten und allem, was andere sehen: den ersten fertigen Stand als Entwurf behandeln. Den Agenten `frischer-blick` mit den Bildern und den Kriterien des Auftrags beauftragen, nicht mit deiner Begründung. Seine Punkte mit den dokumentierten Entscheidungen abgleichen: Was Marcel bewusst so wollte, bleibt und wird nur genannt. Übriges Berechtigtes beheben, dann höchstens eine zweite Runde. Bei kleinen Korrekturen entfällt das.

## Abschluss
Kurz melden: was jetzt anders ist, was geprüft wurde, was noch schwach oder ungeprüft ist. Keine Nacherzählung der Schritte.

## Leicht zu übersehen
- `black-translucent` in `index.html` nicht wieder einbauen (unscharfe Kopfzeile am iPhone).
- Neue fremde Datenquelle: `connect-src` in `vite.config.ts` ergänzen. Neue News-Quelle: `domain` in `SOURCES` setzen. kicker blockt Artikelabrufe, nicht umgehen.
- Kein Vereinswappen als App-Logo, Hinweis „inoffizielle Fanseite“ bleibt im Footer.
- Rot nur als Akzent, Kacheln mit Rahmen, keine Kästen in Kacheln.

## Technik

- React 19 + Vite + TypeScript, React Router mit `HashRouter` (wegen GitHub Pages), Vite-`base` = `/fc-bayern-app/` nur beim Build.
- Kein Backend. Appwrite wird bewusst nicht genutzt: Free-Plan erlaubt nur 2 Projekte, beide belegt (Kaffee App, Bücher App).
- Daten: OpenLigaDB (`src/api/openligadb.ts`), FC Bayern = Team-ID 40. Wettbewerbe: `bl1`, `dfb`, `ucl`, `BLSupercup` (nicht `ucl2026`, das ist eine leere Doppel-Liga).
- `src/api/useData.ts`: Laden mit Zwischenspeicher (5 Min.) und optionalem Nachladen; `useNow()` für Zeitabhängiges im Render.
- Torschützen in der Live-Ansicht (Start): `matchScorers()` in `src/lib/kader.ts`, Anzeige `Scorers` in `Start.tsx`. Nur Nachnamen, mehrere Tore in einem Eintrag, (E) = Elfmeter, (ET) = Eigentor (steht beim Team, für das es zählt), fehlt der Name noch: „Tor“. Im Kader wird nur bei Bayern-Schützen gesucht. Tore trägt die OpenLigaDB von Hand ein, sie kommen teils einige Minuten verspätet (18.12.2026: rund 5 Min.).
- `src/lib/kader.ts`: ordnet OpenLigaDB-Torschützen („M. Olise“) Kaderspielern zu; welches Team getroffen hat, wird am Spielstand abgelesen, nicht an `scoringTeamId`.

## Arbeitsweise auf diesem PC (Windows)

- Node.js und GitHub CLI sind per winget installiert. In Shells fehlt der PATH oft – vorher neu laden:
  `$env:Path = [Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User')`
  (in Bash: `"/c/Program Files/nodejs/node.exe"`, `"/c/Program Files/GitHub CLI/gh.exe"`).
- Prüfen: `node tests/pruefen.mjs --bilder` baut, prüft den Code und macht Bilder für Handy und PC. Ablauf-Tests und `--nur` gibt es hier nicht. Spieldaten werden 6 Stunden gemerkt (`tests/.daten/`), für laufende Spiele den Ordner vorher leeren.
- Dev-Server: `.claude/launch.json` → `fc-bayern-dev` auf Port 5173. Build mit CSP ansehen: erst `npm run build`, dann `fc-bayern-build` (vite preview, Port 4173, http://localhost:4173/fc-bayern-app/).
- Python ist auf diesem PC nur der Store-Platzhalter (hängt) – Skripte mit Node schreiben.
- Veröffentlichen, erst nach Marcels Freigabe: Version in `package.json` erhöhen, README-Fahrplan aktualisieren, committen, pushen, `gh run watch` abwarten, Live-Seite prüfen.
- Commits auf Deutsch, mit `Co-Authored-By`-Zeile.
