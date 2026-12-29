// Dalgona ppopgi (달고나 뽑기) in 3D: a real little candy on a steel tray.
// The syrup is poured, pressed flat and stamped in front of you; then you
// scratch along the line with a needle. The rim comes away piece by piece as
// the line goes through, and cracks run across the candy when you hurry or
// slip (the rules: core/dalgona.js). On a touch screen the needle sits above
// the finger, so the finger never hides the line.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { Dalgona, RULE, PRICE, ROUNDS, rimPieces, snap } from '../core/dalgona.js';
import { SHAPES, SHAPE_IDS } from '../core/dalgona-shapes.js';
import { DALGONA_TEXT } from './dalgona-text.js';
import { dalgonaSound } from './dalgona-sound.js';
import { buzz as vibrate } from '../core/haptics.js';
import { getLanguage, localName } from '../core/i18n.js';
import './dalgona.css';

const tt = (k, v = {}) => Object.entries(v).reduce((s, [a, b]) => s.replace(`{${a}}`, b), localName(DALGONA_TEXT[k], getLanguage()));
const won = (n) => n.toLocaleString('en-US');
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const icon = (id) => {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  s.setAttribute('viewBox', '-88 -88 176 176'); s.setAttribute('aria-hidden', 'true');
  p.setAttribute('d', 'M' + SHAPES[id]().map((q) => q.map((n) => n.toFixed(1)).join(' ')).join('L') + 'Z');
  s.append(p);
  return s;
};

const H = 0.085; // how thick the candy is (its radius is 1)
const TRAY = 1.13; // (a loose rim piece still lies on it)
const FINGER = 44; // px: the needle sits this far above a finger
const SPAN = 210; // the candy's picture covers this many of its units
const BITS = 200; // crumbs and dust lying about at once
const MAKE = { pour: 1.0, press: 1.75, lift: 2.15, stamp: 2.65, end: 3.1 }; // seconds into the making
const WHY = { fast: 'whyFast', off: 'whyOff', press: 'whyPress' };
// (A new buzz cuts off the one before: a tick under the needle waits for a crack to finish.)
let busy = 0;
const buzz = (p) => {
  const now = performance.now();
  if (now < busy && !Array.isArray(p)) return;
  if (Array.isArray(p)) busy = now + p.reduce((a, b) => a + b, 0);
  vibrate(p);
};
const clamp = (x) => Math.max(0, Math.min(1, x));
const ease = (x) => { const u = clamp(x); return u * u * (3 - 2 * u); };

export class DalgonaUI {
  // tab: what is kept (core/dalgona.js createTab). pay(won): true if paid.
  // onWin(shape): one came out whole; true if it also earned the hairpin.
  // onTake(shape): carry it away. onWear(): put the hairpin on.
  constructor({ root, tab, pay = () => true, onWin, onTake, onWear, onClose, sfx, lowSpec = false }) {
    Object.assign(this, { root, tab, pay, onWin, onTake, onWear, onClose, lowSpec });
    this.sound = dalgonaSound(sfx);
    this.calm = !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  }
  get open() { return !!this.gl; }

