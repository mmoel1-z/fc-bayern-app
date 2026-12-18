# FC Bayern Fan-App

Private, inoffizielle Web-App rund um den FC Bayern: Spiele, Tabelle, Kader und News.
Nicht verbunden mit der FC Bayern München AG.

## Technik

- React + Vite + TypeScript, Navigation mit React Router (HashRouter)
- Kein eigenes Backend: Spieldaten kommen live aus [OpenLigaDB](https://www.openligadb.de) (FC Bayern = Team-ID 40)
- Hosting auf GitHub Pages, jeder Push auf `main` wird automatisch gebaut und veröffentlicht

## Lokal starten

```powershell
npm install
npm run dev
```

## Fahrplan

| Phase | Inhalt | Stand |
|---|---|---|
| 1 | Grundgerüst, Navigation, Deployment | fertig |
| 2 | Spiele, Ergebnisse, Tabelle (OpenLigaDB) | fertig |
| 3 | Kader & Spielerprofile (`kader.json`) | offen |
| 4 | News per GitHub Action (`news.json`) | offen |
