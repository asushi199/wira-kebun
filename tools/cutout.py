#!/usr/bin/env python3
"""Cut characters off a white-background capture.
usage: cutout.py capture.png out_prefix [--h 200] [--names a,b,c] [--gap 20] [--thr 228]
Splits by empty column gaps, writes out_prefix_<name>.webp (RGBA) trimmed and scaled to height --h."""
import sys, argparse
import numpy as np
from PIL import Image
from scipy import ndimage

ap = argparse.ArgumentParser()
ap.add_argument('src'); ap.add_argument('prefix')
ap.add_argument('--h', type=int, default=200); ap.add_argument('--names', default='')
ap.add_argument('--gap', type=int, default=20); ap.add_argument('--thr', type=int, default=228)
ap.add_argument('--holes', type=int, default=0, help='also clear enclosed white areas bigger than this many px')
ap.add_argument('--minarea', type=int, default=3000)
a = ap.parse_args()
im = np.asarray(Image.open(a.src).convert('RGB')).astype(np.int16)
H, W, _ = im.shape
mx, mn = im.max(2), im.min(2)
whiteish = (mn > a.thr) & ((mx - mn) < 20)
lab, n = ndimage.label(whiteish)
border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
bg = np.isin(lab, list(border))
if a.holes:
    pure = (mn > 238) & ((mx - mn) < 12)
    lh, nh = ndimage.label(pure & ~bg)
    if nh:
        sz = ndimage.sum(np.ones_like(lh), lh, range(1, nh + 1))
        bg |= np.isin(lh, [i + 1 for i, s_ in enumerate(sz) if s_ >= a.holes])
# soft edge: fade light pixels touching background
fg = ~bg
alpha = fg.astype(np.float32)
edge = fg & ndimage.binary_dilation(bg, iterations=2)
light = im.mean(2)
alpha[edge] = np.clip((255 - light[edge]) / (255 - 150), 0, 1)
# remove specks
lab2, n2 = ndimage.label(alpha > 0.3)
sizes = ndimage.sum(np.ones_like(lab2), lab2, range(1, n2 + 1))
keep = np.isin(lab2, [i + 1 for i, s in enumerate(sizes) if s >= 150])
alpha[~ndimage.binary_dilation(keep, iterations=2)] = 0
mask = ndimage.binary_dilation(alpha > 0.3, iterations=3)
lab3, n3 = ndimage.label(mask)
objs = ndimage.find_objects(lab3)
cand = []
for i, sl in enumerate(objs):
    area = (lab3[sl] == i + 1).sum()
    if area >= a.minarea: cand.append((sl[1].start, sl[1].stop - 1, i + 1, area))
cand.sort()
if a.names: 
    n = len(a.names.split(','))
    if len(cand) > n: cand = sorted(sorted(cand, key=lambda c: -c[3])[:n])
ranges = [(c[0], c[1]) for c in cand]
comp = [c[2] for c in cand]
names = a.names.split(',') if a.names else [str(i) for i in range(len(ranges))]
rgba = np.dstack([im.astype(np.uint8), (alpha * 255).astype(np.uint8)])
crops = []
for (x0, x1), ci, nm in zip(ranges, comp, names):
    own = lab3 == ci
    rows = np.where(own[:, x0:x1 + 1].any(1))[0]
    y0, y1 = rows[0], rows[-1]
    sub = rgba[y0:y1 + 1, x0:x1 + 1].copy()
    sub[..., 3] = (sub[..., 3] * own[y0:y1 + 1, x0:x1 + 1]).astype(np.uint8)
    crops.append((nm, Image.fromarray(sub, 'RGBA'), (x0, y0, x1, y1)))
sc = min(1, a.h / max(c[1].height for c in crops)) if crops else 1
for nm, crop, box in crops:
    if sc < 1: crop = crop.resize((max(1, round(crop.width * sc)), max(1, round(crop.height * sc))), Image.LANCZOS)
    out = f'{a.prefix}_{nm}.webp'
    crop.save(out, 'WEBP', quality=88, method=6)
    print(out, crop.size, box)
if len(names) != len(ranges): print('WARN: found', len(ranges), 'parts, names', len(names))
