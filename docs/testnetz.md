# Testnetz

Automatische Prüfungen für Nachtrand. Sie laufen im Browser ohne Grafikkarte (Chrome mit SwiftShader) und nutzen dieselbe Physik wie das Spiel.

## Bots

| Datei | Prüft |
|---|---|
| `tools/bots/testnetz.py` | Jedes Zimmer: Aufwachen-Tür vorhanden, Weg vom Start zur Tür, Sackgassen, Objekte ohne Kollision. Schreibt `test-shots/testnetz/bericht.json` und eine Karte pro Zimmer. |
| `tools/bots/bug_hand_ende.py` | Hand mit Gegenstand (Bilder), Ende „Auschecken“ ohne Pause. |
| `tools/bots/geister_bilder.py` | Bilder der gemeldeten Objekte ohne Kollision, zum Prüfen von Hand. |
| `tools/bots/analyse.js` | Wird im Browser geladen: Erreichbarkeit, Kollisions-Suche, Karte. |
| `tools/smoke_test*.py` | Die alten Rauchtests der Phasen 1 bis 6. |

Aufruf aus dem Projektordner, zum Beispiel `python tools/bots/testnetz.py` oder nur einzelne Zimmer: `python tools/bots/testnetz.py room6 room8`. Der Bot startet bei Bedarf selbst einen Server auf Port 8000.

## So arbeitet der Sackgassen-Test

Vom Startpunkt aus probiert der Bot von jedem Landepunkt acht Richtungen mit drei Bewegungen: gehen, springen, Anlauf-Sprung. Jeder erreichte Landepunkt wird ein Knoten. Danach sucht er rückwärts von der Aufwachen-Tür: Jeder Knoten, von dem kein Weg zur Tür führt, ist eine Sackgasse. In offenen Welten stoppt er nach 6.000 Knoten. Unerforschte Ränder zählen nicht als Sackgasse.

Grenzen: Bewegliche Teile (Gondeln, Ebbe, Blinzel-Pläne, Schwerkraft kippen) kennt der Test nicht. Solche Wege prüfen die Rauchtests.

## So arbeitet der Kollisions-Test

Der Bot schreibt beim Bau eines Zimmers jedes Grafikteil mit. Ein Teil gilt als verdächtig, wenn es mindestens 0,5 m breit und tief ist, in Körperhöhe neben begehbarem Boden steht und sein Kern keinen Collider berührt. Ausgenommen: Bildtafeln und Glitzer (Fundstücke), leuchtende Teile, Lichtsäulen, Böden und Kulissen über 40 m.

## Stand nach Phase 1 (11.12.2026)

| Zimmer | Aufwachen-Türen | Start → Tür | Sackgassen | Ohne Kollision |
|---|---|---|---|---|
| 1 | 2 | ja | 0 | 0 |
| 2 | 1 (neu) | ja | 0 | 0 |
| 3 | 1 (neu) | ja | 0 | 0 |
| 4 | 1 (neu) | ja | 0 | 1 (treibender Sessel, gewollt) |
| 5 | 1 (neu) | ja | 0 | 1 (Schatten des Laternenanzünders, gewollt) |
| 6 | 2 (beide neu) | ja | 0 | 0 |
| 7 | 3 | ja | 0 | 0 |
| 8 | 2 (Eingang neu) | ja | 0 | 0 |
| 9 | 1 | ja | 0 | 0 |
| 10 | 1 | ja | 0 | 0 |
| 11 | 1 | ja | 0 | 0 |
| 12 | 1 | ja | 0 | 0 |

Vor Phase 1 hatten die Zimmer 2 bis 6 keine Aufwachen-Aktion, und Zimmer 8 hatte nur die Tür hinter der Ausfahrt.
