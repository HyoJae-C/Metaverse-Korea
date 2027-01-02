// The foosball table up close, full screen and in 3D: drag to slide all your
// men, tap to kick. Against the computer, or the friend standing at the other
// side of the same table. Rules: core/foos.js. Your goal is always at the
// bottom. With a friend, red's game is the real one: it tells blue where the
// ball is ten times a second, blue tells it where their hands are.
import * as THREE from 'three';
import { BALL_R, FIELD, GOAL, GOALS, KICK_S, MEN, RODS, bot, kick, manZ, newGame, step } from '../core/foos.js';
import { packMine, packState, readMine, readState } from '../core/foos-net.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { buzz } from '../core/haptics.js';
import { fmt } from './pocha-ui.js';
import './home-fun.css';

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const RED = '#f0262f', BLUE = '#1668f0';
const SEND_S = 0.1, GONE_S = 5;

export class FoosUI {
  // rival(): who stands opposite ({ id, name, ready }); send(msg): to them;
  // side(): which side of the table I'm on (0 red, 1 blue);
  // onMode('f' closed | 'F' ready for a friend | 'B' playing the computer).
  constructor(opts) { Object.assign(this, opts); this.root.className = 'foos'; }
  get open() { return !!this.gl; }

  show() {
    if (this.gl) return;
    const r = this.root, { tx } = this;
    r.hidden = false;
    this.cv = el('canvas', 'foos-view');
    this.score = el('div', 'foos-score'); this.score.hidden = true;
    this.call = el('div', 'foos-call'); this.call.setAttribute('aria-live', 'polite');
    this.card = el('section', 'foos-card');
    this.btn = el('button', 'foos-kick', tx('kick')); this.btn.hidden = true;
    const x = el('button', 'hf-x', '✕'); x.setAttribute('aria-label', tx('close')); x.onclick = () => this.close();
    r.replaceChildren(this.cv, this.score, this.call, this.btn, this.card, x);
    this.me = this.side();
    try { this.gl = new THREE.WebGLRenderer({ canvas: this.cv, antialias: true }); } catch { r.hidden = true; return; }
    this.gl.setPixelRatio(Math.min(this.lowSpec ? 1.25 : 2, window.devicePixelRatio || 1));
    this.gl.shadowMap.enabled = true;
    this._scene(); this._hands();
    this._size();
    this.watch = new ResizeObserver(() => this._size()); this.watch.observe(r);
    this.keys = new Set();
    window.addEventListener('keydown', this._key, true); window.addEventListener('keyup', this._key, true);
    this.game = null; this.mode = null;
    this.menu();
    this.last = performance.now();
    const loop = (now) => { this.raf = requestAnimationFrame(loop); const dt = Math.min(0.1, (now - this.last) / 1000); this.last = now; this.frame(dt); this.gl?.render(this.scene, this.cam); };
    this.raf = requestAnimationFrame(loop);
  }
  close() {
    if (!this.gl) return;
    cancelAnimationFrame(this.raf); this.watch.disconnect();
    window.removeEventListener('keydown', this._key, true); window.removeEventListener('keyup', this._key, true);
    this.scene.traverse((o) => { o.geometry?.dispose(); for (const m of [o.material].flat()) { m?.map?.dispose(); m?.dispose(); } });
    this.gl.dispose(); this.gl.forceContextLoss();
    this.gl = this.scene = this.game = null; this.mode = null;
    this.root.hidden = true; this.root.replaceChildren();
    this.onMode('f');
  }

