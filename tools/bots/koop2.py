"""Multiplayer komplett: WebRTC auf einem PC, Zwillingsstellen in allen 12 Zimmern, geteilte Rätsel,
Grusel-Trennung, Echo, Spieler als Hindernis.
Aufruf: python tools/bots/koop2.py"""
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from testnetz import ensure_server, OUT
from playwright.sync_api import sync_playwright

URL = "http://localhost:8000/index.html?debug"
srv = ensure_server()
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path="/usr/bin/google-chrome",
                              args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
        ctx = b.new_context(viewport={"width": 800, "height": 450})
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
        A.evaluate("(()=>{ __nr.laws.set(null); __nr.debugAct2(); __nr.save.settings.name='Jonas'; __nr.persist(); __nr.net.signal='local'; return 1 })()")
        code = A.evaluate("__nr.net.host(undefined, true)")
        print("WebRTC-Code:", code, "Weg:", A.evaluate("__nr.net.tr.kind"))
        B = page()
        B.evaluate(f"(()=>{{ __nr.net.signal='local'; __nr.net.join('{code}'); return 1 }})()")
        for i in range(20):
            B.wait_for_timeout(1000)
            if B.evaluate("__nr.net.joined"): break
        print("Über WebRTC beigetreten:", B.evaluate("__nr.net.joined"), "nach", i + 1, "s, Weg:", B.evaluate("__nr.net.tr.kind"),
              "Kanäle offen:", B.evaluate("[...__nr.net.tr.conns.values()].map(c=>[c.rel&&c.rel.readyState, c.fast&&c.fast.readyState])"))
        B.wait_for_timeout(1500)
        print("Name des Gastes beim Gastgeber:", A.evaluate("[...__nr.net.peers.values()].map(p=>p.name)"))
        both = lambda js: (A.evaluate(js), B.evaluate(js))
        # Zwillingsstellen
        res = {}
        for n in range(1, 13):
            both(f"__nr.debugGoto('room{n}')"); A.wait_for_timeout(900)
            info = A.evaluate("__nr.coop ? {kind: __nr.coop.kind, s: __nr.coop.spots} : null")
            if not info:
                res[n] = "keine Stelle"; continue
            k, s = info["kind"], info["s"]
            if k == "plates":
                A.evaluate(f"__nr.player.place({s['a']}, 0)"); B.evaluate(f"__nr.player.place({s['b']}, 0)")
                A.wait_for_timeout(3000)
            elif k == "gaze":
                c = s["c"]; orb = [c[0], c[1] + 2.6, c[2]]
                for P, off in ((A, -2.2), (B, 2.2)):
                    sp = A.evaluate("__nr.scene.spawn.pos")
                    pos = ([s['a'][0], s['a'][1], s['a'][2]] if P is A else [s['b'][0], s['b'][1], s['b'][2]]) if not s.get('float') else [sp[0] + off * 0.4, sp[1], sp[2]]
                    eye = [pos[0], pos[1] + 1.6, pos[2]]
                    dx, dy, dz = orb[0] - eye[0], orb[1] - eye[1], orb[2] - eye[2]
                    yaw = math.atan2(dx, -dz); pitch = math.atan2(dy, math.hypot(dx, dz))
                    P.evaluate(f"(()=>{{ __nr.player.place({pos}, {yaw}); __nr.player.pitch={pitch}; return 1 }})()")
                A.wait_for_timeout(3200)
            else:
                A.evaluate(f"__nr.player.place({s['a']}, 0)"); B.evaluate(f"__nr.player.place({s['b']}, 0)")
                A.wait_for_timeout(600)
                A.evaluate("(()=>{ const its=__nr.scene.interactables.filter(i=>typeof i.label==='function' && /läuten/.test(i.label())); its[0].use(); __nr.events.emit('coop',{scene:__nr.sceneName,bell:0}); return its.length })()")
                A.wait_for_timeout(700)
                B.evaluate("(()=>{ const its=__nr.scene.interactables.filter(i=>typeof i.label==='function' && /läuten/.test(i.label())); its[1].use(); __nr.events.emit('coop',{scene:__nr.sceneName,bell:1}); return 1 })()")
                A.wait_for_timeout(1500)
            fl = both(f"!!__nr.save.flags.coop{n}")
            res[n] = f"{k}: gelöst {fl}"
            if n in (1, 2, 3):
                B.wait_for_timeout(500); B.screenshot(path=os.path.join(OUT, f"koop2_zwilling_{n}.png"))
        for n, r in res.items(): print(f"  Zimmer {n:2d}: {r}")
        # Zwillingsstück aufheben (Gast), beim Gastgeber angekommen?
        B.evaluate("(()=>{ __nr.collectItem('p12'); __nr.closeInspect(); return 1 })()"); A.wait_for_timeout(1500)
        print("Zwillingsstück p12 beim Gastgeber:", A.evaluate("!!__nr.save.items.p12"))
        # Geteiltes Rätsel: Blumen in Zimmer 10
        both("__nr.debugGoto('room10')"); A.wait_for_timeout(1200)
        B.evaluate("(()=>{ window.__uses=0; __nr.events.on('netEvent', d=>{ if(d.kind==='use') __uses++ }); return 1 })()")
        A.bring_to_front(); A.evaluate("__nr.menus.closePause()")
        A.evaluate("(()=>{ const it=__nr.scene.interactables.find(i=>i.shared && i.label==='E – summen lassen'); __nr.findTarget=()=>it; __nr.input.hit=(c)=>c==='KeyE'; __nr.handleKeys(); delete __nr.findTarget; delete __nr.input.hit; return 1 })()")
        A.wait_for_timeout(1000)
        print("Geteilte Aktion beim Gast angekommen:", B.evaluate("__uses"))
        # Echo
        both("__nr.debugGoto('lobby')"); A.wait_for_timeout(1500)
        A.evaluate("__nr.player.place([0,0,2],0)"); B.evaluate("__nr.player.place([0,0,-2],Math.PI)"); A.wait_for_timeout(1500)
        A.evaluate("__nr.events.emit('ability',{kind:'rewind'})"); B.wait_for_timeout(300)
        print("Echo beim Gast:", B.evaluate("(__nr.net.avatars.echoes||[]).length"))
        B.screenshot(path=os.path.join(OUT, "koop2_echo.png"))
        print("Gastgeber ist Hindernis für den Gast:", B.evaluate("!!__nr.net.colliders()"))
        # Grusel-Trennung in Zimmer 5
        both("__nr.debugGoto('room5')"); A.wait_for_timeout(1500)
        B.evaluate("__nr.net.avatars.sep.t = 0"); B.wait_for_timeout(800)
        print("Getrennt:", B.evaluate("__nr.net.avatars.sep.on"), "andere versteckt:", B.evaluate("[...__nr.net.avatars.list.values()].every(a=>a.hidden)"), "Hindernis weg:", B.evaluate("!__nr.net.colliders()"))
        B.evaluate("__nr.net.avatars.sep.t = 0"); A.evaluate("(()=>{ const f=__nr.player; return 1 })()")
        B.evaluate("(()=>{ const a=[...__nr.net.avatars.list.values()][0]; __nr.player.place([a.wx[0]+1.5,a.wx[1],a.wx[2]],0); return 1 })()"); B.wait_for_timeout(1200)
        print("Wiedergefunden:", B.evaluate("!__nr.net.avatars.sep.on && !__nr.net.avatars.sep.lost"))
        print("Nachrichten pro Sekunde (WebRTC):", end=" "); o0 = A.evaluate("__nr.net.stats.out"); A.wait_for_timeout(4000); print(round((A.evaluate("__nr.net.stats.out") - o0) / 4, 1))
        B.evaluate("__nr.net.leave()"); A.wait_for_timeout(1500)
        print("Verlassen: Gastgeber kennt", A.evaluate("__nr.net.peers.size"))
        print("Fehler:", errs[:8])
        b.close()
finally:
    if srv: srv.terminate()
