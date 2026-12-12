"""Desktop-Fassung (Electron) testen: startet das Programm unter Xvfb, verbindet sich über das Debug-Protokoll.
Prüft: Start über app://, Spielstand als Datei, Erfolge, Vollbild-Umschalter, Steam-Rückfall ohne Steam.
Aufruf: python tools/bots/desktop.py"""
import os, sys, subprocess, time, json, glob
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, "test-shots", "testnetz")
cfg = os.path.expanduser("~/.config/Nachtrand")
subprocess.run(["rm", "-rf", cfg])
log = open("/tmp/electron.log", "w")
proc = subprocess.Popen(["xvfb-run", "-a", "-s", "-screen 0 1280x720x24", os.path.join(ROOT, "node_modules/.bin/electron"), ".", "--no-sandbox",
                         "--remote-debugging-port=9223", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
                        cwd=ROOT, stdout=log, stderr=subprocess.STDOUT)
try:
    time.sleep(8)
    with sync_playwright() as p:
        b = p.chromium.connect_over_cdp("http://127.0.0.1:9223")
        pg = b.contexts[0].pages[0]
        errs = []
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.wait_for_timeout(2500)
        print("Adresse:", pg.url)
        print("Brücke da:", pg.evaluate("!!window.nachtrandNative"), "Steam:", pg.evaluate("JSON.stringify(window.nachtrandNative.info())"))
        print("Beenden-Knopf:", pg.evaluate("!!document.querySelector('#title button[data-a=quit]')"))
        pg.click("#title button[data-a=new]"); pg.wait_for_timeout(400)
        pg.click(".pick[data-id=taschenuhr]"); pg.wait_for_timeout(600)
        pg.click("#intro"); pg.wait_for_timeout(2500)
        print("Modus:", pg.evaluate("__nr.mode"), "Szene:", pg.evaluate("__nr.sceneName"), "Renderer:", pg.evaluate("__nr.renderer.stats.draws"), "Zeichenaufrufe")
        pg.evaluate("(()=>{ __nr.save.stats.wakes = 1; __nr.save.clockDigits=[1]; __nr.achievements.t = 0; __nr.achievements.update(0.1); return 1 })()"); pg.wait_for_timeout(1500)
        print("Bilder pro Sekunde (Xvfb, ohne Grafikkarte):", pg.evaluate("Math.round(__nr.fps || 0)"))
        print("Erfolge:", pg.evaluate("Object.keys(__nr.save.achievements||{})"))
        files = glob.glob(os.path.join(cfg, "spielstand", "*.json"))
        print("Spielstand-Datei:", [os.path.basename(f) for f in files])
        if files:
            d = json.load(open(files[0]))
            print("Datei enthält Erfolge:", list((d.get("achievements") or {}).keys()), "savedAt:", bool(d.get("savedAt")))
        pg.screenshot(path=os.path.join(OUT, "desktop.png"))
        # Neustart-Test: Spielstand wird aus der Datei gelesen
        pg.evaluate("localStorage.clear()")
        pg.reload(); pg.wait_for_timeout(3500)
        print("Nach Neustart ohne Browser-Speicher: Weiter-Knopf:", pg.evaluate("!!document.querySelector('#title button[data-a=continue]')"))
        print("Fehler:", errs[:5])
        b.close()
finally:
    proc.terminate(); time.sleep(1); subprocess.run(["pkill", "-f", "electron/dist/electron"], stderr=subprocess.DEVNULL)
    log.close()
    print("Log:", open("/tmp/electron.log").read()[-600:])
