// Home pieces you do something with (Yozi 2027-01-03, core/furniture-fun.js):
// the massage chair shakes (and your phone with it), the trampoline throws
// you up, the piano plays for the room, the foosball table takes a friend or
// the computer, the kiln makes you sweat, the ramen corner cooks. Downloaded
// when you first stand by one, or see someone at one.
//
// Others see it through one flag, st.fn: 'm' massage, 'k' kiln, 'p' piano,
// 't<height>.<flips>' trampoline, 'f' at the foosball table ('F' ready for a
// friend, 'B' busy with the computer). Notes and the match go as 'fun:'
// messages to the room. Nothing here pays anything.
import * as THREE from 'three';
import { buzz } from '../core/haptics.js';
import { lazyPanel } from '../core/lazy-panel.js';
import { packNotes, readNotes, strike } from '../core/piano.js';
import { FUN_TEXT } from '../data/home-fun-text.js';
import { L } from '../ui/pocha-ui.js';

// ---- the trampoline: pure, so a test can bounce it ----
const G = 9, DIP = 0.16;
export const TOP = 5; // the highest bounce
export const airTime = (lv) => 2 * Math.sqrt((2 * (0.25 + 0.2 * lv)) / G);
export const cycle = (lv) => DIP + airTime(lv);
// Height over the mat u seconds into a bounce (negative: the mat gives).
export const hopY = (u, lv) => (u < DIP ? -0.1 * Math.sin((Math.PI * u) / DIP) : Math.max(0, (G / 2) * (u - DIP) * (airTime(lv) - (u - DIP))));
// Pressed u seconds into a bounce of height lv: 'up' (as you land), 'flip' (high, with time for it) or null.
export function press(u, lv) {
  const left = cycle(lv) - u;
  if (u < DIP + 0.06 || left < 0.24) return 'up';
  return lv >= 3 && left > FLIP_S ? 'flip' : null;
}
export const FLIP_S = 0.5;
const FLIP_AT = 0.55; // turned about the belly, this high

// ---- the massage chair: each programme [phone pattern (ms on, off…), shakes a second, how far] ----
const MASSAGE = [
  [[90, 60, 90, 60, 90, 60, 90, 60, 90, 60, 90, 60], 24, 0.006], // a steady shake
  [[35, 75, 35, 75, 35, 75, 35, 75, 35, 75, 35, 75], 9, 0.009], // tapping
  [[220, 180, 260, 180, 200], 15, 0.008], // kneading
];
const MASSAGE_S = 60, PROGRAMME_S = 10, BUZZ_S = 0.95;
const ARMS = { piano: { armL: [-0.75, 0.12, 0], armR: [-0.75, -0.12, 0], foreL: [-0.75, 0, 0], foreR: [-0.75, 0, 0] }, foos: { armL: [-0.55, 0.1, 0], armR: [-0.55, -0.1, 0], foreL: [-0.8, 0, 0], foreR: [-0.8, 0, 0], spine: [0.12, 0, 0] } };

