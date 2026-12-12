# Nachtrand

Ein surrealistisches Traum-Spiel im Browser. Du checkst in das Hotel Nachtrand ein, dessen Zimmer Traumlandschaften sind. Die Uhr in der Lobby steht auf 03:33, ihre Ziffern sind in die Zimmer geflohen. Bring sie zurück, dann kommt der Morgen. Oder?

Es gibt nichts zu gewinnen. Es gibt Türme, deren Schwerkraft kippt, einen See, der dich spiegelt, eine Stadt, die atmet, eine Autobahn im All, die eine Schleife ist, einen Wal mit Bahnhof im Bauch, eine Schule, deren Flur länger wird, wenn du rennst, und ein dreizehntes Zimmer, über das man hier nichts verraten sollte.

![Lobby](docs/screenshots/lobby.jpg)

| | |
|---|---|
| ![Zimmer 1](docs/screenshots/zimmer1.jpg) | ![Zimmer 2](docs/screenshots/zimmer2.jpg) |
| ![Zimmer 6](docs/screenshots/zimmer6.jpg) | ![Zimmer 7](docs/screenshots/zimmer7.jpg) |
| ![Zimmer 9](docs/screenshots/zimmer9.jpg) | ![Zimmer 10](docs/screenshots/zimmer10.jpg) |
| ![Zimmer 11](docs/screenshots/zimmer11.jpg) | ![Zimmer 12](docs/screenshots/zimmer12.jpg) |

## Was drin ist

- 13 Zimmer mit je einer eigenen Traumregel, drei Akten und zwei Enden
- 150 Fundstücke im Fundbüro, 25 Lore-Fragmente, die zusammen eine leise Geschichte erzählen
- 20 Traumgesetze (jede Nacht gilt eines, ab Neuem Spiel+ zwei), seltenes Traumwetter, ein wandernder Händler, ein Ereignis um 03:33 echter Uhrzeit
- 5 Fähigkeiten: Schweben, Blinzeln, Zurückspulen, Mit Dingen reden, Nach oben fallen
- 15 Hotel-Ausbauten, die sichtbar in der Lobby stehen
- Neues Spiel+ mit neu verteilten Ziffern
- Alles prozedural: Grafik, Texturen, Musik und Klänge entstehen im Code. Keine fremden Dateien.

## Spielen

**Als Programm (Windows):** `Nachtrand.exe` starten, oder selbst bauen: `npm install`, dann `npm start` oder `npm run dist`. Einzelheiten und Steam: [docs/steam.md](docs/steam.md).

**Online:** über GitHub Pages (siehe unten), sobald veröffentlicht.

**Lokal (Windows):** Das Spiel nutzt ES-Module und braucht deshalb einen lokalen Server. Ein Doppelklick auf `index.html` funktioniert nicht.

1. **Neues cmd-Fenster** öffnen und eingeben:
   ```
   cd /d C:\ClaudeChatProgram\Nachtrand
   python -m http.server 8000
   ```
   Dieses Fenster bleibt offen, solange du spielst.
2. Im Browser (Chrome, Edge oder Firefox) öffnen: `http://localhost:8000`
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
| F | nach oben fallen (an Stellen mit aufsteigenden Lichtern); noch einmal F: zurückfallen |
| E | benutzen, sprechen, Dialog weiter; mit Dingen reden (sobald freigeschaltet) |
| Tab | Notizbuch |
| Esc | Menü und Einstellungen |
| F3 | FPS-Anzeige |
| F9 | Debug-Menü, nur wenn die Adresse `?debug` enthält (z. B. `http://localhost:8000/?debug`) |

## Auf GitHub Pages veröffentlichen

Einmalig, mit installiertem [Git](https://git-scm.com/download/win). Alles in **einem neuen cmd-Fenster**:

1. Auf github.com unter dem Konto `RexJonas333` ein neues, leeres Repository `nachtrand` anlegen (ohne README, ohne Lizenz).
2. Im cmd-Fenster:
   ```
   cd /d C:\ClaudeChatProgram\Nachtrand
   git remote add origin https://github.com/RexJonas333/nachtrand.git
   git branch -M main
   git push -u origin main
   ```
3. Auf github.com im Repository: **Settings → Pages → Build and deployment → Source: Deploy from a branch**, Branch `main`, Ordner `/ (root)`, **Save**.
4. Nach ein bis zwei Minuten läuft das Spiel unter `https://rexjonas333.github.io/nachtrand/`.

Das cmd-Fenster kann danach geschlossen werden. Spätere Änderungen: `git add -A`, `git commit -m "…"`, `git push` im selben Ordner.

## Technik

- Reines HTML und JavaScript ohne Build-Schritt. Läuft auf jedem statischen Webserver.
- **Eigene kleine WebGL2-Engine statt Three.js** (`src/core/renderer.js`, `src/render/`). Sie braucht keine Abhängigkeiten, läuft offline und deckt genau ab, was das Spiel braucht: flache Low-Poly-Schattierung, farbiger Nebel, Himmel-Shader, Bloom, Tinten-Übergang, Bild im Bild.
- Musik und Klänge sind generativ (Web Audio).
- Inhalte (Fundstücke, Dialoge, Zimmer, Lore, Gesetze, Ausbauten) liegen als Daten in `src/data/`.
- Budget je Zimmer: unter 150 Draw Calls und 300.000 Dreiecken (höchster Wert: Zimmer 9 mit 171.000).

## Ordner

```
index.html
src/
  main.js, game.js, config.js
  core/      Mathe, Renderer, Eingabe, Physik, Spielstand, Zeit, Zufall, Texturen
  render/    Nachbearbeitung und Shader
  audio/     generative Musik und Klangeffekte
  systems/   Klarheit, Fundbüro, Uhr, Nacht-Ablauf, Traumgesetze, Traumwetter, Fähigkeiten
  world/     Lobby, Flur, Zimmer 1–13, Sonnenaufgang, gehaltene Gegenstände
  npc/       Portier, Bewohner, Dialoge
  ui/        HUD, Dialog, Notizbuch, Menüs, Debug, CSS
  data/      items.json, dialogues.json, rooms.json, lore.json, dreamLaws.json, upgrades.json
docs/screenshots/
tools/       automatische Durchläufe je Phase (Playwright), z. B. python tools/smoke_test6.py
```

## Lizenz

MIT, siehe `LICENSE`.
