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
