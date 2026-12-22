---
name: feinschliff
description: Zweite Runde für ein sichtbares Ergebnis. Sammelt alle Mängel auf einmal und behebt sie in einer Version statt in mehreren kleinen.
argument-hint: [Ansicht und was stört, beides freiwillig]
disable-model-invocation: true
---
Schwerpunkt: $ARGUMENTS
Ist nichts angegeben, gilt die Ansicht, an der zuletzt gearbeitet wurde.

1. Mach Bilder: `node tests/pruefen.mjs --bilder <ansicht>`.
2. Sieh sie dir in voller Größe an und schreib alles auf, was auffällt: Höhen und Kanten, Umbrüche, Abstände, Kontrast, Wortlaut, Handy gegen PC, hell gegen dunkel, leere und sehr lange Inhalte. Such auch dieselbe Schwäche in den Nachbaransichten.
3. Beauftrage den Agenten `frischer-blick` mit den Bildern und den Kriterien. Deine eigene Liste gibst du ihm nicht.
4. Gleiche beide Listen mit Dokumentation und Versionsverlauf ab. Was Marcel bewusst so entschieden hat, bleibt. Behebe die übrigen berechtigten Punkte zusammen in einer Version, das Störendste zuerst. Funktionen, Daten und nicht Genanntes bleiben unverändert.
5. Neue Bilder, Vergleich mit den Kriterien, bei Bedarf eine zweite Runde. Danach ist Schluss.
6. Zeig Marcel das Vorher- und das Nachher-Bild, nenn die Änderungen in Stichpunkten und sag, was noch schwach ist.
