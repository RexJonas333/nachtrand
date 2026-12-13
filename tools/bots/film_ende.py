"""Filmende „Auschecken“ automatisch durchspielen, mit Bildern jeder Szene.
Aufruf: python tools/bots/film_ende.py"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from testnetz import ensure_server, open_game, OUT
from playwright.sync_api import sync_playwright

srv = ensure_server()
ok = True
try:
    with sync_playwright() as p:
        b, pg, errs = open_game(p)
        js = pg.evaluate; w = pg.wait_for_timeout
        shot = lambda n: pg.screenshot(path=os.path.join(OUT, f"film_{n}.png"))
        js("__nr.save.clockDigits=[1,2,3,4,5,6,7,8,9,10,11,12]; __nr.save.flags.door13=true; __nr.save.flags.sleptSecret=false; __nr.persist(); __nr.film.start()")
        w(4500); print("1 Szene:", js("__nr.sceneName"), "Schritt:", js("__nr.film.step"))
        pg.wait_for_function("document.querySelector('#bill .sign') && !document.querySelector('#bill .sign').classList.contains('hidden')", timeout=90000)
        w(300); shot("1_rechnung")
        pg.keyboard.down("e"); pg.wait_for_function("__nr.film.bill && __nr.film.bill.signed", timeout=30000); pg.keyboard.up("e"); w(1200); shot("1_unterschrift")
        pg.wait_for_function("__nr.film.step!=='bill'", timeout=30000); print("2 Schritt:", js("__nr.film.step"))
        w(6000); shot("2_uhr")
        w(5500); print("3 Schritt:", js("__nr.film.step"), "eingefroren:", js("__nr.player.frozen"))
        js("__nr.player.place([0.3,0,4.6],Math.PI)"); w(8000); shot("3_abbau")
        lab = js("__nr.scene.interactables.filter(i=>i.enabled()).map(i=>typeof i.label==='function'?i.label():i.label)")
        print("   Aktionen:", lab)
        js("__nr.film.leave()"); w(2500); shot("4_drehtuer"); w(2600)
        w(3500); print("5 Szene:", js("__nr.sceneName"), "Schritt:", js("__nr.film.step"))
        w(5000); js("__nr.player.yaw = -0.35; __nr.player.pitch = -0.1"); w(600); shot("5_morgen")
        js("__nr.player.yaw = -Math.PI/2*0.9; __nr.player.pitch = 0.05"); w(600); shot("5_fenster")
        lab = js("__nr.scene.interactables.filter(i=>i.enabled()).map(i=>typeof i.label==='function'?i.label():i.label)")
        print("   Aktionen:", lab)
        js("__nr.scene.interactables.find(i=>/Fenster/.test(typeof i.label==='function'?i.label():i.label)).use()")
        w(3000); shot("5_abspann")
        js("const r=document.querySelector('#credits .roll'); r && r.dispatchEvent(new Event('animationend'))")
        w(1500); shot("6_glocke")
        w(9000); print("6 Szene:", js("__nr.sceneName"), "ausgecheckt:", js("!!__nr.save.flags.checkedOut"), "Film aktiv:", js("__nr.film.active"))
        bad = [e for e in errs if 'GL Driver' not in e]
        print("Fehler:", bad[:6])
        b.close()
finally:
    if srv: srv.terminate()
