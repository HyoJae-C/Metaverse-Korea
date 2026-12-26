#!/usr/bin/env python3
"""The filled-in city as one small picture for the map (game/map-fill.js), for
when the map is too far out to draw single houses: public/regions/another-seoul/
quarter/fill/map.png. Made from the tiles build_fill.py wrote; run it after them.

  python3 tools/seoul-city/build_fill_map.py
"""
import json, os, pathlib
import numpy as np
from PIL import Image, ImageDraw

F = pathlib.Path(__file__).resolve().parents[2] / 'public/regions/another-seoul/quarter/fill'
M = 4          # m of the game a pixel
S = 4          # drawn this much finer first, for soft edges
HOUSE, WOOD = (0xd2, 0xc3, 0xaa), (0xbf, 0xe3, 0xa8)  # ui/map-view.js: a building's edge, a park
HOUSE_STEPS, WOOD_STEPS = 5, 2

index = json.loads((F / 'index.json').read_text())
T, U, L = index['tile'], index['unit'], index['laneUnit']
tx = [t[0] for t in index['tiles']]; tz = [t[1] for t in index['tiles']]
x0, z0 = min(tx) * T, min(tz) * T
W, H = (max(tx) + 1) * T - x0, (max(tz) + 1) * T - z0
layers = [Image.new('L', (W * S // M, H * S // M)) for _ in range(2)]
pens = [ImageDraw.Draw(im) for im in layers]


def shape(f, u, ox, oz):
    x, z, out = f[1], f[2], []
    out.append(((ox + x * u) * S / M, (oz + z * u) * S / M))
    for i in range(3, len(f), 2):
        x += f[i]; z += f[i + 1]
        out.append(((ox + x * u) * S / M, (oz + z * u) * S / M))
    return out


for a, b in index['tiles']:
    d = json.loads((F / f'{a}_{b}.json').read_text())
    ox, oz = a * T - x0, b * T - z0
    for f in d['b']:
        pens[0].polygon(shape(f, U, ox, oz), fill=255)
    for f in d.get('g', []):
        pens[1].polygon(shape(f, L, ox, oz), fill=255)

# Only inside the city: what is past it is under the map's grey (game/quarter-city.js).
city = Image.new('L', (W // M, H // M))
for d in json.loads((F.parents[1] / 'seoul.json').read_text())['gu']:
    ImageDraw.Draw(city).polygon([((x - x0) / M, (z - z0) / M) for x, z in d['p']], fill=1)
house, wood = (np.asarray(im.reduce(S), dtype=float) / 255 * np.asarray(city) for im in layers)
h = np.rint(house * HOUSE_STEPS).astype(np.uint8)
g = np.rint(wood * WOOD_STEPS).astype(np.uint8)
px = np.where(h > 0, h, np.where(g > 0, HOUSE_STEPS + g, 0)).astype(np.uint8)
im = Image.fromarray(px, 'P')
im.putpalette([v for c in [(0, 0, 0)] + [HOUSE] * HOUSE_STEPS + [WOOD] * WOOD_STEPS for v in c])
alpha = bytes([0] + [round(255 * (i + 1) / HOUSE_STEPS) for i in range(HOUSE_STEPS)] + [round(255 * (i + 1) / WOOD_STEPS) for i in range(WOOD_STEPS)])
im.save(F / 'map.png', transparency=alpha, bits=4, optimize=False, compress_level=9)
index['map'] = {'file': 'map.png', 'x': x0, 'z': z0, 'm': M}
(F / 'index.json').write_text(json.dumps(index, separators=(',', ':')))
print(im.size, os.path.getsize(F / 'map.png') // 1024, 'KB')
