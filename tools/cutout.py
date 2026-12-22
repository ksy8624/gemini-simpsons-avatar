"""Make transparent-background WebP cutouts of the otter portraits.

The generated portraits sit on a flat light-gray studio background. This
flood-fills that background from the image border, drops small leftover
specks (e.g. the faint AI sparkle mark in a corner), softens the edge and
writes <name>.webp next to each <name>.jpg.

Some animal pictures stand on a floor that fades from gray to white and
carries a soft gray shadow. With --floor, any grayish (low-color) light
pixel joined to the border counts as background too, so the floor and
shadow go away. Don't use it for subjects with large pale-gray areas on
their edge (the owl), which it could eat into.

Usage:  python tools/cutout.py assets/otter assets/otter/engineer
        python tools/cutout.py --floor assets/animals/cat assets/animals/dog
Needs:  pip install pillow numpy
"""
import sys
from collections import deque
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

EXPRESSIONS = ["idle", "happy", "thinking", "talking", "surprised", "wink", "sleepy"]
TOL = 14  # max per-channel difference from the background color
FLOOR_CHROMA = 16  # --floor: max (max channel - min channel) for gray pixels
FLOOR_MIN_LIGHT = 150  # --floor: darker pixels are never background


def flood(mask, seeds):
    """Return the pixels of `mask` connected (4-way) to any seed."""
    h, w = mask.shape
    out = np.zeros_like(mask)
    q = deque(s for s in seeds if mask[s])
    for s in q:
        out[s] = True
    while q:
        y, x = q.popleft()
        for ny, nx in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
            if 0 <= ny < h and 0 <= nx < w and mask[ny, nx] and not out[ny, nx]:
                out[ny, nx] = True
                q.append((ny, nx))
    return out


def components(mask):
    """Label 4-connected components of a boolean mask (list of index arrays)."""
    h, w = mask.shape
    seen = np.zeros_like(mask)
    comps = []
    for y, x in zip(*np.nonzero(mask)):
        if seen[y, x]:
            continue
        part = flood(mask & ~seen, [(y, x)])
        seen |= part
        comps.append(part)
    return comps


def cutout(src: Path, floor: bool = False) -> Image.Image:
    im = Image.open(src).convert("RGB")
    arr = np.asarray(im).astype(np.int16)
    h, w, _ = arr.shape
    border = np.concatenate([arr[0], arr[-1], arr[:, 0], arr[:, -1]])
    bg = np.median(border, axis=0)
    bg_like = (np.abs(arr - bg) < TOL).all(axis=2)
    if floor:
        chroma = arr.max(axis=2) - arr.min(axis=2)
        bg_like |= (chroma <= FLOOR_CHROMA) & (arr.min(axis=2) >= FLOOR_MIN_LIGHT)
    seeds = [(0, x) for x in range(w)] + [(h - 1, x) for x in range(w)]
    seeds += [(y, 0) for y in range(h)] + [(y, w - 1) for y in range(h)]
    background = flood(bg_like, seeds)

    opaque = ~background
    # Keep the otter (largest piece) and anything big; drop small floating specks.
    small = opaque.copy()
    parts = components(opaque)
    biggest = max(p.sum() for p in parts)
    for p in parts:
        if p.sum() >= biggest * 0.02:
            small &= ~p
    opaque &= ~small

    alpha = Image.fromarray((opaque * 255).astype(np.uint8))
    alpha = alpha.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.0))
    out = im.copy()
    out.putalpha(alpha)
    return out


def main(args):
    floor = "--floor" in args
    dirs = [a for a in args if a != "--floor"]
    for d in map(Path, dirs or ["assets/otter", "assets/otter/engineer"]):
        for name in EXPRESSIONS:
            src = d / f"{name}.jpg"
            dst = d / f"{name}.webp"
            cutout(src, floor).save(dst, "WEBP", quality=88, method=6)
            print(f"{dst}  {dst.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main(sys.argv[1:])
