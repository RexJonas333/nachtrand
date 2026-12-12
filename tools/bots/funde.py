"""Fundstücke: In jedem Zimmer liegen 3 neue Fundstücke, Aufheben öffnet das Betrachten,
die Lobby zeigt sie am Schlüsselbrett und in der Vitrine, Geschenke lassen sich übergeben.
Aufruf: python tools/bots/funde.py"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from testnetz import ensure_server, open_game, OUT
from playwright.sync_api import sync_playwright

srv = ensure_server()
try:
    with sync_playwright() as p:
        b, pg, errs = open_game(p)
        js = pg.evaluate; w = pg.wait_for_timeout
        total = 0
        for r in range(1, 13):
            js(f"__nr.debugGoto('room{r}')"); w(700)
            n = js("(__nr.scene.findTargets ? __nr.scene.findTargets() : []).length")
            labels = js("__nr.scene.interactables.filter(i=>(typeof i.label==='function'?i.label():i.label)==='E – aufheben').length")
            total += n
            print(f"room{r}: Fundstücke {n}, Aufheben-Aktionen {labels}")
            if r == 7:
                js("__nr.scene.interactables.find(i=>(typeof i.label==='function'?i.label():i.label)==='E – aufheben').use()"); w(1200)
                pg.mouse.move(400, 300); w(300)
                pg.screenshot(path=os.path.join(OUT, "fund_betrachten.png"))
                print("   Betrachten offen:", js("!!__nr.inspect"), "Name:", js("__nr.inspect && __nr.inspect.it.name"))
                js("__nr.closeInspect()")
        print("Summe in Zimmern 1-12:", total)
        # alles finden, Lobby ansehen
        js("for (const it of __nr.items.list) __nr.items.collect(__nr.save, it.id); __nr.persist(); __nr.debugGoto('lobby')"); w(1500)
        js("__nr.player.place([0,0,-3.5],0); __nr.player.pitch=0.15; __nr.player.yaw=-0.55"); w(800)
        pg.screenshot(path=os.path.join(OUT, "lobby_brett.png"))
        js("__nr.player.place([5.2,0,5.2],0); __nr.player.yaw=Math.PI/2; __nr.player.pitch=-0.05"); w(800)
        pg.screenshot(path=os.path.join(OUT, "lobby_vitrine.png"))
        vit = js("__nr.scene.interactables.find(i=>/Gegenstand in die Hand|Vitrine/.test(typeof i.label==='function'?i.label():i.label))")
        js("__nr.scene.interactables.find(i=>/Gegenstand in die Hand/.test(typeof i.label==='function'?i.label():i.label)).use()"); w(600)
        print("In der Hand:", js("__nr.save.heldItem"), "Wirkung Kompass:", js("__nr.findEffect('finder')"))
        # Geschenk an den Portier
        ok = js("__nr.giveGift('portier')"); w(500)
        print("Geschenk an Portier:", ok, "Stufe:", js("__nr.giftLevel('portier')"), "Dialog:", js("__nr.dlg.active"))
        pg.screenshot(path=os.path.join(OUT, "geschenk_portier.png"))
        print("Fehler:", [e for e in errs if 'GL Driver' not in e][:6])
        b.close()
finally:
    if srv: srv.terminate()
