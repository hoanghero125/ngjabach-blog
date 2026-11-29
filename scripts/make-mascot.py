"""Make the site's mascot (Roland) from one black-on-white image: a transparent sticker with a
cream outline and a thin gold edge, plus the favicon set.

usage: python scripts/make-mascot.py <source.jpg> <out_dir>
needs: pip install numpy scipy pillow
Writes roland-512.png, roland-256.png, roland-128.png, cursor-32.png, cursor-pointer-32.png
(copy to public/img/roland/) and
icon-32.png, icon-192.png, apple-touch-icon.png, favicon.ico (copy to public/).
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter, ImageOps
from scipy import ndimage

src, out = Path(sys.argv[1]), Path(sys.argv[2])
out.mkdir(parents=True, exist_ok=True)

g = np.asarray(Image.open(src).convert("L"), dtype=np.float32)
H, W = g.shape

# 1. Background = light pixels connected to the border. The face is light too, but enclosed by hair and suit.
light = g > 170
lab, _ = ndimage.label(light)
border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
bg = np.isin(lab, list(border))
fig = ~bg
fig = ndimage.binary_fill_holes(fig)
# Smooth the jagged upscale edge: blur the mask and re-threshold.
fig = ndimage.gaussian_filter(fig.astype(np.float32), 6) > 0.5

# 2. Crop to the figure with a margin for the outline.
ys, xs = np.where(fig)
pad = int(0.14 * max(H, W))
y0, y1 = ys.min() - pad, ys.max() + pad
x0, x1 = xs.min() - pad, xs.max() + pad
side = max(y1 - y0, x1 - x0)
cy, cx = (y0 + y1) // 2, (x0 + x1) // 2
y0, x0 = cy - side // 2, cx - side // 2
canvas_g = np.full((side, side), 255, np.float32)
canvas_f = np.zeros((side, side), bool)
sy0, sx0 = max(y0, 0), max(x0, 0)
sy1, sx1 = min(y0 + side, H), min(x0 + side, W)
canvas_g[sy0 - y0:sy1 - y0, sx0 - x0:sx1 - x0] = g[sy0:sy1, sx0:sx1]
canvas_f[sy0 - y0:sy1 - y0, sx0 - x0:sx1 - x0] = fig[sy0:sy1, sx0:sx1]
g, fig = canvas_g, canvas_f

# 3. Warm two-tone: ink for the darks, ivory for the face, keeping the drawn grey shading.
gray = Image.fromarray(np.clip(g, 0, 255).astype(np.uint8))
gray = gray.filter(ImageFilter.GaussianBlur(1.2))
warm = ImageOps.colorize(gray, black="#1a130c", white="#fbf3e2", mid="#7d6a55").convert("RGBA")
warm = np.asarray(warm).copy()

# 4. Sticker outline: a cream band, then a thin gold edge.
r_band = int(0.035 * side)
r_edge = int(0.046 * side)
dist = ndimage.distance_transform_edt(~fig)
band = (dist > 0) & (dist <= r_band)
edge = (dist > r_band) & (dist <= r_edge)

img = np.zeros((side, side, 4), np.uint8)
img[fig] = warm[fig]
img[fig, 3] = 255
img[band] = (243, 233, 210, 255)  # cream, the dark theme's ink colour
img[edge] = (201, 162, 74, 255)   # gold, the light theme's accent

big = Image.fromarray(img, "RGBA").resize((1024, 1024), Image.LANCZOS)
# Soft anti-aliased silhouette edge.
a = big.getchannel("A").filter(ImageFilter.GaussianBlur(1.0))
big.putalpha(a)

for size in (512, 256, 128):
    big.resize((size, size), Image.LANCZOS).save(out / f"roland-{size}.png", optimize=True)

# Icons: the head only (top ~62% of the figure), centred.
bx0, by0, bx1, by1 = big.getchannel("A").point(lambda v: 255 if v > 40 else 0).getbbox()
w = bx1 - bx0
hs = int(w * 1.04)
hx = bx0 + (w - hs) // 2
head = big.crop((hx, by0 - 10, hx + hs, by0 - 10 + hs))
for size, name in ((32, "icon-32.png"), (192, "icon-192.png"), (180, "apple-touch-icon.png")):
    head.resize((size, size), Image.LANCZOS).save(out / name, optimize=True)
head.resize((64, 64), Image.LANCZOS).save(out / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48), (64, 64)])
# Cursors (32 px is the size every browser accepts): the head, and a tilted head for links and buttons.
def cursor(img, name):
    c = Image.new("RGBA", (32, 32), (0, 0, 0, 0))
    c.alpha_composite(img.resize((30, 30), Image.LANCZOS), (1, 1))
    c.save(out / name, optimize=True)


cursor(head, "cursor-32.png")
cursor(head.rotate(16, resample=Image.BICUBIC), "cursor-pointer-32.png")
print("ok", side, [p.name for p in sorted(out.iterdir())])
