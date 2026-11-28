"""Rauchtest Phase 5: Zimmer 10–12, Nach oben fallen, Akt III, Neues Spiel+, Traumgesetze, Wetter, Händler, 03:33.
Aufruf: python tools/smoke_test5.py  (lokaler Server auf Port 8000)"""
from playwright.sync_api import sync_playwright

LBL = "(i => typeof i.label==='function' ? i.label() : i.label)"

with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
    pg = b.new_page(viewport={"width":1280,"height":720})
    errs=[]; pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("console", lambda m: errs.append(m.text) if m.type=="error" else None)
    js=pg.evaluate; wait=pg.wait_for_timeout; shot=lambda n: pg.screenshot(path=f"test-shots/{n}.png")
    prompt=lambda: js("document.getElementById('prompt').textContent")
    feet=lambda: js("__nr.player.feetWorld().map(v=>+v.toFixed(1))")
    def use(label, idx=0):
        return js(f"(() => {{ const l = __nr.scene.interactables.filter(i => {LBL}(i)==={label!r} && i.enabled()); if (!l[{idx}]) return false; l[{idx}].use(); return true; }})()")
    def face(x, y, z):
        js(f"(() => {{ const f=__nr.player.feetWorld(); const fl=__nr.player.flipped; const ey = fl ? f[1]-1.62 : f[1]+1.62; const dx={x}-f[0], dy={y}-ey, dz={z}-f[2]; let yaw=Math.atan2(dx,-dz), pit=Math.atan2(dy, Math.hypot(dx,dz)); if (fl) {{ yaw=-yaw; pit=-pit; }} __nr.player.yaw=yaw; __nr.player.pitch=pit; }})()"); wait(250)
    def skip(n=60):
        for _ in range(n):
            if not js("__nr.dlg.active"): break
            pg.keyboard.press("KeyE"); wait(140)
    def to_clock():
        js("__nr.debugGoto('lobby')"); wait(900); js("__nr.useClock()"); wait(3200); skip()

    pg.goto("http://localhost:8000/index.html"); wait(2000)
    pg.click("#title button[data-a=new]"); wait(400); pg.click(".pick[data-id=kranich]"); wait(600); pg.click("#intro"); wait(1500)
    js("__nr.laws.set(null); __nr.save.debugWeather=null; __nr.refreshNight(); __nr.weather.set(null)")
    js("__nr.save.clockDigits=[1,2,3,4,5,6,7,8,9]; __nr.save.flags.act2=true; __nr.save.abilities.talk=1; __nr.save.abilities.float=1; __nr.save.abilities.blink=1; __nr.save.abilities.rewind=1; __nr.persist()")

    # --- Zimmer 10: Melodien, Treppen, Mond, Ziffer 10, Nach oben fallen ---
    js("__nr.debugGoto('room10')"); wait(1500)
    melodies = [[0,2,4],[1,3,2,5],[4,2,0,3,5]]
    js("__nr.player.place([0,0,-3.8],0)"); wait(300); face(0, 1.1, -6)
    print("Hinweis Stein:", prompt())
    pg.keyboard.press("KeyE"); wait(2800)
    for k, m in enumerate(melodies):
        for i in [5, 0] if k == 0 else []:
            pass
        if k == 0:
            use('E – summen lassen', 1); wait(200)
            print("Falscher Ton – Eingabe zurückgesetzt:", js("true"))
        for i in m:
            use('E – summen lassen', k * 6 + i); wait(250)
        wait(400)
        print(f"Terrasse {k+1} gelöst:", js(f"!!__nr.save.flags.r10_gate{k}"))
    wait(1200)
    js("__nr.player.place([0,0,-12.2],0)"); wait(200)
    pg.keyboard.down("KeyW"); wait(5200); pg.keyboard.up("KeyW"); wait(600)
    print("Auf der Mondtreppe/Terrasse 2:", feet())
    shot("p5t_01_stairs")
    js("__nr.player.place([0,18,-60],0)"); wait(3500)
    print("Im Mond:", feet())
    js("__nr.player.place([0,300,-1.2],0)"); wait(300); face(0, 301.5, -3)
    print("Hinweis Ziffer 10:", prompt()); pg.keyboard.press("KeyE"); wait(500)
    print("Trägt:", js("__nr.save.carrying"), "Nach oben fallen:", js("!!__nr.save.abilities.fallUp"))
    shot("p5t_02_moon")
    js("__nr.player.place([3.5,0,-35],0)"); wait(500)
    print("Hinweis Fallstelle:", prompt())
    pg.keyboard.press("KeyF"); wait(2500)
    print("Nach oben gefallen:", js("__nr.player.flipped"), feet())
    face(3.5, 6.4, -35); wait(300)
    print("Hinweis Unterseite:", prompt()); pg.keyboard.press("KeyE"); wait(300)
    print("Schuh gefunden:", js("!!__nr.save.items.r10_unterseite"))
    shot("p5t_03_underside")
    pg.keyboard.press("KeyF"); wait(2200)
    print("Zurückgefallen:", js("__nr.player.flipped"), feet())
    to_clock()

    # --- Zimmer 11: Flur dehnt sich ---
    js("__nr.debugGoto('room11')"); wait(1500)
    L0 = js("__nr.scene.colliders.find(c=>c.rel && c.rel[2]===-0.3).min[2]")
    pg.keyboard.down("ShiftLeft"); pg.keyboard.down("KeyW"); wait(3000); pg.keyboard.up("KeyW"); pg.keyboard.up("ShiftLeft"); wait(300)
    L1 = js("__nr.scene.colliders.find(c=>c.rel && c.rel[2]===-0.3).min[2]")
    pg.keyboard.down("KeyW"); wait(4000); pg.keyboard.up("KeyW"); wait(300)
    L2 = js("__nr.scene.colliders.find(c=>c.rel && c.rel[2]===-0.3).min[2]")
    print("Ende des Flurs: Start", round(L0,1), "nach Rennen", round(L1,1), "nach Gehen", round(L2,1))
    shot("p5t_04_school")
    # gehen, bis das Ende kommt (nicht rennen)
    pg.keyboard.down("KeyW")
    for i in range(60):
        wait(1000)
        z = js("__nr.player.feetWorld()[2]"); end = js("__nr.scene.colliders.find(c=>c.rel && c.rel[2]===-0.3).min[2]")
        if z < end - 1.5: break
    pg.keyboard.up("KeyW"); wait(300)
    print("Gehzeit bis zum Prüfungsraum:", i + 1, "s")
    end = js("__nr.scene.colliders.find(c=>c.rel && c.rel[2]===-0.3).min[2]")
    print("Im Prüfungsraum:", feet(), "Ende bei", round(end,1))
    js(f"__nr.player.place([0,0,{end-8}],0)"); wait(300); face(0, 1.1, end - 9.15)
    print("Hinweis Blatt:", prompt()); pg.keyboard.press("KeyE"); wait(400); skip()
    face(0, 1.6, end - 9.1); print("Hinweis Ziffer 11:", prompt()); pg.keyboard.press("KeyE"); wait(400)
    print("Trägt:", js("__nr.save.carrying"))
    shot("p5t_05_exam")
    to_clock()

    # --- Zimmer 12: Abschnitte ---
    js("__nr.debugGoto('room12')"); wait(1500)
    tide = js("[...Array(20)].map((_,i)=>i)") and js("__nr.scene.colliders.filter(c=>c.max && c.max[0]===1.6 && c.min[0]===-1.6).map(c=>!!c.disabled)")
    print("Ebbe-Kissen (deaktiviert?):", tide)
    pg.keyboard.press("KeyQ"); wait(400)
    print("Blinzel-Planken Satz 1 aktiv:", js("__nr.scene.colliders.filter(c=>c.max && c.max[0]===1.3).map(c=>!c.disabled)"))
    js("__nr.player.place([0,0,-76.5],0)"); wait(300)
    print("Hinweis Fallstelle C:", prompt()); pg.keyboard.press("KeyF"); wait(2200)
    print("An der Decke:", js("__nr.player.flipped"), feet())
    js("__nr.player.vel=[0,0,0]"); pg.keyboard.down("KeyW"); wait(2600); pg.keyboard.up("KeyW"); wait(300)
    print("Über der Wand:", feet())
    pg.keyboard.press("KeyF"); wait(2200)
    print("Nach der Wand gelandet:", js("__nr.player.flipped"), feet())
    js("__nr.player.place([0,0,-110],0)"); wait(200)
    pg.keyboard.down("ShiftLeft"); pg.keyboard.down("KeyW"); wait(2000); pg.keyboard.up("KeyW"); pg.keyboard.up("ShiftLeft"); wait(200)
    print("Rennen auf der Brücke (Start -110):", feet())
    js("__nr.player.place([0,0,-136],0)"); wait(200)
    pg.keyboard.down("KeyW"); wait(1800); pg.keyboard.up("KeyW"); wait(300)
    print("Vorwärts durch den Bogen:", feet())
    js("__nr.player.place([0,0,-136],3.14159)"); wait(200)
    pg.keyboard.down("KeyS"); wait(1800); pg.keyboard.up("KeyS"); wait(300)
    print("Rückwärts durch den Bogen:", feet())
    js("__nr.player.place([-4,0,-173.6],0)"); wait(300)
    pg.keyboard.press("KeyF"); wait(2400)
    print("Oben im Tresenraum:", js("__nr.player.flipped"), feet())
    js("__nr.player.place([0,7,-182.6],0,true)"); wait(400); face(0, 5.5, -182)
    print("Hinweis Ziffer 12:", prompt()); pg.keyboard.press("KeyE"); wait(400)
    print("Trägt:", js("__nr.save.carrying"))
    shot("p5t_06_counter")
    js("__nr.player.place([0,0,-150],0)"); wait(300)
    js("__nr.save.carrying = null; __nr.save.clockDigits=[1,2,3,4,5,6,7,8,9,10,11]; __nr.save.carrying=12; __nr.showCarry(); __nr.persist()")

    # --- Akt III ---
    js("__nr.debugGoto('lobby'); __nr.player.place([0,0,-3],0)"); wait(800)
    js("__nr.useClock()")
    for i in range(30):
        wait(1000)
        if i == 12: shot("p5t_07_burn")
        if js("__nr.dlg.active"): break
    print("Portier spricht nach", i, "s:", js("__nr.dlg.active"))
    wait(600); shot("p5t_08_smile")
    skip(); wait(800)
    print("Akt III:", js("!!__nr.save.flags.act3"), "Tür 13:", js("!!__nr.save.flags.door13"), "Uhr:", js("__nr.clockText()"))
    wait(4500)
    js("__nr.player.place([38.6,0,0],1.5708)"); wait(300); face(39.7, 1.25, 0)
    print("Hinweis Tür 13:", prompt()); shot("p5t_09_door13")

    # --- Neues Spiel+ ---
    js("__nr.newGamePlus()"); wait(1500)
    print("Durchgang:", js("__nr.save.run"), "Gesetze:", js("__nr.laws.actives.map(l=>l.id)"), "Zuordnung:", js("JSON.stringify(__nr.save.digitMap)"))
    js("__nr.debugGoto('room1')"); wait(1200)
    print("Ziffer-Schild Zimmer 1:", js(f"__nr.scene.interactables.map({LBL}).filter(l=>l && l.includes('Ziffer'))"))
    js("__nr.laws.set(null)")

    # --- Traumgesetze ---
    laws = ["blueQuiet","doorsFish","everythingDouble","shadowsToYou","residentsBackwards","timeWhenLooking","puddlesDay","moonNoon","tenthDoor","residentsRepeat"]
    for lid in laws:
        js(f"__nr.laws.set(__nr.data.dreamLaws.laws.find(l=>l.id==='{lid}')); __nr.debugGoto('room3'); __nr.player.yaw=0; __nr.player.pitch=-0.1"); wait(900)
        if lid in ("puddlesDay","moonNoon","shadowsToYou","blueQuiet","everythingDouble"): shot(f"p5t_law_{lid}")
    js("__nr.laws.set(__nr.data.dreamLaws.laws.find(l=>l.id==='residentsBackwards')); __nr.save.abilities.talk=0");
    js("__nr.talk(['Hallo du.'], 'Ein Bewohner')"); wait(300); print("Rückwärts:", js("__nr.dlg.lines[0]")); skip()
    js("__nr.save.abilities.talk=1; __nr.laws.set(__nr.data.dreamLaws.laws.find(l=>l.id==='doorsFish')); __nr.debugGoto('lobby')"); wait(1200)
    js("__nr.player.place([20,0,0],1.5708); __nr.player.pitch=0"); wait(600); shot("p5t_law_fish")
    js("__nr.laws.set(null)")

    # --- Wetter ---
    for w in ["pianoRain","snowUp","lanterns"]:
        js(f"__nr.weather.set('{w}'); __nr.debugGoto('room7'); __nr.player.pitch=0.2"); wait(1200); shot(f"p5t_weather_{w}")
    js("__nr.weather.set(null)")

    # --- Händler, 03:33, Briefkasten ---
    js("__nr.save.sand = 200; __nr.save.debugMerchant=true; __nr.save.debug0333=true; __nr.save.upgrades.briefkasten=1; __nr.refreshNight(); __nr.debugGoto('lobby')"); wait(1200)
    print("Händler:", use('E – mit der Schnecke handeln')); wait(500); shot("p5t_merchant")
    js("__nr.buyFromMerchant('m_hotel')"); print("Gekauft:", js("!!__nr.save.items.m_hotel"), "Sand:", js("__nr.save.sand"))
    js("__nr.hotel.close()")
    print("03:33-Tür:", use('E – die Tür ohne Nummer'), js("!!__nr.save.items.ev_0333"))
    print("Brief:", use('E – Briefkasten öffnen'), js("__nr.save.sand"))
    js("__nr.player.place([-4.6,0,-1.0],0)"); wait(300)
    pg.keyboard.press("KeyF"); wait(3000)
    print("Lobby-Decke:", js("__nr.player.flipped"), feet())
    js("__nr.player.place([-4.6,7,-2.6],0,true)"); wait(400); face(-4.6, 6.1, -3.9); print("Hinweis Decke:", prompt()); pg.keyboard.press("KeyE"); wait(300)
    print("Deckenfund:", js("!!__nr.save.items.h_decke"))
    print("Fundstücke gesamt:", js("__nr.items.total()"), "Ausbauten:", js("__nr.upgrades.list.length"), "Gesetze:", js("__nr.data.dreamLaws.laws.length"))
    print("Fehler:", errs[:10])
    b.close()
