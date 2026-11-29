"""Rauchtest Phase 6: Zimmer 13, Ende A, Auschecken (Ende B) mit Abspann, Leistung über alle Zimmer.
Aufruf: python tools/smoke_test6.py  (lokaler Server auf Port 8000)"""
from playwright.sync_api import sync_playwright

LBL = "(i => typeof i.label==='function' ? i.label() : i.label)"

with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
    pg = b.new_page(viewport={"width":1280,"height":720})
    errs=[]; pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("console", lambda m: errs.append(m.text) if m.type=="error" else None)
    js=pg.evaluate; wait=pg.wait_for_timeout; shot=lambda n: pg.screenshot(path=f"test-shots/{n}.png")
    prompt=lambda: js("document.getElementById('prompt').textContent")
    def face(x, y, z):
        js(f"(() => {{ const f=__nr.player.feetWorld(); const dx={x}-f[0], dy={y}-(f[1]+1.62), dz={z}-f[2]; __nr.player.yaw=Math.atan2(dx,-dz); __nr.player.pitch=Math.atan2(dy, Math.hypot(dx,dz)); }})()"); wait(300)
    def skip(n=40):
        for _ in range(n):
            if not js("__nr.dlg.active"): break
            pg.keyboard.press("KeyE"); wait(140)

    pg.goto("http://localhost:8000/index.html?debug"); wait(2000)
    pg.click("#title button[data-a=new]"); wait(400); pg.click(".pick[data-id=taschenuhr]"); wait(600); pg.click("#intro"); wait(1500)
    js("__nr.laws.set(null); __nr.save.clockDigits=[1,2,3,4,5,6,7,8,9,10,11,12]; __nr.save.flags.act2=true; __nr.save.flags.act3=true; __nr.save.flags.door13=true; __nr.save.returns=3; __nr.persist(); __nr.debugGoto('lobby')"); wait(1000)

    # Leistung über alle Zimmer
    for r in ["lobby"] + [f"room{i}" for i in range(1, 13)]:
        js(f"__nr.debugGoto('{r}')"); wait(900)
        print("Leistung", r, js("[__nr.renderer.stats.draws, Math.round(__nr.renderer.stats.tris/1000)+'k']"))

    # Flur: Zettel 8 und Regenschirmfrau vor Tür 13
    js("__nr.debugGoto('lobby'); __nr.player.place([20,0,0],1.5708); __nr.player.pitch=-0.02"); wait(1500)
    shot("p6_01_corridor")
    js("__nr.player.place([37.6,0,0.7],1.5708)"); wait(300); face(38.7, 0.12, 0.7)
    print("Hinweis Zettel:", prompt()); pg.keyboard.press("KeyE"); wait(300); print("Zettel 8:", js("!!__nr.save.items.z_acht"))
    print("Regenschirmfrau-Satz gesehen:", js("!!__nr.save.flags.t_umbrella13Gone"))

    # Zimmer 13
    js("__nr.player.place([38.6,0,0],1.5708)"); wait(300); face(39.7, 1.25, 0); pg.keyboard.press("KeyE"); wait(3500)
    print("Szene:", js("__nr.sceneName"), "erstmals gesehen:", js("!!__nr.save.room13SeenAt"), "eingefroren:", js("__nr.player.frozen"))
    wait(1500); shot("p6_02_room13")
    pg.keyboard.down("KeyW"); wait(800); pg.keyboard.up("KeyW"); print("Bewegung gesperrt:", js("__nr.player.feetWorld().map(v=>+v.toFixed(2))"))
    face(0, 1.12, -1.7); print("Hinweis Bildschirm:", prompt()); shot("p6_03_screen")
    pg.keyboard.press("KeyE"); wait(1200)
    face(0.8, 1.45, -0.55); print("Hinweis B:", prompt()); pg.keyboard.press("KeyE"); wait(700); shot("p6_04_shatter")
    wait(1500); print("B wieder da (sofort)?", prompt())
    wait(7000)
    print("Pflanze:", js("!!__nr.save.items.r13_pflanze"), "Lore r13:", js("!!__nr.save.lore.r13"))
    face(-0.75, 1.45, -0.55); print("Hinweis A:", prompt()); shot("p6_05_orbs")
    pg.keyboard.press("KeyE"); wait(5500)
    print("Nach Ende A:", js("__nr.sceneName"), "Durchgang:", js("__nr.save.run"), "Portier spricht:", js("__nr.dlg.active && __nr.dlg.lines[0]"))
    skip()

    # Auschecken: 8 Stunden simulieren, neu laden
    js("__nr.debugCheckout()"); wait(3000)
    print("Nach dem Neuladen freigeschaltet:", js("__nr.save.checkoutUnlocked"))
    pg.click("#title button[data-a=continue]"); wait(2500)
    js("__nr.laws.set(null); __nr.player.place([-5.6,0,5.4],0); __nr.player.yaw=3.14159; __nr.player.pitch=0.05"); wait(800)
    print("Holztür:", prompt(), "Portier da:", js("__nr.scene.interactables.some(i=>i.label==='E – mit dem Portier sprechen')"))
    shot("p6_06_door")
    js("__nr.player.place([0,0,-3],0); __nr.player.pitch=0.1"); wait(600); shot("p6_07_empty")
    js("__nr.player.place([-5.6,0,7.2],0); __nr.player.yaw=3.14159"); wait(300)
    pg.keyboard.press("KeyE"); wait(9000)
    print("Szene:", js("__nr.sceneName"), "Abspann läuft:", js("!document.getElementById('credits').classList.contains('hidden')"))
    js("__nr.player.pitch=0.05"); wait(300); shot("p6_08_sunrise")
    wait(30000); shot("p6_09_credits")
    for _ in range(60):
        if js("!!__nr.save.flags.checkedOut"): break
        wait(1000)
    print("Ausgecheckt:", js("!!__nr.save.flags.checkedOut"))
    js("__nr.player.place([0,0,4.8],0); __nr.player.yaw=3.14159"); wait(300); face(0, 1.3, 6)
    print("Hinweis zurück:", prompt()); pg.keyboard.press("KeyE"); wait(3500)
    print("Zurück in:", js("__nr.sceneName"), "Portier wieder da:", js("__nr.scene.interactables.some(i=>i.label==='E – mit dem Portier sprechen')"))
    js("__nr.player.place([0,0,3],0); __nr.player.yaw=3.14159; __nr.player.pitch=0.35"); wait(600); shot("p6_10_sun")
    js("__nr.openHotel('guestbook')"); wait(500); print("Gästebuch:", js("document.getElementById('hotel').innerText.includes('Abgereist')")); shot("p6_11_guestbook")
    print("Fehler:", errs[:10])
    b.close()
