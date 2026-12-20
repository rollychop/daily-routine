"""Draws the Daily routine app icons. Run: python3 tools/make-icons.py (needs Pillow).

The mark is a "day ring" in Quilt Tally's launcher style: Quilt Tally's mat green
with its cutting-mat grid lines, the day's blocks as a ring (done in mint, now in
ruler yellow, still to come in a darker green) around a paper-white check.
"""
import os
from PIL import Image, ImageDraw

OUT = os.path.join(os.path.dirname(__file__), "..", "icons")
INK = (36, 80, 63)        # Quilt Tally launcher background #24503F
GRID = (47, 97, 80)       # mat lines #2F6150
MINT = (159, 211, 186)    # #9FD3BA
YEL = (246, 201, 69)      # ruler yellow #F6C945
DIM = (61, 113, 93)
PAPER = (245, 247, 244)   # #F5F7F4
# (degrees of the ring, colour) clockwise from the top: a stylised day, not to scale
SEGS = [(40, MINT),     # walk, done
        (25, MINT),     # breakfast, done
        (70, YEL),      # apps, now
        (105, DIM),     # work shift
        (30, DIM),      # wind down
        (90, DIM)]      # sleep
GAP = 9
SS = 4


def mark(d, size, scale, small=False):
    c = size / 2
    r = size * scale / 2
    w = r * 0.30
    box = (c - r - w / 2, c - r - w / 2, c + r + w / 2, c + r + w / 2)
    a = -90 + GAP / 2
    for deg, col in SEGS:
        if small and col == DIM:  # too faint to read at favicon size
            a += deg
            continue
        d.arc(box, a + GAP / 2, a + deg - GAP / 2, fill=col, width=int(w))
        a += deg
    cw = r * 0.27
    p1 = (c - r * 0.40, c + r * 0.02)
    p2 = (c - r * 0.10, c + r * 0.32)
    p3 = (c + r * 0.44, c - r * 0.30)
    for q in ((p1, p2), (p2, p3)):
        d.line(q, fill=PAPER, width=int(cw))
    for x, y in (p1, p2, p3):
        d.ellipse((x - cw / 2, y - cw / 2, x + cw / 2, y + cw / 2), fill=PAPER)


def grid(d, x0, y0, x1, y1, size):
    """Quilt Tally's cutting-mat lines: two each way, at 33/108 and 75/108 of the tile."""
    w = max(1, round(size / 108))
    for f in (33 / 108, 75 / 108):
        x = x0 + (x1 - x0) * f
        y = y0 + (y1 - y0) * f
        d.rectangle((x, y0, x + w, y1), fill=GRID)
        d.rectangle((x0, y, x1, y + w), fill=GRID)


def render(size, kind):
    big = size * SS
    if kind in ("maskable", "full"):
        img = Image.new("RGBA", (big, big), INK + (255,))
        d = ImageDraw.Draw(img)
        grid(d, 0, 0, big, big, big)
        mark(d, big, 0.50 if kind == "maskable" else 0.60)
    else:  # "any": rounded square with a transparent margin
        img = Image.new("RGBA", (big, big), (0, 0, 0, 0))
        d = ImageDraw.Draw(img)
        m = big * 0.04
        d.rounded_rectangle((m, m, big - m, big - m), radius=big * 0.22, fill=INK + (255,))
        if size > 64:
            mask = Image.new("L", (big, big), 0)
            ImageDraw.Draw(mask).rounded_rectangle((m, m, big - m, big - m), radius=big * 0.22, fill=255)
            lines = Image.new("RGBA", (big, big), (0, 0, 0, 0))
            grid(ImageDraw.Draw(lines), m, m, big - m, big - m, big)
            img.paste(lines, (0, 0), Image.composite(lines, Image.new("RGBA", (big, big)), mask).split()[3])
        mark(d, big, 0.62 if size > 64 else 0.70, small=size <= 64)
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
