# Desktop-Fassung und Steam (Phase 11)

## Was es gibt
- `electron/main.cjs`: Fenster, eigenes Schema `app://` (ES-Module wie im Browser), Spielstand als Datei, nur eine Instanz.
- `electron/preload.cjs`: Brücke `window.nachtrandNative` (Spielstand, Vollbild, Beenden, Steam).
- `electron/steam.cjs`: steamworks.js. Alles optional: Ohne Steam läuft das Spiel normal weiter.
- `src/systems/achievements.js`: 21 Erfolge. Auf Steam meldet Steam sie, sonst eine kleine Einblendung im Spiel.
- `src/net/steamTransport.js`: Mehrspieler über Steam (Lobby nur für Freunde, Einladung über das Steam-Overlay, Daten über Steam Networking). Gleiche Sitzungslogik wie Browser und WebRTC.
- Spielstand: `%APPDATA%\Nachtrand\spielstand\nachtrand.json` und in der Steam Cloud (`nachtrand.json`). Beim Start gewinnt der neuere.

## Auf dem eigenen PC bauen (Windows)
Voraussetzung: Node.js LTS von nodejs.org.
Neues cmd-Fenster öffnen:
```
cd C:\Pfad\zu\nachtrand
npm install
npm start
```
`npm start` öffnet das Spiel als Programm (zum Testen). Fenster mit dem Spiel schließen, dann im selben cmd-Fenster:
```
npm run dist
```
Ergebnis in `dist\`: `Nachtrand-Setup-1.12.0.exe` (Installer, mit Symbol) und `win-unpacked\Nachtrand.exe`. Danach kann das cmd-Fenster geschlossen werden.

## Testen mit Steam, bevor es eine eigene App-ID gibt
- `steam_appid.txt` enthält `480`. Das ist Steams Testspiel „Spacewar“. Damit funktionieren Lobby, Einladen und Overlay schon jetzt.
- Steam muss laufen. Beide starten zuerst Nachtrand.exe, dann: Esc → Geteilte Nacht → „Freunde über Steam einladen“. Der Freund nimmt die Einladung im Steam-Overlay (Umschalt+Tab) oder im Steam-Chat an.
- Erfolge und Steam Cloud funktionieren erst mit der eigenen App-ID.

## Schritte bei Steam (Steamworks)
1. Steamworks-Konto anlegen und die App-Gebühr bezahlen (100 US-Dollar je Spiel, wird nach 1.000 US-Dollar Umsatz erstattet).
2. App anlegen. Die App-ID in `steam_appid.txt` eintragen und neu bauen.
3. **Erfolge** anlegen (App-Admin → Statistiken und Erfolge). Die API-Namen müssen genau so lauten:

| API-Name | Name | Beschreibung |
|---|---|---|
| ERSTE_NACHT | Die erste Nacht | Wache zum ersten Mal auf. |
| ERSTE_ZIFFER | Zwölf fehlen | Bring die erste Ziffer zurück an die Uhr. |
| ALLE_ZIFFERN | Die Uhr ist vollständig | Bring alle zwölf Ziffern zurück. |
| ENDE_ERWACHEN | Wieder da | Erlebe das erste Ende. |
| AUSGECHECKT | Ausgecheckt | Unterschreib die Rechnung und geh hinaus in den Morgen. |
| ACHT_STUNDEN | Acht Stunden | Lass los, bevor du gehst. |
| KINDERZIMMER | Hinter dem Schlüsselbrett | Finde das Zimmer, das es nie gab. |
| TIEFE_3 | Tiefer | Erreiche Traumtiefe 3. |
| TIEFE_7 | Ganz unten | Erreiche Traumtiefe 7. |
| TIEFSCHLAF_10 | Zehn Etagen unter dem Schlaf | Erreiche Ebene 10 im Tiefschlaf. |
| WACH | Wach | Erlebe das dritte Ende. |
| RUECKWAERTS | Rückwärts | Betritt Zimmer 15. |
| ERINNERUNGEN | Was es wirklich war | Finde alle Erinnerungen. |
| KURIOSITAETEN | Sammler | Finde alle Kuriositäten. |
| GESCHENKE | Für jeden etwas | Verschenke alle Geschenke. |
| TIEFENSTUECKE | Bodensatz | Finde alle Tiefen-Stücke. |
| GETEILTE_NACHT | Nicht allein | Träume eine Nacht zusammen mit jemandem. |
| ZU_ZWEIT | Zu zweit | Löse eine Zwillingsstelle. |
| ZWILLINGE | Das Zelt aus Decken | Löse alle zwölf Zwillingsstellen. |
| WIEDERGEFUNDEN | Da bist du ja | Finde jemanden wieder, den du im Dunkeln verloren hast. |
| FUNDBUERO | Fundbüro | Hebe insgesamt 60 Fundstücke auf. |
4. **Steam Cloud** einschalten (App-Admin → Steam Cloud): Byte-Kontingent 1 MB, Dateien 10. Das Spiel schreibt `nachtrand.json` selbst über die Cloud-Schnittstelle.
5. **Rich Presence**: Für „Spiel beitreten“ in der Freundesliste nutzt das Spiel den Schlüssel `connect`. Dafür ist nichts einzurichten.
6. **Depot hochladen** (SteamPipe): Inhalt = der Ordner `dist\win-unpacked`. Startoption: `Nachtrand.exe`. `steam_appid.txt` gehört nicht in das veröffentlichte Depot.
7. Shop-Seite: Bilder in `store/` (neu erzeugen: `python tools/bots/shop.py shots`, `hero`, `studio`, dann `python tools/shop_bilder.py`). Texte, Tags, Systemanforderungen, Preis und Trailer-Drehbuch im Dokument „Nachtrand – Steam-Shopseite“.

## Was ohne eigene App-ID noch nicht geprüft werden konnte
- Erfolge in Steam und Steam Cloud (brauchen die eigene App-ID).
- Einladung von PC zu PC über Steam (braucht zwei Steam-Konten). Der Netzcode dahinter ist mit nachgebildetem Steam getestet (`node tools/tests/steam_test.mjs`).

## Tests
- `python tools/bots/desktop.py`: startet die Electron-Fassung unter Linux (Xvfb) und prüft Start, Spielstand-Datei, Erfolge, Neustart.
- `node tools/tests/steam_test.mjs`: Steam-Mehrspieler mit nachgebildeter Steam-Brücke.
