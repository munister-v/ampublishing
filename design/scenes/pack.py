# Balances the renders to the colours of the site and writes them as webp into public/images/scenes.
# The edges of every picture run into the ground of the page: paper #F5F2EB by day, navy #0E1726 by night.
import os, sys
import numpy as np
from PIL import Image
SRC = sys.argv[1]; DST = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../public/images/scenes"); os.makedirs(DST, exist_ok=True)
PAPER = np.array([245, 242, 235], np.float32) / 255; NAVY = np.array([14, 23, 38], np.float32) / 255
def load(f): return np.asarray(Image.open(os.path.join(SRC, f)).convert("RGB")).astype(np.float32) / 255
def img(a): return Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8))
def s(e0, e1, v): t = np.clip((v - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t)
def save(im, name, q=84):
    im.save(os.path.join(DST, name), quality=q, method=6); print(name, im.size, os.path.getsize(os.path.join(DST, name)) // 1024, "KB")
def ground(a, c, left, right=0, top=0, bottom=0):
    h, w = a.shape[:2]; y, x = np.mgrid[0:h, 0:w].astype(np.float32); x /= w; y /= h; k = np.ones((h, w), np.float32)
    if left: k *= s(left[0], left[1], x)
    if right: k *= 1 - s(1 - right, 1, x)
    if top: k *= s(0, top, y)
    if bottom: k *= 1 - s(1 - bottom, 1, y)
    return a * k[..., None] + c * (1 - k[..., None])
def day(a):
    ref = np.percentile(a.reshape(-1, 3), 80, axis=0); a = a * (PAPER / ref); m = a.max(-1, keepdims=True)
    return a * np.where(m > .9, (.9 + .1 * (1 - np.exp(-(m - .9) / .1))) / np.maximum(m, 1e-4), 1)
def even(a):
    """The desk is lit unevenly; the page is not. The light on the bare desk is measured round the things and levelled."""
    from PIL import ImageFilter
    h, w = a.shape[:2]; ref = np.percentile(a.reshape(-1, 3), 80, axis=0); rel = a / ref; lum = rel.mean(-1)
    bare = ((np.abs(rel - lum[..., None]).max(-1) < .035) & (lum > .74)).astype(np.float32)
    small = lambda q: Image.fromarray((np.clip(q, 0, 2) * 127).astype(np.uint8)).resize((220, round(220 * h / w)), Image.BOX)
    bare = np.asarray(small(bare).filter(ImageFilter.MinFilter(3))).astype(np.float32) / 127
    r = np.arange(-40, 41); k = np.exp(-r * r / (2 * 16 ** 2)).astype(np.float32); k /= k.sum()
    def bl(q):
        for ax in (0, 1): q = np.apply_along_axis(lambda v: np.convolve(np.pad(v, 40, mode="edge"), k, "valid"), ax, q)
        return q
    out = np.empty_like(a)
    for c in range(3):
        v = np.asarray(Image.fromarray(a[..., c], "F").resize((220, round(220 * h / w)), Image.BOX)); g = bl(v * bare) / np.maximum(bl(bare), 1e-3)
        g = np.where(bl(bare) < .02, ref[c], g); out[..., c] = a[..., c] / np.asarray(Image.fromarray(g.astype(np.float32), "F").resize((w, h), Image.BICUBIC)) * PAPER[c]
    m = out.max(-1, keepdims=True); return out * np.where(m > .93, (.93 + .05 * (1 - np.exp(-(m - .93) / .05))) / np.maximum(m, 1e-4), 1)
def has(f): return os.path.exists(os.path.join(SRC, f))
def both(a, name, small, box):
    save(img(a), name + ".webp"); h, w = a.shape[:2]; x0, x1, y0, y1 = box
    c = img(a[int(y0 * h):int(y1 * h), int(x0 * w):int(x1 * w)]); save(c.resize((small, round(small * c.height / c.width)), Image.LANCZOS), name + "-m.webp", 82)
if has("desk-day.png"): both(ground(even(load("desk-day.png")), PAPER, (.0, .34), .06, .16, .10), "desk-day", 1000, (.40, 1, 0, 1))
if has("desk-night.png"): both(ground(load("desk-night.png"), NAVY, (.0, .34), .04, .16, .10), "desk-night", 1000, (.40, 1, 0, 1))
if has("stage-day.png"): both(ground(day(load("stage-day.png")), PAPER, (.0, .45), 0, .0, .14), "stage-day", 1000, (.40, 1, 0, 1))
if has("nib-day.png"): both(ground(day(load("nib-day.png")), PAPER, (.45, .66), 0, .0, .14), "nib-day", 1000, (.44, 1, 0, 1))
if has("shelf-day.png"): both(ground(day(load("shelf-day.png")), PAPER, (.0, .42), 0, .10, .06), "shelf-day", 1000, (.40, 1, 0, 1))
if has("band.png"): both(ground(load("band.png"), NAVY, (.05, .45), .10, .16, .10), "emblem-night", 1000, (.45, 1, 0, 1))
for k in range(5):
    if has(f"band-glint-{k}.png"): save(img(np.clip(load(f"band-glint-{k}.png") - .02, 0, 1)), f"emblem-glint-{k}.webp", 78)
if has("europe.png"):
    im = Image.open(os.path.join(SRC, "europe.png")).convert("RGBA"); im.save(os.path.join(DST, "europe.webp"), quality=84, method=6, alpha_quality=80); print("europe", os.path.getsize(os.path.join(DST, "europe.webp")) // 1024, "KB")
