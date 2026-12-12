"""Testnetz Phase 0: prüft jedes Zimmer automatisch.
- Aufwachen-Tür vorhanden?
- Sackgassen: Von welchen begehbaren Stellen führt kein Weg zur Aufwachen-Tür?
- Kollision: Welche Objekte in Körperhöhe haben keine Kollision?
- Karten von oben je Zimmer (test-shots/testnetz/karte_<zimmer>.png)
Aufruf: python tools/bots/testnetz.py [zimmer ...]   (startet bei Bedarf selbst einen Server auf Port 8000)
"""
import base64, json, os, sys, subprocess, time, urllib.request
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, "test-shots", "testnetz")
os.makedirs(OUT, exist_ok=True)


def ensure_server():
    try:
        urllib.request.urlopen("http://localhost:8000/index.html", timeout=2)
        return None
    except Exception:
        p = subprocess.Popen([sys.executable, "-m", "http.server", "8000"], cwd=ROOT,
                             stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        time.sleep(1.2)
        return p


def open_game(p):
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome",
                          args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    pg = b.new_page(viewport={"width": 960, "height": 540})
    errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    pg.goto("http://localhost:8000/index.html?debug")
    pg.wait_for_timeout(2000)
    pg.click("#title button[data-a=new]"); pg.wait_for_timeout(400)
    pg.click(".pick[data-id=taschenuhr]"); pg.wait_for_timeout(600)
    pg.click("#intro"); pg.wait_for_timeout(1500)
    pg.evaluate("""async () => {
        window.__an = await import('/tools/bots/analyse.js');
        __nr.laws.set(null); __nr.debugAct2();
        __nr.save.flags.act3 = true; __nr.persist();
    }""")
    depth = int(os.environ.get("NR_DEPTH", "0"))
    if depth:
        # Traumtiefe: Mutationen (Möbel, Schwerkraft-Inseln) mitprüfen
        pg.evaluate(f"__nr.save.depth={depth}; __nr.save.maxDepth=Math.max(__nr.save.maxDepth||0,{depth}); __nr.save.deepLevel=5; __nr.persist()")
    return b, pg, errs


def check_room(pg, name):
    pg.evaluate(f"__an.startGeoLog(); __nr.debugGoto('{name}')")
    pg.wait_for_timeout(500)
    res = pg.evaluate("""() => {
        const s = __nr.scene; __an.stopGeoLog(); const log = __an.worldParts(s);
        __nr.laws.set(null);
        const r = __an.reach(s, { maxNodes: 6000 });
        const ghosts = r.error ? [] : __an.ghostObjects(s, log, r.pts);
        const map = r.error ? null : __an.drawMap(s, r, ghosts);
        const wake = __an.wakeTargets(s).map(w => w.pos);
        return { name: s.name, interact: __an.listInteract(s), wake, reach: { ...r, pts: undefined }, ghosts, map,
                 colliders: s.colliders.length, geoParts: log.length };
    }""")
    if res.get("map"):
        with open(os.path.join(OUT, f"karte_{name}.png"), "wb") as f:
            f.write(base64.b64decode(res["map"].split(",")[1]))
    res.pop("map", None)
    return res


def main():
    rooms = sys.argv[1:] or [f"room{i}" for i in range(1, 13)]
    srv = ensure_server()
    report = []
    try:
        with sync_playwright() as p:
            b, pg, errs = open_game(p)
            for r in rooms:
                t0 = time.time()
                res = check_room(pg, r)
                rc = res["reach"]
                if os.environ.get("NR_DEPTH"): res["name"] = f"{res['name']}@T{os.environ['NR_DEPTH']}"
                print(f"{r:7s} Aufwachen: {len(res['wake'])}  Knoten: {rc.get('nodes')}{'+' if rc.get('capped') else ''}"
                      f"  Start->Tür: {rc.get('spawnCanReachGoal')}  Sackgassen-Punkte: {rc.get('traps')}"
                      f"  ohne Kollision: {len(res['ghosts'])}  ({time.time()-t0:.1f}s)")
                report.append(res)
            b.close()
            if errs:
                print("Fehler im Browser:", errs[:5])
    finally:
        if srv:
            srv.terminate()
    path = os.path.join(OUT, "bericht.json")
    old = {}
    if os.path.exists(path):
        old = {r["name"]: r for r in json.load(open(path, encoding="utf-8"))}
    for r in report:
        old[r["name"]] = r
    with open(path, "w", encoding="utf-8") as f:
        json.dump(list(old.values()), f, ensure_ascii=False, indent=1)


if __name__ == "__main__":
    main()
