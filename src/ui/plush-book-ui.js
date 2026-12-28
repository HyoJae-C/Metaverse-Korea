// The plushie book: a show cabinet, one shelf a theme. What you have not won
// stands there as a shadow; tap one to take it out, turn it round and see
// where its weight is. (core/plush-book.js)
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { makePlushies } from './claw3d-models.js';
import { SHELVES, BOOK_KINDS, STORY, balance, rarity, shelfOf, sizesOf, SCALE } from '../core/plush-book.js';
import { PLUSHIES } from '../core/plushies.js';
import { CLAW_KINDS } from '../core/claw-kinds.js';
import { getLanguage, localName } from '../core/i18n.js';
import './plush-book.css';

const TEXT = {
  title: { en: 'Plushie book', ko: '인형 도감' },
  close: { en: 'Close', ko: '닫기' }, back: { en: 'Back to the shelf', ko: '진열장으로' },
  prev: { en: 'Previous plushie', ko: '이전 인형' }, next: { en: 'Next plushie', ko: '다음 인형' },
  common: { en: 'Common', ko: '흔함' }, few: { en: 'Uncommon', ko: '드묾' }, rare: { en: 'Rare', ko: '희귀' }, level: { en: 'Level gift', ko: '레벨 보상' },
  atLevel: { en: 'A gift for reaching level {n}. No machine has it.', ko: '레벨 {n}이 되면 받는 인형이에요. 기계에는 없어요.' }, gift: { en: 'Level {n} gift', ko: '레벨 {n} 선물' },
  won: { en: 'Won {n}', ko: '{n}번 뽑음' }, first: { en: 'First on {n}', ko: '{n} 처음 만남' },
  small: { en: 'Small', ko: '소형' }, mid: { en: 'Medium', ko: '중형' }, big: { en: 'Large', ko: '대형' }, S: { en: 'S', ko: '소' }, M: { en: 'M', ko: '중' }, L: { en: 'L', ko: '대' }, notYet: { en: 'Not yet', ko: '아직' }, times: { en: '×{n}', ko: '{n}개' }, all: { en: 'Compare', ko: '비교' },
  weight: { en: 'Show its weight', ko: '무게중심 보기' }, hide: { en: 'Hide its weight', ko: '무게중심 끄기' },
  unknown: { en: 'You have not met it yet.', ko: '아직 못 만난 인형이에요.' },
  gold: { en: 'Fill this shelf and a golden one joins it.', ko: '이 칸을 다 채우면 황금 인형이 와요.' }, goldGot: { en: 'Shelf complete!', ko: '칸 완성!' },
  'lucky-claw': { en: 'Lucky Claw, Seongsu', ko: '성수 럭키 인형뽑기' }, 'gotcha-claw': { en: 'Gotcha Claw', ko: '갓챠 인형뽑기방' },
  soon: { en: 'Coming later', ko: '다음에 와요' },
};
const L = (o) => localName(o, getLanguage());
const tt = (k, n = '') => L(TEXT[k]).replace('{n}', n);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const day = (ms) => new Date(ms).toLocaleDateString(getLanguage(), { month: 'long', day: 'numeric' });
// (they are all plushies here: "곰돌이", not "곰돌이 인형")
const shortName = (k) => L(PLUSHIES[k].name).replace(/ (인형|plush)$/, '');
// How far each is turned for its picture: a bird shows its tail.
const POSE = { 'plush-kkachi': -0.8, 'plush-bidulgi': -0.75, 'plush-daram': -0.65, 'plush-neoguri': -0.5, 'plush-bungeo': 0.1 };
let pics = null; // (kept: they never change)

export class PlushBookUI {
  // soon: shelves still to come: [{ name, color, kinds: [name…] }].
  constructor({ root, book, onClose, soon = [], lowSpec = false }) { Object.assign(this, { root, book, onClose, soon, lowSpec }); }
  get open() { return !!this.page; }

