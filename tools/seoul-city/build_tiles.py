# Whole-Seoul city tiles at the game's scale (1/4, Seongsu Station = (0, 0),
# the same toGame() as src/core/seoul-grid.js), for the Seoul-wide test map.
#
#   python3 -I tools/seoul-city/build_tiles.py <work dir> <out dir>
#
# <work dir> holds what tools/seoul-city/README.md says how to fetch:
#   b.json r.json a.json seoul.json ww.json   (extract.py over the Geofabrik pbf)
#   overture.parquet                          (Overture buildings, Seoul bbox)
#   dem/<x>_<y>.png                           (AWS Terrain Tiles, terrarium z13)
#
# Writes <out dir>/t/<tx>_<tz>.bin (gzip; 1 km game tiles) and index.json.
import sys, os, json, math, gzip, struct, glob
import numpy as np
import shapely
from shapely.geometry import Polygon
from PIL import Image, ImageDraw

work, out = sys.argv[1], sys.argv[2]
os.makedirs(f'{out}/t', exist_ok=True)
OLAT, OLON = 37.5446, 127.0557
M_LAT = math.pi / 180 * 6378137
M_LON = M_LAT * math.cos(OLAT * math.pi / 180)
T = 1000            # tile size, game metres
GRID = 126          # terrain samples a side (8 m apart)
LC = 500            # land-cover pixels a side (2 m)
Q = 0.05            # coordinate unit inside a tile (int16 from the tile centre)

def to_game(lon, lat):
    return (lon - OLON) * M_LON / 4, -(lat - OLAT) * M_LAT / 4
def to_ll(x, z):
    return OLON + x * 4 / M_LON, OLAT - z * 4 / M_LAT

# ── Seoul outline ──────────────────────────────────────────────────────
seoul = Polygon(json.load(open(f'{work}/seoul.json'))[0])
shapely.prepare(seoul)
sx0, sz0, sx1, sz1 = seoul.bounds
TX0, TZ0 = math.floor(sx0 / T), math.floor(sz0 / T)
TX1, TZ1 = math.floor(sx1 / T), math.floor(sz1 / T)

# ── Terrain (terrarium PNGs, metres above sea) ──────────────────────────
Z = 13
tiles = {}
for f in glob.glob(f'{work}/dem/*.png'):
    x, y = map(int, os.path.basename(f)[:-4].split('_'))
    a = np.asarray(Image.open(f).convert('RGB')).astype(np.float32)
    tiles[(x, y)] = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768
xs = [k[0] for k in tiles]; ys = [k[1] for k in tiles]
DX0, DY0 = min(xs), min(ys)
dem = np.zeros(((max(ys) - DY0 + 1) * 256, (max(xs) - DX0 + 1) * 256), np.float32)
for (x, y), a in tiles.items():
    dem[(y - DY0) * 256:(y - DY0 + 1) * 256, (x - DX0) * 256:(x - DX0 + 1) * 256] = a
def dem_at(lon, lat):
    n = 2 ** Z * 256
    px = (lon + 180) / 360 * n - DX0 * 256
    py = (1 - np.arcsinh(np.tan(np.radians(lat))) / math.pi) / 2 * n - DY0 * 256
    x0 = np.clip(np.floor(px).astype(int), 0, dem.shape[1] - 2); y0 = np.clip(np.floor(py).astype(int), 0, dem.shape[0] - 2)
    fx = px - x0; fy = py - y0
    return (dem[y0, x0] * (1 - fx) * (1 - fy) + dem[y0, x0 + 1] * fx * (1 - fy) + dem[y0 + 1, x0] * (1 - fx) * fy + dem[y0 + 1, x0 + 1] * fx * fy)

# ── Buildings: Overture (OSM + Shi et al. East Asia footprints) ─────────
import pyarrow.parquet as pq
ot = pq.read_table(f'{work}/overture.parquet', columns=['height', 'num_floors', 'class', 'sources', 'geometry'])
geoms = shapely.from_wkb(ot.column('geometry').to_numpy(zero_copy_only=False))
heights = ot.column('height').to_pylist(); floors = ot.column('num_floors').to_pylist()
classes = ot.column('class').to_pylist()
srcs = [s[0]['dataset'] if s else '' for s in ot.column('sources').to_pylist()]
cent = shapely.centroid(geoms)
cx, cy = shapely.get_x(cent), shapely.get_y(cent)
inside = shapely.contains_xy(seoul, *to_game(cx, cy))
DEF = {'house': 7, 'detached': 7, 'apartments': 42, 'residential': 10, 'commercial': 16, 'retail': 8, 'office': 30,
       'school': 14, 'university': 16, 'industrial': 9, 'warehouse': 8, 'church': 12, 'hospital': 25, 'hotel': 40, 'garage': 4, 'roof': 4}
