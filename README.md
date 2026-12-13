# Nachtrand

Ein surrealistisches Traum-Spiel im Browser. Du checkst in das Hotel Nachtrand ein, dessen Zimmer Traumlandschaften sind. Die Uhr in der Lobby steht auf 03:33, ihre Ziffern sind in die Zimmer geflohen. Bring sie zurück, dann kommt der Morgen. Oder?

Es gibt nichts zu gewinnen. Es gibt Türme, deren Schwerkraft kippt, einen See, der dich spiegelt, eine Stadt, die atmet, eine Autobahn im All, die eine Schleife ist, einen Wal mit Bahnhof im Bauch, eine Schule, deren Flur länger wird, wenn du rennst, und ein dreizehntes Zimmer, über das man hier nichts verraten sollte.

![Lobby](docs/screenshots/lobby.jpg)

| | |
|---|---|
| ![Zimmer 1](docs/screenshots/zimmer1.jpg) | ![Zimmer 3](docs/screenshots/zimmer3.jpg) |
| ![Zimmer 6](docs/screenshots/zimmer6.jpg) | ![Zimmer 7](docs/screenshots/zimmer7.jpg) |
| ![Zimmer 10](docs/screenshots/zimmer10.jpg) | ![Zimmer 12](docs/screenshots/zimmer12.jpg) |
| ![Zimmer 14](docs/screenshots/zimmer14.jpg) | ![Zimmer 15](docs/screenshots/zimmer15.jpg) |

## Was drin ist

- 15 Traumzimmer, ein Wintergarten, ein Kinderzimmer, das es nie gab, und ein endloser Tiefschlaf
- Drei Enden („Wieder da“, „Ausgecheckt“, „Wach“) und ein Geheimnis nach acht Stunden
- Sieben Traumtiefen: Jeder Durchgang wird fremder (verschmolzene Zimmer, Lobby auf dem Kopf, die vierte Wand bricht)
- 69 Fundstücke mit Modell: Erinnerungen, Geschenke für die Gäste, Kuriositäten mit kleinen Kräften, Tiefen-Stücke, Zwillingsstücke
- 43 Lore-Texte, 23 Traumgesetze, Traumwetter, ein Ereignis um 03:33 echter Uhrzeit
- Mehrspieler bis zu vier: zwei Fenster auf einem PC, übers Internet (WebRTC) oder über Steam; zwölf Zwillingsstellen, die nur zu zweit gehen
- 21 Erfolge, Fotomodus (F10), Gamepad, frei belegbare Tasten, Untertitel für Geräusche
- Alles prozedural: Grafik, Texturen, Musik und Klänge entstehen im Code.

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

Alle Tasten lassen sich im Menü unter „Steuerung“ neu belegen. Gamepad: linker Stick gehen, rechter Stick umsehen, A springen, X benutzen, B blinzeln, Y zurückspulen, LB nach oben fallen, RB Notizbuch, Trigger rennen, Start Menü.

| Taste | Aktion |
|---|---|
| WASD / Pfeiltasten | laufen |
| Maus | umsehen (ins Bild klicken) |
| Umschalt | rennen |
| Leertaste | springen; im Fallen gedrückt halten: schweben (sobald freigeschaltet) |
| Q | blinzeln |
| R | zurückspulen (sobald freigeschaltet) |
| F | nach oben fallen (an Stellen mit aufsteigenden Lichtern) |
| E | benutzen, sprechen, Dialog weiter |
| Tab | Notizbuch |
| Esc | Menü, Einstellungen, Geteilte Nacht |
| F3 | Bildrate |
| F10 | Fotomodus (alle Anzeigen aus) |
| F11 | Vollbild |
| F9 | Debug-Menü, nur mit `?debug` in der Adresse |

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

- HTML und JavaScript ohne Build-Schritt, Grafik über **Three.js r187** (`vendor/three/`, MIT) mit eigenen Shadern: weiche Schatten, Umgebungsverdeckung, Lichtstrahlen, Leuchten, Kantenglättung. Einzelheiten: [docs/engine.md](docs/engine.md).
- Netzcode mit Gastgeber und Gästen, austauschbarer Übertragungsweg: [docs/kern.md](docs/kern.md).
- Desktop-Fassung mit Electron und Steam über steamworks.js: [docs/steam.md](docs/steam.md).
- Musik und Klänge sind generativ (Web Audio). Inhalte liegen als Daten in `src/data/`.

## Ordner

```
index.html
electron/    Desktop-Programm (Fenster, Spielstand-Datei, Steam)
src/
  core/      Mathe, Renderer (Three.js), Eingabe, Physik, Spielstand, Weltzustand, Ereignisse
  render/    Nachbearbeitung und Shader
  audio/     generative Musik und Klangeffekte
  systems/   Regie, Traumtiefen, Fundbüro, Erfolge, Zwillingsstellen, Traumgesetze, Fähigkeiten
  net/       Geteilte Nacht: Sitzung, Übertragungswege (lokal, WebRTC, Steam), andere Träumende
  world/     Lobby, Zimmer 0–15, Wintergarten, Tiefschlaf, Sonnenaufgang, Studio, Einzelheiten
  npc/       Portier, Bewohner
  ui/        HUD, Dialog, Notizbuch, Menüs, Einstellungen, Gamepad-Menüs
  data/      Fundstücke, Dialoge, Zimmer, Lore, Traumgesetze, Ausbauten
vendor/three/  Three.js
store/       Steam-Shopbilder, Bildschirmfotos, Erfolgs-Symbole
tools/       Tests (Playwright, Node) und Bildwerkzeuge
```

## Lizenz

MIT, siehe `LICENSE`.