  show() {
    if (this.gl) return;
    this._page();
    const gl = this.gl = new THREE.WebGLRenderer({ canvas: this.cv, antialias: true });
    gl.setPixelRatio(Math.min(this.lowSpec ? 1.25 : 2, window.devicePixelRatio || 1));
    gl.toneMapping = THREE.NeutralToneMapping;
    gl.shadowMap.enabled = !this.lowSpec;
    this.cam = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
    this.ray = new THREE.Raycaster();
    this.plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -H);
    this._table();
    this.hand = { x: 60, y: -60, down: false, on: false };
    this.shape = SHAPE_IDS.find((id) => !this.tab.has(id)) || 'heart';
    this._pick();
    addEventListener('keydown', this._key, true);
    this.last = performance.now();
    const loop = (now) => { this.raf = requestAnimationFrame(loop); this.frame(now); };
    this.raf = requestAnimationFrame(loop);
  }
  close() {
    if (!this.gl) return;
    cancelAnimationFrame(this.raf);
    removeEventListener('keydown', this._key, true);
    this.sound.stop();
    this.scene.traverse((o) => { if (!o.isMesh) return; o.geometry.dispose(); for (const m of [o.material].flat()) m.dispose(); });
    this.sun.shadow.map?.dispose(); this.env.dispose(); this.map?.dispose(); this.bump?.dispose();
    this.gl.dispose(); this.gl.forceContextLoss(); // (a browser keeps only so many 3D pictures alive)
    this.gl = null; this.candy = null; this.armed = false; this.map = this.bump = null;
    this.root.replaceChildren(); this.root.hidden = true;
    this.onClose?.();
  }

  // ---- the page over the picture ----
  _page() {
    const r = this.root;
    r.hidden = false; r.classList.add('dg');
    this.cv = el('canvas', 'dg-view');
    this.count = el('b', 'dg-left');
    const x = el('button', 'dg-x', '✕'); x.setAttribute('aria-label', tt('close')); x.onclick = () => this.close();
    this.top = el('div', 'dg-top'); this.top.append(el('span', 'dg-name', tt('title')), this.count, x);
    this.panel = el('div', 'dg-panel');
    r.replaceChildren(this.cv, this.top, this.panel);
    const at = (e) => { this.hand.cx = e.clientX; this.hand.cy = e.clientY - (e.pointerType === 'touch' ? FINGER : 0); this.hand.on = true; };
    this.cv.onpointerdown = (e) => {
      e.preventDefault(); at(e);
      if (this.mode === 'make') { this.t = MAKE.end; return; } // (seen it: skip)
      this.cv.setPointerCapture(e.pointerId); this.hand.down = true;
    };
    this.cv.onpointermove = at;
    this.cv.onpointerup = this.cv.onpointercancel = () => { this.hand.down = false; };
    this.cv.onpointerleave = () => { if (!this.hand.down) this.hand.on = false; };
  }
  // (caught before the game's own keys: your character stays where it is)
  _key = (e) => {
    if (e.target instanceof HTMLButtonElement && !this.root.contains(e.target)) return; // (the "spend it?" window's buttons)
    if (e.code === 'Tab' || ((e.code === 'Space' || e.code === 'Enter') && e.target instanceof HTMLButtonElement)) { e.stopImmediatePropagation(); return; }
    e.stopImmediatePropagation();
    if (e.code === 'Escape' && !e.repeat) this.close();
  };
  _left() { this.count.textContent = tt('left', { n: this.tab.left }); this.count.hidden = !this.tab.left; }
  tell(text, warn = false) { if (!this.say || (this.say.textContent === text && this.say.classList.contains('warn') === warn)) return; this.say.textContent = text; this.say.classList.toggle('warn', warn); }

  _pick() {
    this.mode = 'pick';
    this._left();
    const row = el('div', 'dg-shapes');
    row.setAttribute('role', 'group'); row.setAttribute('aria-label', tt('pick'));
    for (const id of SHAPE_IDS) {
      const b = el('button'); b.append(icon(id), el('span', null, tt(id)));
      if (this.tab.has(id)) b.classList.add('done');
      b.onclick = () => { this.shape = id; mark(); this._candy(); };
      b.dataset.shape = id;
      row.append(b);
    }
    const mark = () => { for (const b of row.children) b.setAttribute('aria-pressed', String(b.dataset.shape === this.shape)); };
    mark();
    const go = el('button', 'dg-go');
    const label = () => { go.textContent = this.tab.left ? tt('start') : tt('buy', { r: ROUNDS, n: won(PRICE) }); this._left(); };
    // (click, not the press: the game asks "spend it?" and plays that click again)
    go.onclick = () => { if (this.tab.left) this._make(); else if (this.pay(PRICE)) { label(); this._make(); } };
    label();
    this.say = el('p', 'dg-say', tt(this.tab.all ? 'pick' : 'goal'));
    this.panel.replaceChildren(row, this.say, go);
    this._candy();
  }
  _make() {
    this.mode = 'make'; this.t = 0; this.did = {};
    this.say = el('p', 'dg-say', tt('making'));
    const meter = (k, cls) => {
      const bar = el('i'), fill = el('u'), m = el('div', 'dg-meter ' + cls);
      bar.append(fill); m.append(el('span', null, tt(k)), bar);
      return [m, fill];
    };
    const [a, dug] = meter('dug', 'dug'), [b, strain] = meter('strain', 'strain');
    for (const k of [1, 2]) { const n = el('em'); n.style.insetInlineStart = `${k * 100 / 3}%`; strain.after(n); }
    this.bars = { dug, strain };
    this.wetBtn = el('button', 'dg-wet', '💧 ' + tt('wet')); this.wetBtn.disabled = true;
    this.wetBtn.onclick = () => { if (!this.game.wet()) return; this.wetBtn.disabled = true; this.sound.dip(); this.tell(tt('wetOn', { n: RULE.wet })); this.hush = 1.6; };
    const m = el('div', 'dg-meters'); m.append(a, b);
    this.panel.replaceChildren(this.say, m, this.wetBtn);
    this._candy();
  }
  _play() {
    this.mode = 'play'; this.hush = 0; this.calmFor = 0; this.used = false;
    this.feel = { from: null, vx: 0, vy: 0, next: 0, dust: 0, creak: 0, off: 0 };
    this.wetBtn.disabled = false;
    this._pose();
    this.tell(tt('go'));
  }
  _over() {
    const g = this.game, won1 = g.over === 'won';
    this.mode = 'over'; this.t = won1 ? 0 : -0.07; // (it holds its breath, then flies apart)
    this.wetBtn.disabled = true;
    this.sound.stop();
    let pin = false;
    if (won1) { this.tab.win(g.id); pin = !!this.onWin?.(g.id); this.sound.win(); buzz([25, 50, 20, 60, 50]); } else { this.sound.snap(); buzz([80, 30, 45, 30, 25]); }
    this._left();
    if (won1) for (const p of this.rim) p.gone ??= 0; else this._shatter();
    clearTimeout(this.later);
    this.later = setTimeout(() => {
      if (this.mode !== 'over' || !this.gl) return;
      const again = el('button', 'dg-go', tt('again')); again.onclick = () => this._pick();
      const list = [el('b', 'dg-big', tt(won1 ? 'won' : 'broke')), el('p', 'dg-say', won1 ? tt(pin ? 'pin' : 'bonus') : tt(WHY[g.why] || 'whyFast'))];
      const row = el('div', 'dg-row');
      if (pin) { const w = el('button', 'dg-alt', tt('wear')); w.onclick = () => { this.onWear?.(); w.disabled = true; }; row.append(w); }
      if (won1) { const k = el('button', 'dg-alt', tt('take')); k.onclick = () => { if (this.onTake?.(g.id) !== false) this.close(); }; row.append(k); }
      row.append(again);
      this.panel.replaceChildren(...list, row);
      this.say = null;
    }, won1 ? 900 : 800);
  }

  // ---- the table ----
  _table() {
    const s = this.scene = new THREE.Scene(), soft = !this.lowSpec;
    s.background = new THREE.Color('#00604f');
    const pm = new THREE.PMREMGenerator(this.gl), room = new RoomEnvironment();
    s.environment = this.env = pm.fromScene(room, 0.03).texture;
    s.environmentIntensity = 0.34;
    room.dispose(); pm.dispose();
    const sun = this.sun = new THREE.DirectionalLight('#fff1d6', 2.5);
    sun.position.set(-2.6, 5, -2.2);
    sun.castShadow = soft; sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 4; sun.shadow.bias = -0.002; sun.shadow.normalBias = 0.02;
    Object.assign(sun.shadow.camera, { left: -2.6, right: 2.6, top: 2.6, bottom: -2.6, near: 1, far: 12 });
    s.add(sun);
    const lamp = new THREE.PointLight('#ffffff', 5, 0, 2); // the bulb over the cart: the shine on the sugar
    lamp.position.set(-1.1, 2.1, -1.5); s.add(lamp);
    const std = (color, roughness = 0.5, metalness = 0, more = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...more });
    const add = (geo, m, x = 0, y = 0, z = 0, to = s) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = soft; to.add(o); return o; };
    const steel = std('#d5dee2', 0.28, 0.9), red = std('#ff2d1f', 0.35), wood = std('#c96a1a', 0.6), gold = std('#ffb000', 0.25, 0, { emissive: '#5a2a00' });
    // the board the tray stands on, in planks
    const plank = [std('#007a5c', 0.8), std('#006a50', 0.8)];
    for (let i = -7; i <= 7; i++) add(new THREE.BoxGeometry(16, 0.12, 0.98), plank[Math.abs(i) % 2], 0, -0.17, i);
    // the tray: a steel dish with a turned-up edge
    const rim = [[0, 0], [TRAY, 0], [TRAY + 0.06, 0.07], [TRAY + 0.1, 0.075], [TRAY + 0.1, 0.05], [TRAY + 0.02, -0.06], [0, -0.06]].map((p) => new THREE.Vector2(...p));
    add(new THREE.LatheGeometry(rim, 72), std('#c9d5da', 0.3, 0.85), 0, -0.05 + 0.049, 0);
    // round it: the little stove with its glowing briquette and the ladle of
    // syrup, a bowl of sugar, a tin of needles, the press, the cutters
    const stove = new THREE.Group(); stove.position.set(-1.75, -0.1, -1.75); s.add(stove);
    add(new THREE.CylinderGeometry(0.5, 0.42, 0.55, 28), std('#e23b1d', 0.6), 0, 0.27, 0, stove);
    add(new THREE.TorusGeometry(0.47, 0.05, 10, 32).rotateX(Math.PI / 2), steel, 0, 0.55, 0, stove);
    add(new THREE.CylinderGeometry(0.4, 0.4, 0.05, 24), std('#2a1512', 0.9), 0, 0.53, 0, stove);
    const hot = new THREE.MeshBasicMaterial({ color: '#ff5a10' });
    const holes = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.045, 0.045, 0.02, 10), hot, 19), M = new THREE.Matrix4();
    let n = 0;
    for (let q = -2; q <= 2; q++) for (let r = Math.max(-2, -q - 2); r <= Math.min(2, -q + 2); r++) holes.setMatrixAt(n++, M.makeTranslation((q + r / 2) * 0.155, 0.562, r * 0.134));
    stove.add(holes); this.hot = hot;
    const bowl = add(new THREE.SphereGeometry(0.42, 28, 14, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.42), std('#0a5cff', 0.3, 0, { side: THREE.DoubleSide }), 1.8, 0.3, -1.7);
    bowl.scale.y = 0.95;
    const sugar = add(new THREE.SphereGeometry(0.39, 24, 8, 0, Math.PI * 2, 0, Math.PI / 2), std('#ffffff', 0.95), 1.8, 0.26, -1.7); sugar.scale.y = 0.45;
    const tin = new THREE.Group(); tin.position.set(1.95, -0.1, 1.45); s.add(tin);
    add(new THREE.CylinderGeometry(0.24, 0.24, 0.5, 24, 1, true), std('#ffc400', 0.35, 0.3, { side: THREE.DoubleSide }), 0, 0.25, 0, tin);
    [['#ff2d1f', 0.3, 0.1], ['#0a5cff', -0.25, 0.2], ['#00c46a', 0.05, -0.3]].forEach(([c, a, b]) => { const p = add(new THREE.CapsuleGeometry(0.045, 0.5, 4, 10), std(c, 0.35), a * 0.4, 0.55, b * 0.4, tin); p.rotation.set(b, 0, -a); });
    // the shapes' cutters lying about, and two ready candies
    ['star', 'heart'].forEach((id, i) => { const c = this._cutter(id, steel); c.scale.setScalar(0.42); c.position.set([-1.95, -1.55][i], -0.06, [1.05, 1.85][i]); c.rotation.y = 0.4 + i; s.add(c); });
    // the ladle, the press and the cutter in use
    const ladle = this.ladle = new THREE.Group(); s.add(ladle);
    add(new THREE.SphereGeometry(0.34, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), std('#cfd8dc', 0.3, 0.9, { side: THREE.DoubleSide }), 0, 0, 0, ladle).scale.y = 0.75;
    this.syrup = add(new THREE.CylinderGeometry(0.31, 0.27, 0.06, 24), gold, 0, -0.05, 0, ladle);
    const h = add(new THREE.CylinderGeometry(0.035, 0.035, 1.3, 10).rotateZ(Math.PI / 2), wood, -0.92, 0.12, 0, ladle); h.rotation.z = -0.15;
    const press = this.press = new THREE.Group(); s.add(press);
    add(new THREE.CylinderGeometry(1.03, 1.03, 0.07, 48), steel, 0, 0.035, 0, press);
    add(new THREE.CylinderGeometry(0.06, 0.06, 0.3, 12), steel, 0, 0.2, 0, press);
    add(new THREE.SphereGeometry(0.16, 18, 12), red, 0, 0.42, 0, press);
    this.steel = steel;
    // the poured blob, before it is pressed
    this.blob = add(new THREE.SphereGeometry(1, 36, 16, 0, Math.PI * 2, 0, Math.PI / 2), gold, 0, 0, 0);
    this.stream = add(new THREE.CylinderGeometry(0.035, 0.05, 1, 10).translate(0, 0.5, 0), gold);
    // the needle, its point at 0
    const needle = this.needle = new THREE.Group(), pin = new THREE.Group(); needle.add(pin); s.add(needle);
    add(new THREE.ConeGeometry(0.022, 0.62, 14).rotateX(Math.PI).translate(0, 0.31, 0), std('#eef4f6', 0.16, 1), 0, 0, 0, pin);
    add(new THREE.CapsuleGeometry(0.066, 0.62, 6, 16).translate(0, 0.95, 0), red, 0, 0, 0, pin);
    add(new THREE.CylinderGeometry(0.05, 0.03, 0.08, 14).translate(0, 0.6, 0), std('#ffc400', 0.3, 0.6), 0, 0, 0, pin);
    this.drop = add(new THREE.SphereGeometry(0.04, 12, 10), std('#35c8ff', 0.1), 0, 0.03, 0, pin);
    this.pin = pin; pin.rotation.set(0.5, 0, -0.72);
    // crumbs (and, when one comes out whole, confetti)
    this.bits = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.5, 0.8), std('#ffffff', 0.5), BITS);
    this.bits.frustumCulled = false; this.bits.castShadow = soft; s.add(this.bits);
    this.crumbs = Array.from({ length: BITS }, () => ({ s: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), r: 0 }));
    const c = new THREE.Color('#ffb52e');
    for (let i = 0; i < BITS; i++) this.bits.setColorAt(i, c);
    this.nextBit = 0; this.dustCol = new THREE.Color();
  }
  // A cookie cutter: the shape's outline as a standing strip of steel.
  _cutter(id, m) {
    const g = new THREE.Group(), pts = SHAPES[id]().slice(0, -1).map(([x, y]) => new THREE.Vector2(x / 100, -y / 100));
    const pos = [], idx = [];
    pts.forEach((p, i) => { pos.push(p.x, 0, -p.y, p.x, 0.26, -p.y); const a = i * 2, b = ((i + 1) % pts.length) * 2; idx.push(a, b, a + 1, a + 1, b, b + 1); });
    const geo = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx); geo.computeVertexNormals();
    m = this.cutMat ||= Object.assign(m.clone(), { side: THREE.DoubleSide });
    const o = new THREE.Mesh(geo, m); o.castShadow = !this.lowSpec; g.add(o);
    return g;
  }

  // ---- the candy ----
  // Its picture (colour, and how deep: for the light to catch), and the
  // pieces it is made of: the shape and what is round it.
  _candy() {
    const s = this.scene;
    if (this.candy) { s.remove(this.candy); this.candy.traverse((o) => o.geometry?.dispose()); }
    if (this.cut) { s.remove(this.cut); this.cut.traverse((o) => o.geometry?.dispose()); }
    const g = this.game = new Dalgona(this.shape);
    this.cut = this._cutter(this.shape, this.steel); s.add(this.cut);
    this._bake();
    const m = this.sugarMat ||= this.lowSpec
      ? new THREE.MeshStandardMaterial({ roughness: 0.32, bumpScale: 3 })
      : new THREE.MeshPhysicalMaterial({ roughness: 0.34, clearcoat: 0.8, clearcoatRoughness: 0.2, bumpScale: 4 });
    m.map = this.map; m.bumpMap = this.bump;
    this.candy = new THREE.Group(); s.add(this.candy);
    const piece = (poly, at) => { const o = this._slab(poly, m); this.candy.add(o); return { o, poly, ...at }; };
    this.rim = rimPieces(g.pts).map((p) => piece(p.poly, { from: p.from, to: p.to, mid: p.mid }));
    this.core = piece(g.pts.map((p) => [p.x, p.y]), {});
    this.parts = null; this.cracks = []; this.tremble = 0;
    this._pose();
  }
  _slab(poly, m) {
    const geo = new THREE.ExtrudeGeometry(new THREE.Shape(poly.map(([x, y]) => new THREE.Vector2(x / 100, -y / 100))), { depth: H, bevelEnabled: false });
    const p = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) * 100 / SPAN + 0.5, p.getY(i) * 100 / SPAN + 0.5);
    geo.rotateX(-Math.PI / 2);
    // turned and tipped about its own middle
    geo.computeBoundingBox();
    const c = geo.boundingBox.getCenter(new THREE.Vector3()); c.y = 0;
    geo.translate(-c.x, 0, -c.z);
    const o = new THREE.Mesh(geo, m);
    o.position.copy(c); o.userData.at = c;
    o.castShadow = o.receiveShadow = !this.lowSpec;
    return o;
  }
  _bake() {
    const N = this.lowSpec ? 640 : 1024, K = N / SPAN;
    if (!this.map) {
      this.ink = [0, 1].map(() => { const c = document.createElement('canvas'); c.width = c.height = N; return c.getContext('2d'); });
      this.map = new THREE.CanvasTexture(this.ink[0].canvas); this.map.colorSpace = THREE.SRGBColorSpace; this.map.anisotropy = 4;
      this.bump = new THREE.CanvasTexture(this.ink[1].canvas);
    }
    this.K = K;
    let seed = 77;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const [c, b] = this.ink, m = N / 2, R = 100 * K;
    const gr = c.createRadialGradient(m, m, R * 0.05, m, m, R * 1.03);
    gr.addColorStop(0, '#ffb800'); gr.addColorStop(0.5, '#f89600'); gr.addColorStop(0.86, '#d86e00'); gr.addColorStop(1, '#8f3a00');
    c.fillStyle = gr; c.fillRect(0, 0, N, N);
    b.fillStyle = '#b4b4b4'; b.fillRect(0, 0, N, N);
    // the soda's bubbles
    for (let i = 0; i < 900; i++) {
      const a = rnd() * 6.283, r = Math.sqrt(rnd()) * R, s = (0.35 + rnd() ** 3 * 2.6) * K, x = m + r * Math.cos(a), y = m + r * Math.sin(a);
      c.fillStyle = i % 3 ? 'rgba(150,62,0,.32)' : 'rgba(255,226,140,.5)'; c.beginPath(); c.arc(x, y, s, 0, 6.283); c.fill();
      b.fillStyle = i % 3 ? 'rgba(80,80,80,.35)' : 'rgba(225,225,225,.35)'; b.beginPath(); b.arc(x, y, s, 0, 6.283); b.fill();
    }
    // the ring the press left
    c.strokeStyle = 'rgba(140,54,0,.4)'; c.lineWidth = 2 * K; c.beginPath(); c.arc(m, m, R * 0.93, 0, 6.283); c.stroke();
    b.strokeStyle = '#8a8a8a'; b.lineWidth = 2.4 * K; b.beginPath(); b.arc(m, m, R * 0.93, 0, 6.283); b.stroke();
    // the shine of set sugar, slanting across it
    const sh = c.createLinearGradient(m - R, m - R, m + R * 0.55, m + R * 0.7);
    [[0, 0.75], [0.22, 0.3], [0.235, 0.62], [0.36, 0.5], [0.375, 0.08], [0.55, 0]].forEach(([k, a]) => sh.addColorStop(k, `rgba(255,255,235,${a})`));
    c.globalCompositeOperation = 'soft-light'; c.fillStyle = sh; c.fillRect(0, 0, N, N); c.globalCompositeOperation = 'source-over';
    if (this.mode !== 'make') this._line();
    this.map.needsUpdate = this.bump.needsUpdate = true;
  }
  _line() { // the stamped line
    const trace = (c, w, col) => { c.lineJoin = c.lineCap = 'round'; c.lineWidth = w * this.K; c.strokeStyle = col; c.beginPath(); this.game.pts.forEach((p, i) => c[i ? 'lineTo' : 'moveTo']((p.x + SPAN / 2) * this.K, (p.y + SPAN / 2) * this.K)); c.closePath(); c.stroke(); };
    trace(this.ink[0], 4.4, '#a34a00'); trace(this.ink[0], 2, '#ffd873');
    trace(this.ink[1], 5, '#8c8c8c'); trace(this.ink[1], 2.4, '#5a5a5a');
    this.map.needsUpdate = this.bump.needsUpdate = true;
  }
  _dig() { // the line as deep as the needle has worn it, where that changed
    const { pts } = this.game, n = pts.length, K = this.K, q = SPAN / 2;
    let any = false;
    for (let i = 0; i < n; i++) {
      const p = pts[i], lv = p.d >= 1 ? 5 : Math.floor(p.d * 5);
      if (lv <= (p.seen || 0)) continue;
      p.seen = lv; any = true;
      const o = pts[(i + 1) % n];
      this.ink.forEach((c, k) => {
        c.lineCap = 'round'; c.lineWidth = (lv === 5 ? 5 : 2 + lv * 0.45) * K;
        c.strokeStyle = k ? `rgb(${[70 - lv * 14, 70 - lv * 14, 70 - lv * 14]})` : ['', '#c46a10', '#a85008', '#8a3c04', '#6a2a00', '#2a0e00'][lv];
        c.beginPath(); c.moveTo((p.x + q) * K, (p.y + q) * K); c.lineTo((o.x + q) * K, (o.y + q) * K); c.stroke();
      });
    }
    this.stale ||= any;
  }
  _crack(x, y) {
    const g = this.game;
    for (let k = 0; k < 2 + g.scar; k++) {
      let a = Math.random() * 6.283, px = x, py = y;
      const line = [[x, y]];
      for (let i = 0; i < 5 + g.scar * 4; i++) { a += (Math.random() - 0.5) * 1.1; px += Math.cos(a) * 6; py += Math.sin(a) * 6; if (Math.hypot(px, py) > 99) break; line.push([px, py]); }
      this.cracks.push({ line, at: 0 });
    }
  }
  // The cracks run out from the needle, a stretch each frame.
  _run(dt) {
    const K = this.K, q = SPAN / 2;
    for (const r of this.cracks) {
      const from = Math.floor(r.at), to = Math.min(r.line.length - 1, Math.floor(r.at += dt * 75));
      if (to <= from) continue;
      for (const [c, w, col, o] of [[this.ink[0], 1.7, '#3a1400', 0], [this.ink[0], 0.7, '#ffe9b0', 1.1], [this.ink[1], 2.2, '#000', 0]]) {
        c.lineJoin = c.lineCap = 'round'; c.lineWidth = w * K; c.strokeStyle = col; c.beginPath();
        for (let i = from; i <= to; i++) c[i > from ? 'lineTo' : 'moveTo']((r.line[i][0] + q + o) * K, (r.line[i][1] + q + o) * K);
        c.stroke();
      }
      this.stale = true;
    }
    this.cracks = this.cracks.filter((r) => r.at < r.line.length - 1);
  }
  // What the hand feels of this step: the needle doesn't glide, it catches and
  // lets go every couple of units (a tick you hear and, on a phone that can,
  // feel), throws dust behind it, and leaves a scuff where it was off the line.
  // Nothing here touches the rules.
  _touch(dt, e, down) {
    const f = this.feel, h = this.hand, g = this.game, p = f.from;
    f.from = down ? [h.x, h.y] : null;
    const dx = down && p ? h.x - p[0] : 0, dy = down && p ? h.y - p[1] : 0, d = Math.hypot(dx, dy), k = Math.min(1, dt * 14);
    f.vx += (dx / dt - f.vx) * k; f.vy += (dy / dt - f.vy) * k;
    f.deep = down && e.near < RULE.tol ? e.deep : 0;
    const on = Math.hypot(h.x, h.y) < 98, online = e.near < RULE.dig * 1.3;
    if (d && on) {
      if ((f.next -= d) <= 0) {
        f.next = 1.6 + Math.random() * 2.6;
        if (online) { this.sound.catch(e.deep, Math.min(1, g.speed / 60)); buzz(e.deep > 0.6 ? 12 : 8); } else { this.sound.slip(); buzz(5); }
      }
      if ((f.dust -= d) <= 0) { f.dust = online ? 1.3 : 3; this._dust(h.x / 100, h.y / 100, -dx / d, -dy / d); }
      if (!online) {
        const c = this.ink[0], K = this.K, q = SPAN / 2;
        c.lineCap = 'round'; c.lineWidth = 0.8 * K; c.strokeStyle = 'rgba(255,232,170,.5)';
        c.beginPath(); c.moveTo((p[0] + q) * K, (p[1] + q) * K); c.lineTo((h.x + q) * K, (h.y + q) * K); c.stroke();
        this.stale = true;
      }
    }
    // close to the next crack, and still straining: it creaks and trembles
    const tight = e.max > 0 && !g.over ? clamp((g.strain % (100 / 3)) / (100 / 3) * 2 - 1) : 0;
    this.tremble = this.calm ? 0 : tight;
    if (tight && (f.creak -= dt) <= 0) { f.creak = 0.2 - 0.12 * tight; this.sound.creak(tight); buzz(6 + 8 * tight); }
  }
  _dust(x, z, dx, dz) {
    const k = this.nextBit++ % BITS, b = this.crumbs[k], s = 0.25 + Math.random() * 0.4, side = (Math.random() - 0.5) * 0.7;
    b.p.set(x, H + 0.012, z); b.v.set(dx * s - dz * side * 0.6, 0.3 + Math.random() * 0.35, dz * s + dx * side * 0.6);
    b.s = 0.007 + Math.random() * 0.011; b.r = Math.random() * 6;
    this.bits.setColorAt(k, this.dustCol.set(['#ffe7b0', '#ffd27a', '#fff3d6'][k % 3]));
    this.bits.instanceColor.needsUpdate = true;
  }
  // It gives way at the needle: the shape snaps across there, and all of it jumps apart.
  _shatter() {
    const { x, y } = this.hand, m = this.sugarMat, g = this.game;
    const p = g.pts.reduce((a, b) => (Math.hypot(b.x - x, b.y - y) < Math.hypot(a.x - x, a.y - y) ? b : a));
    const i = g.pts.indexOf(p), n = g.pts.length, u = g.pts[(i + n - 4) % n], v = g.pts[(i + 4) % n];
    const l = Math.hypot(v.x - u.x, v.y - u.y) || 1, nx = -(v.y - u.y) / l, ny = (v.x - u.x) / l;
    let parts = snap(this.core.poly, p.x, p.y, nx + 0.15, ny + 0.1);
    if (parts.length < 2) parts = snap(this.core.poly, 0, 0, 0.6, 1);
    this.candy.remove(this.core.o); this.core.o.geometry.dispose();
    this.parts = parts.map((poly) => { const o = this._slab(poly, m); this.candy.add(o); return { o, poly }; });
    for (const q of [...this.parts, ...this.rim]) { q.spin = (Math.random() - 0.5) * 0.7; q.leap = 0.6 + Math.random() * 0.9; q.tip = (Math.random() - 0.5) * 1.6; }
    this._scatter(p.x / 100, p.y / 100, 60, 2);
    if (!this.calm) this.shake = 1.6;
  }
  _scatter(x, z, n, v, party = false) {
    const c = new THREE.Color(), cols = party ? ['#ff2d1f', '#ffc400', '#0a5cff', '#00d873', '#ffffff'] : ['#ffb52e', '#e07a08', '#ffd77a'];
    for (let i = 0; i < n; i++) {
      const k = this.nextBit++ % BITS, b = this.crumbs[k], a = Math.random() * 6.283, s = v * (0.3 + Math.random() * 0.7);
      b.p.set(x, H + 0.02, z); b.v.set(Math.cos(a) * s * 0.6, s * (party ? 1.9 : 1.1), Math.sin(a) * s * 0.6);
      b.s = party ? 0.045 : 0.012 + Math.random() * 0.02; b.r = Math.random() * 6;
      this.bits.setColorAt(k, c.set(cols[k % cols.length]));
    }
    this.bits.instanceColor.needsUpdate = true;
  }

  // ---- each frame ----
  frame(now) {
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    this._fit();
    this.t += dt;
    this.hot.color.setHSL(0.045 + 0.015 * Math.sin(now / 420), 1, 0.52);
    if (this.mode === 'make') this._making(dt);
    if (this.mode === 'play') this._scratch(dt);
    if (this.cracks.length) this._run(dt);
    this._move(dt, now);
    if (this.stale && now - (this.inked || 0) > 60) { this.map.needsUpdate = this.bump.needsUpdate = true; this.stale = false; this.inked = now; }
    this.gl.render(this.scene, this.cam);
  }
  // The candy as large as the room between the bars allows, wherever they are.
  _fit() {
    const W = this.root.clientWidth, HH = this.root.clientHeight;
    if (!W || !HH) return;
    const pr = this.panel.getBoundingClientRect(), key = [W, HH, pr.left | 0, pr.top | 0, pr.width | 0].join();
    if (key === this.fitted) return;
    this.fitted = key;
    this.gl.setSize(W, HH, false);
    const top = this.top.getBoundingClientRect().bottom, side = pr.height > HH * 0.6 || (W > HH && pr.width < W * 0.45 && pr.left > W * 0.5);
    const box = side ? { x: 0, y: top * 0.4, w: pr.left, h: HH - top * 0.4 } : { x: 0, y: top, w: W, h: pr.top - top };
    const cam = this.cam, tilt = 0.42, need = TRAY + 0.12; // (looking down, a little from the front)
    cam.aspect = W / HH;
    // (units of view that a unit of height on the screen covers at distance d: 2 d tan(fov/2) / HH)
    const px = Math.min(box.w / (2 * need), box.h / (2 * need * 0.97)), d = HH / (2 * Math.tan(cam.fov * Math.PI / 360) * Math.max(40, px));
    cam.position.set(0, Math.cos(tilt) * d, Math.sin(tilt) * d);
    cam.lookAt(0, 0, 0);
    cam.far = d + 20; cam.near = Math.max(0.1, d - 6);
    cam.setViewOffset(W, HH, W / 2 - (box.x + box.w / 2), HH / 2 - (box.y + box.h / 2), W, HH);
    cam.updateMatrixWorld();
  }
  _aim() {
    const h = this.hand;
    if (h.cx == null) return;
    const b = this.cv.getBoundingClientRect();
    this.ray.setFromCamera(new THREE.Vector2((h.cx - b.left) / b.width * 2 - 1, 1 - (h.cy - b.top) / b.height * 2), this.cam);
    const p = this.ray.ray.intersectPlane(this.plane, new THREE.Vector3());
    if (p) { h.x = p.x * 100; h.y = p.z * 100; }
  }
  // Which props are out, by what is going on.
  _pose() {
    const making = this.mode === 'make';
    this.blob.visible = this.stream.visible = this.press.visible = false;
    this.cut.visible = false;
    this.candy.visible = !making;
    this.ladle.position.set(-1.75, 0.72, -1.75); this.ladle.rotation.set(0, 0.5, 0); this.syrup.visible = true;
    this.press.visible = !making; this.press.position.set(2.75, -0.1, 0.1);
  }
  _making(dt) {
    const t = this.t, L = this.ladle, P = this.press, did = this.did, once = (k, at, f) => { if (t >= at && !did[k]) { did[k] = true; f(); } };
    // pour
    const go = ease(t / 0.3), back = ease((t - MAKE.pour) / 0.35), k = go * (1 - back);
    L.position.set(-1.75 + 1.35 * k, 0.72 + 0.45 * Math.sin(Math.PI * go) * (1 - go) + 0.25 * k, -1.75 + 1.65 * k);
    L.rotation.set(0, 0.5 * (1 - k), -1.15 * ease((t - 0.25) / 0.2) * (1 - back));
    const grow = clamp((t - 0.35) / (MAKE.pour - 0.35));
    this.stream.visible = t > 0.35 && t < MAKE.pour; this.stream.position.set(-0.05, 0.05, -0.08); this.stream.scale.y = 0.85;
    this.blob.visible = grow > 0 && t < MAKE.press - 0.02;
    const flat = clamp((t - (MAKE.press - 0.2)) / 0.18), r = 0.62 * Math.sqrt(grow) + 0.36 * flat;
    this.blob.scale.set(Math.max(0.01, r), 0.27 * Math.sqrt(grow) * (1 - flat) + H * flat, Math.max(0.01, r));
    this.sound.sizzle(this.stream.visible ? 0.09 : 0.02);
    // press
    P.visible = true;
    const down = t < MAKE.press ? 1.9 - 1.9 * ease((t - 1.15) / (MAKE.press - 1.15)) ** 2 : 1.9 * ease((t - MAKE.lift) / 0.3), over = ease((t - 1.0) / 0.35) * (1 - ease((t - MAKE.lift) / 0.4));
    P.position.set(2.75 * (1 - over), H + down * (over > 0.02 ? 1 : 0) - (H + 0.1) * (1 - over), 0.1 * (1 - over));
    once('press', MAKE.press, () => { this.candy.visible = true; this.sound.press(); this._scatter(0, 0, 10, 1.2); });
    // stamp
    const C = this.cut; C.visible = t > MAKE.lift && t < MAKE.end;
    C.position.y = H - 0.03 + (t < MAKE.stamp ? 1.8 * (1 - ease((t - MAKE.lift) / (MAKE.stamp - MAKE.lift))) : 1.8 * ease((t - MAKE.stamp - 0.1) / 0.35) ** 2);
    once('stamp', MAKE.stamp, () => { this._line(); this.sound.stamp(); });
    if (t >= MAKE.end) { this.sound.scrape(0); this._play(); }
  }
  _scratch(dt) {
    this._aim();
    const g = this.game, h = this.hand, n = g.pts.length;
    const down = h.down && h.on && (this.used || Math.hypot(h.x, h.y) < 100); // (a round starts on the candy, not beside it)
    if (down && !this.used) { this.used = true; this.tab.use(); this._left(); }
    const e = g.step(dt, h.x, h.y, down);
    if (e.near < 90 || e.cut) this._dig();
    this._touch(dt, e, down);
    if (e.cut) this._scatter(h.x / 100, h.y / 100, 1, 0.75);
    if (e.crack) { this._crack(h.x, h.y); this.sound.crack(); this._scatter(h.x / 100, h.y / 100, 14, 1.2); if (!this.calm) this.shake = 1; buzz([45, 25, 20, 20, 12]); }
    this.sound.scrape(down && e.near < 14 ? Math.min(0.08, g.speed / 700) : 0);
    for (const p of this.rim) {
      if (p.gone != null) continue;
      let through = true;
      for (let i = p.from; i < p.to && through; i++) through = g.pts[i % n].d >= 1;
      if (through) { p.gone = 0; this.sound.off(this.feel.off++); buzz(22); this._scatter(Math.cos(p.mid) * 0.8, Math.sin(p.mid) * 0.8, 5, 0.9); }
    }
    this.hush -= dt;
    if (e.why && e.max > 9) { this.tell(tt(e.why), true); this.hush = 1.1; } else if (down && this.hush < 0) this.tell(tt(g.t > RULE.cool * 0.7 ? 'cold' : 'good'));
    this.bars.dug.style.width = `${g.done * 100}%`;
    this.bars.strain.style.width = `${Math.min(100, g.strain)}%`;
    if (g.over) { if (!g.done) this._dig(); this._over(); }
  }
  _move(dt, now) {
    const g = this.game, h = this.hand, playing = this.mode === 'play';
    // rim pieces that have come away slide a little off and tip
    for (const p of this.rim) {
      if (p.gone == null || this.parts) continue;
      p.gone = Math.min(1, p.gone + dt * 3);
      const u = ease(p.gone), at = p.o.userData.at;
      p.o.position.set(at.x + Math.cos(p.mid) * 0.1 * u, Math.sin(Math.PI * u) * 0.11, at.z + Math.sin(p.mid) * 0.1 * u);
      p.o.rotation.set(Math.sin(p.mid) * 0.09 * u, 0, -Math.cos(p.mid) * 0.09 * u);
    }
    if (this.parts) {
      const t = Math.max(0, this.t), u = 1 - Math.exp(-t * 7), up = Math.max(0, Math.sin(Math.min(1, t * 2.4) * Math.PI)), land = Math.max(0, Math.sin(clamp((t * 2.4 - 1) * 2.5) * Math.PI)) * 0.12;
      for (const p of [...this.parts, ...this.rim]) {
        const at = p.o.userData.at, a = p.mid ?? Math.atan2(at.z - h.y / 200, at.x - h.x / 200), far = p.mid == null ? 0.07 : 0.14, hop = (up + land) * 0.26 * p.leap;
        p.o.position.set(at.x + Math.cos(a) * far * u, hop, at.z + Math.sin(a) * far * u);
        p.o.rotation.set(p.tip * up * 0.5, p.spin * u, p.tip * up * 0.4);
      }
    } else if (this.mode === 'over') { // out whole: up it comes, turning in the light
      const o = this.core.o, u = ease(this.t / 0.55), at = o.userData.at;
      if (!this.fired && this.t > 0.15) { this.fired = true; this._scatter(0, 0, 80, 2.1, true); }
      o.position.set(at.x, u * 0.75 + Math.sin(this.t * 2.2) * 0.03 * u, at.z + u * 0.1);
      o.rotation.set(0.55 * u, 0, 0);
      o.rotateOnAxis(new THREE.Vector3(0, 0, 1), Math.sin(this.t * 1.7) * 0.32 * u);
    }
    if (this.mode !== 'over') this.fired = false;
    // the needle
    // (over the tray it stands in for the mouse; anywhere else, and between rounds, the mouse's own arrow shows)
    const needle = playing && h.on && (h.down || Math.hypot(h.x, h.y) < TRAY * 100);
    this.needle.visible = needle;
    if (needle !== this.armed) { this.armed = needle; this.cv.style.cursor = needle ? 'none' : ''; }
    if (playing) {
      const f = this.feel, want = h.down ? H - 0.012 - (f.deep || 0) * H * 0.7 : H + 0.12; // (down into the groove)
      this.lift = (this.lift ?? want) + (want - (this.lift ?? want)) * Math.min(1, dt * 22);
      this.needle.position.set(h.x / 100, this.lift, h.y / 100);
      // The point stays where the hand is; the handle leans back as the point drags, and jumps as it lets go.
      const lean = (v) => Math.max(-0.3, Math.min(0.3, v / 160)), j = h.down && !this.calm && g.speed > 4 ? (f.next / 4 - 0.5) * 0.09 : 0;
      this.pin.rotation.set(0.5 - lean(f.vy) + j, 0, -0.72 + lean(f.vx) + j);
      this.drop.visible = g.wetLeft > 0;
    }
    this.shake = (this.shake || 0) > 0.03 ? this.shake * Math.exp(-dt * 9) : 0;
    const sh = this.shake + (playing ? this.tremble * 0.16 : 0);
    this.candy.position.set(sh * Math.sin(now / 11) * 0.03, 0, sh * Math.cos(now / 13) * 0.03);
    // crumbs
    const M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3();
    this.crumbs.forEach((b, i) => {
      if (b.s) {
        b.v.y -= 5 * dt; b.p.addScaledVector(b.v, dt);
        const floor = Math.hypot(b.p.x, b.p.z) < 1 && this.candy.visible ? H : 0.01;
        if (b.p.y < floor && b.v.y < 0) { b.p.y = floor; b.v.multiplyScalar(0.25); b.v.y *= -1; if (b.v.length() < 0.12) b.v.set(0, 0, 0); } else b.r += dt * 6;
      }
      this.bits.setMatrixAt(i, M.compose(b.p, q.setFromEuler(e.set(b.r, b.r * 0.7, 0)), s.setScalar(b.s)));
    });
    this.bits.instanceMatrix.needsUpdate = true;
  }
}
