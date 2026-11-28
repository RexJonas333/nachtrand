"""Rauchtest Phase 2: Nächte, Traumgesetze, Zimmer 2 und 3, Schweben, Hotel-Ausbau, Gästebuch.
Aufruf: python tools/smoke_test2.py [ausgabeordner]  (lokaler Server auf Port 8000)"""
import sys, math
from pathlib import Path
from playwright.sync_api import sync_playwright

OUT = Path(sys.argv[1] if len(sys.argv) > 1 else "test-shots")
OUT.mkdir(parents=True, exist_ok=True)
errors = []

with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome",
                          args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
    pg = b.new_page(viewport={"width": 1280, "height": 720})
    pg.on("console", lambda m: errors.append(f"[{m.type}] {m.text}") if m.type == "error" else None)
    pg.on("pageerror", lambda e: errors.append(f"[pageerror] {e}"))
    js = pg.evaluate
    shot = lambda n: pg.screenshot(path=str(OUT / f"{n}.png"))
    wait = pg.wait_for_timeout

    pg.goto("http://localhost:8000/index.html"); wait(2200)
    pg.click("#title button[data-a=new]"); wait(400)
    pg.click(".pick[data-id=schal]"); wait(600)
    pg.click("#intro"); wait(1800)
    js("__nr.laws.set(null)")  # Traumgesetze für reproduzierbare Tests aus

    # 1) Drei Nächte
    nights = []
    for i in range(3):
        nights.append(js("({n: __nr.save.nights, law: __nr.night.law.text, doors: __nr.night.doors})"))
        js("__nr.debugNextNight()"); wait(200)
    for n in nights: print("Nacht", n)
    js("__nr.save.nights = 0; __nr.save.curLaw = null; __nr.refreshNight(); __nr.laws.set(null); __nr.loadScene('lobby')"); wait(300)

    # Flur mit Messingschild
    js("__nr.placeAt({pos:[11,0,0.6], yaw:-0.5}); __nr.player.pitch = 0.02"); wait(600)
    shot("p2_01_corridor")
    slot = js("Object.keys(__nr.night.doors)[0]")
    x = 12 + (int(slot) - 1) // 2 * 6
    side = -1 if int(slot) % 2 == 1 else 1
    yaw = 0 if side < 0 else math.pi
    js(f"__nr.placeAt({{pos:[{x},0,{-side * 0.2}], yaw:{yaw}}}); __nr.player.pitch=0.05"); wait(500)
    print("Tür", slot, "Hinweis:", js("document.getElementById('prompt').textContent"))
    pg.keyboard.press("KeyE"); wait(2600)
    print("Betreten:", js("__nr.sceneName"))

    # 2) Spiegelsee
    js("__nr.debugGoto('room2')"); wait(1200)
    js("__nr.player.pitch = 0.05"); wait(400)
    shot("p2_02_lake")
    js("__nr.player.pitch = -1.0"); wait(400)
    print("Hinweis Wasser:", js("document.getElementById('prompt').textContent"))
    shot("p2_03_lookdown")
    pg.keyboard.press("KeyE"); wait(600)
    print("Unten:", js("__nr.player.flipped"))
    js("__nr.player.pitch = 0.1"); wait(500)
    shot("p2_04_mirror")
    js("__nr.player.place([8,0,-12], 0, true)"); wait(400)
    js("__nr.player.pitch = -1.0"); wait(300)
    pg.keyboard.press("KeyE"); wait(500)
    print("Oben:", not js("__nr.player.flipped"))
    js("__nr.player.place([-7,0,-14], 0, false)"); wait(1200)
    print("Platte unten noch belegt, Tor offen?:", js("__nr.scene.colliders.filter(c=>c.disabled).length"))
    shot("p2_05_gate")
    js("__nr.player.pitch = -1.0"); wait(300)
    pg.keyboard.press("KeyE"); wait(400)
    # durch das Tor zur Ziffer laufen
    js("__nr.player.place([0,0,-21.5], 0, true); __nr.player.yaw = 0; __nr.player.pitch = 0"); wait(300)
    pg.keyboard.down("KeyW"); wait(1600); pg.keyboard.up("KeyW"); wait(300)
    print("Im Garten bei:", js("__nr.player.feetWorld().map(v=>+v.toFixed(2))"))
    js("__nr.player.pitch = 0.12"); wait(500)
    print("Hinweis Ziffer 2:", js("document.getElementById('prompt').textContent"))
    shot("p2_06_digit2")
    pg.keyboard.press("KeyE"); wait(500)
    print("Trägt:", js("__nr.save.carrying"), "Schweben:", js("!!__nr.save.abilities.float"))

    # 3) Schweben zur Insel in Zimmer 1
    js("__nr.debugGoto('room1','gallery'); __nr.player.place([0,16.3,-28.6], 0); __nr.player.pitch = 0"); wait(800)
    pg.keyboard.down("ShiftLeft"); pg.keyboard.down("KeyW"); wait(250)
    pg.keyboard.down("Space"); wait(1700)
    pg.keyboard.up("Space"); pg.keyboard.up("KeyW"); pg.keyboard.up("ShiftLeft"); wait(1200)
    print("Nach dem Gleiten:", js("__nr.player.feetWorld().map(v=>+v.toFixed(2))"), "Boden:", js("__nr.player.onGround"))
    shot("p2_07_island")

    # 4) Treppenwald
    js("__nr.debugGoto('room3'); __nr.player.pitch = 0.2"); wait(1200)
    shot("p2_08_forest")
    js("__nr.player.pitch = 0.9"); wait(400)
    shot("p2_09_forest_up")
    plat = js("(() => { const d = __nr.scene.interactables.find(i => i.label === 'E – Ziffer 3 nehmen'); return d.pos; })()")
    print("Ziffer 3 bei:", [round(v, 2) for v in plat])
    js(f"__nr.player.place([{plat[0]-1.6},{plat[1]-1.05},{plat[2]+0.4}], {math.atan2(1.6, 0.4)}); __nr.player.pitch=0.05"); wait(700)
    print("Hinweis Ziffer 3:", js("document.getElementById('prompt').textContent"))
    shot("p2_10_platform")
    # Endlose Treppe: oben herumklappen
    js("""(() => { const s = __nr.scene; })()""")
    js("__nr.player.place([__nr.player.pos[0], 0, __nr.player.pos[2]], 0)")
    tree = js("(() => { const c = __nr.scene.colliders.filter(c => c.type==='cyl' && Math.abs(c.r-0.36)<0.01 && c.y1>40)[0]; return [c.x, c.z]; })()")
    js(f"__nr.player.place([{tree[0]+1.25},36.5,{tree[1]}], 0)"); wait(600)
    print("Nach Endlos-Treppe:", js("__nr.player.feetWorld().map(v=>+v.toFixed(2))"))

    # 5) Hotel-Ausbau und Gästebuch
    js("__nr.debugGoto('lobby'); __nr.save.sand = 200; __nr.hud.setSand(200)"); wait(500)
    js("__nr.openHotel('upgrades')"); wait(400)
    shot("p2_11_upgrades")
    for uid in ["klavier", "kissen", "aquarium", "gluehwuermchen", "sanduhr"]:
        pg.click(f"button[data-buy={uid}]"); wait(250)
    print("Ausbauten:", js("Object.keys(__nr.save.upgrades)"), "Sand:", js("__nr.save.sand"), "Musik:", js("__nr.scene.music"))
    js("__nr.hotel.close()"); wait(300)
    js("__nr.placeAt({pos:[-2.5,0,3.8], yaw:-0.75}); __nr.player.pitch = 0.18"); wait(800)
    shot("p2_12_lobby_upgrades")
    js("__nr.placeAt({pos:[-3.5,0,-2.5], yaw:-0.9}); __nr.player.pitch = 0.1"); wait(600)
    shot("p2_13_aquarium")
    js("__nr.openHotel('guestbook')"); wait(400)
    shot("p2_14_guestbook")
    js("__nr.hotel.close()")

    # 6) Traumgesetze sichtbar
    for law in ["sideRain", "warmFog", "nothingStrange", "nearHorizon"]:
        js(f"__nr.laws.set(__nr.data.dreamLaws.laws.find(l => l.id === '{law}')); __nr.debugGoto('room3'); __nr.player.pitch = 0.1"); wait(900)
        shot(f"p2_15_law_{law}")
    js("__nr.laws.set(__nr.data.dreamLaws.laws.find(l => l.id === 'backwards'))")
    js("__nr.debugGoto('room3'); __nr.player.yaw = Math.PI"); wait(300)
    z0 = js("__nr.player.feetWorld()[2]")
    pg.keyboard.down("KeyS"); wait(1000); pg.keyboard.up("KeyS"); wait(200)
    z1 = js("__nr.player.feetWorld()[2]")
    print("Rückwärts in 1 s:", round(abs(z1 - z0), 2), "m")
    js("__nr.showFps = true")
    for room in ("room1", "room2", "room3", "lobby"):
        js(f"__nr.debugGoto('{room}')"); wait(1500)
        print("Statistik", room, js("document.getElementById('fps').textContent"))
    b.close()

print("Fehler:", len(errors))
for e in errors:
    print("  ", e)
