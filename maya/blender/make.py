"""Render the whole web set and encode it into maya/img/diorama/.

Run with the system python3 (Pillow + numpy), not inside Blender:
    python3 make.py                 # every state, both cameras, depth, anchors, contact sheet
    python3 make.py land-e4 port-depth  # only these (then re-encodes the contact sheet)
PNG intermediates stay in the temp dir so Jekyll never publishes them.
"""
import os
import shutil
import subprocess
import sys
import tempfile
import time

import numpy as np
from PIL import Image, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.normpath(os.path.join(HERE, '..', 'img', 'diorama'))
TMP = os.path.join(tempfile.gettempdir(), 'maya-diorama')
BLENDER = shutil.which('blender') or '/Applications/Blender.app/Contents/MacOS/Blender'
STATES = [f'e{k}' for k in range(8)]
CAMS = ('land', 'port')
BUDGET = 500_000   # bytes per frame (brief)


def blender(*args):
    t0 = time.time()
    subprocess.run([BLENDER, '-b', '-P', os.path.join(HERE, 'build.py'), '--', '--out', TMP, *args],
                   cwd=HERE, check=True, stdout=subprocess.DEVNULL)
    return time.time() - t0


def webp(src, dst):
    """Quality ~80, stepping down only as far as the size budget needs."""
    im = Image.open(src).convert('RGB')
    for q in (80, 77, 74, 71, 68):
        im.save(dst, 'WEBP', quality=q, method=6)
        if os.path.getsize(dst) <= BUDGET:
            break
    return q, os.path.getsize(dst)


def depth(src, dst):
    """16-bit render -> slightly blurred 8-bit grayscale (near = white)."""
    a = np.asarray(Image.open(src)).astype(np.float32)
    a = a / 65535.0 if a.max() > 255 else a / 255.0
    im = Image.fromarray(np.clip(a * 255 + 0.5, 0, 255).astype(np.uint8), 'L')
    im.filter(ImageFilter.GaussianBlur(2.0)).save(dst, 'WEBP', quality=90, method=6)


def contact(dst):
    """All eight land states, 4 x 2, at a quarter size."""
    w, h = 640, 360
    sheet = Image.new('RGB', (4 * w, 2 * h))
    for k, s in enumerate(STATES):
        p = os.path.join(OUT, f'land-{s}.webp')
        if os.path.exists(p):
            sheet.paste(Image.open(p).convert('RGB').resize((w, h), Image.LANCZOS), ((k % 4) * w, (k // 4) * h))
    sheet.save(dst, 'WEBP', quality=80, method=6)


def main(only):
    os.makedirs(OUT, exist_ok=True)
    for f in only or [f'{c}-{s}' for c in CAMS for s in STATES + ['depth']]:
        cam, state = f.split('-')
        if state == 'depth':
            blender('--state', 'e4', '--cam', cam, '--depth')
            depth(os.path.join(TMP, f'{f}.png'), os.path.join(OUT, f'{f}.webp'))
            continue
        dt = blender('--state', state, '--cam', cam)
        q, size = webp(os.path.join(TMP, f'{f}.png'), os.path.join(OUT, f'{f}.webp'))
        print(f'{f}: {dt:.0f}s, q{q}, {size // 1024} KB', flush=True)
    if not only:
        blender('--state', 'e4', '--anchors')
        shutil.copy(os.path.join(TMP, 'anchors.json'), os.path.join(OUT, 'anchors.json'))
    contact(os.path.join(OUT, 'contact.webp'))


if __name__ == '__main__':
    main(sys.argv[1:])
