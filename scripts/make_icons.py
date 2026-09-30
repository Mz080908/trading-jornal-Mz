"""Generate PWA icons: solid rounded-square with an accent gradient + chart mark."""
import os
from PIL import Image, ImageDraw

OUT = os.path.join(os.path.dirname(__file__), "..", "public", "icons")
os.makedirs(OUT, exist_ok=True)


def make(size, maskable=False, path=OUT):
    # gradient: #4f5bff -> #8b5cf6
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    px = img.load()
    c0 = (79, 91, 255)
    c1 = (139, 92, 246)
    for y in range(size):
        for x in range(size):
            t = (x + y) / (2 * size)
            px[x, y] = (
                int(c0[0] + (c1[0] - c0[0]) * t),
                int(c0[1] + (c1[1] - c0[1]) * t),
                int(c0[2] + (c1[2] - c0[2]) * t),
                255,
            )

    # rounded corners (maskable keeps a full-bleed square)
    if not maskable:
        overlay = Image.new("L", (size, size), 0)
        d = ImageDraw.Draw(overlay)
        r = int(size * 0.22)
        d.rounded_rectangle([0, 0, size - 1, size - 1], radius=r, fill=255)
        img.putalpha(overlay)

    # chart mark
    draw = ImageDraw.Draw(img)
    s = size
    w = max(2, int(s * 0.065))
    pts = [
        (int(s * 0.22), int(s * 0.68)),
        (int(s * 0.42), int(s * 0.50)),
        (int(s * 0.56), int(s * 0.60)),
        (int(s * 0.79), int(s * 0.32)),
    ]
    draw.line(pts, fill=(255, 255, 255, 255), width=w, joint="curve")
    # arrow head
    ah = int(s * 0.11)
    hx, hy = pts[-1]
    draw.line([(hx, hy), (hx - ah, hy)], fill=(255, 255, 255, 255), width=w)
    draw.line([(hx, hy), (hx, hy + ah)], fill=(255, 255, 255, 255), width=w)
    return img


make(192).save(os.path.join(OUT, "icon-192.png"))
make(512).save(os.path.join(OUT, "icon-512.png"))
make(512, maskable=True).save(os.path.join(OUT, "icon-maskable-512.png"))
print("icons written:", sorted(os.listdir(OUT)))
