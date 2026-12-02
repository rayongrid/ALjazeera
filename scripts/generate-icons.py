#!/usr/bin/env python3
"""يولّد أيقونات PWA وصورة المعاينة (og-image) بهوية ALjazeera. شغّله: npm run icons  (يحتاج Pillow)"""
import os
from PIL import Image, ImageDraw, ImageFont
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
OUT = os.path.join(ROOT, "assets", "img", "icons")
os.makedirs(OUT, exist_ok=True)
NAVY, BLUE, ORANGE = (15, 42, 74), (47, 111, 219), (242, 140, 56)
FONTS = ["/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", "/Library/Fonts/Arial Bold.ttf", "C:/Windows/Fonts/arialbd.ttf"]
def font(size):
    for f in FONTS:
        if os.path.exists(f): return ImageFont.truetype(f, size)
    return ImageFont.load_default()
def gradient(w, h):
    img = Image.new("RGB", (w, h), NAVY); px = img.load()
    for y in range(h):
        for x in range(w):
            t = (x / w * .5 + y / h * .5); px[x, y] = tuple(int(NAVY[i] + (BLUE[i] - NAVY[i]) * t * .55) for i in range(3))
    return img
def icon(size, maskable=False, rounded=True):
    img = gradient(size, size); d = ImageDraw.Draw(img)
    pad = size * (.22 if maskable else .12)
    d.rounded_rectangle([size * .08, size * .78, size * .92, size * .84], radius=size * .03, fill=ORANGE) if not maskable else d.rounded_rectangle([size * .2, size * .74, size * .8, size * .79], radius=size * .02, fill=ORANGE)
    f = font(int(size * (.34 if maskable else .42))); t = "AJ"
    bb = d.textbbox((0, 0), t, font=f); w, h = bb[2] - bb[0], bb[3] - bb[1]
    d.text(((size - w) / 2 - bb[0], (size * .70 - h) / 2 - bb[1] + size * .06), t, font=f, fill=(255, 255, 255))
    if rounded and not maskable:
        m = Image.new("L", (size, size), 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, size - 1, size - 1], radius=int(size * .22), fill=255)
        out = Image.new("RGBA", (size, size), (0, 0, 0, 0)); out.paste(img, (0, 0), m); return out
    return img.convert("RGBA")
icon(192).save(os.path.join(OUT, "icon-192.png"))
icon(512).save(os.path.join(OUT, "icon-512.png"))
icon(512, maskable=True).save(os.path.join(OUT, "icon-maskable-512.png"))
icon(180, rounded=False).convert("RGB").save(os.path.join(OUT, "icon-apple-touch.png"))
og = gradient(1200, 630); d = ImageDraw.Draw(og)
d.rounded_rectangle([80, 400, 340, 412], radius=6, fill=ORANGE)
d.text((80, 190), "ALjazeera", font=font(120), fill=(255, 255, 255))
d.text((80, 340), "Computer Accessories & Repair", font=font(40), fill=(200, 218, 245))
d.text((80, 440), "Order via WhatsApp - no sign-up", font=font(30), fill=(242, 140, 56))
og.save(os.path.join(ROOT, "assets", "img", "og-image.jpg"), quality=88)
print("✔ icons + og-image")
