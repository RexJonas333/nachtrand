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
