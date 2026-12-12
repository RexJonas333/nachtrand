"""Vergleichsbilder aller Orte (für den Engine-Wechsel). Aufruf: python tools/bots/bilder.py <ordner>"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from testnetz import ensure_server, open_game, OUT
from playwright.sync_api import sync_playwright

dst = os.path.join(OUT, "bilder_" + (sys.argv[1] if len(sys.argv) > 1 else "neu"))
os.makedirs(dst, exist_ok=True)
PLACES = ["lobby"] + [f"room{i}" for i in range(1, 16)] + ["garden", "room0"]
srv = ensure_server()
try:
    with sync_playwright() as p:
        b, pg, errs = open_game(p)
        pg.evaluate("__nr.save.depth = 0; __nr.laws.set(null); __nr.weather.set(null)")
        stats = {}
        for name in PLACES:
            pg.evaluate(f"__nr.debugGoto('{name}')"); pg.wait_for_timeout(1300)
            pg.evaluate("__nr.laws.set(null)")
            pg.screenshot(path=os.path.join(dst, f"{name}.png"))
            stats[name] = pg.evaluate("[__nr.renderer.stats.draws, __nr.renderer.stats.tris]")
        print(stats)
        print("Fehler:", [e for e in errs if 'GL Driver' not in e][:6])
        b.close()
finally:
    if srv: srv.terminate()