export function createHomeFun(game) {
  const tx = (k) => L(FUN_TEXT[k]);
  const calm = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  let cur = null, m = null; // the seat I'm on; what I'm doing there
  const peers = new Map(); // a player (core/players.js) -> what they're doing
  const seatOf = (q, kind) => (game.interior?.seats || []).find((s) => s.fun === kind && Math.hypot(s.x - q.ch.root.position.x, s.z - q.ch.root.position.z) < 0.5);
  const sound = (fn) => { const s = game.sfx; try { if (s?.on && s._ctx()) fn(s); } catch { /* no sound */ } };

  // ---- the moves, the same for me and for others ----
  function shake(seat, ch, t, k) { // the chair and who is in it
    const mesh = seat.piece.mesh, [, hz, far] = MASSAGE[Math.floor(t / PROGRAMME_S) % MASSAGE.length], a = calm() ? 0 : far * k;
    const x = Math.sin(t * hz * 6.283) * a, y = Math.abs(Math.sin(t * hz * 4.4)) * a * 0.7;
    if (mesh) { const ry = seat.piece.ry || 0; mesh.position.set(seat.piece.x + Math.cos(ry) * x, (seat.piece.y || 0) + y, seat.piece.z - Math.sin(ry) * x); }
    ch?.setRock(0, y * 1.6, 0, x * 1.5, x * 1.4);
  }
  function hop(seat, ch, u, lv, flip) {
    const y = calm() ? Math.min(0.3, hopY(u, lv)) : hopY(u, lv), a = flip * Math.PI * 2, cloth = seat.piece.mesh?.getObjectByName('mat');
    if (cloth) cloth.position.y = 0.34 + Math.min(0, y);
    ch?.setRock(a, y + FLIP_AT * (1 - Math.cos(a)), -FLIP_AT * Math.sin(a));
  }
  const inAir = (o) => () => { const k = Math.max(0, Math.min(1, hopY(o.u, o.lv) * 2.5)), f = o.flip > 0 && o.flip < 1 ? 1 : 0; return { armL: [-0.5 * k, 0, 1.5 * k * (1 - f)], armR: [-0.5 * k, 0, -1.5 * k * (1 - f)], legL: [-0.25 * k - 1.3 * f, 0, 0], legR: [-0.25 * k - 1.3 * f, 0, 0], kneeL: [0.5 * k + 1.2 * f, 0, 0], kneeR: [0.5 * k + 1.2 * f, 0, 0] }; };
  function rest(seat, ch) { // everything back as it was
    const mesh = seat.piece.mesh;
    if (seat.fun === 'massage' && mesh) mesh.position.set(seat.piece.x, seat.piece.y || 0, seat.piece.z);
    const cloth = seat.fun === 'tramp' && mesh?.getObjectByName('mat');
    if (cloth) cloth.position.y = 0.34;
    if (seat.fun === 'massage' || seat.fun === 'tramp') ch?.setRock(0, 0, 0, 0, 0);
    if (seat.fun !== 'massage' && seat.fun !== 'ramen' && seat.fun !== 'kiln') ch?.setMoves(null);
  }

  // ---- steam in the kiln, while anyone is in it ----
  let steam = null, steamTex = null;
  function puff(seat, dt) {
    if (!seat) { if (steam) { steam.g.removeFromParent(); steam = null; } return; }
    if (!steam) {
      if (!steamTex) {
        const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 64;
        const r = g.createRadialGradient(32, 32, 2, 32, 32, 31); r.addColorStop(0, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = r; g.fillRect(0, 0, 64, 64); steamTex = new THREE.CanvasTexture(c);
      }
      steam = { g: new THREE.Group(), t: 0 };
      for (let i = 0; i < 6; i++) steam.g.add(new THREE.Sprite(new THREE.SpriteMaterial({ map: steamTex, transparent: true, opacity: 0, depthWrite: false })));
    }
    if (seat.piece.mesh && steam.g.parent !== seat.piece.mesh) seat.piece.mesh.add(steam.g);
    steam.t += dt;
    steam.g.children.forEach((s, i) => {
      const u = (steam.t * 0.28 + i / 6) % 1;
      s.position.set(Math.sin(i * 2.4) * 0.5 + Math.sin(steam.t + i) * 0.05, 0.25 + u * 1.15, 0.45 + (i % 3) * 0.16);
      s.scale.setScalar(0.3 + u * 0.55); s.material.opacity = Math.sin(u * Math.PI) * 0.6;
    });
  }

  // ---- the piano and the foosball table: full-screen, downloaded on use ----
  const sheet = () => { const d = document.createElement('div'); d.hidden = true; document.body.append(d); return d; };
  let notes = [], notesAt = 0;
  const piano = lazyPanel(() => import('../ui/piano-ui.js').then(({ PianoUI }) => new PianoUI({
    root: sheet(), tx,
    onNote: (midi) => {
      sound((s) => strike(s.ctx, midi, 0.6));
      if (m) m.hit = 0.16;
      if (!game.others.players.size) return;
      const now = performance.now();
      if (!notes.length) notesAt = now;
      notes.push([midi, now - notesAt]);
    },
    onDone: () => { game.me.play?.('cheer'); game.bubble('👏'); sound((s) => [72, 76].forEach((n, i) => strike(s.ctx, n, 0.4, 0.1 + i * 0.1))); },
  })));
  // Who stands at the other side of my table: { id, name, ready }.
  function rival() {
    if (cur?.fun !== 'foos') return null;
    const other = (game.interior?.seats || []).find((s) => s.fun === 'foos' && s.piece === cur.piece && s.side !== cur.side);
    if (!other) return null;
    for (const [id, q] of game.others.players) {
      const fn = q.target?.fn;
      if (/^[fFB]$/.test(fn || '') && !game.blocked(id) && Math.hypot(q.target.x - other.x, q.target.z - other.z) < 0.5) return { id, name: game.nameOf(id), ready: fn === 'F' };
    }
    return null;
  }
  const foos = lazyPanel(() => import('../ui/foos-ui.js').then(({ FoosUI }) => new FoosUI({
    root: sheet(), tx, rival, lowSpec: game.lowSpec, send: (msg) => game.send('fun:f' + msg), side: () => cur?.side || 0,
    onMode: (flag) => { if (m) { m.flag = flag; game.resend(); } },
    sound: (kind) => sound((s) => {
      if (kind === 'kick') s.tock(0.9, 520); else if (kind === 'wall') s.tock(0.35, 1100); else if (kind === 'block') s.tock(0.4, 760);
      else if (kind === 'goal') [523, 659, 784, 1047].forEach((f, i) => s._tone(f, i * 0.09, 0.3, 0.13, 'triangle'));
      else if (kind === 'lost') [392, 311].forEach((f, i) => s._tone(f, i * 0.16, 0.3, 0.11, 'triangle'));
    }),
  })));

  function begin(seat) {
    cur = seat;
    m = { t: 0, k: 0, on: true, u: 0, lv: 0, flip: 1, flips: 0, idle: 0, want: false, buzz: 0, sweat: 5, eaten: 0, hit: 0, flag: 'f' };
    const mine = m;
    if (seat.fun === 'tramp') { m.u = DIP; game.me.setMoves(inAir(m)); game.toast(tx('jumpHow'), 6000); }
    if (seat.fun === 'piano') { game.me.setMoves(() => (mine.hit > 0 ? { ...ARMS.piano, foreR: [-0.6, 0, 0], foreL: [-0.85, 0, 0] } : ARMS.piano)); piano.show(); }
    if (seat.fun === 'foos') { game.me.setMoves(() => ARMS.foos); foos.show(); }
    if (seat.fun === 'ramen') game.ramenReady();
    game.resend();
  }
  function stop() {
    if (!cur) return;
    rest(cur, game.me);
    if (cur.fun === 'massage') buzz(0);
    if (piano.open) piano.close();
    if (foos.open) foos.close();
    cur = m = null; notes = [];
    game.resend();
  }
  const ui = { massage: () => (m.on
    ? { key: 'fun-m1', label: '💆 ' + tx('massageOff'), run: () => { m.on = false; buzz(0); game.resend(); } }
    : { key: 'fun-m0', label: '💆 ' + tx('massageOn'), run: () => { m.on = true; m.t = 0; m.buzz = 0; game.resend(); } }),
  kiln: () => { const egg = m.eaten % 2 === 0; return { key: 'fun-k' + (m.eaten % 2), label: (egg ? '🥚 ' : '🥤 ') + tx(egg ? 'egg' : 'sikhye'), run: () => { m.eaten++; game.me.play?.('clap'); game.bubble(egg ? '🥚' : '🥤'); sound((s) => (egg ? [0, 130].forEach((d) => setTimeout(() => s.tock(0.5, 1500), d)) : s.splash(0.1))); } }; },
  piano: () => ({ key: 'fun-p', label: '🎹 ' + tx('piano'), run: () => piano.show() }),
  foos: () => ({ key: 'fun-f', label: '⚽ ' + tx('foos'), run: () => foos.show() }),
  ramen: () => (game.bowl()
    ? { key: 'fun-eat', label: '🍜 ' + tx('eat'), run: () => game.eat() }
    : { key: 'fun-r', label: '🍜 ' + tx('ramen'), run: () => game.cook() }),
  tramp: () => ({ key: 'fun-t', label: '🤸 ' + tx('jump'), run: () => {
    const p = press(m.u, m.lv);
    if (p === 'flip' && m.flip >= 1) { m.flip = 0; m.flips = (m.flips + 1) % 10; game.resend(); sound((s) => s._hiss(0, 0.3, 0.06, 700, 2600)); } else if (p === 'up') { if (m.u < DIP + 0.06) grow(); else m.want = true; }
  } }) };
  function grow() { if (m.grew) return; m.grew = true; m.idle = 0; if (m.lv < TOP) { m.lv++; if (m.lv === TOP) game.bubble('🤸'); game.resend(); } }

  return {
    // The button beside a free one: what it's for.
    sitLabel: (seat) => ({ tramp: '🤸 ' + tx('hop'), foos: '⚽ ' + tx('foos'), kiln: '♨️ ' + tx('kiln'), piano: '🎹 ' + tx('piano'), massage: '💆 ' + tx('sit'), ramen: '🍜 ' + tx('sit') })[seat.fun],
    action: () => (cur && m ? ui[cur.fun]() : null),
    get open() { return piano.open || foos.open; },
    close() { if (piano.open) piano.close(); if (foos.open) foos.close(); },
    stop,
    state(st) {
      if (!cur || !m) return;
      const fn = { massage: m.on && 'm', kiln: 'k', piano: 'p', foos: m.flag, tramp: `t${m.lv}.${m.flips}` }[cur.fun];
      if (fn) st.fn = fn;
    },
    onMsg(id, msg) {
      if (typeof msg !== 'string' || !msg.startsWith('fun:')) return false;
      if (game.blocked(id)) return true;
      const list = readNotes(msg);
      if (list) { sound((s) => { for (const [n, ms] of list) strike(s.ctx, n, 0.35, ms / 1000); }); const q = game.others.players.get(id), pr = q && peers.get(q); if (pr) pr.hit = 0.3; } else if (msg.startsWith('fun:f') && foos.loaded && rival()?.id === id) foos.onMsg(msg.slice(5));
      return true;
    },
    tick(dt) {
      const seat = game.seated?.fun ? game.seated : null;
      if (cur && seat !== cur) stop();
      if (seat && !cur) begin(seat);
      for (const [q, pr] of peers) if (![...game.others.players.values()].includes(q)) { rest(pr.seat, null); peers.delete(q); } // (left in the middle of it)
      puff(cur?.fun === 'kiln' ? cur : [...peers.values()].find((p) => p.seat.fun === 'kiln')?.seat, dt);
      if (!cur) return;
      m.t += dt; m.hit -= dt;
      if (notes.length && performance.now() - notesAt > 300) { game.send(packNotes(notes)); notes = []; }
      if (cur.fun === 'massage') {
        if (m.on && m.t > MASSAGE_S) { m.on = false; buzz(0); game.bubble('😌'); game.toast(tx('massageDone')); game.resend(); }
        m.k += ((m.on ? 1 : 0) - m.k) * Math.min(1, dt * 4);
        shake(cur, game.me, m.t, m.k < 0.01 ? 0 : m.k);
        if (m.on && (m.buzz -= dt) <= 0) { m.buzz = BUZZ_S; buzz(MASSAGE[Math.floor(m.t / PROGRAMME_S) % MASSAGE.length][0]); sound((s) => s._tone(58, 0, BUZZ_S, 0.05, 'triangle')); }
      } else if (cur.fun === 'kiln') {
        if ((m.sweat -= dt) <= 0) { m.sweat = 16; game.bubble(m.t > 40 ? '🥵' : '💦'); }
      } else if (cur.fun === 'tramp') {
        m.u += dt;
        if (m.flip < 1) m.flip = Math.min(1, m.flip + dt / FLIP_S);
        if (m.u > DIP + 0.1) m.grew = false;
        if (m.u >= cycle(m.lv)) {
          m.u -= cycle(m.lv);
          if (m.want) { m.want = false; grow(); } else if (++m.idle >= 3 && m.lv > 0) { m.idle = 0; m.lv--; game.resend(); }
          buzz(12 + m.lv * 4); sound((s) => s._tone(150 + m.lv * 12, 0, 0.22, 0.07, 'sine', 90));
        }
        hop(cur, game.me, m.u, m.lv, m.flip);
      }
    },
    peer(q, dt) {
      let pr = peers.get(q);
      const fn = q.target?.fn, kind = !fn ? null : { m: 'massage', k: 'kiln', p: 'piano', t: 'tramp' }[fn[0]] || 'foos';
      if (pr && pr.seat.fun !== kind) { rest(pr.seat, q.ch); peers.delete(q); pr = null; }
      if (!kind) return;
      if (!pr) {
        const seat = seatOf(q, kind);
        if (!seat) return;
        pr = { seat, t: 0, k: 0, u: 0, lv: 0, flip: 1, flips: null, hit: 0 };
        peers.set(q, pr);
        if (kind === 'tramp') q.ch.setMoves(inAir(pr));
        if (kind === 'foos') q.ch.setMoves(() => ARMS.foos);
        if (kind === 'piano') { const o = pr; q.ch.setMoves(() => (o.hit > 0 && Math.sin(o.t * 30) > 0 ? { ...ARMS.piano, foreR: [-0.6, 0, 0], foreL: [-0.85, 0, 0] } : ARMS.piano)); }
      }
      pr.t += dt; pr.hit -= dt;
      if (kind === 'massage') { pr.k = Math.min(1, pr.k + dt * 2); shake(pr.seat, q.ch, pr.t, pr.k); }
      if (kind === 'tramp') {
        const [lv, flips] = fn.slice(1).split('.').map((v) => Math.max(0, Math.min(9, +v || 0)));
        pr.u += dt;
        if (pr.u >= cycle(pr.lv)) { pr.u -= cycle(pr.lv); pr.lv = Math.min(TOP, lv); }
        if (pr.flips != null && flips !== pr.flips) pr.flip = 0;
        pr.flips = flips;
        if (pr.flip < 1 && (pr.flip > 0 || pr.u > DIP)) pr.flip = Math.min(1, pr.flip + dt / FLIP_S);
        hop(pr.seat, q.ch, pr.u, pr.lv, pr.flip);
      }
    },
    debug: () => ({ cur, m, foos, piano, rival: rival(), peers: peers.size, watch: () => { const [q] = peers.keys(), rig = q?.ch.root.children.find((c) => c.isGroup && c.position.y > 0.02); return q ? { y: rig?.position.y || 0, rx: peers.get(q).flip < 1 ? peers.get(q).flip : 0, lv: peers.get(q).lv } : null; } }),
  };
}
