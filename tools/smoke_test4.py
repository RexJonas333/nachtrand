"""Rauchtest Phase 4: Zimmer 6–9, Wendepunkt, Verblassen, Zurückgeben, Zurückspulen, Dinge, Namen.
Aufruf: python tools/smoke_test4.py  (lokaler Server auf Port 8000)"""
from playwright.sync_api import sync_playwright

LBL = "(i => typeof i.label==='function' ? i.label() : i.label)"
def use(js, label):
    return js(f"(() => {{ const it = __nr.scene.interactables.find(i => {LBL}(i)==={label!r} && i.enabled()); if (!it) return false; it.use(); return true; }})()")

with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
    pg = b.new_page(viewport={"width":1280,"height":720})
    errs=[]; pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("console", lambda m: errs.append(m.text) if m.type=="error" else None)
    js=pg.evaluate; wait=pg.wait_for_timeout; shot=lambda n: pg.screenshot(path=f"test-shots/{n}.png")
    prompt=lambda: js("document.getElementById('prompt').textContent")
    def face(x, y, z):
        js(f"(() => {{ const f=__nr.player.feetWorld(); const dx={x}-f[0], dy={y}-(f[1]+1.62), dz={z}-f[2]; __nr.player.yaw=Math.atan2(dx,-dz); __nr.player.pitch=Math.atan2(dy, Math.hypot(dx,dz)); }})()"); wait(250)
    def skip_dialogue(n=60):
        for _ in range(n):
            if not js("__nr.dlg.active"): break
            pg.keyboard.press("KeyE"); wait(150)
    def to_clock():
        js("__nr.debugGoto('lobby')"); wait(900); js("__nr.useClock()"); wait(3200); skip_dialogue()
    pg.goto("http://localhost:8000/index.html"); wait(2000)
    pg.click("#title button[data-a=new]"); wait(400); pg.click(".pick[data-id=kranich]"); wait(600); pg.click("#intro"); wait(1500)
    js("__nr.laws.set(null)")
    js("__nr.save.clockDigits=[1,2,3,4,5]; __nr.persist()")

    # --- Zimmer 6: Ziffer und Wendepunkt ---
    js("__nr.debugGoto('room6')"); wait(1500)
    print("Ziffer 6 genommen:", use(js, "E – Ziffer 6 nehmen"))
    wait(2600)
    print("Wendepunkt-Dialog:", js("__nr.dlg.active"), "Cutscene:", js("!!__nr.cutscene"))
    wait(1500); shot("p4t_01_twist")
    skip_dialogue(); wait(800)
    print("Akt II:", js("!!__nr.save.flags.act2"), "Spulen:", js("!!__nr.save.abilities.rewind"), "Trägt:", js("__nr.save.carrying"))
    to_clock()
    print("Uhr:", js("__nr.save.clockDigits"), "Zimmer 6 verblasst:", js("__nr.isFaded(6)"))
    js("__nr.debugGoto('room6'); __nr.player.yaw=0; __nr.player.pitch=0.05"); wait(1500); shot("p4t_02_room6_faded")

    # --- Zurückgeben: Ziffer aus der Uhr nehmen und ins Zimmer zurückbringen ---
    js("__nr.debugGoto('lobby')"); wait(900)
    js("__nr.takeFromClock(6)"); wait(300)
    print("Rückgabe – trägt:", js("__nr.save.carrying"), "returnDigit:", js("__nr.save.returnDigit"), "Uhrzeit-Ziffern:", js("__nr.save.clockDigits"))
    js("__nr.debugGoto('room6')"); wait(1200)
    lbl = js("__nr.dialogue.fill(__nr.dialogue.get('act2.returnLabel'), {digit: 6})")
    print("Zurückgelegt:", use(js, lbl)); wait(600)
    print("Dank-Fundstück:", js("!!__nr.save.items.r6_dank"), "verblasst:", js("__nr.isFaded(6)"), "trägt:", js("__nr.save.carrying"))
    print("Ziffer 6 wieder nehmbar:", use(js, "E – Ziffer 6 nehmen")); to_clock()

    # --- Zimmer 7: Lichtstrahl, Bahnhof, Gleis 2 ---
    js("__nr.debugGoto('room7'); __nr.player.place([0,0.2,-32],0)"); wait(3500)
    print("Im Wal:", js("__nr.player.feetWorld().map(v=>+v.toFixed(1))"))
    js("__nr.player.yaw=1.57; __nr.player.pitch=0.05"); wait(500); shot("p4t_03_station")
    js("__nr.player.place([0,500.7,-3.2],0)"); wait(2500)
    for i in range(80):
        wait(1000)
        x = js("__nr.player.feetWorld()[0]")
        if x < -195: break
    print("Fahrt Gleis 2 nach", i, "s, x =", round(x,1))
    wait(1500); shot("p4t_04_endstation")
    js("__nr.player.place([-200,500.6,-1.4],0)"); wait(300); face(-200,501.9,0)
    print("Hinweis Ziffer 7:", prompt())
    pg.keyboard.press("KeyE"); wait(400); print("Trägt:", js("__nr.save.carrying")); to_clock()

    # --- Zimmer 8: Schleife ---
    js("__nr.debugGoto('room8')"); wait(1200)
    js("__nr.player.place([0,0,-207],0)"); wait(600)
    print("Runde 2, z =", round(js("__nr.player.feetWorld()[2]"),1), "Toast:", js("document.getElementById('toast').textContent"))
    js("__nr.player.place([-5.4,0,-17.2],0)"); wait(300); face(-5.4,1.0,-20)
    print("Hinweis Auto:", prompt()); pg.keyboard.press("KeyE"); wait(900)
    js("__nr.player.place([0,0,-207],0)"); wait(600)
    print("Ausfahrt offen:", js("__nr.scene.interactables.some(i=>i.label==='E – Ziffer 8 nehmen' && i.enabled())"))
    js("__nr.player.place([0,0,-214],0)"); wait(200)
    pg.keyboard.down("KeyW"); wait(1500); pg.keyboard.up("KeyW")
    print("Auf der Rampe:", js("__nr.player.feetWorld().map(v=>+v.toFixed(1))"))
    js("__nr.player.place([18,0,-246],0); __nr.player.pitch=-0.2"); wait(600); shot("p4t_05_exit")
    js("__nr.player.place([18,0,-245.8],0)"); wait(300); face(18,1.4,-248)
    print("Hinweis Ziffer 8:", prompt())
    pg.keyboard.press("KeyE"); wait(400); print("Trägt:", js("__nr.save.carrying"), "Reden:", js("!!__nr.save.abilities.talk")); to_clock()

    # --- Zimmer 9: Namen ---
    js("__nr.debugGoto('room9')"); wait(1500)
    js("__nr.player.place([-6.8,0,-8],0)"); wait(300); face(-8.6,1.0,-8)
    print("Hinweis Marta:", prompt())
    pg.keyboard.press("KeyE"); wait(400); skip_dialogue()
    print("Archivar ohne Namen:", use(js, "E – mit dem Archivar reden")); skip_dialogue(); print("  Ziffer 9 sichtbar:", js("!!__nr.save.flags.r9_archiv"))
    for i in range(40):
        if js("__nr.scene.interactables.some(i=>i.label==='E – Namen fangen' && i.enabled())"): break
        wait(1000)
    caught = js("(() => { const it = __nr.scene.interactables.find(i=>i.label==='E – Namen fangen' && i.enabled()); const p = it.pos.slice(); __nr.player.place([p[0], 0, p[2]+1.2], 0); __nr.player.pitch = Math.atan2(p[1]-1.62, 1.2); return p.map(v=>+v.toFixed(1)); })()")
    wait(150); print("Goldenes Buch bei", caught, "Hinweis:", prompt())
    pg.keyboard.press("KeyE"); wait(300)
    held = js("__nr.save.flags.heldName"); print("Gefangen:", held)
    shot("p4t_06_caught")
    home = {"marta":[-8.6,-8,1.57],"josef":[8.6,-36,-1.57],"lio":[23,6,3.14]}
    wrong = [k for k in home if k != held][0]
    hx,hz,_ = home[wrong]
    js(f"__nr.player.place([{hx}+({1.6 if hx<0 else -1.6 if hx>0 else 0}),0,{hz}+({1.6 if hx==23 else 0})],0)")
    wait(200); face(hx, 1.0, hz)
    print("Falscher Bewohner:", prompt()); pg.keyboard.press("KeyE"); wait(300); print("  noch gehalten:", js("__nr.save.flags.heldName"))
    hx,hz,_ = home[held]
    js(f"__nr.player.place([{hx}+({1.6 if hx<0 else -1.6 if hx<23 else 0}),0,{hz}+({1.6 if hx==23 else 0})],0)")
    wait(200); face(hx, 1.0, hz)
    m0 = js("__nr.save.clockOffset")
    print("Richtiger Bewohner:", prompt()); pg.keyboard.press("KeyE"); wait(2500)
    print("  Name zurück:", js(f"!!__nr.save.flags['name_{held}']"), "Uhr-Versatz:", m0, "→", js("__nr.save.clockOffset"))
    shot("p4t_07_named")
    print("Archivar mit Namen:", use(js, "E – mit dem Archivar reden")); skip_dialogue()
    js("__nr.player.place([1.6,0,-20.5],0)"); wait(300); face(1.6,1.75,-22)
    print("Hinweis Ziffer 9:", prompt())
    pg.keyboard.press("KeyE"); wait(400); print("Trägt:", js("__nr.save.carrying"))
    js("__nr.player.place([-12,6.75,-49.8],1.57); __nr.player.pitch=-0.1"); wait(500); shot("p4t_08_stairs")
    to_clock()
    print("Uhr:", js("__nr.save.clockDigits"), "Minuten:", js("__nr.clockMinutesNow ? __nr.clockMinutesNow() : null"))

    # --- Zurückspulen öffnet die Kapsel (Zimmer 1) ---
    js("__nr.debugGoto('room1'); __nr.player.place([-8,0,-2],0)"); wait(1500)
    pg.keyboard.down("KeyW"); wait(1200); pg.keyboard.up("KeyW"); wait(4000)
    pg.keyboard.press("KeyR"); wait(5500)
    print("Kapsel offen:", js("!!__nr.save.flags.capsule_r1"))

    # --- Mit Dingen reden (Zimmer 4, Standuhr) ---
    js("__nr.debugGoto('room4')"); wait(1500)
    print("Uhrgeheimnis vorher sichtbar:", js("__nr.scene.interactables.some(i=>i.label==='E – aufheben' && i.enabled() && i.pos && false)"))
    ok = use(js, js("__nr.dialogue.get('talk.label')"))
    skip_dialogue(); wait(300)
    print("Ding gesprochen:", ok, "Flags:", js("Object.keys(__nr.save.flags).filter(k=>k.startsWith('talk_'))"))

    print("Fehler:", errs[:10])
    b.close()