stats = {'buildings': 0, 'osm': 0, 'shi': 0, 'tagged_h': 0, 'floors': 0, 'guessed': 0, 'tiny_dropped': 0}

def game_h(real):  # the game's heights: low buildings near full size, towers about half (as the districts already do)
    return real * 0.75 if real <= 12 else 9 + (real - 12) * 0.45

bld = {}  # (tx, tz) -> list of (pts game, h game)
for i in np.nonzero(inside)[0]:
    g = geoms[i]
    if g.geom_type == 'MultiPolygon': g = max(g.geoms, key=lambda q: q.area)
    if g.geom_type != 'Polygon': continue
    ring = np.asarray(g.exterior.coords)
    gx, gz = to_game(ring[:, 0], ring[:, 1])
    poly = Polygon(np.column_stack([gx, gz])).simplify(0.25)
    if poly.is_empty or poly.geom_type != 'Polygon' or poly.area < 1.5:  # under 24 m² real: a shed or a kiosk
        stats['tiny_dropped'] += 1; continue
    p = np.asarray(poly.exterior.coords)[:-1]
    if len(p) < 3 or len(p) > 250: continue
    h, f = heights[i], floors[i]
    if h and h > 1: real = h; stats['tagged_h'] += 1
    elif f and f > 0: real = f * 3.3; stats['floors'] += 1
    else:
        real = DEF.get(classes[i] or '', None)
        if real is None:
            area_real = poly.area * 16
            real = 6.5 if area_real < 150 else 10 if area_real < 600 else 16 if area_real < 2500 else 22
        stats['guessed'] += 1
    stats['buildings'] += 1
    stats['osm' if srcs[i] == 'OpenStreetMap' else 'shi'] += 1
    c = poly.centroid
    key = (math.floor(c.x / T), math.floor(c.y / T))
    bld.setdefault(key, []).append((p, game_h(min(real, 560))))
print('buildings', stats, flush=True)

