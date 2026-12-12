# Nachtrand – Projektstand

Für den Obsidian-Vault (`C:\ClaudeChatProgram\Claude-Gehirn`) gedacht.

## Stand (12.12.2026) – Phase 2 Teil 1 fertig (Version 1.2.0)
- Regie-System `src/systems/director.js`: Stimmung je Ort (Farbe, Sättigung, Kontrast, Vignette, Korn), Grusel-Brummen, Rausch-Klangfläche, Stille vor dem Moment, Akzente (Staunen, Grusel, Erlösung), Schritte mit Richtung, Vertigo-Zoom, Kamera kippen, Rausch mit Farbwandern, Glühen und Bildatmen.
- Einstellungen: Grusel (sanft, normal, volle Nacht) und Schutz vor Lichtblitzen. Hinweis auf dem Titelbild.
- Schlüsselmomente: Zimmer 1 (Ton reißt ab, Staunen beim Kippen), Zimmer 5 (der Wartende kommt mit jedem Blinzeln näher), Zimmer 6 (Gestalt am Horizont kommt nur beim Gehen näher), Zimmer 7 (Walgesang baut Rausch auf), Zimmer 8 (Scheinwerfer hinter dir, jede Runde näher), Zimmer 10 (Garten blüht in Licht und Klang), Zimmer 11 (Schritte hinter dir, die stoppen, wenn du stoppst).
- Offen für Teil 2: Filmende „Auschecken“, Momente in Zimmer 2, 3, 4, 9, 12 und Lobby.

## Stand (11.12.2026) – Nachtrand 2.0, Phase 0 und 1 fertig (Version 1.1.0)
- Masterplan 2.0 als Claude Doc: Bugs, Regie und Gefühl, Fundstücke neu, Traumtiefe, Multiplayer, Engine, Grafik, Steam (14 Phasen).
- Phase 0 Testnetz: `tools/bots/` mit Sackgassen-, Türen- und Kollisions-Test pro Zimmer, Karten von oben, Hand- und Ende-Test. Beschreibung in `docs/testnetz.md`.
- Phase 1 Bugs:
  - Aufwachen-Tür ist jetzt ein Bauteil (`exitDoor` in `roomKit.js`): Grafik, Pfosten-Kollision und Aktion zusammen. Neu in den Zimmern 2 bis 6, Eingangstür neu in Zimmer 8, zweite Tür oben am Steg in Zimmer 6.
  - Kollision ergänzt: stehende Zahnräder (Zimmer 6), Hecken und Baumstämme (Zimmer 10), Fischgast (Zimmer 10), Archivar (Zimmer 9).
  - Gegenstand in der Hand: sichtbare Hand mit Daumen, vier Fingern und Schlafanzug-Ärmel.
  - Auschecken funktioniert sofort. Wer vorher 8 Stunden Pause gemacht hat, bekommt den Merker `sleptSecret` (für das Geheimnis in Phase 2).
- Alle Zimmer: Start → Aufwachen-Tür erreichbar, 0 Sackgassen.

## Nächste Schritte
- Phase 2 Regie und Gefühl: Licht, Nebel, Ton und Schlüsselmoment je Zimmer, neues Filmende „Auschecken“, Regler „Grusel“.
- Danach Phase 3 Fundstücke neu (39 Modelle, Zimmer 0, Geschenke, Kuriositäten).

## Stand (29.11.2026) – Version 1.0.0
- Phase 0–6 fertig: Das Spiel ist vollständig (Version 1.0.0).
- Akt I–III: Zimmer 1–12, Ziffern 1–12, die Uhr schlägt zwölf, eine 13 brennt sich ein, Tür 13 erscheint.
- Zimmer 13: realistisches Jugendzimmer bei Nacht, ohne Nebel, Nachbearbeitung und Musik (nur Raumton und Lüfter). Am Schreibtisch schläft jemand, den Kopf auf der Tastatur, daneben der gewählte Gegenstand. Der Bildschirm zeigt die Lobby live (Bild im Bild), mit der eigenen Figur vor der Uhr. Spieler kann nur schauen, den Bildschirm berühren, dann zwei Lichtpunkte.
- Ende A „Noch eine Nacht“: zurück in die Lobby, Neues Spiel+, der Portier sagt „Ich wusste es.“
- Ende B „Auschecken“: Lichtpunkt zerfällt bei Berührung. Erst nach mindestens 8 echten Stunden Pause nach dem ersten Besuch von Zimmer 13: Portier fort, Glocke auf der Seite, Holztür in der Lobby, Feld bei Sonnenaufgang, langsamer Abspann. Danach Sonnen-Symbol in der Lobby, Spielstand bleibt.
- Hinweise auf Ende B: Regenschirmfrau im Flur („Manche Türen öffnen sich nur, wenn niemand hinsieht.“), Zettel mit der Zahl 8 vor Tür 13, Gästebuch-Zeile „Abgereist“.
- Ab 3 Rückgaben steht in Zimmer 13 eine Pflanze auf dem Fensterbrett (letztes Lore-Fragment).
- 150 Fundstücke (59 % gewöhnlich, 30 % selten, 11 % traumhaft), 25 Lore-Fragmente, 20 Traumgesetze, 15 Ausbauten, 5 Fähigkeiten.
- Debug-Menü nur noch mit `?debug` in der Adresse (F9), inklusive „Auschecken: 8 Stunden simulieren“.
- README mit Screenshots und Anleitung für GitHub Pages.

## Entscheidungen
- Zimmer 13: Bewegung gesperrt, nur Umsehen (wie in der Vorlage: „Er kann sich nur umsehen“).
- Die Pflanze zählt als 25. Lore-Fragment (Epilog), die übrigen 24 sind zwei pro Zimmer 1–12.
- Zwei Händlerwaren wurden zu „Zettel mit der Zahl 8“ und „Eine kleine Pflanze“, damit es bei 150 Fundstücken bleibt.
- Nach dem Auschecken bleibt die Holztür: Der Sonnenaufgang lässt sich wieder besuchen, ohne Abspann.

## Nächste Schritte
- Veröffentlichung auf GitHub Pages unter RexJonas333 (Repository `nachtrand`).
- Echter Test auf dem eigenen PC (FPS je Zimmer mit F3).
