"""Shop-Bilder: Bildschirmfotos in 1920x1080 (Fotomodus, Grafik hoch) und Studio-Bilder der Fundstücke.
Aufruf: python tools/bots/shop.py shots|studio"""
import os, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from testnetz import ensure_server
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, "test-shots", "shop")
os.makedirs(OUT, exist_ok=True)
URL = "http://localhost:8000/index.html?debug"
mode = sys.argv[1] if len(sys.argv) > 1 else "shots"

# Ort, Blick (Gieren, Nicken), Position (oder None = Startpunkt), Wartezeit
SHOTS = [
    ("lobby", "lobby", 0.0, 0.18, [0, 0, 5.5], 1.5),
    ("lobby_kronleuchter", "lobby", 0.5, 0.42, [2.5, 0, 4.5], 1.5),
    ("zimmer1", "room1", None, 0.12, None, 1.5),
    ("zimmer3", "room3", None, 0.15, None, 2.0),
    ("zimmer5", "room5", None, 0.05, None, 1.5),
    ("zimmer6", "room6", None, 0.18, None, 1.5),
    ("zimmer7", "room7", None, 0.1, None, 1.5),
    ("zimmer10", "room10", None, 0.1, None, 1.5),
    ("zimmer12", "room12", None, 0.08, None, 1.5),
    ("zimmer15", "room15", None, 0.08, None, 1.5),
    ("wintergarten", "garden", None, 0.05, None, 1.5),
    ("zimmer14", "room14", None, 0.0, None, 1.5),
]

srv = ensure_server()
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
        vw, vh = (3840, 1240) if mode == "hero" else (1920, 1080)
        pg = b.new_page(viewport={"width": vw, "height": vh})
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.goto(URL); pg.wait_for_timeout(2500)
        pg.click("#title button[data-a=new]"); pg.wait_for_timeout(400)
        pg.click(".pick[data-id=laterne]"); pg.wait_for_timeout(600)
        pg.click("#intro"); pg.wait_for_timeout(1500)
        pg.evaluate("(()=>{ const s=__nr.save.settings; s.quality='hoch'; s.fov=78; s.contrast=false; __nr.applySettings(); __nr.laws.set(null); __nr.debugAct2(); __nr.photoMode=true; document.body.classList.add('photo'); return 1 })()")
        if mode == "shots":
            for name, place, yaw, pitch, pos, wait in SHOTS:
                pg.evaluate(f"__nr.debugGoto('{place}')"); pg.wait_for_timeout(1200)
                pg.evaluate("(()=>{ __nr.laws.set(null); __nr.hud.toast('',0.01); return 1 })()")
                if pos is not None:
                    pg.evaluate(f"__nr.player.place({pos}, {yaw if yaw is not None else 0})")
                elif yaw is not None:
                    pg.evaluate(f"__nr.player.yaw = {yaw}")
                pg.evaluate(f"__nr.player.pitch = {pitch}")
                pg.wait_for_timeout(int(wait * 1000))
                pg.screenshot(path=os.path.join(OUT, f"{name}.png"))
            # Sonnenaufgang (spät, mit Strahlen)
            pg.evaluate("__nr.debugGoto('sunrise')"); pg.wait_for_timeout(1500)
            pg.evaluate("(()=>{ __nr.sceneTime = 22; __nr.player.pitch = 0.06; return 1 })()"); pg.wait_for_timeout(1500)
            pg.screenshot(path=os.path.join(OUT, "sonnenaufgang.png"))
        elif mode == "hero":
            # Breites Bild für die Bibliothek (ohne Schrift)
            pg.evaluate("__nr.debugGoto('room7')"); pg.wait_for_timeout(1500)
            pg.evaluate("(()=>{ __nr.laws.set(null); __nr.player.pitch = 0.16; return 1 })()"); pg.wait_for_timeout(2500)
            pg.screenshot(path=os.path.join(OUT, "hero_room7.png"))
            pg.evaluate("__nr.debugGoto('room12')"); pg.wait_for_timeout(1500)
            pg.evaluate("(()=>{ __nr.laws.set(null); __nr.player.pitch = 0.1; return 1 })()"); pg.wait_for_timeout(2500)
            pg.screenshot(path=os.path.join(OUT, "hero_room12.png"))
        else:
            # Studio: Modelle für die Erfolgs-Symbole
            jobs = json.load(open(os.path.join(ROOT, "tools", "shop_icons.json")))
            pg.evaluate("__nr.debugGoto('studio')"); pg.wait_for_timeout(1500)
            pg.evaluate("(()=>{ __nr.player.place([0,0,0],0); __nr.player.pitch=0; return 1 })()")
            for j in jobs:
                pg.evaluate(f"(()=>{{ __nr.scene.mood = '{j.get('mood','violett')}'; __nr.scene.showModel('{j['model']}', {json.dumps(j.get('tint'))}, {json.dumps(j.get('opts', {}))}); return 1 }})()")
                pg.wait_for_timeout(700)
                pg.screenshot(path=os.path.join(OUT, f"icon_{j['id']}.png"), clip={"x": 420, "y": 0, "width": 1080, "height": 1080})
        print("Fehler:", errs[:5])
        b.close()
finally:
    if srv: srv.terminate()
