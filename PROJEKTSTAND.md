# Nachtrand – Projektstand

Für den Obsidian-Vault (`C:\ClaudeChatProgram\Claude-Gehirn`) gedacht.

## Stand (13.12.2026) – Phase 12 Shop und Feinschliff (Version 1.13.0)
- Steam-Shopbilder in allen Pflichtgrößen, Logo (Schrift Cardo), 12 Bildschirmfotos, 21 Erfolgs-Symbole (farbig und gesperrt) in `store/`. Werkzeuge: `tools/bots/shop.py`, `tools/shop_bilder.py`, Fotostudio-Szene `src/world/studio.js`.
- Fotomodus (F10).
- Shoptexte Deutsch und Englisch, Tags, Systemanforderungen, Preisvorschlag, Trailer-Drehbuch, Veröffentlichungsplan: Claude-Dokument „Nachtrand – Steam-Shopseite“.
- Fehler behoben: Lichtringe der Zwillingsstellen und Schwerkraft-Inseln standen senkrecht statt flach, Bögen im Tiefschlaf lagen flach, Kübelrand der Palmen. Zwillingsstellen liegen seitlich statt direkt im ersten Blick.
- Schlüsselbrett: Stücke größer, Bilderleuchte darüber. README aktualisiert.

## Stand (12.12.2026) – Phase 11 Desktop und Steam (Version 1.12.0)
- Desktop-Programm mit Electron (`electron/`), Windows-Build mit electron-builder (`npm run dist`). Spielstand als Datei und in der Steam Cloud.
- Steam über steamworks.js: Erfolge (21), Freunde einladen, Mehrspieler über Steam Networking, Overlay. Ohne Steam läuft alles weiter.
- Vollbild (F11, Einstellung), „Beenden“ auf dem Titelbild der Desktop-Fassung, Programmsymbol.
- Test-App-ID 480 (Spacewar) in `steam_appid.txt` bis zur eigenen App-ID.
- Anleitung für Steamworks in `docs/steam.md`.

## Stand (12.12.2026) – Phase 10 Grafik II (Version 1.11.0)
- Lichtstrahlen zur Sonne hin, je Ort abgestimmt.
- Sonnenaufgang neu: steigende Sonne, Farbwechsel, Nebelbänke, Lichtstrahlen. Morgenlicht in Zimmer 13 mit Strahlen durchs Fenster.
- Zimmer 7 bis 15 und Wintergarten: Licht abgestimmt, Kleinkram am Boden.
- Beschreibung in `docs/engine.md`.

## Stand (12.12.2026) – Phase 9 Grafik I (Version 1.10.0)
- Weiche Schatten der Hauptlichtquelle, Umgebungsverdeckung, bis zu 8 Lampen, Randlicht, Leuchten in drei Weiten, Kantenglättung (FXAA). Stufen in den Grafikeinstellungen.
- Lobby (Kronleuchter als Hauptlicht, Leisten, Wandleuchten, Palmen), Flur (mehr Licht), Zimmer 0 (Fenster mit Mondlicht, Spielzeug, Tisch), Zimmer 1 bis 6 (Licht abgestimmt, Kleinkram am Boden).
- Beschreibung in `docs/engine.md`.

## Stand (12.12.2026) – Phase 8 Engine Three.js (Version 1.9.0)
- Renderer und Nachbearbeitung laufen auf Three.js r187 (`vendor/three/`). Gleiche Shader, gleiches Aussehen (Vergleichsbilder aller 18 Orte).
- Eingabe neu: Tasten frei belegbar, Gamepad komplett (auch Menüs), Aufforderungen zeigen die richtige Taste.
- Barrierefreiheit: Untertitel für Geräusche, Textgröße, dunkler Hintergrund für Texte, Rennen umschalten, Blick umkehren.
- Einstellungen in drei Bereichen: Bild und Ton, Steuerung, Barrierefreiheit.
- Test-Bots `tools/bots/eingabe.py`, `tools/bots/bilder.py`. Beschreibung in `docs/engine.md`.

## Stand (12.12.2026) – Phase 7 Multiplayer komplett (Version 1.8.0)
- Übers Internet: WebRTC (`src/net/webrtc.js`) mit dem öffentlichen PeerJS-Vermittler. Code mit 6 Buchstaben = Internet, 4 = dieser PC.
- Geteilte Rätsel: Schalter und Funde über den Weltzustand, dazu Aktionen, die bei allen im Zimmer mitlaufen (Zimmer 4 Schublade, Zimmer 10 Summblumen).
- Zwillingsstellen in allen 12 Zimmern (`src/systems/coop.js`): Platten, Blick, Glocken. Belohnung: 12 Zwillingsstücke mit der Geschichte des zweiten Träumers.
- Grusel zu zweit (Trennung in Grusel-Zimmern, Wiederfinden als Erlösung), Echo von Zurückspulen und Blinzeln, Spieler als Hindernis.
- Test-Bot `tools/bots/koop2.py`. Beschreibung in `docs/kern.md`.