# ── Roads (OSM), water lines, areas ─────────────────────────────────────
KINDS = {'A': 1, 'B': 2, 'C': 3, 'D': 4, 'E': 5, 'F': 6, 'L': 7}
roads = {}
nroads = 0
for k, flag, pts, name in json.load(open(f'{work}/r.json')):
    if len(pts) < 2: continue
    ls = shapely.LineString(pts)
    if not seoul.intersects(ls): continue
    ls = ls.simplify(0.5)
    p = np.asarray(ls.coords)
    # cut into tiles by each piece's middle; long ways split every 40 points
    for s in range(0, len(p) - 1, 40):
        q = p[s:s + 41]
        mid = q[len(q) // 2]
        roads.setdefault((math.floor(mid[0] / T), math.floor(mid[1] / T)), []).append((KINDS[k], flag, q))
        nroads += 1
print('road pieces', nroads, flush=True)

areas = json.load(open(f'{work}/a.json'))
ww = json.load(open(f'{work}/ww.json'))
ORDER = {'wood': 3, 'park': 2, 'water': 1}

index = {'tile': T, 'grid': GRID, 'lc': LC, 'q': Q, 'tiles': [], 'stats': stats,
         'credit': '© OpenStreetMap contributors (ODbL); Overture Maps Foundation (ODbL); Shi et al. 2023 East Asia building footprints, doi:10.5281/zenodo.8174931 (CC BY 4.0); terrain: AWS Terrain Tiles (Mapzen; SRTM, NASA / USGS and others)'}
seoul_buf = seoul.buffer(30)
shapely.prepare(seoul_buf)
for tx in range(TX0, TX1 + 1):
    for tz in range(TZ0, TZ1 + 1):
        x0, z0 = tx * T, tz * T
        box = shapely.box(x0, z0, x0 + T, z0 + T)
        if not seoul_buf.intersects(box): continue
        cxm, czm = x0 + T / 2, z0 + T / 2
        # land cover: 0 ground, 1 water, 2 park, 3 wood, 4 outside Seoul
        im = Image.new('L', (LC, LC), 4)
        dr = ImageDraw.Draw(im)
        px = lambda pts: [((x - x0) / T * LC, (z - z0) / T * LC) for x, z in pts]
        inner = seoul.intersection(box)
        for g in getattr(inner, 'geoms', [inner]):
            if g.geom_type != 'Polygon' or g.area < 1: continue
            dr.polygon(px(g.exterior.coords), fill=0)
            for h in g.interiors:
                if len(h.coords) >= 4: dr.polygon(px(h.coords), fill=4)
        for kind in ('wood', 'park', 'water'):
            for a in areas:
                if a[0] != kind: continue
                o = a[1]
                ax = [q[0] for q in o]; az = [q[1] for q in o]
                if max(ax) < x0 or min(ax) > x0 + T or max(az) < z0 or min(az) > z0 + T or len(o) < 3: continue
                # (OSM rings can cross themselves: clean with shapely, cut to the tile, then
                # draw outer minus holes through a mask, so a hole cuts only its own area)
                try:
                    shp = Polygon(o, [h for h in a[2] if len(h) >= 3]).buffer(0).intersection(box)
                except Exception:
                    continue
                if shp.is_empty: continue
                mask = Image.new('L', (LC, LC), 0); md = ImageDraw.Draw(mask)
                for part in getattr(shp, 'geoms', [shp]):
                    if part.geom_type != 'Polygon' or len(part.exterior.coords) < 4: continue
                    md.polygon(px(part.exterior.coords), fill=255)
                    for h in part.interiors:
                        if len(h.coords) >= 4: md.polygon(px(h.coords), fill=0)
                im.paste(ORDER[kind], (0, 0), mask)
        for kind, pts in ww:
            ax = [q[0] for q in pts]; az = [q[1] for q in pts]
            if max(ax) < x0 or min(ax) > x0 + T or max(az) < z0 or min(az) > z0 + T: continue
            w = {'river': 10, 'canal': 4, 'stream': 3}[kind] / T * LC
            dr.line(px(pts), fill=1, width=max(1, round(w)))
        lc = np.asarray(im, np.uint8)
        # terrain, game metres (real / 4); water sits at 0
        gx = np.linspace(x0, x0 + T, GRID); gz = np.linspace(z0, z0 + T, GRID)
        GX, GZ = np.meshgrid(gx, gz)
        lon, lat = to_ll(GX, GZ)
        hgt = np.maximum(dem_at(lon, lat), 0) / 4
        iy = np.clip((np.linspace(0, LC - 1, GRID)).astype(int), 0, LC - 1)
        wet = lc[np.ix_(iy, iy)] == 1
        hgt = np.where(wet, -0.3, np.maximum(hgt, 0.4))
        hq = np.round(hgt * 100).astype('<i2')
        # buildings
        bb = bld.get((tx, tz), [])
        rr = roads.get((tx, tz), [])
        buf = bytearray()
        buf += struct.pack('<4sii', b'SC01', tx, tz)
        buf += hq.tobytes()
        buf += lc.tobytes()
        buf += struct.pack('<I', len(bb))
        for p, h in bb:
            buf += struct.pack('<HH', len(p), min(65535, round(h * 10)))
            buf += np.round((p - [cxm, czm]) / Q).astype('<i2').tobytes()
        buf += struct.pack('<I', len(rr))
        for k, flag, q in rr:
            buf += struct.pack('<BBH', k, flag, len(q))
            buf += np.clip(np.round((q - [cxm, czm]) / Q), -32767, 32767).astype('<i2').tobytes()
        data = gzip.compress(bytes(buf), 9)
        open(f'{out}/t/{tx}_{tz}.bin', 'wb').write(data)
        index['tiles'].append([tx, tz, len(bb), len(rr), len(data)])
        print(tx, tz, len(bb), len(rr), len(data), flush=True)
json.dump(index, open(f'{out}/index.json', 'w'), ensure_ascii=False)
print('total KB', sum(t[4] for t in index['tiles']) // 1024)
