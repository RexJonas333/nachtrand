"""Phase 8: Tastenbelegung, Gamepad, Menü mit Gamepad, Untertitel, Textgröße, Three.js-Renderer.
Aufruf: python tools/bots/eingabe.py"""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from testnetz import ensure_server, open_game, OUT
from playwright.sync_api import sync_playwright

srv = ensure_server()
try:
    with sync_playwright() as p:
        b, pg, errs = open_game(p)
        js = pg.evaluate; w = pg.wait_for_timeout
        print("Renderer:", js("__nr.renderer.three ? 'Three.js r' + (window.__THREE_REV || '') : 'alt'"), js("__nr.renderer.three.capabilities.isWebGL2"))
        # Tastenbelegung
        js("(()=>{ __nr.save.settings.keys = { use: 'KeyG' }; __nr.applySettings(); return 1 })()")
        r = js("(()=>{ window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyG'})); const a=__nr.input.hit('KeyE'); window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyG'})); return a })()")
        print("G wirkt als Benutzen:", r)
        r = js("(()=>{ window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyE'})); const a=__nr.input.hit('KeyE'); window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyE'})); return a })()")
        print("E wirkt nicht mehr:", not r)
        print("Aufforderung:", js("__nr.keyLabel('E – aufheben')"))
        js("(()=>{ __nr.save.settings.keys = {}; __nr.applySettings(); return 1 })()")
        # Gamepad simulieren
        js("""(()=>{ window.__pad = { connected: true, axes: [0, -1, 0.9, 0], buttons: Array.from({length: 17}, () => ({ pressed: false, value: 0 })) };
               navigator.getGamepads = () => [window.__pad]; return 1 })()""")
        js("__nr.debugGoto('lobby')"); w(500)
        p0 = js("[...__nr.player.pos, __nr.player.yaw]")
        w(1200)
        p1 = js("[...__nr.player.pos, __nr.player.yaw]")
        print("Linker Stick bewegt:", round(((p1[0]-p0[0])**2 + (p1[2]-p0[2])**2) ** 0.5, 2), "m, rechter Stick dreht:", round(p1[3] - p0[3], 2), "rad")
        print("Aufforderung mit Gamepad:", js("__nr.keyLabel('E – aufheben')"))
        js("(()=>{ __pad.axes=[0,0,0,0]; __pad.buttons[2].pressed = true; return 1 })()"); w(100)
        print("X-Knopf = Benutzen gehalten:", js("__nr.input.down('KeyE')"))
        js("(()=>{ __pad.buttons[2].pressed = false; return 1 })()")
        # Menü mit dem Gamepad
        js("__nr.menus.openPause()"); w(300)
        js("(()=>{ __pad.buttons[13].pressed = true; return 1 })()"); w(80); js("(()=>{ __pad.buttons[13].pressed = false; return 1 })()"); w(80)
        js("(()=>{ __pad.buttons[13].pressed = true; return 1 })()"); w(80); js("(()=>{ __pad.buttons[13].pressed = false; return 1 })()"); w(200)
        print("Auswahl im Menü:", js("document.querySelector('.padfocus') ? (document.querySelector('.padfocus').textContent || document.querySelector('.padfocus').tagName) : null"))
        js("document.querySelectorAll('#menu details').forEach(d=>d.open=true)"); w(200)
        pg.screenshot(path=os.path.join(OUT, "eingabe_menue.png"))
        js("__nr.menus.closePause()")
        navigator_restore = js("(()=>{ navigator.getGamepads = () => []; return 1 })()")
        # Untertitel und Textgröße
        js("(()=>{ __nr.save.settings.captions = true; __nr.save.settings.uiScale = 1.5; __nr.save.settings.contrast = true; __nr.applySettings(); return 1 })()")
        js("(()=>{ const c=__nr.cam.pos; __nr.director.step([c[0]-4, c[1], c[2]], 1); __nr.director.stinger('dread'); return 1 })()"); w(200)
        print("Untertitel:", js("document.getElementById('captions')?.innerText"))
        print("Textgröße Einblendung:", js("getComputedStyle(document.getElementById('toast')).fontSize"))
        js("__nr.hud.toast('Ein Satz in großer Schrift mit dunklem Hintergrund.', 5)"); w(900)
        pg.screenshot(path=os.path.join(OUT, "eingabe_text.png"))
        print("Fehler:", [e for e in errs if 'GL Driver' not in e][:6])
        b.close()
finally:
    if srv: srv.terminate()
