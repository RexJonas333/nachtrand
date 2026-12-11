"""Zeigt Objekte ohne Kollision als Bild: Spieler 3 m davor, Blick darauf.
Aufruf: python tools/bots/geister_bilder.py room3 [anzahl]"""
import json, os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from testnetz import ensure_server, open_game, OUT
from playwright.sync_api import sync_playwright

room = sys.argv[1]; n = int(sys.argv[2]) if len(sys.argv) > 2 else 4
rep = {r["name"]: r for r in json.load(open(os.path.join(OUT, "bericht.json"), encoding="utf-8"))}
ghosts = rep[room]["ghosts"][:n]
srv = ensure_server()
try:
    with sync_playwright() as p:
        b, pg, errs = open_game(p)
        pg.evaluate(f"__nr.debugGoto('{room}'); __nr.laws.set(null)"); pg.wait_for_timeout(800)
        for i, g in enumerate(ghosts):
            cx = (g["min"][0] + g["max"][0]) / 2; cz = (g["min"][2] + g["max"][2]) / 2; cy = (g["min"][1] + g["max"][1]) / 2
            px, pz = cx, cz + 3.2
            pg.evaluate("""([px,fy,pz,cx,cy,cz]) => { __nr.player.place([px,fy,pz],0); __nr.player.frozen=true;
                const dx=cx-px, dz=cz-pz, dy=cy-(fy+1.62);
                __nr.player.yaw=Math.atan2(dx,-dz); __nr.player.pitch=Math.atan2(dy,Math.hypot(dx,dz)); }""", [px, g["floor"], pz, cx, cy, cz])
            pg.wait_for_timeout(700)
            pg.screenshot(path=os.path.join(OUT, f"geist_{room}_{i}.png"))
            print(i, "Mitte", [round(cx, 1), round(cy, 1), round(cz, 1)])
        b.close()
finally:
    if srv: srv.terminate()
