"""Steam-Shopbilder aus den Bildschirmfotos (tools/bots/shop.py) zusammensetzen.
Ergebnis: store/  (Kapseln, Bibliothek, Logo, Bildschirmfotos, Symbole). Aufruf: python tools/shop_bilder.py"""
import os
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "test-shots", "shop")
OUT = os.path.join(ROOT, "store")
os.makedirs(OUT, exist_ok=True)
FONT = "/usr/share/fonts/truetype/google-fonts/ofl/cardo/Cardo-Regular.ttf"
FONT_I = "/usr/share/fonts/truetype/google-fonts/ofl/cardo/Cardo-Italic.ttf"
CREAM, WARM = (246, 234, 212), (255, 186, 104)

def img(name): return Image.open(os.path.join(SRC, name)).convert("RGB")

def cover(im, w, h, fx=0.5, fy=0.5):
    """Bild so zuschneiden und skalieren, dass es w x h füllt (Ausschnittmitte fx, fy)."""
    r = max(w / im.width, h / im.height)
    im = im.resize((round(im.width * r), round(im.height * r)), Image.LANCZOS)
    x = round((im.width - w) * fx); y = round((im.height - h) * fy)
    return im.crop((x, y, x + w, y + h))

def logo(width, tag=False):
    """Schriftzug NACHTRAND mit Mondsichel und warmem Schein, transparent."""
    size = int(width / 6.2)
    f = ImageFont.truetype(FONT, size)
    text = "NACHTRAND"
    track = size * 0.16
    widths = [f.getlength(c) for c in text]
    tw = sum(widths) + track * (len(text) - 1)
    H = int(size * (2.2 if tag else 1.75))
    W = int(tw + size * 0.8)
    L = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(L)
    x = (W - tw) / 2; y = size * 0.42
    for c, cw in zip(text, widths):
        d.text((x, y), c, font=f, fill=CREAM + (255,)); x += cw + track
    # Mondsichel über der Mitte
    cx, cy, r = W / 2, size * 0.2, size * 0.17
    moon = Image.new("L", (W, H), 0); m = ImageDraw.Draw(moon)
    m.ellipse([cx - r, cy - r, cx + r, cy + r], fill=255); m.ellipse([cx - r * 0.55, cy - r * 1.25, cx + r * 1.35, cy + r * 0.65], fill=0)
    L.paste(CREAM + (255,), (0, 0), moon)
    # feine Linie mit Raute
    ly = y + size * 1.12
    d.line([(W / 2 - tw * 0.32, ly), (W / 2 - size * 0.12, ly)], fill=CREAM + (170,), width=max(1, size // 40))
    d.line([(W / 2 + size * 0.12, ly), (W / 2 + tw * 0.32, ly)], fill=CREAM + (170,), width=max(1, size // 40))
    s = size * 0.06
    d.polygon([(W / 2, ly - s), (W / 2 + s, ly), (W / 2, ly + s), (W / 2 - s, ly)], fill=WARM + (230,))
    if tag:
        ft = ImageFont.truetype(FONT_I, int(size * 0.32))
        t = "Ein Hotel am Rand der Nacht"
        d.text(((W - ft.getlength(t)) / 2, ly + size * 0.2), t, font=ft, fill=CREAM + (220,))
    # Schein: weichgezeichnete warme Kopie dahinter
    a = L.split()[3]
    glow = Image.new("RGBA", L.size, WARM + (0,)); glow.putalpha(a.filter(ImageFilter.GaussianBlur(size * 0.18)).point(lambda v: int(v * 0.55)))
    shadow = Image.new("RGBA", L.size, (8, 4, 14, 0)); shadow.putalpha(a.filter(ImageFilter.GaussianBlur(size * 0.06)).point(lambda v: int(v * 0.8)))
    out = Image.new("RGBA", L.size, (0, 0, 0, 0))
    out.alpha_composite(shadow); out.alpha_composite(glow); out.alpha_composite(L)
    return out

def darken(im, top=0.0, bottom=0.55, left=0.0):
    """Verlauf zum Rand, damit die Schrift lesbar bleibt."""
    w, h = im.size
    g = Image.new("L", (w, h), 0); d = ImageDraw.Draw(g)
    for yy in range(h):
        k = yy / h
        v = int(255 * max(top * (1 - k) ** 2, bottom * k ** 2))
        d.line([(0, yy), (w, yy)], fill=v)
    black = Image.new("RGB", (w, h), (6, 3, 10))
    return Image.composite(black, im, g)

def place(bg, lg, cx=0.5, cy=0.5, scale=0.6):
    bg = bg.convert("RGBA")
    w = int(bg.width * scale); lg = lg.resize((w, int(lg.height * w / lg.width)), Image.LANCZOS)
    bg.alpha_composite(lg, (int(bg.width * cx - lg.width / 2), int(bg.height * cy - lg.height / 2)))
    return bg.convert("RGB")

def save(im, name, q=92):
    p = os.path.join(OUT, name)
    if name.endswith(".jpg"): im.save(p, quality=q)
    else: im.save(p)
    print(name, im.size)

L = logo(2400); LT = logo(2400, tag=True)
# Kapseln (Shop)
save(place(darken(cover(img("zimmer12.png"), 920, 430, 0.5, 0.55), 0.35, 0.3), L, 0.5, 0.36, 0.62), "header_capsule_920x430.jpg")
save(place(darken(cover(img("zimmer12.png"), 462, 174, 0.5, 0.5), 0.3, 0.3), L, 0.5, 0.5, 0.8), "small_capsule_462x174.jpg")
save(place(darken(cover(img("lobby.png"), 1232, 706, 0.5, 0.35), 0.0, 0.7), LT, 0.5, 0.78, 0.5), "main_capsule_1232x706.jpg")
save(place(darken(cover(img("zimmer1.png"), 748, 896, 0.5, 0.5), 0.0, 0.7), LT, 0.5, 0.82, 0.84), "vertical_capsule_748x896.jpg")
# Bibliothek
save(place(darken(cover(img("zimmer3.png"), 600, 900, 0.62, 0.5), 0.0, 0.72), LT, 0.5, 0.84, 0.86), "library_capsule_600x900.jpg")
save(place(darken(cover(img("zimmer12.png"), 920, 430, 0.5, 0.55), 0.35, 0.3), L, 0.5, 0.36, 0.62), "library_header_920x430.jpg")
save(cover(img("hero_room7.png"), 3840, 1240, 0.5, 0.45), "library_hero_3840x1240.jpg")
lg = logo(1280); canvas = Image.new("RGBA", (1280, 720), (0, 0, 0, 0))
lg = lg.resize((1180, int(lg.height * 1180 / lg.width)), Image.LANCZOS); canvas.alpha_composite(lg, ((1280 - lg.width) // 2, (720 - lg.height) // 2))
save(canvas, "library_logo_1280x720.png")
# Hintergrund der Shopseite: abgedunkelt, weich
bg = cover(img("lobby_kronleuchter.png"), 1438, 810).filter(ImageFilter.GaussianBlur(6))
save(ImageEnhance.Brightness(bg).enhance(0.45), "page_background_1438x810.jpg")
# Community-Symbol
save(Image.open(os.path.join(ROOT, "assets", "icon.png")).convert("RGB").resize((184, 184), Image.LANCZOS), "community_icon_184x184.jpg")
# Bildschirmfotos
os.makedirs(os.path.join(OUT, "screenshots"), exist_ok=True)
for i, n in enumerate(["lobby", "zimmer12", "zimmer3", "zimmer15", "zimmer6", "zimmer1", "zimmer10", "zimmer5", "zimmer14", "wintergarten", "zimmer7", "sonnenaufgang"], 1):
    img(n + ".png").save(os.path.join(OUT, "screenshots", f"{i:02d}_{n}.jpg"), quality=93)
print("Bildschirmfotos:", len(os.listdir(os.path.join(OUT, "screenshots"))))

# Erfolgs-Symbole: freigeschaltet (farbig) und gesperrt (grau, dunkel), 256 und 64 Pixel
import json
from PIL import ImageOps
AD = os.path.join(OUT, "achievements"); os.makedirs(AD, exist_ok=True)
jobs = json.load(open(os.path.join(ROOT, "tools", "shop_icons.json")))
def frame(im, locked=False):
    S = 256
    im = im.crop((230, 230, 850, 850)).resize((S, S), Image.LANCZOS)
    if locked:
        im = ImageEnhance.Brightness(ImageOps.grayscale(im).convert("RGB")).enhance(0.55)
    # Rahmen: feiner Ring, innen leichter Schein
    d = ImageDraw.Draw(im)
    ring = (120, 110, 120) if locked else (236, 196, 120)
    d.rounded_rectangle([4, 4, S - 5, S - 5], radius=34, outline=ring, width=4)
    mask = Image.new("L", (S, S), 0); ImageDraw.Draw(mask).rounded_rectangle([0, 0, S - 1, S - 1], radius=38, fill=255)
    bg = Image.new("RGB", (S, S), (10, 6, 16)); bg.paste(im, (0, 0), mask)
    return bg
for j in jobs:
    src = Image.open(os.path.join(SRC, f"icon_{j['id']}.png")).convert("RGB")
    for locked in (False, True):
        f = frame(src, locked)
        suffix = "_gesperrt" if locked else ""
        f.save(os.path.join(AD, f"{j['id']}{suffix}.jpg"), quality=94)
        f.resize((64, 64), Image.LANCZOS).save(os.path.join(AD, f"{j['id']}{suffix}_64.jpg"), quality=94)
print("Erfolgs-Symbole:", len(os.listdir(AD)))
