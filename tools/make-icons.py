"""Draws the Daily routine app icons. Run: python3 tools/make-icons.py (needs Pillow).

The mark is the app's own progress ring: a dark arc three quarters full on the
yellow band colour, a red "today" dot at its end, and a check in the middle.
"""
import math
import os
from PIL import Image, ImageDraw

OUT = os.path.join(os.path.dirname(__file__), "..", "icons")
YEL = (255, 197, 49)
YEL_DEEP = (224, 161, 27)
INK = (28, 24, 20)
RED = (216, 58, 36)
SS = 4  # supersampling


def arc_points(cx, cy, r, a0, a1, n=400):
    return [(cx + r * math.cos(math.radians(a)), cy + r * math.sin(math.radians(a)))
            for a in (a0 + (a1 - a0) * i / n for i in range(n + 1))]


def thick_line(d, pts, w, col):
    d.line(pts, fill=col, width=int(w))
    for x, y in (pts[0], pts[-1]):
        d.ellipse((x - w / 2, y - w / 2, x + w / 2, y + w / 2), fill=col)


def mark(d, size, scale):
    """Draw the ring and check centred, `scale` = share of the canvas the ring spans."""
    c = size / 2
    r = size * scale / 2
    w = r * 0.30
    box = (c - r - w / 2, c - r - w / 2, c + r + w / 2, c + r + w / 2)
    # track
    d.arc(box, 0, 360, fill=YEL_DEEP, width=int(w))
    # progress, from 12 o'clock clockwise, 270 degrees, with round caps
    a0, a1 = -90, 180
    d.arc(box, a0, a1, fill=INK, width=int(w))
    pts = arc_points(c, c, r, a0, a1, 2)
    for x, y in (pts[0], pts[-1]):
        d.ellipse((x - w / 2, y - w / 2, x + w / 2, y + w / 2), fill=INK)
    # today dot sits at the end of the arc
    x, y = pts[-1]
    dr = w * 0.62
    d.ellipse((x - dr, y - dr, x + dr, y + dr), fill=RED)
    # check mark
    cw = r * 0.26
    p1 = (c - r * 0.42, c + r * 0.02)
    p2 = (c - r * 0.10, c + r * 0.34)
    p3 = (c + r * 0.46, c - r * 0.32)
    thick_line(d, [p1, p2], cw, INK)
    thick_line(d, [p2, p3], cw, INK)


def render(size, kind):
    big = size * SS
    if kind == "maskable":
        img = Image.new("RGBA", (big, big), YEL + (255,))
        d = ImageDraw.Draw(img)
        mark(d, big, 0.50)  # keeps everything inside the 80% safe circle
    elif kind == "full":  # Apple touch icon: no transparency, iOS rounds it
        img = Image.new("RGBA", (big, big), YEL + (255,))
        d = ImageDraw.Draw(img)
        mark(d, big, 0.56)
    else:  # "any": rounded square with a transparent margin
        img = Image.new("RGBA", (big, big), (0, 0, 0, 0))
        d = ImageDraw.Draw(img)
        m = big * 0.04
        d.rounded_rectangle((m, m, big - m, big - m), radius=big * 0.22, fill=YEL + (255,))
        mark(d, big, 0.58)
    img = img.resize((size, size), Image.LANCZOS)
    if kind == "full":
        img = img.convert("RGB")
    return img


def main():
    os.makedirs(OUT, exist_ok=True)
    jobs = [
        ("icon-192.png", 192, "any"),
        ("icon-512.png", 512, "any"),
        ("maskable-192.png", 192, "maskable"),
        ("maskable-512.png", 512, "maskable"),
        ("apple-touch-icon.png", 180, "full"),
        ("favicon-32.png", 32, "any"),
        ("favicon-16.png", 16, "any"),
    ]
    for name, size, kind in jobs:
        render(size, kind).save(os.path.join(OUT, name), optimize=True)
    print("icons written to", os.path.abspath(OUT))


if __name__ == "__main__":
    main()
