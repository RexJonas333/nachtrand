"""Traumtiefe 1 bis 3: Lobby-Schild, Wintergarten, Mutationen, neue Gesetze, Zimmer 14, Lügen, Verfolger.
Aufruf: python tools/bots/tiefe.py"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from testnetz import ensure_server, open_game, OUT
from playwright.sync_api import sync_playwright

srv = ensure_server()
try:
    with sync_playwright() as p:
        b, pg, errs = open_game(p)
        js = pg.evaluate; w = pg.wait_for_timeout
        shot = lambda n: pg.screenshot(path=os.path.join(OUT, f"tiefe_{n}.png"))
        js("__nr.save.depth=2; __nr.save.maxDepth=3; __nr.persist(); __nr.debugGoto('lobby')"); w(1200)
        js("__nr.player.place([-4.5,0,-4.8],0); __nr.player.yaw=-1.1; __nr.player.pitch=0.1"); w(700); shot("lobby2")
        print("Wintergarten-Tür:", js("__nr.scene.interactables.some(i=>/Wintergarten/.test(typeof i.label==='function'?i.label():i.label))"))
        js("__nr.enterPlace('garden')"); w(3500); print("Szene:", js("__nr.sceneName"), "Fundstücke:", js("__nr.scene.findTargets().length"))
        js("__nr.player.pitch=-0.1"); w(800); shot("garten")
        for r in (3, 6, 9):
            js(f"__nr.debugGoto('room{r}')"); w(900)
            m = js("__nr.mutations ? [__nr.mutations.props.length, __nr.mutations.islands.length] : null")
            print(f"room{r} Mutationen (Möbel, Inseln):", m, "Farbe verschoben:", js("__nr.director.hueShift.toFixed(2)"))
            if r == 3 and m and m[0]:
                js("const p=__nr.mutations.props[0]; __nr.player.place([p[0]+4,p[1],p[2]],0); __nr.player.yaw=Math.PI/2; __nr.player.pitch=-0.1"); w(800); shot("mutation_r3")
        # neue Gesetze im Pool
        js("__nr.save.nights += 1; __nr.refreshNight()")
        seen = set()
        for k in range(40):
            js("__nr.save.nights += 1; __nr.refreshNight()")
            seen.update(js("__nr.night.laws.map(l=>l.id)"))
        print("Neue Gesetze gesehen:", sorted(x for x in seen if x in ('mirrorWorld','echoSteps','skyBelow')))
        js("__nr.laws.set([{id:'mirrorWorld',text:''}]); __nr.debugGoto('room4')"); w(1200); shot("spiegelwelt")
        js("__nr.laws.set(null)")
        # Tiefe 3
        js("__nr.save.depth=3; __nr.persist(); __nr.enterPlace('garden')"); w(3500)
        print("Tür 14:", js("__nr.scene.interactables.some(i=>(typeof i.label==='function'?i.label():i.label)==='E – Zimmer 14')"))
        js("__nr.enterRoom(14)"); w(3500); print("Szene:", js("__nr.sceneName"), "Fundstücke:", js("__nr.scene.findTargets().length"))
        w(2500); shot("zimmer14_a")
        pg.keyboard.down('w'); w(5000); pg.keyboard.up('w'); w(1500); shot("zimmer14_b")
        js("__nr.player.yaw=Math.PI"); w(1500); shot("zimmer14_c")
        # Verfolger in der Lobby nach einem Grusel-Zimmer
        js("__nr.debugGoto('room11')"); w(800); js("__nr.debugGoto('lobby')"); w(1200)
        print("Verfolger angelegt:", js("__nr.scene.drawables.some(d=>d.unlit && d.visible && Math.abs(d.model[12])>5)"))
        lies = 0
        for k in range(30):
            l = js("(function(){ const {lieLabel}=window.__depthMod||{}; return null })()")
        print("Fehler:", [e for e in errs if 'GL Driver' not in e][:6])
        b.close()
finally:
    if srv: srv.terminate()
