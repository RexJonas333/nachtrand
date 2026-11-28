"""Automatischer Rauchtest: startet das Spiel im Headless-Chrome, spielt den Kernablauf
durch und speichert Screenshots. Aufruf: python tools/smoke_test.py [ausgabeordner]
Voraussetzung: lokaler Server auf Port 8000 und Playwright."""
import sys, json, time
from pathlib import Path
from playwright.sync_api import sync_playwright

OUT = Path(sys.argv[1] if len(sys.argv) > 1 else "test-shots")
OUT.mkdir(parents=True, exist_ok=True)
URL = "http://localhost:8000/index.html"

errors = []

def shot(page, name):
    page.screenshot(path=str(OUT / f"{name}.png"))

def js(page, code):
    return page.evaluate(code)

with sync_playwright() as p:
    browser = p.chromium.launch(
        executable_path="/usr/bin/google-chrome",
        args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required"],
    )
    page = browser.new_page(viewport={"width": 1280, "height": 720})
    page.on("console", lambda m: errors.append(f"[{m.type}] {m.text}") if m.type in ("error", "warning") else None)
    page.on("pageerror", lambda e: errors.append(f"[pageerror] {e}"))
    page.goto(URL)
    page.wait_for_timeout(2500)
    shot(page, "01_title")

    # Neues Spiel
    page.click("#title button[data-a=new]")
    page.wait_for_timeout(600)
    shot(page, "02_select")
    page.click(".pick[data-id=laterne]")
    page.wait_for_timeout(1500)
    shot(page, "03_intro")
    page.click("#intro")
    page.wait_for_timeout(2500)
    shot(page, "04_lobby")
    state = js(page, "({mode: __nr.mode, scene: __nr.sceneName, held: __nr.save.heldItem})")
    print("Zustand nach Intro:", state)

    # Portier ansprechen: direkt vor dem Tresen, Blick auf ihn
    js(page, "__nr.placeAt({pos:[0,0,-4.4], yaw:0}); __nr.player.pitch = 0.32")
    page.wait_for_timeout(400)
    prompt = js(page, "document.getElementById('prompt').textContent")
    print("Hinweis am Tresen:", prompt)
    page.keyboard.press("KeyE")
    page.wait_for_timeout(1800)
    shot(page, "05_portier_dialog")
    for _ in range(12):
        page.keyboard.press("KeyE")
        page.wait_for_timeout(150)
    print("Dialog aktiv:", js(page, "__nr.dlg.active"))

    # Flur und Tür 1
    js(page, "__nr.placeAt({pos:[12,0,-0.2], yaw:0}); __nr.player.pitch = 0.05")
    page.wait_for_timeout(500)
    shot(page, "06_corridor")
    print("Hinweis an Tür 1:", js(page, "document.getElementById('prompt').textContent"))
    page.keyboard.press("KeyE")
    page.wait_for_timeout(3000)
    print("Szene:", js(page, "__nr.sceneName"))
    shot(page, "07_room1_spawn")

    # Laufen
    page.keyboard.down("KeyW")
    page.wait_for_timeout(1200)
    page.keyboard.up("KeyW")
    pos = js(page, "__nr.player.feetWorld().map(v=>+v.toFixed(2))")
    print("Position nach Laufen:", pos)

    # Blick zum Turm, Gesamtansicht
    js(page, "__nr.placeAt({pos:[10,0,6], yaw:-0.35}); __nr.player.pitch = 0.15")
    page.wait_for_timeout(600)
    shot(page, "08_room1_tower")

    # Fundstück aufheben (Zettel hinter der Tür)
    js(page, "__nr.placeAt({pos:[0.4,0,12.6], yaw:0}); __nr.player.pitch = -0.45")
    page.wait_for_timeout(400)
    print("Hinweis Fundstück:", js(page, "document.getElementById('prompt').textContent"))
    page.keyboard.press("KeyE")
    page.wait_for_timeout(500)
    print("Fundstücke:", js(page, "Object.keys(__nr.save.items)"))

    # Turmspitze und Blick nach oben → Schwerkraft kippt
    js(page, "__nr.debugGoto('room1','gallery'); __nr.player.yaw = 0")
    page.wait_for_timeout(800)
    shot(page, "09_gallery")
    js(page, "__nr.player.pitch = 1.3")
    page.wait_for_timeout(2600)
    print("Gekippt:", js(page, "__nr.player.flipped"))
    page.wait_for_timeout(500)
    shot(page, "10_falling")
    # Warten bis gelandet
    for _ in range(40):
        page.wait_for_timeout(250)
        if js(page, "__nr.player.onGround"):
            break
    landed = js(page, "({g: __nr.player.onGround, f: __nr.player.flipped, w: __nr.player.feetWorld().map(v=>+v.toFixed(2))})")
    print("Nach dem Fall:", landed)
    js(page, "__nr.player.pitch = 0.1")
    page.wait_for_timeout(600)
    shot(page, "11_underside")

    # Unterseite: zur Ziffer
    js(page, "__nr.debugGoto('room1','under'); __nr.player.yaw = Math.PI; __nr.player.pitch = 0.05")
    page.wait_for_timeout(700)
    shot(page, "12_under_view")
    # Laterne: Galerie unten (Weltkoordinaten), Blick zur Ziffer
    js(page, "__nr.placeAt({pos:[0,-16.9,-23.4], yaw:0}, true); __nr.player.pitch = -0.18")
    page.wait_for_timeout(700)
    print("Hinweis Ziffer:", js(page, "document.getElementById('prompt').textContent"))
    shot(page, "13_digit")
    page.keyboard.press("KeyE")
    page.wait_for_timeout(400)
    print("Trägt:", js(page, "__nr.save.carrying"))

    # Aufwachen über Klarheit
    js(page, "__nr.clarity.value = 0.05")
    page.wait_for_timeout(3500)
    print("Nach Aufwachen:", js(page, "({scene: __nr.sceneName, carrying: __nr.save.carrying})"))
    shot(page, "14_wake_lobby")

    # Ziffer einsetzen
    js(page, "__nr.placeAt({pos:[0,0,-3.2], yaw:0}); __nr.player.pitch = 0.42")
    page.wait_for_timeout(400)
    print("Hinweis Uhr:", js(page, "document.getElementById('prompt').textContent"))
    page.keyboard.press("KeyE")
    page.wait_for_timeout(1200)
    print("Ziffern in der Uhr:", js(page, "__nr.save.clockDigits"), js(page, "__nr.clockText()"))
    shot(page, "15_clock")
    page.wait_for_timeout(2200)
    shot(page, "16_portier_after")
    for _ in range(6):
        page.keyboard.press("KeyE")
        page.wait_for_timeout(120)

    # Notizbuch
    page.keyboard.press("Tab")
    page.wait_for_timeout(500)
    shot(page, "17_notebook")
    page.keyboard.press("Tab")
    page.wait_for_timeout(300)
    page.keyboard.press("Escape")
    page.wait_for_timeout(600)
    shot(page, "17b_pause")
    page.click("#menu button[data-a=resume]")
    page.wait_for_timeout(300)

    # Neu laden: Fortschritt bleibt?
    page.reload()
    page.wait_for_timeout(2500)
    saved = js(page, "JSON.parse(localStorage.getItem('nachtrand.save'))")
    print("Gespeichert:", {k: saved[k] for k in ("clockDigits", "carrying", "heldItem", "sand", "nights")}, "Fundstücke:", len(saved["items"]))
    print("Titel bietet Weiter:", js(page, "!!document.querySelector('#title button[data-a=continue]')"))
    page.click("#title button[data-a=continue]")
    page.wait_for_timeout(1500)
    js(page, "__nr.showFps = true")
    page.wait_for_timeout(1200)
    print("Statistik Lobby:", js(page, "document.getElementById('fps').textContent"))
    js(page, "__nr.debugGoto('room1')")
    page.wait_for_timeout(1200)
    print("Statistik Zimmer 1:", js(page, "document.getElementById('fps').textContent"))
    shot(page, "18_stats")

    browser.close()

print("\nKonsolenfehler/-warnungen:", len(errors))
for e in errors:
    print("  ", e)