## Stand (12.12.2026) – Phase 6 Kern-Schicht und Geteilte Nacht (Version 1.7.0)
- Kern-Schicht: Weltzustand (`src/core/world.js`) getrennt vom persönlichen Zustand, Ereignis-Bus (`game.events`) für Ort, Fund, Fähigkeit, Ende.
- Netzcode (`src/net/`): Gastgeber führt, Gäste schicken Bewegung und Änderungen. Übertragungsweg austauschbar, heute zwei Fenster auf einem PC (BroadcastChannel).
- Andere Träumende sichtbar: Figur mit ihrem Gegenstand, weiche Bewegung, Lichtpunkt und Name über dem Kopf.
- Bedienung: Pausenmenü „Geteilte Nacht“ (Name, Nacht teilen, Code, Beitreten, Verlassen), Titelbild „Einer Nacht beitreten“, Anzeige oben rechts.
- Regeln: Nacht und Tiefe bestimmt der Gastgeber, Funde gelten für alle und landen beim Verlassen im eigenen Spielstand.
- Tests: `node tools/tests/kern_test.mjs`, `python tools/bots/koop.py`. Beschreibung in `docs/kern.md`.

## Stand (12.12.2026) – Phase 5 Traumtiefe 4 bis 7 (Version 1.6.0)
- Tiefe 4: Zimmer verschmelzen (die Stimmung eines zweiten Zimmers fließt von einer Seite herein, mit Hinweis). Die Lobby steht auf dem Kopf, Steuerung passend gedreht. Gäste erinnern sich an dich. Drei Gesetze pro Nacht. Im Wintergarten die Tür „51“: Zimmer 15 „Rückwärts“ (`rooms/room15.js`): Straße, auf der alles rückwärts läuft (Uhr, Vase aus Scherben, Regen steigt, Regenschirmfrau geht rückwärts, Fußspuren zeigen, wohin du gleich gehst, der Tag läuft vom Abend zum Morgen).
- Tiefe 5, die vierte Wand: Der Portier kennt deine echte Uhrzeit und Spielzeit. Zimmer 13 ist bei jedem Besuch etwas anders. Das Pausenmenü verrutscht und zeigt deine Uhrzeit.
- Tiefe 6, Tiefschlaf (`rooms/deep.js`): Luke in der Lobby. Endlose Ebenen aus Böden, Bausteinen, riesigen Fundstücken, geliehenen Zimmerstimmungen und zwei Zufallsgesetzen. Leuchtende Tür nach unten, tiefste Ebene wird gespeichert.
- Tiefe 7, Ende „Wach“: dritter Lichtpunkt in Zimmer 13. Mit allen 18 Tiefen-Stücken: Kinderzimmer, Abschiedsabspann aller Figuren, am Ende deine echte Uhrzeit. Danach neuer Titelbildtext.
- 9 neue Tiefen-Stücke (t4 bis t6, t6 auf Tiefschlaf-Ebene 5, 10, 15) und 6 neue Lore-Teile mit der Auflösung der Geschichte.
- Test-Bot `tools/bots/tiefe2.py`. Testnetz prüft mit `NR_DEPTH=6` auch die Mutationen.

## Stand (12.12.2026) – Phase 4 Traumtiefe 1 bis 3 (Version 1.5.0)
- `src/systems/depth.js`: Traumtiefe statt Durchgangsnummer. „Weiterträumen“ senkt die Tiefe um eins (bis 3). Im Pausenmenü lässt sich jede erreichte Tiefe wählen. Grusel wird mit jeder Tiefe stärker, Idylle schöner.
- Tiefe 1: Ziffern neu verteilt, zwei Gesetze pro Nacht, eigene Begrüßung, Messingschild „TIEFE n“ unter der Uhr.
- Tiefe 2: In den Zimmern stehen Lobby-Möbel am falschen Ort, Schwerkraft-Inseln (Leuchtringe), manche Zimmer haben vertauschte Farben. Drei neue Gesetze: Spiegelwelt, Schritte hinter dir, Himmel unten. Die Lobby wächst: Glastür zum Wintergarten (`rooms/garden.js`), ein Glashaus mit Regen, Teich und Bank.
- Tiefe 3: Die Oberfläche lügt (manche Beschriftungen und Sätze sind falsch, die Aktionen bleiben richtig). Zimmer 14 „Das Zimmer, das dich träumt“ (`rooms/room14.js`) hinter einer Tür im Wintergarten: Dinge wachsen nur, wo du hinsiehst, dein Geist von vor 12 Sekunden geht mit, hinten ein Bett, in dem du liegst. Nach Grusel-Zimmern steht etwas in der Lobby, das verschwindet, sobald du hinsiehst.
- 9 Tiefen-Stücke (3 pro Tiefe), verwandelte Erinnerungen.
- Bei „Grusel: sanft“ gibt es keine Lügen und keinen Verfolger.
- Test-Bot `tools/bots/tiefe.py`.

