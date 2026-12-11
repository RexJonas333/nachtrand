"""Testnetz Phase 0: stellt die Meldungen „Gegenstand schwebt“ und „Ende B tut nichts“ nach.
Aufruf: python tools/bots/bug_hand_ende.py"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from testnetz import ensure_server, open_game, OUT
from playwright.sync_api import sync_playwright

srv = ensure_server()
try:
    with sync_playwright() as p:
        b, pg, errs = open_game(p)
        js = pg.evaluate; wait = pg.wait_for_timeout
        # 1) Gegenstand in der Hand: Lobby, Blick geradeaus und nach unten
        js("__nr.debugGoto('lobby'); __nr.player.pitch = 0")
        wait(1200); pg.screenshot(path=os.path.join(OUT, "hand_gerade.png"))
        js("__nr.player.pitch = -0.9"); wait(600); pg.screenshot(path=os.path.join(OUT, "hand_unten.png"))
        print("Gegenstand:", js("__nr.save.heldItem"), "Hand-Modell vorhanden:", js("!!__nr.handMesh"))

        # 2) Ende B ohne 8 Stunden
        js("__nr.save.clockDigits=[1,2,3,4,5,6,7,8,9,10,11,12]; __nr.save.flags.door13=true; __nr.save.returns=3; __nr.persist(); __nr.enterRoom13()")
        wait(4500)
        print("Szene:", js("__nr.sceneName"))
        labels = js("__nr.scene.interactables.map(i => typeof i.label==='function' ? i.label() : i.label)")
        print("Aktionen in Zimmer 13:", labels)
        js("__nr.scene.interactables[0].use()"); wait(1500)  # Bildschirm berühren
        before = js("({scene: __nr.sceneName, unlocked: !!__nr.save.checkoutUnlocked, checkedOut: !!__nr.save.flags.checkedOut})")
        ib = js("__nr.scene.interactables.findIndex(i => /endB|auschecken|aufh/i.test(String(typeof i.label==='function' ? i.label() : i.label)))")
        lb = js("__nr.scene.interactables.map((i,k) => k + ': ' + (typeof i.label==='function' ? i.label() : i.label) + ' aktiv=' + i.enabled())")
        print("Nach Berühren:", lb)
        idx = js("__nr.scene.interactables.length - 1")
        js(f"__nr.scene.interactables[{idx}].use()"); wait(9000)
        after = js("({scene: __nr.sceneName, unlocked: !!__nr.save.checkoutUnlocked, checkedOut: !!__nr.save.flags.checkedOut, toast: document.getElementById('toast') ? document.getElementById('toast').textContent : null})")
        pg.screenshot(path=os.path.join(OUT, "ende_b_ohne_pause.png"))
        print("Ende B vorher:", before, "nachher:", after)
        if errs: print("Fehler im Browser:", errs[:5])
        b.close()
finally:
    if srv: srv.terminate()
