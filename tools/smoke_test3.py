"""Rauchtest Phase 3: Zimmer 4 und 5, Ebbe, Sessel, Treppenhaus, Ziffern 4 und 5, Schatten-Quest, Blinzeln.
Aufruf: python tools/smoke_test3.py  (lokaler Server auf Port 8000)"""
from playwright.sync_api import sync_playwright
import math
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
    pg = b.new_page(viewport={"width":1280,"height":720})
    errs=[]; pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("console", lambda m: errs.append(m.text) if m.type=="error" else None)
    js=pg.evaluate; wait=pg.wait_for_timeout; shot=lambda n: pg.screenshot(path=f"test-shots/{n}.png")
    pg.goto("http://localhost:8000/index.html"); wait(2000)
    pg.click("#title button[data-a=new]"); wait(400); pg.click(".pick[data-id=kranich]"); wait(600); pg.click("#intro"); wait(1500)
    js("__nr.laws.set(null)")  # Traumgesetze für reproduzierbare Tests aus
    # Zimmer 4
    js("__nr.debugGoto('room4'); __nr.player.pitch = 0.05"); wait(1200)
    shot("p3_01_room4")
    js("__nr.player.yaw = 0.7; __nr.player.pitch = -0.1"); wait(500)
    shot("p3_02_room4_b")
    # ins Meer springen → zurück auf die Insel
    js("__nr.player.place([0,0.6,1.5],0)"); wait(200)
    pg.keyboard.down("KeyW"); wait(1800); pg.keyboard.up("KeyW"); wait(1500)
    print("Nach Sturz ins Meer:", js("__nr.player.feetWorld().map(v=>+v.toFixed(2))"))
    # auf einen Sessel stellen und mitfahren
    pos0 = js("__nr.scene.colliders.filter(c=>c.type==='box' && Math.abs((c.max[0]-c.min[0])-1.1)<0.01)[0].max")
    js(f"__nr.player.place([{pos0[0]-0.55},{pos0[1]+0.1},{pos0[2]-0.55}],0)"); wait(2500)
    pos1 = js("__nr.player.feetWorld().map(v=>+v.toFixed(2))")
    print("Auf Sessel von", [round(pos0[0]-0.55,2), round(pos0[2]-0.55,2)], "nach", pos1, "Boden:", js("__nr.player.onGround"))
    # Ebbe abwarten: Zeit vorspulen
    js("__nr.player.place([10,0.6,-30.2], 2.4)"); wait(300)
    # Gezeiten-Zeit direkt setzen geht nicht von außen → warten bis Ebbe (bis 60 s)
    for i in range(70):
        wait(1000)
        if js("__nr.scene.interactables.some(i => i.label && typeof i.label==='function' && i.label()==='E – Schublade öffnen')"): break
    print("Ebbe nach", i, "s")
    js("__nr.player.place([14.5,-2.0,-31.0], 0); __nr.player.pitch=-0.5"); wait(400)
    print("Hinweis:", js("document.getElementById('prompt').textContent"))
    shot("p3_03_ebbe")
    pg.keyboard.press("KeyE"); wait(400)
    js("__nr.player.pitch=0.1"); wait(300)
    print("Hinweis 2:", js("document.getElementById('prompt').textContent"))
    pg.keyboard.press("KeyE"); wait(400)
    print("Trägt:", js("__nr.save.carrying"))
    wait(9000)
    print("Nach Flut:", js("__nr.player.feetWorld().map(v=>+v.toFixed(2))"))
    js("__nr.save.carrying = null")
    # Zimmer 5
    js("__nr.debugGoto('room5'); __nr.player.pitch = 0.1"); wait(1500)
    shot("p3_04_room5")
    js("__nr.player.place([0,0,-6],0); __nr.player.pitch=0.15"); wait(600)
    shot("p3_05_city")
    pg.keyboard.press("KeyQ"); wait(1200)
    pg.keyboard.press("KeyQ"); wait(1200)
    print("Plan Treppe sichtbar:", js("__nr.scene.drawables.filter(d=>d.visible).length"))
    shot("p3_06_city_plan3")
    # Treppe hoch zum Dach
    js("__nr.player.place([0,0,-33.6], 0); __nr.player.pitch=0.1"); wait(300)
    pg.keyboard.down("KeyW")
    for k in range(14):
        wait(500)
        if js("__nr.player.feetWorld()[1]") > 6.0: pg.keyboard.press("Space")
    pg.keyboard.up("KeyW"); wait(500)
    print("Auf dem Dach?", js("__nr.player.feetWorld().map(v=>+v.toFixed(2))"))
    js("__nr.player.yaw=0; __nr.player.pitch=0.3"); wait(500)
    print("Hinweis Ziffer 5:", js("document.getElementById('prompt').textContent"))
    shot("p3_07_roof")
    js("__nr.player.place([0,7,-43.4],0); __nr.player.pitch=0.0"); wait(400)
    print("Hinweis Ziffer 5 (2):", js("document.getElementById('prompt').textContent"))
    pg.keyboard.press("KeyE"); wait(400)
    print("Trägt:", js("__nr.save.carrying"), "Blinzeln:", js("!!__nr.save.abilities.blink"))
    # Schatten-Quest
    js("__nr.save.quests.schatten = 1")
    sx = js("__nr.scene.interactables.find(i=>i.label==='E – ansprechen').pos[0]")
    js(f"__nr.player.place([{sx},0,1.2],0); __nr.player.pitch=0.05"); wait(400)
    print("Schatten:", js("document.getElementById('prompt').textContent"))
    pg.keyboard.press("KeyE"); wait(800)
    shot("p3_08_shadow")
    for _ in range(10): pg.keyboard.press("KeyE"); wait(120)
    print("Quest:", js("__nr.save.quests.schatten"), "Streichholz:", js("!!__nr.save.items.r5_streichholz"))
    js("__nr.debugGoto('room1'); __nr.player.place([4.5,0,-12.6],0); __nr.player.pitch=0.05"); wait(800)
    pg.keyboard.press("KeyE"); wait(500)
    for _ in range(8): pg.keyboard.press("KeyE"); wait(120)
    wait(600)
    print("Quest:", js("__nr.save.quests.schatten"), "Hut:", js("!!__nr.save.items.r1_hut"))
    # Blinzeln ins Glashaus
    js("__nr.dlg.active && __nr.dlg.close()"); wait(5200)
    js("__nr.save.abilities.blink=1; __nr.save.carrying=null; __nr.debugGoto('room2'); __nr.player.place([10,0,6], Math.PI/2); __nr.player.pitch=0"); wait(700)
    pg.keyboard.press("KeyQ"); wait(600)
    print("Nach Blinzeln (Glashaus 18,6):", js("__nr.player.feetWorld().map(v=>+v.toFixed(2))"))
    # Blinzeln in den Stein
    wait(5200)
    js("__nr.debugGoto('room3'); __nr.player.place([-8,0,-22], -Math.PI/2); __nr.player.pitch=0"); wait(700)
    pg.keyboard.press("KeyQ"); wait(600)
    print("Nach Blinzeln (Stein -16,-22):", js("__nr.player.feetWorld().map(v=>+v.toFixed(2))"))
    shot("p3_09_cave")
    js("__nr.showFps=true")
    for room in ("room4","room5"):
        js(f"__nr.debugGoto('{room}')"); wait(1500)
        print("Statistik", room, js("document.getElementById('fps').textContent"))
    print("Fehler:", errs)
    b.close()