## Stand (12.12.2026) – Phase 3 Fundstücke neu (Version 1.4.0)
- 39 Fundstücke statt 150 (`src/data/finds.json`, Modelle in `src/world/findModels.js`): pro Zimmer ein Erinnerungsstück, ein Geschenk, eine Kuriosität. Sie liegen an den besten alten Fundorten, mit deren Bedingungen (nur beim Blinzeln, nur nach dem Zurückspulen …).
- Aufheben öffnet das Betrachten: Modell groß vor der Kamera, mit der Maus drehbar, ein Satz Text.
- Lobby: Schlüsselbrett hinter dem Tresen (13 Haken für die Erinnerungen), Vitrine an der rechten Wand (Geschenke oben, Kuriositäten unten). An der Vitrine nimmt man Kuriositäten in die Hand.
- Kuriositäten wirken in der Hand: Kompass zeigt zum nächsten Fund, Mondwasser leuchtet, Pantoffeln schneller, Schirm bremst Fallen, kalte Laterne dämpft das Brummen, Sanduhr spart Klarheit, Weizenglöckchen läutet bei jedem Schritt, Kassette spielt in der Lobby ein anderes Lied, Brille zeigt Verstecktes, Mondstein halbiert das Gewicht, Pausenklingel erlaubt Rennen in der Schule, Kristall bringt Rausch, Kopfhörer schalten die Musik ab.
- Geschenke an 8 Figuren (Portier, Angler, Archivar, Regenschirmfrau, Laternenanzünder, Schnecke, Fischgast, Kreidelehrer): eigene Sätze und Gegenleistungen (Portier nennt seinen Namen und verrät Zimmer 0, keine Gestalt mehr in Zimmer 5, keine Schritte in Zimmer 11, die Grauen drehen sich nicht mehr, kürzerer Schulflur, Schlafsand).
- Zimmer 0 (`room00.js`): Sind alle 13 Erinnerungen am Brett, wird es zur Tür. Dahinter das Kinderzimmer mit den 13 echten Dingen. Danach stehen sie im Filmende auf dem Fensterbrett, mit einer zusätzlichen letzten Szene.
- Alte Spielstände: alte Fundstücke werden zu Schlafsand (3 pro Stück), alte Belohnungen zu 10 Schlafsand.
- Test-Bot `tools/bots/funde.py`.

## Stand (12.12.2026) – Phase 2 komplett (Version 1.3.0)
- Filmende „Auschecken“ (`src/systems/checkoutFilm.js`): Rechnung mit echten Spielwerten und Unterschrift (E halten), Montage an der Uhr mit 12 Zimmerfarben und Tönen, Hotel räumt ab (Lichter gehen aus, Sterne, Regenschirmfrau im Gegenlicht an der Drehtür), Drehtür mit Rausch und Weiß, Morgen in Zimmer 13 als die Person am Schreibtisch (Fenster öffnen oder Laptop zuklappen), Abspann, Glocke, zurück in die Lobby. Geheimnis: Zettel nach echten 8 Stunden Pause.
- Neue Zähler: Blinzeln, Aufwachen.
- Weitere Momente: Zimmer 2 (Spiegelbild bleibt stehen, steht dann unter dir), Zimmer 9 (Lärm: alle Grauen drehen sich zugleich zu dir), Zimmer 12 (Überwältigung beim Betreten), Verweilen in Zimmer 3, 4, 7 (still stehen wird belohnt), Lobby (warmer Akkord nach Grusel-Zimmern).
- Test-Bot `tools/bots/film_ende.py` spielt das Filmende durch.

## Stand (12.12.2026) – Phase 2 Teil 1 fertig (Version 1.2.0)
- Regie-System `src/systems/director.js`: Stimmung je Ort (Farbe, Sättigung, Kontrast, Vignette, Korn), Grusel-Brummen, Rausch-Klangfläche, Stille vor dem Moment, Akzente (Staunen, Grusel, Erlösung), Schritte mit Richtung, Vertigo-Zoom, Kamera kippen, Rausch mit Farbwandern, Glühen und Bildatmen.
- Einstellungen: Grusel (sanft, normal, volle Nacht) und Schutz vor Lichtblitzen. Hinweis auf dem Titelbild.
- Schlüsselmomente: Zimmer 1 (Ton reißt ab, Staunen beim Kippen), Zimmer 5 (der Wartende kommt mit jedem Blinzeln näher), Zimmer 6 (Gestalt am Horizont kommt nur beim Gehen näher), Zimmer 7 (Walgesang baut Rausch auf), Zimmer 8 (Scheinwerfer hinter dir, jede Runde näher), Zimmer 10 (Garten blüht in Licht und Klang), Zimmer 11 (Schritte hinter dir, die stoppen, wenn du stoppst).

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
- Phase 5 Traumtiefe 4 bis 7: Zimmer verschmelzen, Zimmer 15 „Rückwärts“, vierte Wand, Tiefschlaf (endlos), Ende „Wach“.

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