  show() {
    if (this.page) return;
    this._stage();
    pics ||= this._pictures();
    this.root.hidden = false; this.root.classList.add('pb');
    this.page = el('div', 'pb-page');
    this.root.replaceChildren(this.page);
    this._cabinet();
    addEventListener('keydown', this._key, true);
  }
  close() {
    if (!this.page) return;
    this._putBack();
    removeEventListener('keydown', this._key, true);
    this.toys.dispose(); this.env.dispose(); this.spot.geometry.dispose(); this.spot.material.dispose(); this.dark.dispose();
    this.gl.dispose(); this.gl.forceContextLoss(); this.gl = this.page = null;
    this.root.replaceChildren(); this.root.hidden = true;
    this.onClose?.();
  }
  _key = (e) => {
    if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); if (this.out) this._putBack(true); else this.close(); }
    if (this.out && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) { e.preventDefault(); e.stopImmediatePropagation(); this._step(e.code === 'ArrowLeft' ? -1 : 1); }
  };

  _cabinet() {
    const b = this.book, head = el('header', 'pb-head'), x = el('button', 'pb-x', '✕'), n = b.found();
    x.setAttribute('aria-label', tt('close')); x.onclick = () => this.close();
    const sum = el('p', 'pb-sum'); sum.append(el('b', null, n), el('span', null, ' / ' + BOOK_KINDS.length));
    head.append(el('h2', null, tt('title')), sum, x);
    this.page.replaceChildren(head, ...SHELVES.map((s) => this._shelf(s)), ...this.soon.map((s) => this._later(s)));
  }
  _shelf(s) {
    const b = this.book, box = el('section', 'pb-shelf'), row = el('div', 'pb-row'), lip = el('div', 'pb-lip'), full = b.full(s);
    box.style.setProperty('--c', s.color); box.classList.toggle('full', full);
    for (const k of s.kinds) {
      const n = b.any(k), lv = CLAW_KINDS[k].level, c = el('button', 'pb-toy ' + rarity(k) + (n ? '' : ' no')), im = el('img');
      im.src = pics[k]; im.alt = ''; im.draggable = false;
      c.append(im, el('span', null, n ? shortName(k) : lv ? 'Lv ' + lv : '???'));
      const dots = el('i', 'pb-dots');
      if (!lv) for (const [z, id] of sizesOf(k)) dots.append(el('b', b.count(id) ? 'got' : '', tt({ small: 'S', mid: 'M', big: 'L' }[z])));
      c.append(dots);
      if (!n) c.setAttribute('aria-label', tt('unknown'));
      c.onclick = () => this._takeOut(k);
      row.append(c);
    }
    const gold = el('img', full ? 'pb-gold got' : 'pb-gold'); gold.src = pics['gold ' + s.gold]; gold.alt = '';
    const words = el('div'); words.append(el('b', null, L(s.name)), el('small', null, full ? tt('goldGot') : tt('gold')));
    lip.append(el('span', 'pb-n', `${b.found(s.kinds)}/${s.kinds.length}`), words, gold);
    box.append(row, lip);
    return box;
  }
  _later(s) {
    const box = el('section', 'pb-shelf later'), row = el('div', 'pb-row'), lip = el('div', 'pb-lip'), words = el('div');
    box.style.setProperty('--c', s.color);
    s.kinds.forEach((k, i) => { const c = el('div', 'pb-toy ' + ['common', 'common', 'common', 'few', 'rare'][i]); c.append(el('span', null, L(k))); row.append(c); });
    words.append(el('b', null, L(s.name)), el('small', null, tt('soon')));
    lip.append(words); box.append(row, lip);
    return box;
  }

  // ---- one taken out of the cabinet ----
  _takeOut(k) {
    this._putBack();
    const b = this.book, s = shelfOf(k), n = b.any(k), lv = CLAW_KINDS[k].level, sizes = sizesOf(k), o = this.out = el('div', 'pb-out' + (n ? '' : ' no'));
    this.kind = k;
    o.style.setProperty('--c', s.color);
    const top = el('div', 'pb-top'), back = el('button', 'pb-x', '✕'); back.setAttribute('aria-label', tt('back')); back.onclick = () => this._putBack(true);
    top.append(el('span', 'pb-no', 'No. ' + String(BOOK_KINDS.indexOf(k) + 1).padStart(2, '0')), el('span', 'pb-rank ' + rarity(k), tt(rarity(k))), back);
    const stage = el('div', 'pb-stage'), cv = this.gl.domElement;
    const arrow = (d, t, key) => { const a = el('button', 'pb-arrow', t); a.setAttribute('aria-label', tt(key)); a.onclick = () => this._step(d); return a; };
    stage.append(cv, arrow(-1, '‹', 'prev'), arrow(1, '›', 'next'));
    const card = el('div', 'pb-card');
    card.append(el('h3', null, n || lv ? L(PLUSHIES[k].name) : '???'));
    if (n) {
      card.append(el('p', null, L(STORY[k])));
      const facts = el('div', 'pb-facts'), first = Math.min(...sizes.map(([, id]) => b.first(id) || Infinity));
      facts.append(el('span', null, lv ? tt('gift', lv) : tt('won', n)));
      if (first < Infinity) facts.append(el('span', null, tt('first', day(first))));
      const w = el('button', 'pb-weigh', tt('weight')); w.hidden = !!lv; // (no claw ever takes that one)
      w.onclick = () => { this.weigh = !this.weigh; w.textContent = tt(this.weigh ? 'hide' : 'weight'); w.classList.toggle('on', this.weigh); this._weighed(); };
      if (sizes.length > 1) {
        const pick = el('div', 'pb-sizes');
        for (const [z, id] of [...sizes, ['all']]) {
          const g = id && b.count(id), a = el('button', id && !g ? 'no' : '');
          a.append(el('b', null, tt(z)));
          if (id) a.append(el('small', null, g ? tt('times', g) : tt('notYet')));
          a.onclick = () => { this._size(z); for (const o of pick.children) o.setAttribute('aria-pressed', o === a); };
          a.dataset.z = z; pick.append(a);
        }
        card.append(pick);
      }
      card.append(facts, w);
    } else card.append(el('p', null, tt('unknown')), el('div', 'pb-where', lv ? tt('atLevel', lv) : '📍 ' + tt(s.shop)));
    o.append(top, stage, card);
    this.root.append(o);
    this.weigh = false;
    this.toy = this.toys.still(k);
    if (!n) this.toy.material = [this.dark, this.dark];
    const box = new THREE.Box3().setFromObject(this.toy), mid = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3());
    this.holder.position.set(-mid.x, -box.min.y, -mid.z * 0.5);
    this.tall = size.y; this.wideToy = size.x; this.far = Math.max(size.y * 1.0, Math.hypot(size.x, size.z) * 0.92);
    this.holder.add(this.toy);
    this.grow = 1;
    this.spot.position.set(...balance(k)); this.spot.visible = false;
    this.turn.rotation.y = POSE[k] ?? -0.35; this.speed = 0.5; this.age = 0;
    let from = null;
    cv.onpointerdown = (e) => { from = e.clientX; cv.setPointerCapture(e.pointerId); };
    cv.onpointermove = (e) => { if (from == null) return; const d = (e.clientX - from) * 0.012; from = e.clientX; this.turn.rotation.y += d; this.speed = Math.max(-6, Math.min(6, d * 40)); };
    cv.onpointerup = cv.onpointercancel = () => { from = null; };
    let last = performance.now();
    const loop = (now) => {
      this.raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - last) / 1000); last = now; this.age += dt;
      if (from == null) { this.speed += (0.5 - this.speed) * Math.min(1, dt * 1.6); this.turn.rotation.y += this.speed * dt; }
      this._draw();
    };
    this.raf = requestAnimationFrame(loop);
    if (n && sizes.length > 1) o.querySelector(`[data-z="${sizes.findLast(([, id]) => b.count(id))[0]}"]`).click(); else this._size('big');
    back.focus({ preventScroll: true });
  }
  // One size, or all of them in a row; one you have not won is a shadow.
  _size(z) {
    const all = z === 'all', row = sizesOf(this.kind);
    this.want = all ? 1 : SCALE[z];
    for (const m of this.row || []) this.row_.remove(m);
    this.row = []; this.turn.visible = !all; this.row_.visible = all;
    this.apart = this.wideToy * 0.62;
    const id = row.find((r) => r[0] === z)?.[1], got = !id || row.length < 2 || this.book.count(id);
    if (this.weigh) this.out.querySelector('.pb-weigh').click();
    if (this.book.any(this.kind)) { this.cloth ||= this.toy.material; this.toy.material = got ? this.cloth : [this.dark, this.dark]; }
    const w = this.out.querySelector('.pb-weigh'); if (w && !CLAW_KINDS[this.kind].level) w.disabled = all || !got;
    if (all) {
      let x = 0; const sz = row.map(([s]) => SCALE[s] * this.wideToy), total = sz.reduce((a, b) => a + b, 0) + 0.12;
      row.forEach(([s, i], k) => { const m = this.toys.still(this.kind); if (!this.book.count(i)) m.material = [this.dark, this.dark]; m.scale.setScalar(SCALE[s]); m.position.set(x + sz[k] / 2 - total / 2, 0, 0); m.rotation.y = -0.15; x += sz[k] + 0.06; this.row_.add(m); this.row.push(m); });
      this.rowWide = total;
    }
    this.all = all; this.age = 0.12;
  }
  // See-through cloth, the heavy spot glowing inside.
  _weighed() {
    this.spot.visible = this.weigh;
    this.clear ||= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, transparent: true, opacity: 0.38, depthWrite: false });
    this.cloth ||= this.toy.material;
    this.toy.material = this.weigh ? [this.clear, this.clear] : this.cloth;
  }
  _step(d) { const i = BOOK_KINDS.indexOf(this.kind); this._takeOut(BOOK_KINDS[(i + d + BOOK_KINDS.length) % BOOK_KINDS.length]); }
  _putBack(focus = false) {
    if (!this.out) return;
    cancelAnimationFrame(this.raf);
    for (const m of this.row || []) this.row_.remove(m);
    this.row = [];
    this.holder.remove(this.toy); this.clear?.dispose(); this.clear = this.cloth = null;
    this.out.remove(); this.out = null;
    if (focus) this.page.querySelectorAll('.pb-shelf:not(.later) .pb-toy')[BOOK_KINDS.indexOf(this.kind)]?.focus({ preventScroll: true });
  }

  // ---- the little studio ----
  _stage() {
    const gl = this.gl = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    gl.toneMapping = THREE.NeutralToneMapping;
    const s = this.scene = new THREE.Scene(), pm = new THREE.PMREMGenerator(gl), room = new RoomEnvironment(), sun = new THREE.DirectionalLight('#ffffff', 1.8);
    s.environment = this.env = pm.fromScene(room, 0.03).texture; s.environmentIntensity = 0.6;
    room.dispose(); pm.dispose();
    sun.position.set(-2, 4, 6);
    this.cam = new THREE.PerspectiveCamera(26, 1, 0.1, 40);
    this.toys = makePlushies(this.lowSpec);
    this.dark = new THREE.MeshBasicMaterial({ color: '#241046' });
    this.turn = new THREE.Group(); this.holder = new THREE.Group(); this.turn.add(this.holder);
    this.spot = new THREE.Mesh(new THREE.SphereGeometry(0.13, 20, 14), new THREE.MeshBasicMaterial({ color: '#ff1030', depthTest: false, transparent: true }));
    this.spot.renderOrder = 5;
    this.holder.add(this.spot);
    this.row_ = new THREE.Group();
    s.add(sun, this.turn, this.row_);
  }
  _draw() {
    const cv = this.gl.domElement, w = cv.clientWidth, h = cv.clientHeight;
    if (!w || !h) return;
    if (this.w !== w || this.h !== h) { this.w = w; this.h = h; this.gl.setPixelRatio(Math.min(this.lowSpec ? 1.25 : 2, devicePixelRatio || 1)); this.gl.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); }
    const need = Math.max(this.tall * 1.12, (this.all ? this.rowWide * 1.12 : this.far) / (w / h)) / (2 * Math.tan((13 * Math.PI) / 180)) + 0.6, k = Math.min(1, this.age / 0.35), pop = 1 + 1.7 * (k - 1) ** 3 + 0.7 * (k - 1) ** 2;
    this.cam.position.set(0, this.tall * 0.5 + 0.45, need); this.cam.lookAt(0, this.tall * 0.5, 0);
    this.grow += (this.want - this.grow) * 0.2;
    this.turn.scale.setScalar(Math.max(0.01, pop) * this.grow); for (const m of this.row) m.position.y = 0;
    this.spot.scale.setScalar(1 + Math.sin(this.age * 5) * 0.18);
    this.gl.render(this.scene, this.cam);
  }
  _pictures() {
    const N = 220, gl = this.gl, cam = this.cam, out = {};
    gl.setPixelRatio(1); gl.setSize(N, N, false);
    this.spot.visible = false;
    const shoot = (m, key) => {
      m.rotation.y = POSE[key.replace('gold ', '')] ?? -0.3; m.updateMatrixWorld();
      const box = new THREE.Box3().setFromObject(m, true), c = document.createElement('canvas');
      this.scene.add(m);
      // (all from the same distance, feet on the same line; only a wide one from further)
      const wide = Math.max(1, (box.max.x - box.min.x) / 1.75, (box.max.y - box.min.y) / 2.1);
      cam.position.set((box.min.x + box.max.x) / 2, 1.5, 5.0 * wide); cam.lookAt((box.min.x + box.max.x) / 2, box.min.y + 1.02 * wide, 0);
      gl.render(this.scene, cam);
      c.width = c.height = N; c.getContext('2d').drawImage(gl.domElement, 0, 0);
      out[key] = c.toDataURL(); this.scene.remove(m);
    };
    for (const k of BOOK_KINDS) shoot(this.toys.still(k), k);
    for (const s of SHELVES) shoot(this.toys.gold(s.gold), 'gold ' + s.gold);
    return out;
  }
}
