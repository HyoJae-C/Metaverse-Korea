// Full-screen map: streets, meeting zones, stores, you and other players.
// Tap a zone or store (on the map or in the list) to get walking guidance.
import { t, localName, getLanguage } from '../core/i18n.js';

import { CATEGORY_ICON, storeIcon } from '../core/store-icons.js';
import { inPoly } from '../core/geom.js';
import { DISTRICT_NAME } from './district-names.js';
import { landmarkPlaces, landmarkMatches, pierPlaces } from '../game/landmark-search.js';
import { loadFavs, saveFavs, hasFav, toggleFav, addSpot, removeFav } from './map-favs.js';
import { tripTimes, tripClock } from '../core/trip-times.js';
import { isGameNight } from '../core/show-clock.js';
import { PEOPLE_K, QUARTER } from '../core/world-scale.js';

export { CATEGORY_ICON, DISTRICT_NAME };

// Does a store match the search text? Looks at its names in every language,
// tagline, category and product names, ignoring case and spaces.
const norm = (v) => String(v ?? '').normalize('NFKC').toLocaleLowerCase().replace(/[\s\-_'·.]+/g, '');
export function storeMatches(store, query, category, catLabel = '') {
  if (category && store.category !== category) return false;
  const q = norm(query);
  if (!q) return true;
  const texts = [catLabel, store.category];
  for (const o of [store.name, store.tagline]) if (o) texts.push(...Object.values(o));
  for (const pr of store.products || []) if (pr.name) texts.push(...Object.values(pr.name));
  return texts.some((x) => norm(x).includes(q));
}

// Subway stations from the map's exit marks ({ station, name, go, … }):
// one entry per station with all its exits, so every station in every
// district (and any added later in region.json) can be searched and picked.
export function stationList(marks) {
  const by = new Map();
  for (const m of marks || []) {
    if (m.station == null) continue;
    let st = by.get(m.station);
    if (!st) by.set(m.station, (st = { key: m.station, name: m.name || {}, exits: [] }));
    st.exits.push(m);
  }
  return [...by.values()];
}
// Does a station match the search text? Its name in any language, or a
// word for "subway" / "station" (extra: e.g. the heading in the UI language).
const STATION_WORDS = ['subway', 'metro', 'station', 'train', '지하철', '전철', '역', '地下鉄', '駅', '地铁', '站'];
export function stationMatches(st, query, extra = '') {
  const q = norm(query);
  if (!q) return true;
  return [...Object.values(st.name || {}), ...STATION_WORDS, extra].some((x) => norm(x).includes(q));
}
// The exit of a station nearest to (x, z): where guidance goes.
export function nearestExit(exits, x, z) {
  let best = null, bd = Infinity;
  for (const e of exits) {
    const p = e.go || e, d = Math.hypot(p.x - x, p.z - z);
    if (d < bd) { bd = d; best = e; }
  }
  return best;
}

// A station's id for ⭐ my places: its English name (the index can shift when stations are added).
export const stationId = (st) => String(st.name?.en || st.key);

// The middle of each district's buildings.
export function districtCentres(map) {
  const out = [];
  for (const { id } of map?.meta?.districts || []) {
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (const b of map.buildings || []) {
      if (b.d !== id) continue;
      for (const [x, z] of b.p) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    }
    if (x0 < x1) out.push({ id, x: (x0 + x1) / 2, z: (z0 + z1) / 2, name: DISTRICT_NAME[id] || { en: id.charAt(0).toUpperCase() + id.slice(1) } });
  }
  return out;
}

// Below this zoom (px per metre, before the screen's pixel ratio) the map
// shows the Seoul overview instead of shops and zones.
export const SEOUL_ZOOM = 0.12;
const isQuiet = (gu) => gu.open && !gu.district; // open, with none of the game's districts in it (seoul.json)
// How many "more over here" district badges the street map shows at once.
export const BADGES_PHONE = 3, BADGES_WIDE = 6;

// Readability helpers. Markers closer than `r` screen pixels are merged into
// one cluster (drawn at its first member), so pins never pile up on top of
// each other; zooming in splits them again.
// `seeds` ({ sx, sy }) are fixed markers (meeting zones) that soak up the pins
// around them; they come back first, with `seed` set.
export function clusterPoints(pts, r, seeds = []) {
  const out = [];
  const cell = new Map(); // grid of r-sized cells, for a quick neighbour look-up
  const key = (i, j) => i * 100003 + j;
  const add = (c) => {
    out.push(c);
    const k = key(Math.floor(c.sx / r), Math.floor(c.sy / r));
    if (!cell.has(k)) cell.set(k, []);
    cell.get(k).push(c);
  };
  for (const sd of seeds) add({ sx: sd.sx, sy: sd.sy, items: [], seed: sd });
  for (const p of pts) {
    const i = Math.floor(p.sx / r), j = Math.floor(p.sy / r);
    let best = null, bd = r;
    for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) {
      for (const c of cell.get(key(a, b)) || []) {
        const d = Math.hypot(c.sx - p.sx, c.sy - p.sy);
        if (d < bd) { bd = d; best = c; }
      }
    }
    if (best) best.items.push(p.item);
    else add({ sx: p.sx, sy: p.sy, items: [p.item] });
  }
  return out;
}

const overlaps = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

// Labels that would cover another label or a marker are left out; each label
// tries below its marker first, then right, above and left. `taken` holds the
// boxes already in use ({ x, y, w, h }) and grows as labels are placed.
const PARK_ICON = { flowergarden: '🌷', hill: '🍦', greenhouse: '🦋', rosegarden: '🌹', skatepark: '🛹', bongeunsa: '🪷', farm: '🌱', seedshop: '🌰', recurve: '🎯' };
// Places you come back to every day show their name from further out than a park's corners do (Yozi 2026-11-21).
const FAR_LABEL = new Set(['farm', 'seedshop']);
// A searchable place's name in the map's language: a pier says "Mangwon Pier"
// in every language through boat.pier (game/landmark-search.js pierPlaces).
const placeName = (l, lang) => (l.pier ? t('boat.pier', { pier: localName(l.pier, lang) }) : localName(l.name, lang));
export function placeLabel(taken, { sx, sy, w, h, gap }, bounds) {
  const spots = [
    [sx - w / 2, sy + gap], // below
    [sx + gap, sy - h / 2], // right
    [sx - w / 2, sy - gap - h], // above
    [sx - gap - w, sy - h / 2], // left
  ];
  for (const [x, y] of spots) {
    const box = { x, y, w, h };
    if (bounds && (x < bounds.x || y < bounds.y || x + w > bounds.x + bounds.w || y + h > bounds.y + bounds.h)) continue;
    if (taken.some((t) => overlaps(t, box))) continue;
    taken.push(box);
    return box;
  }
  return null;
}

// The colour of gu borders. Only on the map, not on the ground (the line
// crossed landmarks; Yozi 2026-11-10).
export const GU_BORDER_COLOR = '#8e44d8';

// A shape's box in metres [x0, z0, x1, z1], worked out once.
const boxes = new WeakMap();
function bboxOf(o) {
  let b = boxes.get(o);
  if (!b) {
    b = [Infinity, Infinity, -Infinity, -Infinity];
    for (const [x, z] of o.p) { if (x < b[0]) b[0] = x; if (z < b[1]) b[1] = z; if (x > b[2]) b[2] = x; if (z > b[3]) b[3] = z; }
    boxes.set(o, b);
  }
  return b;
}

// Where a place is, in words: its neighbourhood (the district of the
// nearest building, if one is close) and its gu, e.g. "Seongsu · Seongdong-gu".
export function placeArea(view, x, z, lang) {
  let best = null, bd = 250;
  for (const b of view.map?.buildings || []) {
    const [bx, bz] = b.p[0], d = Math.hypot(bx - x, bz - z);
    if (d < bd) { bd = d; best = b.d; }
  }
  let district = best && view.districts?.find((d) => d.id === best);
  const gu = view._guAt?.(x, z);
  // A district spilling over a gu line (Itaewon's buildings up Namsan, in
  // Jung-gu) would name the wrong place: then the gu alone.
  if (district && gu && view._guAt(district.x, district.z) !== gu) district = null;
  const dn = district && localName(district.name, lang), gn = gu && localName(gu.name, lang);
  if (dn && gn && gn.startsWith(dn)) return gn; // "Songpa · Songpa-gu": the gu says it
  return [dn, gn].filter(Boolean).join(' · ');
}

export class MapView {
  // onTaxi({ x, z, label, guide }): ride a taxi there (optional).
  // seoul: the gu overview (seoul.json), drawn under the streets; zoom out
  // to see all of Seoul, open gu in colour, the rest "coming soon".
  // onBike(g): guide there on your bike; bikeSpeed(): its m/s (both optional).
  constructor({ root, map, seoul = null, zones, stores, marks = [], getPlayers, onGuide, onTaxi, noTaxi = null, onBike = null, bikeSpeed = null }) {
    Object.assign(this, { root, map, seoul, zones, stores, marks, getPlayers, onGuide, onTaxi, noTaxi, onBike, bikeSpeed });
    this.taxi = false; // taxi mode: picking a place calls a taxi instead of guiding
    const taxiBtn = root.querySelector('.map-taxi');
    if (taxiBtn) {
      taxiBtn.hidden = !onTaxi;
      taxiBtn.onclick = () => { if (!this.taxi && this._noTaxi()) return; this.setTaxi(!this.taxi); }; // (inside a shop, or no road near: says so)
    }
    this.canvas = root.querySelector('canvas');
    this.list = root.querySelector('.map-list');
    this.view = { cx: 0, cz: 80, scale: 1 }; // metres at centre, px per metre
    this.base = null;
    this.open = false;
    this.query = '';
    this.category = null;
    this.districts = districtCentres(map);
    this.piers = pierPlaces(map?.boatTaxi); // ⛴️ the Han River Boat Taxi's piers
    this.landmarkPlaces = [...landmarkPlaces(map?.landmarks), ...this.piers]; // gates, statues, towers, piers (game/landmark-search.js)
    this.badges = []; // edge badges for districts off screen: { x, y, r, d }
    this.favs = loadFavs(); // ⭐ my places (ui/map-favs.js)
    this._bindInput();
    root.querySelector('.map-close').onclick = () => this.hide();
    // Back to where you are (after dragging the map away).
    const locate = root.querySelector('.map-locate');
    if (locate) locate.onclick = () => this.locate();
    this.sheetOpen = false; // phones: the list of places is a sheet, folded under the map
    root.addEventListener('click', (e) => { if (e.target === root) this.hide(); });
  }

  show(px, pz) {
    this.open = true;
    this.root.hidden = false;
    this.view.cx = px;
    this.view.cz = pz;
    this._resize();
    this.view.scale = this._homeScale();
    this._renderList();
    this.draw();
  }

  // Centre the map on you again, zooming back in if it was far out.
  locate() {
    const { me } = this.getPlayers();
    if (this.view.scale < SEOUL_ZOOM * this.dpr) this.view.scale = this._homeScale();
    this.goTo(me.x, me.z);
  }

  // Phones: unfold (or fold) the list of places under the map.
  setSheet(open) {
    this.sheetOpen = !!open;
    this.root.classList.toggle('map-sheet-open', this.sheetOpen);
    if (this.handle) {
      this.handle.setAttribute('aria-expanded', String(this.sheetOpen));
      this.handle.querySelector('b').textContent = this.sheetOpen ? '▾' : '▴';
    }
    if (this.sheetOpen) this.list.scrollTop = 0;
    if (this.open) { this._resize(); this.draw(); }
  }

  hide() {
    this.open = false;
    this._peek(null);
    this.canvas.width = this.canvas.height = 1; // let go of the picture (~5 MB on a phone); show() sizes it again
    this._setSearching(false);
    this.root.hidden = true;
    this.setTaxi(false);
  }

  setTaxi(on) {
    this.taxi = !!on && !!this.onTaxi;
    this.root.querySelector('.map-taxi')?.classList.toggle('on', this.taxi);
    const hint = this.root.querySelector('.map-taxi-hint');
    if (hint) hint.hidden = !this.taxi;
    this.root.classList.toggle('taxi-mode', this.taxi);
  }

  // A place was picked (map tap or list row): guide there, or take a taxi.
  _pick(g) {
    if (this.taxi) this.onTaxi({ ...g, guide: g });
    else this.onGuide(g);
    this.hide();
  }

  // Guide to a subway exit: just outside its stairs.
  _pickStation(ex, label) {
    this._pick(this._stationPlace(ex, label));
  }

  _stationPlace(ex, label) {
    const p = ex.go || ex;
    return { kind: 'station', id: ex.station, x: p.x, z: p.z, label: label || localName(ex.name, getLanguage()) };
  }

  // A place picked from the search list: first show where it is (a pin on
  // the map, you in view too, and a card with its neighbourhood and how far),
  // then walk or take a taxi from the card (Yozi 2026-12-10: the list only
  // said how far, not where). null closes the card.
  _peek(g, icon = '📍') {
    this.peek = g ? { ...g, icon } : null;
    const card = this._peekCard();
    if (!card) return;
    card.hidden = !g;
    if (!g) { this.root.classList.remove('map-peeking'); return; }
    const { me } = this.getPlayers();
    const far = Math.hypot(g.x - me.x, g.z - me.z);
    const where = placeArea(this, g.x, g.z, getLanguage());
    card.querySelector('.map-peek-icon').textContent = icon;
    card.querySelector('strong').textContent = g.label;
    card.querySelector('.map-peek-code').textContent = g.code || '';
    card.querySelector('small').textContent = [where, far < 1000 ? `${Math.round(far)} m` : `${(far / 1000).toFixed(1)} km`].filter(Boolean).join(' · ');
    card.classList.toggle('taxi-first', !!this.taxi);
    this.root.classList.toggle('map-peeking', !!g);
    // 🚇: when the place is far and by another station than the one near
    // you, the way to your station; getting off, the guide goes on to the
    // place (g.next, main.js). (Yozi 2026-12-15: not everyone wants to walk.)
    const trip = this._subwayTrip(me, g);
    this.peek.trip = trip;
    // Each way with how long it takes and what it costs, like a maps app's
    // route tabs (Yozi 2026-12-15; core/trip-times.js).
    const times = tripTimes(me.x, me.z, g.x, g.z, { bike: this.bikeSpeed?.() || undefined, night: isGameNight(Date.now()), trip: trip && { a: trip.a, b: trip.b, stops: { from: trip.from.station, to: trip.to.station, n: this._stationCount() } } });
    const way = (sel, icon, name, tm, show = true) => {
      const b = card.querySelector(sel);
      b.hidden = !show || !tm;
      if (b.hidden) return;
      const c = tripClock(tm.s);
      const clock = c.min == null ? t('map.tripSec', { n: c.sec }) : c.sec ? t('map.tripMinSec', { m: c.min, s: c.sec }) : t('map.tripMin', { n: c.min });
      const cost = tm.won ? `🪙 ${tm.won.toLocaleString()}` : t('map.tripFree');
      const ic = document.createElement('span'), tm2 = document.createElement('b'), small = document.createElement('small');
      ic.className = 'map-peek-way';
      ic.textContent = icon;
      tm2.textContent = clock;
      small.textContent = cost;
      b.replaceChildren(ic, tm2, small);
      b.title = name;
      b.setAttribute('aria-label', `${name}: ${clock}, ${cost}`);
    };
    way('.map-peek-go', '🚶', t('map.peekWalk'), times.walk);
    way('.map-peek-bike', '🚲', t('map.peekBike'), times.bike, !!this.onBike);
    way('.map-peek-sub', '🚇', trip ? `${t('map.peekSubway')} → ${trip.to.group()}` : '', times.subway);
    way('.map-peek-taxi', '🚕', t('taxi.mode'), times.taxi, !!this.onTaxi);
    // Phones: out of search mode and the sheet folded, so the map shows.
    if (document.activeElement === this.search) this.search.blur();
    this._setSearching(false);
    if (this.sheetOpen) this.setSheet(false);
    // Phones: the card spans the map, so ◎ sits just above it (Yozi 2026-12-16).
    this.root.style.setProperty('--peek-h', `${card.offsetHeight}px`);
    // Fit you and the place on screen (all of Seoul if it is far), the
    // place a little above the card.
    const W = this.canvas.width, H = this.canvas.height, dpr = this.dpr;
    const dx = Math.abs(g.x - me.x) || 1, dz = Math.abs(g.z - me.z) || 1;
    this.view.scale = Math.max(0.04 * dpr, Math.min(this._homeScale(), (W * 0.6) / dx, (H * 0.5) / dz));
    this.goTo((g.x + me.x) / 2, (g.z + me.z) / 2 + (45 * dpr) / this.view.scale);
  }

  // Show a place from outside the map (a quest's person, say): the pin and
  // the card with its gu, how far, and the ways to go.
  peekAt(g, icon = '📍') { this._peek(g, icon); this.draw(); }

  // The subway ride that helps towards g: { from, to } (exits, this.marks),
  // or null when the place is near or both are by the same station.
  _subwayTrip(me, g) {
    if (g.kind === 'station' || Math.hypot(g.x - me.x, g.z - me.z) < 600) return null;
    const near = (p) => { let best = null, bd = Infinity; for (const m of this.marks || []) { if (m.station == null) continue; const d = Math.hypot(m.x - p.x, m.z - p.z); if (d < bd) { bd = d; best = m; } } return best && { m: best, d: bd }; };
    const a = near(me), b = near(g);
    if (!a || !b || a.m.station === b.m.station || a.d + b.d > Math.hypot(g.x - me.x, g.z - me.z)) return null;
    return { from: a.m, to: b.m, a: a.d, b: b.d };
  }

  // Stations on the subway loop (marks carry their index in loop order).
  _stationCount() {
    let n = 0;
    for (const m of this.marks || []) if (m.station != null && m.station >= n) n = m.station + 1;
    return n;
  }

  // No taxi can come for me here (noTaxi() gives the reason in words): say
  // so on the map itself. The game's toast sits under this panel, so a
  // refusal there looked like a dead button (Yozi 2026-12-12).
  _noTaxi() {
    const no = this.noTaxi?.();
    if (!no) return false;
    if (typeof no === 'string') this.say(no);
    return true;
  }

  say(text, ms = 2600) {
    const card = this.root.querySelector('.map-card') || this.root;
    let el = card.querySelector('.map-say');
    if (!el) {
      el = document.createElement('p');
      el.className = 'map-say';
      el.setAttribute('role', 'status');
      card.appendChild(el);
    }
    el.textContent = text;
    el.hidden = false;
    clearTimeout(this._sayT);
    this._sayT = setTimeout(() => { el.hidden = true; }, ms);
  }

  _peekCard() {
    if (this._peekEl !== undefined) return this._peekEl;
    const body = this.root.querySelector('.map-body');
    if (!body) return (this._peekEl = null);
    const el = document.createElement('div');
    el.className = 'map-peek';
    el.hidden = true;
    el.innerHTML = '<span class="map-peek-icon"></span><span class="map-peek-text"><strong></strong><small></small></span><button type="button" class="map-peek-x" aria-label="Close">✕</button><span class="map-peek-code"></span><span class="map-peek-btns"><button type="button" class="map-peek-go"></button><button type="button" class="map-peek-bike"></button><button type="button" class="map-peek-sub"></button><button type="button" class="map-peek-taxi"></button></span>';
    el.querySelector('.map-peek-x').onclick = () => { this._peek(null); this.draw(); };
    el.querySelector('.map-peek-go').onclick = () => { const g = this.peek; if (g) { this.onGuide(g); this.hide(); } };
    el.querySelector('.map-peek-bike').onclick = () => { const g = this.peek; if (g) { this.onBike(g); this.hide(); } };
    el.querySelector('.map-peek-taxi').onclick = () => {
      const g = this.peek;
      if (!g || this._noTaxi()) return; // (inside a shop, or no road near: says so)
      this.onTaxi({ ...g, guide: g });
      this.hide();
    };
    el.querySelector('.map-peek-sub').onclick = () => {
      const g = this.peek, trip = g?.trip;
      if (!trip) return;
      const p = trip.from.go || trip.from;
      this.onGuide({ kind: 'station', id: trip.from.station, x: p.x, z: p.z, label: `🚇 ${trip.from.group()} → ${trip.to.group()}`, next: { kind: g.kind, id: g.id, x: g.x, z: g.z, label: g.label } });
      this.hide();
    };
    body.appendChild(el);
    return (this._peekEl = el);
  }

  // The picked place: a dashed line from you and a big pin, over everything.
  _drawPeek() {
    const p = this.peek;
    if (!p || !this.open) return;
    const g = this.canvas.getContext('2d'), dpr = this.dpr;
    const { me } = this.getPlayers();
    const [mx, my] = this.toScreen(me.x, me.z), [sx, sy] = this.toScreen(p.x, p.z);
    g.save();
    g.setLineDash([6 * dpr, 6 * dpr]);
    g.strokeStyle = 'rgba(232,74,56,0.7)';
    g.lineWidth = 3 * dpr;
    g.beginPath();
    g.moveTo(mx, my);
    g.lineTo(sx, sy);
    g.stroke();
    g.setLineDash([]);
    // Soft ring on the ground, then the pin standing on it.
    g.fillStyle = 'rgba(232,74,56,0.18)';
    g.beginPath();
    g.ellipse(sx, sy, 22 * dpr, 9 * dpr, 0, 0, Math.PI * 2);
    g.fill();
    const r = 15 * dpr, cy = sy - 30 * dpr;
    g.fillStyle = '#e84a38';
    g.strokeStyle = '#fffaf0';
    g.lineWidth = 3 * dpr;
    g.beginPath();
    g.moveTo(sx, sy);
    g.arc(sx, cy, r, Math.PI * 0.75, Math.PI * 0.25);
    g.closePath();
    g.fill();
    g.stroke();
    g.fillStyle = '#fffaf0';
    g.beginPath();
    g.arc(sx, cy, r * 0.72, 0, Math.PI * 2);
    g.fill();
    g.font = `${15 * dpr}px system-ui, sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(p.icon, sx, cy + dpr);
    g.restore();
  }

  // Opening zoom: the streets round you, never so far out on a small phone
  // screen that the shop pins all merge into bubbles. Smaller people on the
  // street see that much less of it (Yozi 2026-12-26: open on where you are).
  _homeScale() {
    return Math.max(Math.min(this.canvas.width, this.canvas.height) / 520, 0.8 * this.dpr) / PEOPLE_K;
  }

  // All of Seoul, or back in to where you are: the button on the map, and M
  // again while it is open.
  toggleSeoul() {
    if (!this.seoul) return;
    if (this.view.scale < SEOUL_ZOOM * this.dpr) { const { me } = this.getPlayers(); this.view.scale = this._homeScale(); this.view.cx = me.x; this.view.cz = me.z; }
    else { this.view.scale = Math.min(0.045 * this.dpr, this.canvas.width / 9700); /* (9.3 km wide) */ this.view.cx = -1900; this.view.cz = -300; }
    this.draw();
  }

  _resize() {
    const r = this.canvas.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio, 2);
    this.canvas.width = Math.max(200, r.width * dpr);
    this.canvas.height = Math.max(200, r.height * dpr);
    this.dpr = dpr;
  }

  toScreen(x, z) {
    const { cx, cz, scale } = this.view;
    return [(x - cx) * scale + this.canvas.width / 2, (z - cz) * scale + this.canvas.height / 2];
  }

  toWorld(sx, sy) {
    const { cx, cz, scale } = this.view;
    return [(sx - this.canvas.width / 2) / scale + cx, (sy - this.canvas.height / 2) / scale + cz];
  }

  draw() {
    this._draw();
    this._drawPeek();
    this._drawCredit();
    this.sig = this._sig();
  }

  // Each frame while open: the map is drawn again only when it changed.
  // Dragging, zooming, searching and taps draw at once (draw()); here,
  // a few times a second, only if you or another player moved. It used to
  // draw the whole city every frame, which kept phones warm.
  tick(dt) {
    if (!this.open) return;
    this.wait = (this.wait || 0) - dt;
    if (this.wait > 0) return;
    this.wait = 0.25;
    if (this._sig() !== this.sig) this.draw();
  }

  _sig() {
    const { me, others = [] } = this.getPlayers();
    let s = `${Math.round(me.x * 2)},${Math.round(me.z * 2)},${Math.round(me.ry * 20)}`;
    for (const o of others) s += `|${Math.round(o.x * 2)},${Math.round(o.z * 2)}`;
    return s;
  }

  // The gu outlines come from OpenStreetMap, whose licence asks for this
  // credit wherever they are shown: small, in the bottom-right corner.
  _drawCredit() {
    const credit = this.seoul?.credit;
    if (!credit || !this.open) return;
    const g = this.canvas.getContext('2d'), dpr = this.dpr, W = this.canvas.width, H = this.canvas.height;
    g.save();
    g.font = `600 ${10 * dpr}px system-ui, sans-serif`;
    g.textAlign = 'right';
    g.textBaseline = 'middle';
    const w = g.measureText(credit).width + 10 * dpr, h = 16 * dpr;
    g.fillStyle = 'rgba(255,250,240,0.8)';
    g.fillRect(W - w - 4 * dpr, H - h - 4 * dpr, w, h);
    g.fillStyle = 'rgba(74,63,53,0.85)';
    g.fillText(credit, W - 9 * dpr, H - 4 * dpr - h / 2 + 1);
    g.restore();
  }

  _draw() {
    if (!this.open) return;
    const g = this.canvas.getContext('2d');
    g.fillStyle = this.map.drawFill ? '#d9d4ca' : '#f3ecdc'; // (the all-1/4 size: past Seoul's edge is closed, game/quarter-city.js)
    g.fillRect(0, 0, this.canvas.width, this.canvas.height);
    const poly = (p) => {
      g.beginPath();
      p.forEach(([x, z], i) => {
        const [sx, sy] = this.toScreen(x, z);
        if (i) g.lineTo(sx, sy); else g.moveTo(sx, sy);
      });
    };
    const lang = getLanguage();
    const dpr = this.dpr;
    const far = this.view.scale < SEOUL_ZOOM * dpr; // zoomed out: Seoul overview
    if (this.seoul) this._drawSeoul(g, poly, far, lang);
    const seoulBtn = this.root.querySelector('.map-seoul');
    if (seoulBtn) {
      seoulBtn.classList.toggle('on', far);
      if (QUARTER) seoulBtn.querySelector('span').textContent = t(far ? 'map.locate' : 'map.seoul'); // (where a tap, or M, goes)
    }
    // Only what is on screen (zoomed in, most of the city is not).
    const [vx0, vz0] = this.toWorld(0, 0), [vx1, vz1] = this.toWorld(this.canvas.width, this.canvas.height);
    const seen = (o, pad = 0) => { const b = bboxOf(o); return b[2] + pad >= vx0 && b[0] - pad <= vx1 && b[3] + pad >= vz0 && b[1] - pad <= vz1; };
    // The filled-in city between the districts, at the all-1/4 size (game/map-fill.js).
    this.map.drawFill?.(g, { k: this.view.scale, ox: this.canvas.width / 2 - this.view.cx * this.view.scale, oz: this.canvas.height / 2 - this.view.cz * this.view.scale, dpr, box: [vx0, vz0, vx1, vz1], again: this._again ||= () => this.draw() });
    // Land not built yet (map.closed): grey like a gu "coming soon". One
    // path, so there are no seams between its rectangles.
    g.fillStyle = '#d9d4ca';
    g.beginPath();
    for (const p of this.map.closed || []) if (p[2][0] >= vx0 && p[0][0] <= vx1 && p[2][1] >= vz0 && p[0][1] <= vz1) p.forEach(([x, z], i) => { const [sx, sy] = this.toScreen(x, z); g[i ? 'lineTo' : 'moveTo'](sx, sy); });
    g.fill();
    const AREA = { paving: '#f3ecdc', plaza: '#e3dccd', sand: '#efe2c2', stone: '#e6e1d6', water: '#a9d8f0' }; // the rest: green
    const order = { paving: -1, plaza: 0, sand: 0, stone: 0, water: 2 };
    if (this.areasSorted?.length !== this.map.areas.length) this.areasSorted = [...this.map.areas].sort((x, y) => (order[x.k] ?? 1) - (order[y.k] ?? 1));
    for (const a of this.areasSorted) {
      if (!seen(a)) continue;
      g.fillStyle = AREA[a.k] || '#bfe3a8';
      poly(a.p); g.fill();
    }
    g.lineCap = g.lineJoin = 'round';
    for (const r of this.map.roads) {
      if (!seen(r, r.w || 0)) continue;
      poly(r.p);
      g.strokeStyle = r.bike ? '#d9826f' : r.k === 'walk' ? '#e6dcc8' : '#ffffff';
      g.lineWidth = Math.max(1, r.w * this.view.scale);
      g.stroke();
    }
    g.fillStyle = '#e2d6c2';
    g.strokeStyle = '#d2c3aa';
    g.lineWidth = 1;
    for (const b of this.map.buildings) { if (!seen(b)) continue; poly(b.p); g.closePath(); g.fill(); g.stroke(); }
    g.strokeStyle = '#b8bcc4';
    g.lineWidth = Math.max(2, 7 * this.view.scale);
    for (const r of this.map.rail) { if (!seen(r, 7)) continue; poly(r.p); g.stroke(); }
    if (this.seoul?.borders) this._drawBorders(g, poly, far);
    if (far) { this._drawSeoulLabels(g, lang); this._drawMe(g); return; }

    // Markers first, then names in the gaps between them (see placeLabel),
    // so nothing is drawn on top of anything else.
    const W = this.canvas.width, H = this.canvas.height;
    const taken = []; // screen boxes in use
    const labels = []; // { text, sx, sy, gap, weight, color }, most important first
    const mark = (sx, sy, r) => taken.push({ x: sx - r, y: sy - r, w: r * 2, h: r * 2 });
    const onScreen = (sx, sy, m = 40 * dpr) => sx > -m && sy > -m && sx < W + m && sy < H + m;
    this.hits = [];
    g.textAlign = 'center';
    g.textBaseline = 'middle';

    // Zones: a tinted area under everything; the lettered disc comes later.
    for (const z of this.zones) {
      const [sx, sy] = this.toScreen(z.x, z.z);
      g.fillStyle = z.zone.color + '2b';
      g.beginPath();
      g.arc(sx, sy, z.zone.radius * this.view.scale, 0, Math.PI * 2);
      g.fill();
    }

    // Stores: pins that would overlap become one numbered bubble; tap it to
    // zoom in on them.
    const shown = this.stores.filter((s) => this._match(s)).map((s) => { const [sx, sy] = this.toScreen(s.door.x, s.door.z); return { sx, sy, item: s }; });
    // Nearest the middle of the screen first, so those keep their own pin and name.
    shown.sort((a, b) => Math.hypot(a.sx - W / 2, a.sy - H / 2) - Math.hypot(b.sx - W / 2, b.sy - H / 2));
    const filtered = !!(this.category || norm(this.query));
    // Meeting zones' discs take in the pins right around them (see below).
    const zoneSeeds = this.zones.map((z) => { const [sx, sy] = this.toScreen(z.x, z.z); return { sx, sy, z }; });
    const zoneShops = new Map();
    for (const c of clusterPoints(shown, 34 * dpr, zoneSeeds)) {
      if (c.seed) { zoneShops.set(c.seed.z, c.items.length); continue; }
      if (!onScreen(c.sx, c.sy)) continue;
      if (c.items.length > 1) {
        const n = c.items.length, r = (n > 9 ? 16 : 14) * dpr;
        g.fillStyle = filtered ? '#ff6f5b' : '#4a3f35';
        g.strokeStyle = '#fffaf0';
        g.lineWidth = 3 * dpr;
        g.beginPath();
        g.arc(c.sx, c.sy, r, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.fillStyle = '#fffaf0';
        g.font = `900 ${(n > 99 ? 11 : 13) * dpr}px system-ui, sans-serif`;
        g.fillText(String(n), c.sx, c.sy + 1);
        mark(c.sx, c.sy, r + 2 * dpr);
        this.hits.push({ sx: c.sx, sy: c.sy, r: r + 6 * dpr, kind: 'cluster', item: c });
        continue;
      }
      const s = c.items[0];
      g.fillStyle = '#fffaf0';
      g.beginPath();
      g.arc(c.sx, c.sy, 14 * dpr, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = s.store.colors.sign;
      g.lineWidth = 3 * dpr;
      g.stroke();
      g.font = `${17 * dpr}px system-ui, sans-serif`;
      g.fillStyle = '#4a3f35';
      g.fillText(storeIcon(s.store), c.sx, c.sy + 1);
      mark(c.sx, c.sy, 16 * dpr);
      this.hits.push({ sx: c.sx, sy: c.sy, r: 20 * dpr, kind: 'store', item: s });
      if (this.view.scale > 0.5 * dpr) labels.push({ text: localName(s.store.name, lang), sx: c.sx, sy: c.sy, gap: 17 * dpr, weight: 700, size: 12, color: '#4a3f35', pri: 3 });
    }

    // Zone discs with their code and the zone's name, on top of shop pins.
    for (const z of this.zones) {
      const [sx, sy] = this.toScreen(z.x, z.z);
      if (!onScreen(sx, sy)) continue;
      g.fillStyle = z.zone.color;
      g.strokeStyle = '#fffaf0';
      g.lineWidth = 2.5 * dpr;
      // A pill that fits the code ("A-1"), a disc for a single letter.
      g.font = `900 ${14 * dpr}px system-ui, sans-serif`;
      const hw = Math.max(15 * dpr, g.measureText(z.zone.id).width / 2 + 7 * dpr);
      g.beginPath();
      g.roundRect(sx - hw, sy - 15 * dpr, hw * 2, 30 * dpr, 15 * dpr);
      g.fill();
      g.stroke();
      g.fillStyle = '#fffaf0';
      g.fillText(z.zone.id, sx, sy + 1);
      taken.push({ x: sx - hw - dpr, y: sy - 16 * dpr, w: (hw + dpr) * 2, h: 32 * dpr });
      // Shops hidden under the disc: a small count; zoom in to see them.
      const n = zoneShops.get(z) || 0;
      if (n) {
        const bx = sx + hw - 2 * dpr, by = sy - 13 * dpr;
        g.fillStyle = filtered ? '#ff6f5b' : '#4a3f35';
        g.beginPath();
        g.arc(bx, by, 9 * dpr, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = '#fffaf0';
        g.lineWidth = 2 * dpr;
        g.stroke();
        g.fillStyle = '#fffaf0';
        g.font = `900 ${10 * dpr}px system-ui, sans-serif`;
        g.fillText(String(n), bx, by + 1);
        mark(bx, by, 10 * dpr);
      }
      this.hits.push({ sx, sy, r: 20 * dpr, kind: 'zone', item: z });
      if (z.zone.name) labels.push({ text: localName(z.zone.name, lang), sx, sy, gap: 17 * dpr, weight: 800, size: 13, color: '#3b322a', pri: 0 });
    }

    // Subway exits ({ x, z, icon, color, label, group }): exits of one
    // station that sit close together become one sign with the station's name.
    const exits = clusterPoints(this.marks.map((m) => { const [sx, sy] = this.toScreen(m.x, m.z); return { sx, sy, item: m }; }), 30 * dpr);
    for (const c of exits) {
      if (!onScreen(c.sx, c.sy)) continue;
      const m = c.items[0];
      g.fillStyle = m.color || '#5d6470';
      g.strokeStyle = '#fffaf0';
      g.lineWidth = 2 * dpr;
      g.beginPath();
      g.roundRect(c.sx - 12 * dpr, c.sy - 12 * dpr, 24 * dpr, 24 * dpr, 6 * dpr);
      g.fill();
      g.stroke();
      g.font = `${15 * dpr}px system-ui, sans-serif`;
      g.fillText(m.icon || '🚇', c.sx, c.sy + 1);
      mark(c.sx, c.sy, 13 * dpr);
      if (m.station != null) this.hits.push({ sx: c.sx, sy: c.sy, r: 16 * dpr, kind: 'station', item: c.items });
      const text = c.items.length > 1 ? m.group?.() : m.label?.();
      if (text && this.view.scale > 0.5 * dpr) labels.push({ text, sx: c.sx, sy: c.sy, gap: 14 * dpr, weight: 700, size: 12, color: '#3b322a', pri: 2 });
    }

    // ⛴️ Han River Boat Taxi piers, out on the water where the pier is.
    for (const l of this.piers) {
      const [sx, sy] = this.toScreen(l.px, l.pz);
      if (!onScreen(sx, sy)) continue;
      g.fillStyle = '#2f7fc1';
      g.strokeStyle = '#fffaf0';
      g.lineWidth = 2 * dpr;
      g.beginPath();
      g.roundRect(sx - 12 * dpr, sy - 12 * dpr, 24 * dpr, 24 * dpr, 6 * dpr);
      g.fill();
      g.stroke();
      g.font = `${15 * dpr}px system-ui, sans-serif`;
      g.fillText(l.icon, sx, sy + 1);
      mark(sx, sy, 13 * dpr);
      this.hits.push({ sx, sy, r: 16 * dpr, kind: 'pier', item: l });
      if (this.view.scale > 0.3 * dpr) labels.push({ text: placeName(l, lang), sx, sy, gap: 14 * dpr, weight: 700, size: 12, color: '#1f5a8a', pri: 2 });
    }

    // Named park spots (map landmarks with a label: Seoul Forest's gardens, hill…), when zoomed in.
    if (this.view.scale > 0.3 * dpr) {
      const near = this.view.scale > 0.9 * dpr;
      for (const l of this.map.landmarks || []) {
        if (!l.label || !(near || FAR_LABEL.has(l.type))) continue;
        const [sx, sy] = this.toScreen(l.x, l.z);
        const far = FAR_LABEL.has(l.type); // (those may sit beside their spot, and win a tight place over shop names)
        if (onScreen(sx, sy)) labels.push({ text: `${PARK_ICON[l.type] || '📍'} ${localName(l.label, lang)}`, sx, sy, gap: far ? 6 * dpr : 0, weight: 700, size: far ? 12 : 11, color: '#2f6b3f', pri: far ? 2 : 4 });
      }
    }
    // ⭐ My places: a gold star over whatever is there, so you find it at a glance.
    for (const f of this.favs) {
      const p = this._favPlace(f);
      const [sx, sy] = this.toScreen(p.x, p.z);
      if (!onScreen(sx, sy)) continue;
      const r = 11 * dpr, cx = sx + 10 * dpr, cy = sy - 12 * dpr; // up and right of the place's own pin
      g.fillStyle = '#ffc93c';
      g.strokeStyle = '#fffaf0';
      g.lineWidth = 2.5 * dpr;
      g.beginPath();
      g.arc(cx, cy, r, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      g.fillStyle = '#7a4b00';
      g.font = `900 ${13 * dpr}px system-ui, sans-serif`;
      g.fillText('★', cx, cy + dpr);
      mark(cx, cy, r + dpr);
      this.hits.push({ sx: cx, sy: cy, r: r + 5 * dpr, kind: 'fav', item: { f, p } });
      if (f.kind === 'spot') labels.push({ text: p.label, sx: cx, sy: cy, gap: r + 2 * dpr, weight: 800, size: 12, color: '#7a4b00', pri: 1 });
    }
    // Players
    const { me, others } = this.getPlayers();
    for (const o of others) {
      const [sx, sy] = this.toScreen(o.x, o.z);
      if (!onScreen(sx, sy)) continue;
      g.fillStyle = '#5b6cf0';
      g.strokeStyle = '#fffaf0';
      g.lineWidth = 2 * dpr;
      g.beginPath();
      g.arc(sx, sy, 6 * dpr, 0, Math.PI * 2);
      g.fill();
      g.stroke();
      mark(sx, sy, 7 * dpr);
      labels.push({ text: o.name, sx, sy, gap: 8 * dpr, weight: 700, size: 11, color: '#3d4bc4', pri: 1 });
    }
    this._drawMe(g, me);
    { const [mx, my] = this.toScreen(me.x, me.z); mark(mx, my, 20 * dpr); }
    // Edge badges for other districts, before the names so names keep clear of them.
    this._drawBadges(g, me);
    taken.push(...this.badges);

    // Names, each with a soft outline so it reads over streets and parks.
    // Shop names go after zones, stations and people, so those win a tight spot.
    labels.sort((a, b) => a.pri - b.pri);
    g.lineJoin = 'round';
    for (const l of labels) {
      g.font = `${l.weight} ${l.size * dpr}px system-ui, sans-serif`;
      const w = g.measureText(l.text).width, h = (l.size + 3) * dpr;
      const box = placeLabel(taken, { sx: l.sx, sy: l.sy, w: w + 4 * dpr, h, gap: l.gap }, { x: 0, y: 0, w: W, h: H });
      if (!box) continue;
      const tx = box.x + box.w / 2, ty = box.y + box.h / 2 + 1;
      g.strokeStyle = 'rgba(255,250,240,0.95)';
      g.lineWidth = 4 * dpr;
      g.strokeText(l.text, tx, ty);
      g.fillStyle = l.color;
      g.fillText(l.text, tx, ty);
    }
  }

  _drawMe(g, me = this.getPlayers().me) {
    const dpr = this.dpr;
    const [mx, my] = this.toScreen(me.x, me.z);
    g.save();
    g.translate(mx, my);
    // A soft ring around the arrow, so "you" stands out among the pins.
    g.fillStyle = 'rgba(255,111,91,0.22)';
    g.strokeStyle = 'rgba(255,111,91,0.55)';
    g.lineWidth = 1.5 * dpr;
    g.beginPath();
    g.arc(0, 0, 24 * dpr, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    if (this.canvas.width / dpr < 520) g.scale(1.2, 1.2); // phones: a bigger arrow
    g.rotate(-me.ry + Math.PI);
    g.fillStyle = '#ff6f5b';
    g.strokeStyle = '#fffaf0';
    g.lineWidth = 3 * dpr;
    g.beginPath();
    g.moveTo(0, -13 * dpr);
    g.lineTo(9 * dpr, 9 * dpr);
    g.lineTo(0, 4 * dpr);
    g.lineTo(-9 * dpr, 9 * dpr);
    g.closePath();
    g.stroke();
    g.fill();
    g.restore();
  }

  // Seoul's gu as tiles under everything, and the Han River. Open gu are
  // light; the others grey ("coming soon").
  _drawSeoul(g, poly, far) {
    const { gu, river, riverW } = this.seoul;
    g.lineJoin = 'round';
    for (const d of gu) {
      poly(d.p); g.closePath();
      g.fillStyle = d.open ? (far && !isQuiet(d) ? '#ffe9b8' : '#f3ecdc') : '#d9d4ca'; // (a gu to walk in, with no shops of its own: plain)
      g.fill();
      // A thin seam only: the gu borders are the purple lines (_drawBorders),
      // so a white edge no longer looks like a road.
      g.strokeStyle = far ? 'rgba(255,255,255,0.8)' : 'rgba(255,255,255,0.4)';
      g.lineWidth = this.dpr;
      g.stroke();
    }
    g.strokeStyle = '#a9d8f0';
    g.lineCap = 'round';
    const width = (m) => Math.max(5 * this.dpr, m * this.view.scale);
    if (!riverW) { poly(river); g.lineWidth = width(220); g.stroke(); return; }
    // Narrower where the game's own water is (riverW, m per point: Songpa's
    // bank), so the line never paints land as river. Runs of one width are
    // one stroke; round caps join the runs.
    for (let i = 1; i < river.length;) {
      const w = (riverW[i - 1] + riverW[i]) / 2;
      let j = i;
      while (j + 1 < river.length && Math.abs((riverW[j] + riverW[j + 1]) / 2 - w) < 1) j++;
      poly(river.slice(i - 1, j + 1));
      g.lineWidth = width(w);
      g.stroke();
      i = j + 1;
    }
  }

  // Where two gu meet, and Seoul's outer edge (seoul.json borders and
  // outline, from OpenStreetMap, stopping at the Han River): purple, over
  // the streets, so a border never reads as a road.
  _drawBorders(g, poly, far) {
    const dpr = this.dpr;
    g.save();
    g.lineCap = g.lineJoin = 'round';
    g.strokeStyle = far ? GU_BORDER_COLOR : 'rgba(142,68,216,0.85)';
    g.lineWidth = (far ? 2.5 : 3) * dpr;
    if (!far) g.setLineDash([10 * dpr, 6 * dpr]);
    for (const l of this.seoul.borders) { poly(l); g.stroke(); }
    // Seoul's own outer edge, a little bolder so the city's shape reads.
    g.lineWidth = (far ? 3 : 3.5) * dpr;
    for (const l of this.seoul.outline || []) { poly(l); g.stroke(); }
    g.restore();
  }

  // Gu names: the open ones first and bold, then the "coming soon" ones,
  // lighter, wherever they fit without touching another name. A legend in the
  // corner says what the grey means, instead of "Coming soon" under every gu.
  _drawSeoulLabels(g, lang) {
    const dpr = this.dpr, H = this.canvas.height;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    const { me } = this.getPlayers();
    const [mx, my] = this.toScreen(me.x, me.z);
    const taken = [{ x: mx - 24 * dpr, y: my - 24 * dpr, w: 48 * dpr, h: 48 * dpr }]; // keep clear of your arrow and its ring
    // Open gu first, and the one you're in before the rest, so its name sits next to you.
    const here = this._guAt(me.x, me.z);
    const rank = (d) => (d === here ? 3 : !d.open ? 0 : isQuiet(d) ? 1 : 2);
    const gu = [...this.seoul.gu].sort((a, b) => rank(b) - rank(a));
    for (const d of gu) {
      const [sx, sy] = this.toScreen(d.label[0], d.label[1]);
      const loud = d.open && !isQuiet(d), size = (loud ? 14 : 11) * dpr;
      g.font = `${loud ? 900 : 700} ${size}px system-ui, sans-serif`;
      const text = localName(d.name, lang);
      const w = g.measureText(text).width + 6 * dpr, h = size + 4 * dpr;
      const box = { x: sx - w / 2, y: sy - h / 2, w, h };
      const hits = () => taken.some((b) => box.x < b.x + b.w && b.x < box.x + box.w && box.y < b.y + b.h && b.y < box.y + box.h);
      // An open gu's name nudges up or down to find room rather than vanish.
      const tries = d.open ? [[0, 0], [0, -1], [0, 1], [0.6, 0], [-0.6, 0], [-0.6, 1], [0.6, 1], [-0.6, -1], [0.6, -1], [0, -2], [0, 2]] : [[0, 0]];
      const spots = tries.map(([kx, ky]) => [sx - w / 2 + kx * w, sy - h / 2 + ky * (h + dpr)]);
      if (d === here) spots.unshift([mx - w / 2, my + 15 * dpr], [mx - w / 2, my - 15 * dpr - h]); // just under (or over) your arrow
      if (!spots.some(([x, y]) => { box.x = x; box.y = y; return !hits(); })) continue;
      taken.push(box);
      const ty = box.y + h / 2;
      g.strokeStyle = d.open ? '#fffaf0' : 'rgba(255,255,255,0.75)';
      g.lineWidth = (d.open ? 4 : 3) * dpr;
      const tx = box.x + w / 2;
      g.strokeText(text, tx, ty + 1);
      g.fillStyle = d.open ? '#3b322a' : 'rgba(74,63,53,0.6)';
      g.fillText(text, tx, ty + 1);
    }
    // Legend (none when every gu is open: the ones with shops of the game are the yellow ones, with the bigger names)
    if (this.seoul.gu.every((d) => d.open)) return;
    g.font = `700 ${12 * dpr}px system-ui, sans-serif`;
    const items = [['#ffe9b8', t('map.open')], ['#d9d4ca', t('map.soon')]];
    let x = 10 * dpr;
    const y = H - (this.seoul?.credit ? 52 : 30) * dpr; // above the OpenStreetMap credit
    const lw = items.reduce((a, [, s]) => a + g.measureText(s).width + 30 * dpr, 6 * dpr);
    g.fillStyle = 'rgba(255,250,240,0.92)';
    g.beginPath();
    g.roundRect(x, y - 2 * dpr, lw, 24 * dpr, 12 * dpr);
    g.fill();
    x += 10 * dpr;
    g.textAlign = 'left';
    for (const [c, s] of items) {
      g.fillStyle = c;
      g.strokeStyle = '#b9ad98';
      g.lineWidth = 1 * dpr;
      g.beginPath();
      g.roundRect(x, y + 4 * dpr, 12 * dpr, 12 * dpr, 3 * dpr);
      g.fill();
      g.stroke();
      g.fillStyle = '#4a3f35';
      g.fillText(s, x + 17 * dpr, y + 10 * dpr + 1);
      x += g.measureText(s).width + 30 * dpr;
    }
    g.textAlign = 'center';
  }

  // The gu at a map point (zoomed out), or null.
  _guAt(x, z) {
    for (const d of this.seoul?.gu || []) if (inPoly(x, z, d.p)) return d;
    return null;
  }

  // Districts off screen get a badge at the edge pointing towards them, so
  // you know there is more to the map. Tap one to go there.
  _drawBadges(g, me) {
    const W = this.canvas.width, H = this.canvas.height, dpr = this.dpr;
    const pad = 34 * dpr;
    const top = 50 * dpr; // under the "All of Seoul" button
    const narrow = W / dpr < 520;
    this.badges = [];
    const lang = getLanguage();
    // Only the nearest few districts get a badge: sixteen of them covered a
    // phone's whole map. The rest are a tap away on "All of Seoul".
    const off = this.districts.filter((d) => {
      const [sx, sy] = this.toScreen(d.x, d.z);
      return !(sx > pad && sx < W - pad && sy > pad && sy < H - pad);
    }).sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z)).slice(0, narrow ? BADGES_PHONE : BADGES_WIDE);
    for (const d of off) {
      const [sx, sy] = this.toScreen(d.x, d.z);
      // Where the line from the centre to the district leaves the screen.
      const cx = W / 2, cy = H / 2, dx = sx - cx, dy = sy - cy;
      const k = Math.min((W / 2 - pad) / Math.abs(dx || 1e-6), (H / 2 - pad) / Math.abs(dy || 1e-6));
      const x = cx + dx * k, y = cy + dy * k;
      const km = Math.hypot(d.x - me.x, d.z - me.z) / 1000;
      const away = km < 1 ? Math.round(km * 1000) + ' m' : km.toFixed(1) + ' km';
      // Narrow maps (phones): smaller badges, so they cover less of the streets.
      const label = narrow ? `${localName(d.name, lang)} ${away}` : `${localName(d.name, lang)} · ${away}`;
      g.font = `800 ${(narrow ? 11 : 13) * dpr}px system-ui, sans-serif`;
      const w = g.measureText(label).width + (narrow ? 28 : 34) * dpr, h = (narrow ? 22 : 28) * dpr;
      let bx = Math.max(6 * dpr, Math.min(W - w - 6 * dpr, x - w / 2)), by = Math.max(top, Math.min(H - h - 6 * dpr, y - h / 2));
      // Badges on the same edge would stack on top of each other: slide this
      // one along the edge (down, or up near the bottom) until it is clear.
      const side = Math.abs(dx) * (H / 2 - pad) > Math.abs(dy) * (W / 2 - pad); // left or right edge
      for (let tries = 0; tries < this.districts.length; tries++) {
        const hit = this.badges.find((b) => bx < b.x + b.w && b.x < bx + w && by < b.y + b.h && b.y < by + h);
        if (!hit) break;
        if (side) by = hit.y + hit.h + 5 * dpr > H - h - 6 * dpr ? hit.y - h - 5 * dpr : hit.y + hit.h + 5 * dpr;
        else bx = hit.x + hit.w + 5 * dpr > W - w - 6 * dpr ? hit.x - w - 5 * dpr : hit.x + hit.w + 5 * dpr;
      }
      g.fillStyle = 'rgba(74,63,53,0.88)';
      g.beginPath();
      g.roundRect(bx, by, w, h, h / 2);
      g.fill();
      // Arrow towards the district.
      const a = Math.atan2(dy, dx), ax = bx + (narrow ? 12 : 15) * dpr, ay = by + h / 2;
      g.save();
      g.translate(ax, ay);
      g.rotate(a);
      g.fillStyle = '#ffd36e';
      g.beginPath();
      g.moveTo(7 * dpr, 0); g.lineTo(-5 * dpr, -6 * dpr); g.lineTo(-5 * dpr, 6 * dpr);
      g.closePath();
      g.fill();
      g.restore();
      g.fillStyle = '#fffaf0';
      g.textAlign = 'left';
      g.textBaseline = 'middle';
      g.fillText(label, bx + (narrow ? 22 : 27) * dpr, by + h / 2 + 1);
      g.textAlign = 'center';
      this.badges.push({ x: bx, y: by, w, h, d });
    }
  }

  // Slide the map to a district.
  goTo(x, z) {
    const from = { cx: this.view.cx, cz: this.view.cz }, t0 = performance.now();
    const step = (now) => {
      const k = Math.min(1, (now - t0) / 450), e = 1 - (1 - k) ** 3;
      this.view.cx = from.cx + (x - from.cx) * e;
      this.view.cz = from.cz + (z - from.cz) * e;
      this.draw();
      if (k < 1 && this.open) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  // ⭐ A saved place as it is now: its name in your language and where it
  // is (a shop that moved is found by its id).
  _favPlace(f) {
    const lang = getLanguage();
    if (f.kind === 'store') {
      const s = this.stores.find((q) => q.store.id === f.id);
      if (s) { const p = s.go || s.door; return { x: p.x, z: p.z, label: localName(s.store.name, lang), icon: storeIcon(s.store) }; }
    } else if (f.kind === 'landmark') {
      const l = this.landmarkPlaces.find((q) => q.key === f.id);
      if (l) return { x: l.x, z: l.z, label: placeName(l, lang), icon: l.icon };
    } else if (f.kind === 'zone') {
      const z = this.zones.find((q) => q.zone.id === f.id);
      if (z) return { x: z.x, z: z.z, label: `${z.zone.id} · ${localName(z.zone.name, lang)}`, icon: f.icon || '📍' };
    } else if (f.kind === 'station') {
      const st = stationList(this.marks).find((q) => stationId(q) === f.id);
      if (st) { const ex = nearestExit(st.exits, f.x, f.z), p = ex.go || ex; return { x: p.x, z: p.z, label: localName(st.name, lang), icon: '🚇' }; }
    }
    // A spot you saved (or a place since taken off the map): named after the nearest shop or sight.
    const near = this._nearName(f.x, f.z);
    return { x: f.x, z: f.z, label: near ? t('map.favNear', { name: near }) : t('map.favSpot'), icon: f.icon || '📍' };
  }

  _nearName(x, z, within = 60) {
    let best = null, bd = within;
    for (const s of this.stores) {
      const d = Math.hypot(s.door.x - x, s.door.z - z);
      if (d < bd) { bd = d; best = s.store.name; }
    }
    for (const l of this.landmarkPlaces) {
      const d = Math.hypot(l.x - x, l.z - z);
      if (d < bd) { bd = d; best = { [getLanguage()]: placeName(l, getLanguage()) }; }
    }
    return best && localName(best, getLanguage());
  }

  _setFavs(list) {
    this.favs = list;
    saveFavs(list);
    this._renderResults();
    this.draw();
  }

  _toggleFav(place) {
    const r = toggleFav(this.favs, place);
    if (r.full) { this._say(t('map.favFull', { n: this.favs.length })); return; }
    this._setFavs(r.list);
  }

  // ☆ / ★ beside a place in the list.
  _favBtn(place) {
    const b = document.createElement('button');
    b.type = 'button';
    const on = hasFav(this.favs, place);
    b.className = 'map-fav' + (on ? ' on' : '');
    b.textContent = on ? '★' : '☆';
    b.title = b.ariaLabel = t(on ? 'map.favRemove' : 'map.favAdd');
    b.setAttribute('aria-pressed', String(on));
    b.onclick = (e) => { e.stopPropagation(); this._toggleFav(place); };
    return b;
  }

  // Slide to a district, and zoom in to its streets if the map is out at
  // the Seoul overview (a district picked there only slid the grey gu
  // under it, so it looked like nothing happened).
  _goDistrict(d) {
    if (this.view.scale < SEOUL_ZOOM * this.dpr) this.view.scale = 0.35 * this.dpr;
    this.goTo(d.x, d.z);
  }

  _match(s) {
    return storeMatches(s.store, this.query, this.category, t('cat.' + s.store.category));
  }

  // Search box and category chips stay put; only the results are redrawn,
  // so typing keeps the keyboard open.
  _renderControls() {
    if (!this.controls) {
      this.controls = document.createElement('div');
      this.controls.className = 'map-controls';
      this.search = document.createElement('input');
      this.search.type = 'search';
      this.search.className = 'map-search';
      this.search.autocomplete = 'off';
      this.search.enterKeyHint = 'search';
      // Phones: no auto capitals or autocorrect (they turn "itaewon" into "Itaewon" or another word).
      this.search.setAttribute('autocapitalize', 'off');
      this.search.setAttribute('autocorrect', 'off');
      this.search.spellcheck = false;
      const onType = () => { if (this.query === this.search.value) return; this.query = this.search.value; this._renderResults(); this.draw(); };
      // iOS Korean keyboard: some versions only report the finished syllable
      // on compositionend/keyup, so listen to those as well.
      for (const ev of ['input', 'compositionend', 'keyup', 'change']) this.search.addEventListener(ev, onType);
      this.search.addEventListener('keydown', (e) => e.stopPropagation()); // don't walk while typing
      // Phones: while typing, the on-screen keyboard covers the bottom of the
      // screen, where the results list sits. Hide the map and show the results
      // right under the search box instead, sized to the space above the keyboard.
      this.search.addEventListener('focus', () => this._setSearching(true));
      this.search.addEventListener('blur', () => {
        // Wait a moment so a tap on a result lands before the layout changes back.
        clearTimeout(this._blurTimer);
        this._blurTimer = setTimeout(() => { if (document.activeElement !== this.search) this._setSearching(false); }, 200);
      });
      this.chips = document.createElement('div');
      this.chips.className = 'map-cats';
      this.controls.append(this.search, this.chips);
      this.results = document.createElement('div');
      this.results.className = 'map-results';
      this.list.replaceChildren(this.controls, this.results);
    }
    // Phones: the search box goes above the map, away from the credits at
    // the bottom of the screen; wider screens keep it atop the side list.
    const narrow = globalThis.matchMedia?.('(max-width: 700px)').matches;
    const body = this.list.closest('.map-body');
    if (narrow && body && this.controls.nextElementSibling !== body) body.before(this.controls);
    else if (!narrow && this.controls.parentElement !== this.list) this.list.prepend(this.controls);
    // Phones: the list is a sheet under the map, folded to one bar until
    // tapped, so the map gets the screen. The small print goes at its end.
    if (!this.handle) {
      this.handle = document.createElement('button');
      this.handle.type = 'button';
      this.handle.className = 'map-handle';
      this.handle.append(document.createElement('span'), document.createElement('b'));
      this.handle.onclick = () => this.setSheet(!this.sheetOpen);
    }
    this.handle.querySelector('span').textContent = t('map.places');
    this.handle.querySelector('b').textContent = this.sheetOpen ? '▾' : '▴';
    this.handle.setAttribute('aria-expanded', String(this.sheetOpen));
    if (narrow && this.list.firstElementChild !== this.handle) this.list.prepend(this.handle);
    else if (!narrow && this.handle.parentElement) this.handle.remove();
    const note = this.root.querySelector('.map-disclaimer');
    if (note) {
      if (narrow && note.parentElement !== this.list) this.list.append(note);
      else if (!narrow && note.parentElement === this.list) this.root.querySelector('.map-card')?.append(note);
    }
    const locate = this.root.querySelector('.map-locate');
    if (locate) locate.title = locate.ariaLabel = t('map.locate');
    this.search.placeholder = t('map.search');
    this.search.value = this.query;
    // Categories wrap onto rows (sideways scrolling was hard with a mouse and
    // easy to miss on a phone). Folded, only the biggest few show, plus the
    // chosen one and a "+n" chip that unfolds the rest.
    const n = new Map();
    for (const s of this.stores) n.set(s.store.category, (n.get(s.store.category) || 0) + 1);
    const cats = [...n.keys()].sort((a, b) => n.get(b) - n.get(a));
    const FOLDED = narrow ? 2 : 5; // phones: fewer rows of chips, more room for the map
    const shown = this.catsOpen || cats.length <= FOLDED + 1 ? cats : cats.filter((c, i) => i < FOLDED || c === this.category);
    const chip = (text, on, run, cls = '') => {
      const b = document.createElement('button');
      b.className = 'map-cat' + (on ? ' on' : '') + cls;
      b.textContent = text;
      b.onclick = run;
      return b;
    };
    const pick = (c) => () => { this.category = c; this._renderList(); this.draw(); };
    const toggle = (open) => () => { this.catsOpen = open; this._renderList(); };
    this.chips.replaceChildren(
      ...[null, ...shown].map((c) => chip(c ? `${CATEGORY_ICON[c] || '🛍️'} ${t('cat.' + c)}` : t('map.all'), c === this.category, pick(c))),
      ...(shown.length < cats.length ? [chip(`+${cats.length - shown.length} ▾`, false, toggle(true), ' more')] : this.catsOpen ? [chip('▴', false, toggle(false), ' more')] : []),
    );
  }

  // Phone search mode: the results fill the card under the search box, and
  // the panel shrinks to the visible area above the keyboard (visualViewport).
  _setSearching(on) {
    const narrow = globalThis.matchMedia?.('(max-width: 700px)').matches;
    on = !!on && !!narrow && this.open;
    this.root.classList.toggle('map-searching', on);
    const vv = globalThis.visualViewport;
    if (on && vv && !this._fitViewport) {
      // Android: the back button hides the keyboard but leaves the search box
      // focused (no blur), so watch the height: once the keyboard has come up
      // and then gone away again, leave search mode and show the map.
      let full = vv.height, keyboard = false;
      this._fitViewport = () => {
        full = Math.max(full, vv.height);
        if (vv.height < full * 0.75) keyboard = true;
        else if (keyboard && vv.height > full * 0.9) { this.search.blur(); return; }
        this.root.style.top = `${vv.offsetTop}px`;
        this.root.style.height = `${vv.height}px`;
        this.root.style.bottom = 'auto';
      };
      vv.addEventListener('resize', this._fitViewport);
      vv.addEventListener('scroll', this._fitViewport);
      this._fitViewport();
    } else if (!on && this._fitViewport) {
      vv?.removeEventListener('resize', this._fitViewport);
      vv?.removeEventListener('scroll', this._fitViewport);
      this._fitViewport = null;
      this.root.style.top = this.root.style.height = this.root.style.bottom = '';
    }
    if (!on && this.open) { this._resize(); this.draw(); }
  }

  _renderList() {
    this._renderControls();
    this._renderResults();
  }

  _renderResults() {
    const lang = getLanguage();
    const out = this.results;
    out.innerHTML = '';
    const head = (key) => {
      const h = document.createElement('div');
      h.className = 'map-list-head';
      h.textContent = t(key);
      out.appendChild(h);
    };
    // side: a button beside the row (☆ my places, ✕ take off).
    const row = (icon, color, title, sub, onClick, side = null) => {
      const b = document.createElement('button');
      b.className = 'map-row';
      const i = document.createElement('span');
      i.className = 'map-row-icon';
      i.textContent = icon;
      if (/^[A-Z]-\d+$/.test(icon)) i.classList.add('code'); // a zone code, "A-1"
      i.style.background = color;
      const tx = document.createElement('span');
      tx.className = 'map-row-text';
      const t1 = document.createElement('strong');
      t1.textContent = title;
      const t2 = document.createElement('small');
      t2.textContent = sub;
      tx.append(t1, t2);
      b.append(i, tx);
      b.onclick = onClick;
      if (!side) { out.appendChild(b); return; }
      const line = document.createElement('div');
      line.className = 'map-row-line';
      line.append(b, side);
      out.appendChild(line);
    };
    const { me } = this.getPlayers();
    const dist = (x, z) => `${Math.round(Math.hypot(x - me.x, z - me.z))} m`;
    const filtering = !!(this.category || norm(this.query));
    const zones = this.category ? [] : this.zones.filter((z) => !filtering || [z.zone.id, ...Object.values(z.zone.name || {})].some((x) => norm(x).includes(norm(this.query))));
    // Districts by name (Seongsu, Gyeongbokgung, Itaewon): jump the map there.
    const dists = norm(this.query) && !this.category ? this.districts.filter((d) => [d.id, ...Object.values(d.name)].some((x) => norm(x).includes(norm(this.query)))) : [];
    let favShown = 0;
    // ⭐ My places first (ui/map-favs.js): what you go back to, a tap away.
    if (!this.category) {
      const q = norm(this.query);
      const favs = this.favs.map((f) => ({ f, p: this._favPlace(f) })).filter(({ p }) => !q || norm(p.label).includes(q));
      favShown = favs.length;
      if (favs.length || !q) head('map.favs');
      for (const { f, p } of favs) {
        const x = document.createElement('button');
        x.type = 'button';
        x.className = 'map-fav on';
        x.textContent = '★';
        x.title = x.ariaLabel = t('map.favRemove');
        x.onclick = (e) => { e.stopPropagation(); this._setFavs(removeFav(this.favs, f)); };
        row(p.icon, '#fff3c4', p.label, dist(p.x, p.z), () => this._peek({ kind: f.kind, id: f.id, x: p.x, z: p.z, label: p.label }, p.icon), x);
      }
      if (!q) {
        // Save the spot you're standing on (a pier, a view, a bench).
        const add = document.createElement('button');
        add.type = 'button';
        add.className = 'map-fav-here';
        add.textContent = `📍 ${t('map.favHere')}`;
        add.onclick = () => {
          const r = addSpot(this.favs, me.x, me.z);
          if (r.full) this._say(t('map.favFull', { n: this.favs.length }));
          else this._setFavs(r.list);
        };
        out.appendChild(add);
        if (!this.favs.length) {
          const e = document.createElement('p');
          e.className = 'map-empty map-fav-hint';
          e.textContent = t('map.favHint');
          out.appendChild(e);
        }
      }
    }
    for (const d of dists) {
      row('🗺️', '#fffaf0', localName(d.name, lang), dist(d.x, d.z), () => this._goDistrict(d));
    }
    // Landmarks by name (Sungnyemun, Bosingak, King Sejong): guide there.
    const sights = this.category ? [] : this.landmarkPlaces.filter((l) => landmarkMatches(l, this.query))
      .sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z));
    if (sights.length) head('map.landmarks');
    for (const l of sights) {
      const label = placeName(l, lang);
      row(l.icon, '#fffaf0', label, dist(l.x, l.z), () => this._peek({ kind: 'landmark', id: l.key, x: l.x, z: l.z, label }, l.icon),
        this._favBtn({ kind: 'landmark', id: l.key, x: l.x, z: l.z, icon: l.icon }));
    }
    if (zones.length) head('map.zones');
    for (const z of zones) {
      row(z.zone.id, z.zone.color, localName(z.zone.name, lang), dist(z.x, z.z), () => {
        this._peek({ kind: 'zone', id: z.zone.id, x: z.x, z: z.z, label: localName(z.zone.name, lang), code: z.zone.id }, '🤝'); // (the code, our own shorthand, goes small in the corner: Yozi 2026-12-16)
      }, this._favBtn({ kind: 'zone', id: z.zone.id, x: z.x, z: z.z, icon: '🤝' }));
    }
    // Subway stations in every district: guide to the nearest exit.
    const stations = this.category ? [] : stationList(this.marks)
      .filter((st) => !filtering || stationMatches(st, this.query, t('map.stations')))
      .map((st) => ({ st, ex: nearestExit(st.exits, me.x, me.z) }))
      .sort((a, b) => Math.hypot(a.ex.x - me.x, a.ex.z - me.z) - Math.hypot(b.ex.x - me.x, b.ex.z - me.z));
    if (stations.length) head('map.stations');
    for (const { st, ex } of stations) {
      // One look for every station, no line names: no transfers to think about for now.
      row('🚇', '#5d6470', localName(st.name, lang), dist(ex.x, ex.z), () => this._peek(this._stationPlace(ex, localName(st.name, lang)), '🚇'),
        this._favBtn({ kind: 'station', id: stationId(st), x: ex.x, z: ex.z, icon: '🚇' }));
    }
    const shops = this.stores.filter((s) => this._match(s));
    if (shops.length) head('map.shops');
    if (!shops.length && !zones.length && !dists.length && !stations.length && !sights.length && !favShown) {
      const e = document.createElement('p');
      e.className = 'map-empty';
      e.textContent = t('map.noResults');
      out.appendChild(e);
    }
    const byDist = [...shops].sort((a, b) => Math.hypot(a.door.x - me.x, a.door.z - me.z) - Math.hypot(b.door.x - me.x, b.door.z - me.z));
    for (const s of byDist) {
      row(storeIcon(s.store), '#fffaf0', localName(s.store.name, lang),
        `${t('cat.' + s.store.category)} · ${dist(s.door.x, s.door.z)}`, () => {
          this._peek({ kind: 'store', id: s.store.id, x: (s.go || s.door).x, z: (s.go || s.door).z, label: localName(s.store.name, lang) }, storeIcon(s.store)); // (go: a temple's gate, not its hall)
        }, this._favBtn({ kind: 'store', id: s.store.id, x: (s.go || s.door).x, z: (s.go || s.door).z, icon: storeIcon(s.store) }));
    }
  }

  _hit(sx, sy) {
    if (this.seoul && this.view.scale < SEOUL_ZOOM * this.dpr) {
      const d = this._guAt(...this.toWorld(sx, sy));
      return d ? { kind: 'gu', item: d } : null;
    }
    for (const b of this.badges) if (sx >= b.x && sx <= b.x + b.w && sy >= b.y && sy <= b.y + b.h) return { kind: 'district', item: b.d };
    // What was drawn last is on top: shops and bubbles before zones.
    let best = null, bd = Infinity;
    for (const h of this.hits || []) {
      const d = Math.hypot(h.sx - sx, h.sy - sy);
      if (d < h.r && (d < bd || (best?.kind === 'zone' && h.kind !== 'zone'))) { best = h; bd = d; }
    }
    return best && { kind: best.kind, item: best.item };
  }

  _bindInput() {
    const c = this.canvas;
    const pts = new Map();
    let moved = 0, pinch = 0;
    c.addEventListener('pointerdown', (e) => {
      c.setPointerCapture(e.pointerId);
      pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      moved = 0;
      if (pts.size === 2) {
        const [a, b] = [...pts.values()];
        pinch = Math.hypot(a.x - b.x, a.y - b.y);
      }
    });
    c.addEventListener('pointermove', (e) => {
      const p = pts.get(e.pointerId);
      if (!p) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y;
      p.x = e.clientX;
      p.y = e.clientY;
      if (pts.size === 1) {
        moved += Math.abs(dx) + Math.abs(dy);
        this.view.cx -= (dx * this.dpr) / this.view.scale;
        this.view.cz -= (dy * this.dpr) / this.view.scale;
      } else if (pts.size === 2) {
        const [a, b] = [...pts.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        this._zoom(d / (pinch || d));
        pinch = d;
        moved = 99;
      }
      this.draw();
    });
    const up = (e) => {
      const p = pts.get(e.pointerId);
      pts.delete(e.pointerId);
      if (!p || moved > 8) return;
      const r = c.getBoundingClientRect();
      const sx = (e.clientX - r.left) * this.dpr, sy = (e.clientY - r.top) * this.dpr;
      const hit = this._hit(sx, sy);
      const lang = getLanguage();
      if (!hit) {
        if (this.peek) { this._peek(null); this.draw(); return; } // a tap beside the picked place closes its card
        // In taxi mode any spot on the map is a destination.
        if (this.taxi) {
          const [x, z] = this.toWorld(sx, sy);
          this.onTaxi({ x, z, label: t('taxi.here'), guide: null });
          this.hide();
        }
        return;
      }
      if (hit.kind === 'district') { this.goTo(hit.item.x, hit.item.z); return; }
      if (hit.kind === 'cluster') { // a bubble of shops: zoom in on it
        const [x, z] = this.toWorld(hit.item.sx, hit.item.sy);
        this._zoom(2.5);
        this.goTo(x, z);
        return;
      }
      if (hit.kind === 'gu') { // an open gu: zoom in on its district; the rest are coming soon
        const d = this.districts.find((q) => q.id === hit.item.district);
        if (d) this._goDistrict(d); else if (hit.item.open) { [this.view.cx, this.view.cz] = hit.item.label || this.toWorld(this.canvas.width / 2, this.canvas.height / 2); this.view.scale = this._homeScale(); this.draw(); } else this._soon(hit.item, lang);
        return;
      }
      if (hit.kind === 'station') { // an exit (or a station's exits drawn as one sign)
        const first = hit.item[0], { me } = this.getPlayers();
        const ex = hit.item.length > 1 ? nearestExit(hit.item.filter((m) => m.station === first.station), me.x, me.z) : first;
        this._pickStation(ex, hit.item.length > 1 ? ex.group?.() : ex.label?.());
      } else if (hit.kind === 'pier') { // ⛴️ to the pier's gangway
        const l = hit.item;
        this._pick({ kind: 'landmark', id: l.key, x: l.x, z: l.z, label: placeName(l, lang) });
      } else if (hit.kind === 'fav') {
        const { f, p } = hit.item;
        this._pick({ kind: f.kind, id: f.id, x: p.x, z: p.z, label: p.label });
      } else if (hit.kind === 'store') {
        const s = hit.item;
        this._pick({ kind: 'store', id: s.store.id, x: (s.go || s.door).x, z: (s.go || s.door).z, label: localName(s.store.name, lang) }); // (go: a temple's gate, not its hall)
      } else {
        const z = hit.item;
        this._pick({ kind: 'zone', id: z.zone.id, x: z.x, z: z.z, label: `${z.zone.id} · ${localName(z.zone.name, lang)}` });
      }
    };
    c.addEventListener('pointerup', up);
    c.addEventListener('pointercancel', (e) => pts.delete(e.pointerId));
    c.addEventListener('wheel', (e) => {
      e.preventDefault();
      this._zoom(e.deltaY < 0 ? 1.15 : 1 / 1.15);
      this.draw();
    }, { passive: false });
    this.root.querySelector('.map-zoom-in').onclick = () => { this._zoom(1.3); this.draw(); };
    this.root.querySelector('.map-zoom-out').onclick = () => { this._zoom(1 / 1.3); this.draw(); };
    // Seoul overview: zoom right out (or back in to where you are).
    const seoulBtn = this.root.querySelector('.map-seoul');
    if (seoulBtn) {
      seoulBtn.hidden = !this.seoul;
      if (!QUARTER) seoulBtn.querySelector('kbd')?.remove(); // (M goes out to all of Seoul with the size switch only)
      seoulBtn.onclick = () => this.toggleSeoul();
    }
    addEventListener('resize', () => { if (this.open) { this._resize(); this.draw(); } });
  }

  _zoom(f) {
    const min = (this.seoul ? 0.035 : 0.25) * this.dpr;
    this.view.scale = Math.max(min, Math.min(6 * this.dpr, this.view.scale * f));
  }

  // A closed gu was tapped: say so for a moment.
  _soon(d, lang) {
    this._say(`🚧 ${localName(d.name, lang)} · ${t('map.soon')}`);
  }

  // A short note over the map for a moment.
  _say(text) {
    const el = this.root.querySelector('.map-soon');
    if (!el) return;
    el.textContent = text;
    el.hidden = false;
    clearTimeout(this._soonT);
    this._soonT = setTimeout(() => { el.hidden = true; }, 1800);
  }
}
