#!/usr/bin/env python3
# art/sprites/*.webp + art/raw/bg_*.png -> art/game/*.webp (sizes for the game build)
import glob, os
from PIL import Image
root = os.path.join(os.path.dirname(__file__), '..')
out = os.path.join(root, 'art/game'); os.makedirs(out, exist_ok=True)
for f in sorted(glob.glob(os.path.join(root, 'art/sprites/*.webp'))):
    im = Image.open(f); k = os.path.basename(f)[:-5]
    sc = (120 if k.startswith('tile') else 170 if not k.startswith('item') else 64) / (240 if k.startswith('tile') else 220 if not k.startswith('item') else 120)
    im = im.resize((max(1, round(im.width * sc)), max(1, round(im.height * sc))), Image.LANCZOS)
    im.save(os.path.join(out, k + '.webp'), 'WEBP', quality=82, method=6)
for k in ['sekolah', 'kampung']:
    im = Image.open(os.path.join(root, f'art/raw/bg_{k}.png')).convert('RGB')
    w = round(im.width * 600 / im.height); im = im.resize((w, 600), Image.LANCZOS)
    x = (w - 1060) // 2; im = im.crop((x, 0, x + 1060, 600))
    im.save(os.path.join(out, f'bg_{k}.webp'), 'WEBP', quality=78, method=6)
tot = sum(os.path.getsize(f) for f in glob.glob(out + '/*.webp')); print(len(os.listdir(out)), 'files', tot // 1024, 'KB')
# title screen background (full picture, not cropped to the game field)
im = Image.open(os.path.join(root, 'art/raw/bg_kampung_alt.png')).convert('RGB')
im.save(os.path.join(out, 'title_bg.webp'), 'WEBP', quality=82, method=6)
