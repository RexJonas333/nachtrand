# Engine (Phase 8): Three.js

## Was sich geändert hat
- `vendor/three/` enthält Three.js r187 (MIT-Lizenz, Datei `LICENSE`). Kein Build-Schritt, keine Internetverbindung nötig.
- `src/core/renderer.js` zeichnet jetzt über Three.js (`WebGLRenderer`, `BufferGeometry`, `RawShaderMaterial`, Render-Ziele, Zeichenreihenfolge, Statistik).
- `src/render/postfx.js` nutzt Three.js-Render-Ziele (HalfFloat) für Leuchten und Nachbearbeitung.
- Die Shader sind dieselben wie vorher (GLSL 3). Dadurch sieht das Spiel gleich aus. Vergleich: `python tools/bots/bilder.py neu` gegen die Bilder in `test-shots/testnetz/bilder_alt/`.
- Die Schnittstelle für Zimmer und Spiel blieb gleich: `mesh(geo)`, `texFromCanvas`, `drawScene`, `post.offscreen`. Kein Zimmer musste umgebaut werden (außer dem Bild im Bild in Zimmer 13).

## Warum so
Ein Wechsel in einem Schritt auf Three.js-Materialien hätte jedes Zimmer anders aussehen lassen. Jetzt läuft das Spiel auf Three.js und sieht gleich aus.
Die Grafik-Phasen tauschen danach Zimmer für Zimmer die Materialien (Licht, Schatten, Umgebungsverdeckung), mit Vergleichsbildern.

## Eingabe (`src/core/input.js`)
- Alle Aktionen frei belegbar (Pausenmenü → Steuerung). Belegte Tasten werden getauscht, nie doppelt vergeben.
- Gamepad (Standardbelegung): linker Stick gehen, rechter Stick umsehen, A springen/schweben, X benutzen, B blinzeln, Y zurückspulen, LB nach oben fallen, RB oder Select Notizbuch, Trigger rennen, Start Menü.
- Menüs mit dem Gamepad: Steuerkreuz wählt, links/rechts verstellt, A bestätigt (`src/ui/padNav.js`).
- Aufforderungen zeigen die richtige Taste („G – aufheben“, mit Gamepad „X – aufheben“).

## Barrierefreiheit
- Untertitel für Geräusche (Schritte mit Richtung, Dröhnen, Akkorde).
- Textgröße normal, groß, sehr groß.
- Texte mit dunklem Hintergrund.
- Weiterhin: weniger Bewegung, Schutz vor Lichtblitzen, Grusel sanft, Rennen umschalten, Blick umkehren.

## Test
`python tools/bots/eingabe.py`

# Grafik I (Phase 9)

## Neu in der Darstellung
- **Weiche Schatten** der Hauptlichtquelle (Sonne, Mond, Kronleuchter): Schattenkarte um die Kamera, gestreute Stichproben, am Rand ausgeblendet, nie ganz schwarz. Jede Szene kann `scene.shadow = { range }` setzen oder `false`.
- **Umgebungsverdeckung** (Bildraum, halbe Auflösung): Ecken, Fugen und Kontaktstellen unter Möbeln werden weich dunkler. Je Szene abschwächbar mit `scene.ao`.
- **Bis zu 8 Lampen** gleichzeitig (die nächsten zur Kamera), mit weicherem, natürlicherem Abfall.
- **Randlicht**: Kanten leuchten leicht in der Himmelsfarbe (`scene.rim`).
- **Leuchten in drei Weiten** (eng, mittel, weit) statt einer.
- **Kantenglättung (FXAA)** auf dem fertigen Bild.
- Gegenstand in der Hand: eigener Tiefenbereich ganz vorn, damit die Tiefe der Welt für die Umgebungsverdeckung erhalten bleibt.

## Qualitätsstufen (`src/config.js`)
| Stufe | Auflösung | Schatten | Verdeckung | Leuchten | Glättung |
|---|---|---|---|---|---|
| niedrig | 60 % | aus | aus | aus | aus |
| mittel | 85 % | 1024, 8 Proben | 0,6 | 3 Weiten | an |
| hoch | 100 % | 2048, 16 Proben | 0,8 | 3 Weiten | an |

## Lobby, Flur, Zimmer 0 bis 6 (`src/world/detail.js`)
- Lobby: Kronleuchter als Hauptlicht, Stuck- und Sockelleiste, vier Wandleuchten mit echtem Licht, zwei Palmen.
- Flur: zwei zusätzliche Deckenlichter.
- Zimmer 0: Fenster mit Mondlicht und Vorhang, Kissen, Teddy, Bauklötze, kleiner Tisch mit Stiften.
- Zimmer 1 bis 6: Licht neu abgestimmt (Zimmer 2, 4), Schattenreichweite je Zimmer, Kleinkram am Boden: Salzkristalle (1), Gras, Laub, Pilze, Steine (3), lose Seiten und Knöpfe (4), Pfützen, Zeitungen, Pflaster (5), Kiesel, trockenes Gras, Zahnräder (6).
- Vergleichsbilder: `python tools/bots/bilder.py <name>` und `test-shots/testnetz/bilder_alt/`.

# Grafik II (Phase 10)
- **Lichtstrahlen** (Gottesstrahlen): helle Bildteile werden zur Sonne hin verwischt, davor stehende Dinge schneiden dunkle Streifen hinein. Stärke je Ort (`scene.shafts`): Wald, Weizen, Rückwärts-Straße, Mondgarten, Sonnenaufgang, Morgen in Zimmer 13. Bei „Schutz vor Lichtblitzen“ schwächer, bei „niedrig“ aus.
- **Sonnenaufgang** neu: Die Sonne steigt in 50 Sekunden, Rot wird Gold, Nebelbänke lösen sich auf, Sterne verblassen, Schatten werden kürzer.
- **Licht abgestimmt**: Archiv (Zimmer 9), Schulflur (Zimmer 11), weiße Ebene (Zimmer 14, jetzt mit leisen Schatten).
- **Kleinkram am Boden**: Mohn und Kornblumen (7), Katzenaugen und Laub (8), Karteikarten und Bücherstapel (9), leuchtende Kiesel und Mondblumen (10), Papierkugeln und Kreide (11), Rosenblätter (12), Zeitungen und Pfützen (15), Laub, Blütenblätter und Pfützen im Wintergarten.
- Zimmer 13 (Schlafzimmer) und Zimmer 14 bleiben bewusst leer.
