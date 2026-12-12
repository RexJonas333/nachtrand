"""Geteilte Nacht auf einem PC: zwei Fenster, ein Gastgeber, ein Gast.
Prüft Beitreten, gegenseitiges Sehen, gemeinsames Zimmer, geteilten Fund, neue Nacht, Verlassen.
Aufruf: python tools/bots/koop.py"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from testnetz import ensure_server, OUT
from playwright.sync_api import sync_playwright

URL = "http://localhost:8000/index.html?debug"
srv = ensure_server()
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path="/usr/bin/google-chrome",
                              args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
        ctx = b.new_context(viewport={"width": 960, "height": 540})   # ein Kontext: wie zwei Fenster auf einem PC
        errs = []
        def page():
            pg = ctx.new_page()
            pg.on("pageerror", lambda e: errs.append(str(e)))
            pg.on("console", lambda m: errs.append(m.text) if m.type == "error" and 'GL Driver' not in m.text else None)
            pg.goto(URL); pg.wait_for_timeout(2000)
            return pg
        A = page()
        A.click("#title button[data-a=new]"); A.wait_for_timeout(400)
        A.click(".pick[data-id=taschenuhr]"); A.wait_for_timeout(600)
        A.click("#intro"); A.wait_for_timeout(1500)
        A.evaluate("__nr.laws.set(null); __nr.debugAct2(); __nr.save.settings.name='Jonas'; __nr.persist()")
        code = A.evaluate("__nr.net.host('KOOP')")
        print("Gastgeber teilt, Code:", code)
        B = page()
        B.fill(".netpanel.title input.code", "koop")
        B.click(".netpanel.title button"); B.wait_for_timeout(4000)
        print("Gast beigetreten:", B.evaluate("__nr.net.joined"), "Modus:", B.evaluate("__nr.mode"), "Szene:", B.evaluate("__nr.sceneName"))
        print("Gleiche Nacht:", A.evaluate("[__nr.save.seed,__nr.save.nights]") == B.evaluate("[__nr.save.seed,__nr.save.nights]"))
        print("Spieler bekannt:", A.evaluate("__nr.net.peers.size"), B.evaluate("__nr.net.peers.size"))
        # Gegenseitig ansehen
        A.evaluate("__nr.player.place([0,0,2],0)")
        B.evaluate("__nr.player.place([0,0,-2],Math.PI); __nr.player.pitch=0.05")
        A.wait_for_timeout(1500); B.wait_for_timeout(1500)
        B.screenshot(path=os.path.join(OUT, "koop_gast_sieht.png"))
        A.bring_to_front(); A.evaluate("__nr.menus.closePause()"); A.wait_for_timeout(800)
        A.screenshot(path=os.path.join(OUT, "koop_gastgeber_sieht.png")); B.bring_to_front()
        print("Sichtbare Träumende: Gastgeber", A.evaluate("__nr.net.avatars.count()"), "Gast", B.evaluate("__nr.net.avatars.count()"))
        print("Namensschild beim Gast:", B.evaluate("[...document.querySelectorAll('#netTags .tag')].filter(t=>t.style.display!=='none').map(t=>t.textContent)"))
        # Gemeinsam in Zimmer 3
        A.evaluate("__nr.debugGoto('room3')"); B.evaluate("__nr.debugGoto('room3')"); B.wait_for_timeout(2000)
        A.evaluate("const s=__nr.scene.spawn.pos; __nr.player.place([s[0],s[1],s[2]-3],0)"); B.wait_for_timeout(1500)
        B.screenshot(path=os.path.join(OUT, "koop_zimmer3.png"))
        print("Zimmer 3, Gast sieht:", B.evaluate("__nr.net.avatars.count()"))
        A.evaluate("__nr.debugGoto('lobby')"); B.wait_for_timeout(1500)
        print("Gastgeber in der Lobby, Gast in Zimmer 3 sieht:", B.evaluate("__nr.net.avatars.count()"))
        # Gast findet etwas
        A.evaluate("(() => { window.__ev = []; __nr.events.on('netEvent', d => __ev.push(d.kind + ':' + d.name)); return 1 })()")
        fid = B.evaluate("__nr.items.byRoom(3).find(i=>!__nr.save.items[i.id]).id")
        B.evaluate(f"__nr.collectItem('{fid}'); __nr.closeInspect()"); B.wait_for_timeout(1500)
        print("Fund des Gastes", fid, "beim Gastgeber:", A.evaluate(f"!!__nr.save.items['{fid}']"))
        print("Meldung beim Gastgeber:", A.evaluate("__ev"))
        # Gastgeber wacht auf: neue Nacht
        n0 = B.evaluate("__nr.save.nights")
        A.bring_to_front(); A.evaluate("__nr.wake('door')"); A.wait_for_timeout(3500); B.bring_to_front(); B.wait_for_timeout(800)
        print("Neue Nacht beim Gast:", n0, "->", B.evaluate("__nr.save.nights"), "Gesetz gleich:", A.evaluate("__nr.night.law.id") == B.evaluate("__nr.night.law.id"))
        # Gast wacht auf: Nacht bleibt
        B.evaluate("__nr.wake('door')"); B.wait_for_timeout(3500)
        print("Gast wacht auf, Nacht bleibt:", B.evaluate("__nr.save.nights") == A.evaluate("__nr.save.nights"), "Szene:", B.evaluate("__nr.sceneName"))
        # Pausenmenüs
        B.evaluate("__nr.menus.openPause()"); B.wait_for_timeout(500); B.screenshot(path=os.path.join(OUT, "koop_pause_gast.png")); B.evaluate("__nr.menus.closePause()")
        A.bring_to_front(); A.evaluate("__nr.menus.openPause()"); A.wait_for_timeout(800); A.screenshot(path=os.path.join(OUT, "koop_pause_gastgeber.png")); A.evaluate("__nr.menus.closePause()")
        sec = 5; o0 = A.evaluate("__nr.net.stats.out"); A.wait_for_timeout(sec * 1000)
        print("Nachrichten pro Sekunde vom Gastgeber:", round((A.evaluate("__nr.net.stats.out") - o0) / sec, 1))
        # Gast geht
        B.evaluate("__nr.net.leave()"); A.wait_for_timeout(1500)
        print("Nach dem Gehen: Gastgeber kennt", A.evaluate("__nr.net.peers.size"), "Gast aktiv:", B.evaluate("__nr.net.active"), "Gast behält Fund:", B.evaluate(f"!!__nr.save.items['{fid}']"))
        print("Fehler:", errs[:6])
        b.close()
finally:
    if srv: srv.terminate()