  // ---- the table ----
  _scene() {
    const s = this.scene = new THREE.Scene();
    s.background = new THREE.Color('#ffb21f');
    this.cam = new THREE.PerspectiveCamera(38, 1, 0.1, 20);
    s.add(new THREE.HemisphereLight('#ffffff', '#c98a4a', 1.9));
    const sun = new THREE.DirectionalLight('#fff4dd', 2.2); sun.position.set(-0.7, 2.4, 0.9); sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -1, right: 1, top: 1, bottom: -1, near: 0.5, far: 5 }); sun.shadow.bias = -0.0008;
    s.add(sun);
    const add = (geo, color, x, y, z, parent = s) => { const o = new THREE.Mesh(geo, color.isMaterial ? color : new THREE.MeshLambertMaterial({ color })); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
    const box = (w, h, d, x, y, z, c, p) => add(new THREE.BoxGeometry(w, h, d), c, x, y, z, p);
    add(new THREE.PlaneGeometry(8, 8).rotateX(-Math.PI / 2), '#ffb21f', 0, -0.45, 0);
    // The field, its lines painted on.
    const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 1024; c.height = 540;
    for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#1fae45' : '#19993b'; g.fillRect(i * 128, 0, 128, 540); }
    g.strokeStyle = '#fff'; g.lineWidth = 7; g.strokeRect(14, 14, 996, 512);
    g.beginPath(); g.moveTo(512, 14); g.lineTo(512, 526); g.stroke(); g.beginPath(); g.arc(512, 270, 88, 0, 7); g.stroke();
    for (const k of [0, 1]) { g.strokeRect(k ? 870 : 14, 130, 140, 280); g.strokeRect(k ? 950 : 14, 190, 60, 160); }
    g.fillStyle = '#fff'; g.beginPath(); g.arc(512, 270, 11, 0, 7); g.fill();
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const top = add(new THREE.PlaneGeometry(FIELD.x * 2, FIELD.z * 2).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: tex }), 0, 0, 0); top.castShadow = false;
    const wood = '#b5541c', edge = '#7a2f0e', h = 0.1;
    for (const k of [-1, 1]) {
      box(FIELD.x * 2 + 0.16, h + 0.1, 0.06, 0, h / 2 - 0.05, k * (FIELD.z + 0.03), wood);
      box(FIELD.x * 2 + 0.17, 0.012, 0.064, 0, h + 0.006, k * (FIELD.z + 0.03), edge);
      for (const q of [-1, 1]) box(0.08, h + 0.1, FIELD.z - GOAL, k * (FIELD.x + 0.04), h / 2 - 0.05, q * (GOAL + (FIELD.z - GOAL) / 2), wood);
      box(0.08, 0.03, GOAL * 2, k * (FIELD.x + 0.04), h - 0.015, 0, k > 0 ? BLUE : RED);
      box(0.02, 0.1, GOAL * 2, k * (FIELD.x + 0.085), 0.03, 0, '#15151a'); // (behind the goal)
      box(0.1, 0.005, GOAL * 2, k * (FIELD.x + 0.045), -0.004, 0, '#15151a');
    }
    // The rods and their men: shirts in the team's colour.
    const steel = new THREE.MeshPhongMaterial({ color: '#dfe5ea', shininess: 90 }), skin = '#f3c49b', boot = '#18181c', body = new RoundedBoxGeometry(0.034, 0.066, 0.054, 3, 0.011), feet = new RoundedBoxGeometry(0.046, 0.026, 0.05, 3, 0.009), leg = new THREE.BoxGeometry(0.024, 0.04, 0.036), head = new THREE.SphereGeometry(0.02, 16, 12);
    this.rods = RODS.map(([x, n, team]) => {
      const rod = new THREE.Group(); rod.position.set(x, 0.088, 0); s.add(rod);
      add(new THREE.CylinderGeometry(0.008, 0.008, FIELD.z * 2 + 0.52, 12).rotateX(Math.PI / 2), steel, 0, 0, 0, rod);
      const out = team === 0 ? 1 : -1;
      add(new THREE.CylinderGeometry(0.02, 0.02, 0.1, 16).rotateX(Math.PI / 2), team ? BLUE : RED, 0, 0, out * (FIELD.z + 0.24), rod);
      for (let i = 0; i < n; i++) {
        const z = manZ(n, i), ahead = team ? -1 : 1;
        add(body, team ? BLUE : RED, 0, -0.008, z, rod); add(leg, '#ffffff', 0, -0.048, z, rod); add(feet, boot, ahead * 0.005, -0.072, z, rod); add(head, skin, 0, 0.042, z, rod);
      }
      return { rod, n, team };
    });
    this.ball = add(new THREE.SphereGeometry(BALL_R, 20, 14), new THREE.MeshPhongMaterial({ color: '#ffffff', shininess: 60 }), 0, BALL_R, 0);
    this.trail = Array.from({ length: 7 }, (_, i) => { const o = add(new THREE.SphereGeometry(BALL_R * (0.9 - i * 0.1), 10, 8), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.32 - i * 0.04, depthWrite: false }), 0, BALL_R, 0); o.castShadow = o.receiveShadow = false; return o; });
  }
  _size() {
    const w = this.root.clientWidth || 1, h = this.root.clientHeight || 1, tall = w < h, dir = this.me ? -1 : 1;
    this.gl.setSize(w, h, false);
    this.cam.aspect = w / h;
    // Behind my own goal, looking up the field; far enough back for its whole width.
    const back = tall ? 1.12 : 1.05, up = tall ? 1.95 : 1.28, k = tall ? Math.max(1, 0.56 / (w / h)) : 1;
    this.cam.position.set(-dir * back * k, up * k, 0);
    this.cam.lookAt(dir * (tall ? -0.04 : 0.02), 0, 0);
    this.cam.updateProjectionMatrix();
  }

  // ---- my hands ----
  _hands() {
    let at = null;
    this.cv.onpointerdown = (e) => { e.preventDefault(); this.cv.setPointerCapture?.(e.pointerId); at = { id: e.pointerId, x: e.clientX, x0: e.clientX, t: performance.now() }; };
    this.cv.onpointermove = (e) => {
      if (!this.game) return;
      if (e.pointerType === 'mouse' && !at) { this._slide((e.movementX || 0) / (this.root.clientWidth * 0.13)); return; } // (a mouse slides them without pressing)
      if (at?.id !== e.pointerId) return;
      this._slide((e.clientX - at.x) / (Math.min(520, this.root.clientWidth) * 0.15)); at.x = e.clientX;
    };
    this.cv.onpointerup = this.cv.onpointercancel = (e) => { if (at?.id === e.pointerId) { if (e.type === 'pointerup' && (e.pointerType === 'mouse' || (Math.abs(e.clientX - at.x0) < 12 && performance.now() - at.t < 260))) this.kick(); at = null; } };
    this.cv.oncontextmenu = (e) => e.preventDefault();
    this.btn.onpointerdown = (e) => { e.preventDefault(); this.kick(); };
  }
  // right on the screen, in whole slides
  _slide(d) { const g = this.game; if (g && !g.over) g.want[this.me] = Math.max(-1, Math.min(1, g.want[this.me] + d * (this.me ? -1 : 1))); }
  kick() { const g = this.game; if (!g || !kick(g, this.me)) return; this.kicks = (this.kicks + 1) % 1000; buzz(12); }
  _key = (e) => {
    if (e.code === 'Tab') return;
    e.stopImmediatePropagation();
    if (e.type === 'keyup') { this.keys.delete(e.code); return; }
    if (e.code === 'Escape') { e.preventDefault(); this.close(); return; }
    if ((e.code === 'Space' || e.code === 'Enter') && !this.card.hidden) return; // (a button in the card)
    if (/^(Space|Enter|ArrowUp|KeyW)$/.test(e.code)) { e.preventDefault(); if (!e.repeat) this.kick(); } else if (/^(Arrow(Left|Right|Down)|Key[AD])$/.test(e.code)) { e.preventDefault(); this.keys.add(e.code); }
  };

  // ---- before and after a match ----
  menu(head = null, sub = null) {
    const { tx } = this, card = this.card;
    this.mode = null; this.btn.hidden = true;
    this.onMode('F');
    const draw = () => {
      const r = this.rival(), sig = r ? r.id + r.ready : '';
      if (card.dataset.sig === sig && !card.hidden) return;
      card.dataset.sig = sig; card.hidden = false;
      const list = [el('h3', null, head || '⚽ ' + tx('foosTitle')), el('p', null, sub || fmt(tx('foosHow'), { n: GOALS }))];
      if (r?.ready) { const b = el('button', 'foos-go', '🔥 ' + fmt(tx('versus'), { name: r.name })); b.onclick = () => { this.send('j'); this.start('friend', r); }; list.push(b); } else list.push(el('p', 'foos-hint', r ? fmt(tx('busy'), { name: r.name }) : tx('friendHow')));
      const two = el('div', 'foos-two');
      for (const [i, k] of ['easy', 'normal'].entries()) { const b = el('button', null, tx(k)); b.onclick = () => this.start('bot', null, i); two.append(b); }
      card.replaceChildren(...list, two);
    };
    card.hidden = true; draw(); this.redraw = draw; this.ask = 0;
  }
  start(mode, rival = null, level = 0) {
    this.mode = mode; this.foe = rival; this.level = level; this.mind = {};
    this.onMode(mode === 'bot' ? 'B' : 'F');
    this.game = newGame(); this.game.wait = 1.4;
    this.kicks = 0; this.theirs = null; this.heard = 0; this.sent = 0; this.seen = null; this.ended = false;
    this.card.hidden = true; this.score.hidden = this.btn.hidden = false;
    document.activeElement?.blur?.();
    this._tally();
  }
  _tally() {
    const [a, b] = this.me ? [1, 0] : [0, 1], s = this.game.score;
    this.score.replaceChildren(el('b', a ? 'blue' : 'red', s[a]), el('span', null, ':'), el('b', b ? 'blue' : 'red', s[b]));
  }
  shout(text, cls) { const c = this.call; c.textContent = text; c.className = 'foos-call'; void c.offsetWidth; c.className = 'foos-call go ' + cls; }

  // From the friend: 'j' let's play, 's…' the game as red has it, 'g…' blue's hands.
  onMsg(msg) {
    if (!this.gl) return;
    if (msg === 'j') { const r = this.rival(); if (this.mode == null && r) this.start('friend', r); return; }
    if (this.mode !== 'friend') return;
    if (this.me === 1 && msg[0] === 's') { const st = readState(msg); if (st) { this.seen = st; this.heard = 0; } }
    if (this.me === 0 && msg[0] === 'g') {
      const h = readMine(msg);
      if (!h) return;
      this.heard = 0; this.game.want[1] = h.want;
      if (this.theirs != null && h.kicks !== this.theirs) kick(this.game, 1);
      this.theirs = h.kicks;
    }
  }

  // ---- every frame ----
  _events(list) {
    for (const e of list) {
      if (e.startsWith('goal')) {
        const mine = +e[4] === this.me;
        this._tally(); this.shout(this.tx(mine ? 'goal' : 'lost'), mine ? 'mine' : 'theirs'); this.sound(mine ? 'goal' : 'lost'); buzz(mine ? [40, 40, 90] : 60);
      } else if (e === 'dead') this.shout(this.tx('dead'), 'small'); else this.sound(e);
    }
  }
  _follow(dt) { // blue's side of a friend's match: red's ball, moved on by its speed
    const g = this.game, st = this.seen;
    g.kick[0] += dt; g.kick[1] += dt;
    for (const k of [0, 1]) { const to = k === 1 ? g.want[1] : st?.slide ?? 0; g.slide[k] += Math.max(-7 * dt, Math.min(7 * dt, to - g.slide[k])); }
    if (!st) return;
    st.x = Math.max(-FIELD.x - 0.03, Math.min(FIELD.x + 0.03, st.x + st.vx * dt)); st.z = Math.max(-FIELD.z + BALL_R, Math.min(FIELD.z - BALL_R, st.z + st.vz * dt));
    const far = Math.hypot(st.x - g.ball.x, st.z - g.ball.z), k = far > 0.5 ? 1 : Math.min(1, dt * 18);
    g.ball.x += (st.x - g.ball.x) * k; g.ball.z += (st.z - g.ball.z) * k;
    if (this.theirs != null && st.kicks !== this.theirs) { g.kick[0] = 0; this.sound('kick'); }
    this.theirs = st.kicks;
    const was = g.score; g.score = [...st.score];
    if (g.score[0] > was[0]) this._events(['goal0']); else if (g.score[1] > was[1]) this._events(['goal1']);
    const won = g.score.findIndex((n) => n >= GOALS);
    if (won >= 0) g.over = { won };
  }
  frame(dt) {
    if (!this.gl) return;
    const g = this.game;
    if (this.mode == null && (this.ask -= dt) < 0) { this.ask = 0.5; this.redraw?.(); }
    if (g && this.mode) {
      const k = (this.keys.has('ArrowRight') || this.keys.has('KeyD') ? 1 : 0) - (this.keys.has('ArrowLeft') || this.keys.has('KeyA') ? 1 : 0);
      if (k) this._slide(k * dt * 4.5);
      if (this.mode === 'bot') bot(g, 1 - this.me, this.level, this.mind, dt);
      if (this.mode === 'friend' && this.me === 1) this._follow(dt); else this._events(step(g, dt));
      if (this.mode === 'friend') this._talk(dt);
      if (g?.over && !this.ended && this.mode) {
        this.ended = true;
        const won = g.over.won === this.me;
        setTimeout(() => { if (this.game === g && this.gl) this.menu((won ? '🏆 ' : '😤 ') + this.tx(won ? 'win' : 'lose'), `${g.score[this.me]} : ${g.score[1 - this.me]}`); }, 1300);
      }
    }
    this._draw();
  }
  _talk(dt) {
    const g = this.game;
    this.heard += dt; this.sent -= dt;
    if (this.sent <= 0) {
      this.sent = SEND_S;
      this.send(this.me === 0 ? packState(g, this.kicks) : packMine(g.want[1], this.kicks));
    }
    if (!g.over && (this.heard > GONE_S || (this.heard > 1 && !this.rival()))) { this.score.hidden = true; this.menu(null, this.tx('left')); }
  }
  _draw() {
    const g = this.game;
    for (const { rod, n, team } of this.rods) {
      const t = g ? g.kick[team] : 9, ahead = team ? -1 : 1, lift = g?.lift[team] > 0 && t > KICK_S ? 0.5 : 0;
      rod.position.z = (g ? g.slide[team] : 0) * MEN[n].slide;
      const a = t < KICK_S ? Math.sin((t / KICK_S) * Math.PI) * 1.15 : lift;
      rod.rotation.z += (ahead * a - rod.rotation.z) * 0.6;
    }
    const b = g?.ball || { x: 0, z: 0 };
    const fast = g && Math.hypot(b.x - this.ball.position.x, b.z - this.ball.position.z) > 0.012;
    for (let i = this.trail.length - 1; i > 0; i--) { this.trail[i].position.copy(this.trail[i - 1].position); this.trail[i].visible = this.trail[i - 1].visible; }
    this.trail[0].position.copy(this.ball.position); this.trail[0].visible = !!fast;
    this.ball.position.set(b.x, BALL_R, b.z);
  }
}
