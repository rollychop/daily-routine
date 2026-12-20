"""Draws the Daily routine app icons. Run: python3 tools/make-icons.py (needs Pillow).

The mark is a "day ring": one day split into the routine's own colours
(walk, food, apps, work, rest, sleep) around a yellow check, on the app's dark ink.
"""
import os
from PIL import Image, ImageDraw

OUT = os.path.join(os.path.dirname(__file__), "..", "icons")
INK = (28, 24, 20)
YEL = (255, 197, 49)
# (degrees of the ring, colour) clockwise from the top: a stylised day, not to scale
SEGS = [(40, (76, 193, 124)),    # walk
        (25, (242, 176, 42)),    # breakfast
        (70, (236, 116, 176)),   # apps
        (105, (90, 140, 240)),   # work shift
        (30, (201, 183, 159)),   # wind down
        (90, (154, 146, 214))]   # sleep
GAP = 9
SS = 4


def mark(d, size, scale):
    c = size / 2
    r = size * scale / 2
    w = r * 0.30
    box = (c - r - w / 2, c - r - w / 2, c + r + w / 2, c + r + w / 2)
    a = -90 + GAP / 2
    for deg, col in SEGS:
        d.arc(box, a + GAP / 2, a + deg - GAP / 2, fill=col, width=int(w))
        a += deg
    cw = r * 0.27
    p1 = (c - r * 0.40, c + r * 0.02)
    p2 = (c - r * 0.10, c + r * 0.32)
    p3 = (c + r * 0.44, c - r * 0.30)
    for q in ((p1, p2), (p2, p3)):
        d.line(q, fill=YEL, width=int(cw))
    for x, y in (p1, p2, p3):
        d.ellipse((x - cw / 2, y - cw / 2, x + cw / 2, y + cw / 2), fill=YEL)


def render(size, kind):
    big = size * SS
    if kind in ("maskable", "full"):
        img = Image.new("RGBA", (big, big), INK + (255,))
        mark(ImageDraw.Draw(img), big, 0.50 if kind == "maskable" else 0.60)
    else:  # "any": rounded square with a transparent margin
        img = Image.new("RGBA", (big, big), (0, 0, 0, 0))
        d = ImageDraw.Draw(img)
        m = big * 0.04
        d.rounded_rectangle((m, m, big - m, big - m), radius=big * 0.22, fill=INK + (255,))
        mark(d, big, 0.62 if size > 64 else 0.70)
    img = img.resize((size, size), Image.LANCZOS)
    return img.convert("RGB") if kind == "full" else img


def main():
    os.makedirs(OUT, exist_ok=True)
    for name, size, kind in [
        ("icon-192.png", 192, "any"), ("icon-512.png", 512, "any"),
        ("maskable-192.png", 192, "maskable"), ("maskable-512.png", 512, "maskable"),
        ("apple-touch-icon.png", 180, "full"),
        ("favicon-32.png", 32, "any"), ("favicon-16.png", 16, "any"),
    ]:
        render(size, kind).save(os.path.join(OUT, name), optimize=True)
    print("icons written to", os.path.abspath(OUT))


if __name__ == "__main__":
    main()
