"""Traumtiefe 4 bis 7: verschmolzene Zimmer, Lobby auf dem Kopf, Zimmer 15, vierte Wand, Tiefschlaf, Ende „Wach“.
Aufruf: python tools/bots/tiefe2.py"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from testnetz import ensure_server, open_game, OUT
from playwright.sync_api import sync_playwright

srv = ensure_server()
try:
    with sync_playwright() as p:
        b, pg, errs = open_game(p)
        js = pg.evaluate; w = pg.wait_for_timeout
        shot = lambda n: pg.screenshot(path=os.path.join(OUT, f"tiefe2_{n}.png"))
        # Stimmungen aller Zimmer einsammeln
        js("__nr.save.depth=4; __nr.save.maxDepth=7; __nr.persist()")
        for r in range(1, 13):
            js(f"__nr.debugGoto('room{r}')"); w(500)
        print("Stimmungen gemerkt:", js("Object.keys(__nr.save.envCache||{}).length"))
        merged = []
        for r in range(1, 13):
            js(f"__nr.debugGoto('room{r}')"); w(300)
            m = js("__nr.mergeWith")
            if m: merged.append((r, m))
        print("Verschmolzen:", merged)
        if merged:
            js(f"__nr.debugGoto('room{merged[0][0]}')"); w(800); js("__nr.player.place([7,__nr.player.pos[1],__nr.player.pos[2]],__nr.player.yaw)"); w(900); shot("verschmolzen")
        js("__nr.debugGoto('lobby')"); w(1500); shot("lobby_kopf")
        print("Lobby auf dem Kopf:", js("__nr.upsideDown()"))
        js("__nr.enterPlace('garden')"); w(3500)
        print("Tür 15:", js("__nr.scene.interactables.some(i=>(typeof i.label==='function'?i.label():i.label)==='E – Zimmer 15')"))
        js("__nr.enterRoom(15)"); w(3500); print("Szene:", js("__nr.sceneName"), "Fundstücke:", js("__nr.scene.findTargets().length"))
        shot("zimmer15_a")
        js("__nr.player.place([3.6,0,-11],0); __nr.player.yaw=0; __nr.player.pitch=-0.15"); w(1500); shot("zimmer15_vase")
        js("__nr.collectItem('t4a')"); w(400)
        # Tiefe 5: vierte Wand
        js("__nr.save.depth=5; __nr.save.flags.ngGreet=true; __nr.persist(); __nr.debugGoto('lobby')"); w(1000)
        from_portier = set()
        for k in range(12):
            l = js("(()=>{ try { return (window.__portierLines||null) } catch(e){ return null } })()")
        js("__nr.debugGoto('room13')"); w(1500); shot("zimmer13_t5")
        js("__nr.menus.openPause()"); w(600); shot("pause_t5")
        print("Pause-Titel:", js("document.querySelector('#menu h2')?.textContent"), "/", js("document.querySelector('#menu .sub')?.textContent"))
        js("__nr.menus.closePause && __nr.menus.closePause()"); w(400)
        # Tiefe 6: Tiefschlaf
        js("__nr.save.depth=6; __nr.persist(); __nr.debugGoto('lobby')"); w(1200)
        print("Luke:", js("__nr.scene.interactables.some(i=>/Tiefschlaf/.test(typeof i.label==='function'?i.label():i.label))"))
        js("__nr.enterDeep()"); w(4000)
        print("Szene:", js("__nr.sceneName"), "Ebene:", js("__nr.save.deepLevel"), "Gesetze:", js("__nr.laws.actives.map(l=>l.id)"))
        shot("tiefschlaf_1")
        for lv in range(2, 6):
            js("__nr.deeper()"); w(3500)
        print("Ebene:", js("__nr.save.deepLevel"), "Bestwert:", js("__nr.save.deepBest"), "Fundstücke:", js("__nr.scene.findTargets().length"))
        shot("tiefschlaf_5")
        js("__nr.player.pitch=0.3"); w(600); shot("tiefschlaf_5b")
        # Tiefe 7: Ende Wach
        js("__nr.save.depth=7; __nr.persist(); __nr.debugGoto('room13')"); w(1500)
        print("Tiefen-Stücke:", js("__nr.depthPiecesFound()"), "/", js("__nr.depthPiecesTotal()"))
        js("for (const i of __nr.items.ofKind('depth')) __nr.save.items[i.id]=true; __nr.persist()")
        print("Tiefen-Stücke:", js("__nr.depthPiecesFound()"), "/", js("__nr.depthPiecesTotal()"))
        js("__nr.endingAwake()"); w(7000); shot("wach_a")
        print("Abspann läuft:", js("!document.getElementById('credits').classList.contains('hidden')"), "Flag:", js("!!__nr.save.flags.awake"))
        js("const r=document.querySelector('#credits .roll'); r && r.dispatchEvent(new Event('animationend'))"); w(1500); shot("wach_b")
        print("Wach-Text:", js("document.querySelector('#awake .t')?.textContent"))
        print("Fehler:", [e for e in errs if 'GL Driver' not in e][:8])
        b.close()
finally:
    if srv: srv.terminate()
