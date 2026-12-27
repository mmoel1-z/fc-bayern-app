# FC Bayern Fan-App

Private, inoffizielle Web-App rund um den FC Bayern: Spiele, Tabelle, Kader und News.
Nicht verbunden mit der FC Bayern München AG.

## Technik

- React + Vite + TypeScript, Navigation mit React Router (HashRouter)
- Kein eigenes Backend: Spieldaten kommen live aus [OpenLigaDB](https://www.openligadb.de) (FC Bayern = Team-ID 40)
- Hosting auf GitHub Pages, jeder Push auf `main` wird automatisch gebaut und veröffentlicht
- News: Die GitHub Action ruft alle 30 Minuten RSS-Feeds ab (kicker, Abendzeitung, tz, Spiegel, Mia san rot) und schreibt `public/data/news.json` mit Titel, Link, Datum, Quelle und Paywall-Angabe (keine Artikeltexte)

## Design

Variante D: Farben Grafit `#17191d`, Silber `#c9ced5`, Rot `#e3062c`; Schriften Unbounded (Überschriften, Zahlen) und Manrope (Text), lokal eingebunden über Fontsource. Die Entwürfe liegen in `design/varianten.html`.

Seitenstruktur „Variante C“: oben eine breite Kachel mit dem Wichtigsten, darunter gleich große Kacheln, deren „Mehr“-Knöpfe unten bündig stehen. Saison mit Wettbewerbsauswahl (ohne Auswahl nur die anstehenden Spiele), Kader mit Positionsfarben und Gold/Silber/Bronze für die Torschützen.

## Lokal starten

```powershell
npm install
npm run news   # News einmal lokal abrufen
npm run dev
```

## Fahrplan

| Phase | Inhalt | Stand |
|---|---|---|
| 1 | Grundgerüst, Navigation, Deployment | fertig |
| 2 | Spiele, Ergebnisse, Tabelle (OpenLigaDB) | fertig |
| 2b | Neues Design (Variante D), Seite „Saison“ mit Spielen und Tabelle | fertig |
| 3 | Kader & Spielerprofile (`src/data/kader.json`), Torschützen aus OpenLigaDB | fertig |
| 4 | News per GitHub Action (`news.json`) mit Paywall-Angabe | fertig |
| 5 | Neue Seitenstruktur (Variante C): Start, Saison mit Wettbewerbsauswahl, Kader mit Positionsfarben (v0.6.0) | fertig |
| 5b | Sicherheits-Check: News-Links geprüft, Abruf-Limits, Content Security Policy, Fehlerseite statt leerer App (v0.6.1) | fertig |
| 5c | App-Symbol und Home-Bildschirm (Vollbild ohne Safari-Leisten, Symbole aus `scripts/app-symbole.ps1`) (v0.6.2) | fertig |
| 5d | Live-Ansicht: Tabelle lädt mit (v0.6.3), Torschützen unter den Wappen (v0.6.4) | fertig |
| 5e | Feinschliff: Vereinsnamen ohne Wortumbruch, laufendes Spiel auf „Saison“, bessere Lesbarkeit (v0.6.5) | fertig |
| 5f | Home-Bildschirm: Statusleiste wie bei der Bücher App, gegen die unscharfe Kopfzeile (v0.6.6) | fertig |
| 5g | Handy: Kader zweispaltig, Kennzahlen als schmale Leiste, Pfeil an aufklappbaren Spielen; Spieldetails nach Mannschaft, Sender/Streamer (v0.6.7) | fertig |
| 5h | Torschützen auch beim letzten Spiel, weniger Kästen in den Kacheln (v0.6.8) | fertig |
| 5i | Fehlerbehebungen: Live-Ansicht bis nach dem Elfmeterschießen, Kader in mittleren Breiten, Tore ohne Schützen (v0.6.9) | fertig |
| 5j | Kader und Sender geprüft (Stand 27.12.2026), gleiche Schriftgröße für lange Namen im Kader am PC (v0.6.10) | fertig |
