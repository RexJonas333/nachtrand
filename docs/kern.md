# Kern-Schicht und Geteilte Nacht (Phase 6)

## Aufbau

```
src/core/world.js      Weltzustand: welcher Teil des Spielstands allen gehört, Unterschiede, Einspielen, Regeln für Gäste
src/core/events.js     Ereignis-Bus (game.events)
src/net/transport.js   Übertragungswege. Heute: LocalTransport (BroadcastChannel, zwei Fenster auf einem PC)
src/net/session.js     Netzcode: Gastgeber und Gäste, Bewegung, Weltzustand, Ereignisse
src/net/avatars.js     Die anderen Träumenden: Figur, Gegenstand, weiche Bewegung, Name
src/ui/netUI.js        Bedienung im Pausenmenü und auf dem Titelbild, Anzeige oben rechts, Meldungen
```

### Weltzustand und persönlicher Zustand
- **Welt** (gilt für alle): Nacht, Seed, Tiefe, Gesetz, Ziffern an der Uhr, Fundstücke, Lore, Schalter (flags), Ausbauten, Fähigkeiten, Rückgaben.
- **Persönlich**: Gegenstand in der Hand, getragene Ziffer, Schlafsand, Einstellungen, Statistik, Spielzeit.
- Die Liste steht in `WORLD_KEYS`. Was nur der Gastgeber ändern darf (Nacht, Seed, Tiefe …), steht in `HOST_ONLY`.

### Ereignisse
Das Spiel meldet, was passiert, ohne zu wissen, wer zuhört:
`scene` (Ort gewechselt), `find` (Fundstück), `ability` (Zurückspulen, Blinzeln), `ending` (ein Ende beginnt).
Der Netzcode hört zu und verteilt. Später hören auch Steam-Erfolge und Rich Presence auf dieselben Ereignisse.

### Netzcode
- Stern: Gast → Gastgeber → alle. Der Gastgeber entscheidet.
- Bewegung 20-mal pro Sekunde, Weltzustand als Unterschied 4-mal pro Sekunde, alle 5 Sekunden komplett.
- Änderungen eines Gastes gehen als Absicht an den Gastgeber. Er nimmt nur an, was ein Gast ändern darf. Gefundenes bleibt gefunden, eingesetzte Ziffern werden vereinigt.
- Ein Gast schreibt während der geteilten Nacht nichts in seinen Spielstand. Beim Verlassen kommen Fundstücke, Lore und Fähigkeiten in den eigenen Spielstand.
- Wacht der Gastgeber auf, beginnt für alle eine neue Nacht. Wacht ein Gast auf, landet er in der Lobby, die Nacht bleibt.
- Nach 6 Sekunden ohne Nachricht gilt ein Spieler als gegangen. Fenster im Hintergrund senden über einen Zeitgeber weiter.
- Höchstens 4 Spieler. Gleiche Namen werden durchnummeriert.

## Selbst testen (ein PC)
1. Spiel öffnen, spielen, `Esc` → **Geteilte Nacht** → **Nacht teilen**. Der Code erscheint oben rechts und im Menü.
2. Zweites Fenster mit derselben Adresse öffnen (nicht inkognito). Auf dem Titelbild den Code eingeben → **Einer Nacht beitreten**.
3. Fenster nebeneinander legen. Klick in ein Fenster steuert dieses.

## Tests
- `node tools/tests/kern_test.mjs`: Weltzustand und Netzcode mit drei Spielern, ohne Browser.
- `python tools/bots/koop.py`: zwei echte Fenster, Beitreten, Sehen, Fund, neue Nacht, Verlassen.

## Noch nicht (Phase 7)
- Weg 2: WebRTC über das Internet, mit kleinem Vermittlungsdienst.
- Rätselzustände innerhalb der Zimmer gemeinsam (heute teilt sich der Spielstand, nicht der Zustand eines laufenden Rätsels).
- Koop-Rätsel, Grusel zu zweit, Echo von Zurückspulen und Blinzeln, Gast-Fortschritt bei Enden.
