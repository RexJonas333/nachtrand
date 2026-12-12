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

## Phase 7: Multiplayer komplett

### Weg 2: übers Internet (WebRTC)
- `src/net/webrtc.js`. Code mit 6 Buchstaben = Internet, 4 Buchstaben = dieser PC.
- Vermittler für den Aufbau: öffentlicher PeerJS-Dienst (`0.peerjs.com`). Der Gastgeber meldet sich dort als `nachtrand-<CODE>` an, Gäste schicken ihm ein Angebot. Danach laufen die Daten direkt zwischen den Browsern.
- Zwei Kanäle: Bewegung schnell und ungeordnet (darf verloren gehen), alles andere sicher und geordnet.
- STUN-Server von Google für den Weg durch Router. Ohne TURN-Server klappt die Verbindung in manchen Netzen nicht (etwa 10 bis 20 Prozent, typisch bei Mobilfunk und Firmennetzen). Steam Networking (Phase 11) hat dieses Problem nicht.
- Test auf einem PC: `__nr.net.signal = 'local'` nutzt WebRTC mit einem lokalen Vermittler.

### Geteilte Rätsel
- Rätselzustände im Spielstand (Schalter, Ziffern, Namen im Archiv, Funde) teilen sich über den Weltzustand.
- Aktionen mit `shared: true` laufen bei allen im selben Zimmer mit: Schublade in Zimmer 4, Summblumen und Summsteine in Zimmer 10. Schlüssel ist die Position der Aktion.
- Persönlich bleiben: Blinzeln, Zurückspulen, Gespräche, Fahrten (Riesenrad), Kopfüber-Fallen.

### Zwillingsstellen (`src/systems/coop.js`)
In jedem Zimmer 1 bis 12 eine Stelle, die nur zu zweit geht. Drei Arten:
- Platten (Zimmer 1, 5, 7, 10): auf beiden Lichtplatten gleichzeitig stehen.
- Blick (Zimmer 2, 4, 8, 11): zu zweit gleichzeitig in den Lichtkern schauen.
- Glocken (Zimmer 3, 6, 9, 12): zwei verschiedene läuten kurz nacheinander.
Belohnung: ein Zwillingsstück (12 neue Fundstücke der Art „Zu zweit“) mit einer Geschichte über den zweiten Träumer, dazu ein gemeinsamer Moment (Staunen, Rausch).
Die Stellen werden beim Laden in der Nähe des Startpunkts gesucht (freier Boden auf gleicher Höhe, im Flur hintereinander).

### Grusel zu zweit, Echo, Hindernis
- In Grusel-Zimmern verliert man sich alle 40 bis 70 Sekunden für 14 bis 26 Sekunden: Die anderen sind unsichtbar, man hört nur Schritte aus wechselnden Richtungen. Wer sich danach auf 4 Meter nähert, bekommt die Erlösung. Bei „Grusel: sanft“ aus.
- Zurückspulen und Blinzeln der anderen hinterlassen ein verblassendes Nachbild.
- Andere Spieler sind Hindernisse (außer kopfüber und während der Trennung).

### Tests
- `python tools/bots/koop2.py`: WebRTC auf einem PC, alle 12 Zwillingsstellen, geteilte Aktion, Echo, Trennung, Hindernis.

## Noch offen
- Echter Test übers Internet: Der Vermittler ist von hier aus nicht erreichbar.
- Eigener TURN-Server für schwierige Netze (oder gleich Steam Networking).
