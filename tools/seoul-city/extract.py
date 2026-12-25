# Whole-Seoul layers from the Korea OSM pbf -> game metres (1/4, Seongsu Station origin).
import sys, json, math, osmium
S, W, N, E = 37.41, 126.75, 37.72, 127.20
OLAT, OLON = 37.5446, 127.0557
M_LAT = math.pi/180*6378137; M_LON = M_LAT*math.cos(OLAT*math.pi/180)
def g(lat, lon): return [round((lon-OLON)*M_LON/4, 1), round(-(lat-OLAT)*M_LAT/4, 1)]
src, out = sys.argv[1], sys.argv[2]
ROAD = {'motorway':'A','trunk':'A','primary':'B','secondary':'B','tertiary':'C','motorway_link':'L','trunk_link':'L','primary_link':'L','secondary_link':'L','tertiary_link':'L','unclassified':'D','residential':'D','living_street':'D','service':'E','cycleway':'F','pedestrian':'F'}
def inb(lat, lon): return S <= lat <= N and W <= lon <= E
class H(osmium.SimpleHandler):
    def __init__(s):
        super().__init__(); s.b=[]; s.r=[]; s.a=[]; s.seoul=[]; s.ww=[]; s.peaks=[]
    def node(s, n):
        if n.tags.get('natural')=='peak' and inb(n.location.lat,n.location.lon):
            s.peaks.append({'n':n.tags.get('name'),'ele':n.tags.get('ele'),'p':g(n.location.lat,n.location.lon)})
    def way(s, w):
        t=w.tags; hw=t.get('highway'); ww=t.get('waterway')
        k = ROAD.get(hw)
        if not k and ww not in ('river','stream','canal'): return
        try: p=[(n.lat,n.lon) for n in w.nodes]
        except osmium.InvalidLocationError: return
        if not any(inb(a,b) for a,b in p): return
        pts=[g(a,b) for a,b in p]
        if k:
            if t.get('area')=='yes': return
            s.r.append([k, 1 if t.get('bridge') else (2 if t.get('tunnel') else 0), pts, t.get('name') if k in 'AB' else None])
        else:
            s.ww.append([ww, pts])
    def area(s, a):
        t=a.tags
        if t.get('boundary')=='administrative' and t.get('admin_level')=='4' and t.get('name')=='서울특별시':
            for o in a.outer_rings(): s.seoul.append([g(n.lat,n.lon) for n in o])
            return
        b=t.get('building')
        if b and b!='no':
            if t.get('building')=='roof' : pass
            try:
                for o in a.outer_rings():
                    ring=[(n.lat,n.lon) for n in o]
                    if not inb(*ring[0]): continue
                    h=None; lv=None
                    try: h=float(str(t.get('height','')).replace('m','').strip()) if t.get('height') else None
                    except: h=None
                    try: lv=float(t.get('building:levels')) if t.get('building:levels') else None
                    except: lv=None
                    s.b.append([[g(x,y) for x,y in ring[:-1]], h, lv, b])
            except osmium.InvalidLocationError: pass
            return
        kind = 'water' if (t.get('natural')=='water' or t.get('waterway')=='riverbank' or t.get('landuse') in ('reservoir','basin')) else 'park' if t.get('leisure') in ('park','garden','golf_course','pitch','playground') else 'wood' if (t.get('natural') in ('wood','scrub','grassland') or t.get('landuse') in ('forest','grass','meadow','recreation_ground','cemetery')) else None
        if not kind: return
        try:
            for o in a.outer_rings():
                ring=[(n.lat,n.lon) for n in o]
                if not any(inb(x,y) for x,y in ring[::max(1,len(ring)//20)]): continue
                s.a.append([kind,[g(x,y) for x,y in ring[:-1]],[[g(x,y) for x,y in (( n.lat,n.lon) for n in i)][:-1] for i in a.inner_rings(o)]])
        except osmium.InvalidLocationError: pass
h=H(); h.apply_file(src, locations=True, idx='flex_mem')
for k in ('b','r','a','seoul','ww','peaks'):
    json.dump(getattr(h,k), open(f'{out}/{k}.json','w'), ensure_ascii=False, separators=(',',':')); print(k, len(getattr(h,k)))
