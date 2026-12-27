"""Paints the meadow behind the page, blade by blade. Run: python art/meadow.py"""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import gaussian_filter
W, H, K = 2400, 1500, 1
rng = np.random.default_rng(11)
def noise(s):
    n = gaussian_filter(rng.standard_normal((H // 4, W // 4)), s / 4, mode='wrap'); return n / n.std()
big, mid = noise(260), noise(70)
def at(a, x, y): return a[min(H // 4 - 1, max(0, int(y) // 4)), min(W // 4 - 1, max(0, int(x) // 4))]
C = np.array([[92, 134, 66], [122, 163, 82], [150, 187, 101], [181, 209, 128]], float)
def tone(v):
    v = np.clip(v, 0, 2.999); i = int(v); return C[i] + (C[i + 1] - C[i]) * (v - i)
yy, xx = np.mgrid[0:H, 0:W]
b = np.clip(1.55 + .42 * np.kron(big, np.ones((4, 4))) + .2 * np.kron(mid, np.ones((4, 4))), 0, 2.999)
i = b.astype(int); f = (b - i)[..., None]
img = Image.fromarray((C[i] + (C[np.minimum(i + 1, 3)] - C[i]) * f).astype('uint8')).filter(ImageFilter.GaussianBlur(6))
d = ImageDraw.Draw(img)
def blade(x, y, h, lean, w, col):
    pts = [(x + lean * t * t, y - h * t) for t in np.linspace(0, 1, 6)]
    L = [(px - w * (1 - t) / 2, py) for (px, py), t in zip(pts, np.linspace(0, 1, 6))]
    R = [(px + w * (1 - t) / 2, py) for (px, py), t in zip(pts, np.linspace(0, 1, 6))]
    d.polygon(L + R[::-1], fill=tuple(int(c) for c in np.clip(col, 0, 255)))
n = 15000
for y in np.sort(rng.uniform(0, H + 60, n)):
    x = rng.uniform(-20, W + 20); s = .55 + .75 * y / H
    v = 1.55 + .42 * at(big, x, y) + .2 * at(mid, x, y) + rng.normal(0, .33)
    blade(x, y, rng.uniform(12, 26) * s, rng.normal(3, 7) * s, rng.uniform(2.4, 4.4) * s, tone(v))
def tuft(x, y, s):
    for k in range(9):
        a = (k - 4) / 4
        blade(x + a * 13 * s, y, rng.uniform(34, 62) * s * (1 - .35 * abs(a)), a * 26 * s, 7 * s, tone(rng.uniform(.15, .95) if k % 3 else 2.5))
def daisy(x, y, s):
    for a in np.linspace(0, 6.283, 8)[:-1]:
        cx, cy, r = x + np.cos(a) * 7 * s, y + np.sin(a) * 5.2 * s, 4.4 * s
        d.ellipse([cx - r, cy - r * .8, cx + r, cy + r * .8], fill=(252, 252, 244))
    d.ellipse([x - 4 * s, y - 3.4 * s, x + 4 * s, y + 3.4 * s], fill=(242, 168, 44))
for y in np.sort(rng.uniform(40, H, 95)): tuft(rng.uniform(0, W), y, .5 + .65 * y / H)
for _ in range(24):
    x, y = rng.uniform(0, W), rng.uniform(60, H)
    for _ in range(rng.integers(1, 4)): daisy(x + rng.normal(0, 34), y + rng.normal(0, 20), .7 + .6 * y / H)
img.save('public/meadow.webp', quality=74, method=6)
img.resize((1200, 750), Image.LANCZOS).save('public/meadow-small.webp', quality=70, method=6)
