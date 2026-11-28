# Nachtrand

Ein surrealistisches Traum-Spiel im Browser. Du checkst in das Hotel Nachtrand ein, dessen Zimmer Traumlandschaften sind. Die Uhr in der Lobby steht auf 03:33, ihre Ziffern sind in die Zimmer geflohen. Bring sie zurück, dann kommt der Morgen.

Stand: **Phase 4 – Akt II komplett** (Zimmer 1–9, Wendepunkt mit der Regenschirmfrau, Verblassen und Zurückgeben, Schweben, Blinzeln, Zurückspulen, Mit Dingen reden, 108 Fundstücke, 18 Lore-Fragmente).

## Starten (Windows)

Das Spiel nutzt ES-Module und muss deshalb über einen lokalen Server laufen. Ein Doppelklick auf `index.html` funktioniert nicht.

1. **Neues cmd-Fenster** öffnen und eingeben:
   ```
   cd /d C:\ClaudeChatProgram\Nachtrand
   python -m http.server 8000
   ```
   Dieses Fenster bleibt offen, solange du spielst.
2. Im Browser (Chrome oder Edge) öffnen: `http://localhost:8000`
3. Nach dem Spielen: im cmd-Fenster `Strg + C` drücken, dann kann das Fenster geschlossen werden.

Der Spielstand liegt im Browser (localStorage) und bleibt beim Neuladen erhalten.

## Steuerung

| Taste | Aktion |
|---|---|
| WASD / Pfeiltasten | laufen |
| Maus | umsehen (ins Bild klicken) |
| Umschalt | rennen |
| Leertaste | springen; im Fallen gedrückt halten: schweben (sobald freigeschaltet) |
| Q | blinzeln (in Zimmer 5: die Straßen ziehen um; sonst kurzer Sprung, sobald freigeschaltet) |
| R | zurückspulen (5 Sekunden, sobald freigeschaltet) |
| E | benutzen, sprechen, Dialog weiter; mit Dingen reden (sobald freigeschaltet) |
| Tab | Notizbuch |
| Esc | Menü und Einstellungen |
| F3 | FPS-Anzeige |
| F9 | Debug-Menü (nur mit `DEBUG = true` in `src/config.js`) |

## Technik

- Reines HTML und JavaScript ohne Build-Schritt.
- **Eigene kleine WebGL2-Engine statt Three.js** (`src/core/renderer.js`, `src/render/`). Three.js war in der Entwicklungsumgebung nicht herunterladbar. Die eigene Engine braucht keine Abhängigkeiten, läuft offline und deckt genau ab, was das Spiel braucht: flache Low-Poly-Schattierung, farbiger Nebel, Himmel-Shader, Bloom, Tinten-Übergang.
- Alle Grafiken, Texturen und Klänge sind prozedural. Es gibt keine fremden Assets.
- Inhalte (Fundstücke, Dialoge, Zimmer, Lore) liegen als Daten in `src/data/`.

## Ordner

```
index.html
src/
  main.js, game.js, config.js
  core/      Mathe, Renderer, Eingabe, Physik, Spielstand, Zeit, Zufall, Texturen
  render/    Nachbearbeitung und Shader
  audio/     generative Musik und Klangeffekte
  systems/   Klarheit, Fundbüro, Uhr, Nacht-Ablauf
  world/     Lobby, Flur, Zimmer, gehaltene Gegenstände
  npc/       Portier, Bewohner, Dialoge
  ui/        HUD, Dialog, Notizbuch, Menüs, Debug, CSS
  data/      items.json, dialogues.json, rooms.json, lore.json
tools/
  smoke_test.py   automatischer Durchlauf Phase 1 mit Screenshots (Playwright)
  smoke_test2.py  automatischer Durchlauf Phase 2
  smoke_test3.py  automatischer Durchlauf Phase 3
  smoke_test4.py  automatischer Durchlauf Phase 4 (Zimmer 6–9, Wendepunkt, Zurückgeben)
```

## Lizenz

MIT, siehe `LICENSE`.
