// The Moon of Seoul, when the clock runs out (Yozi 2026-12-12: "if they fail,
// the police come, hold the tiger down and put handcuffs on"): sirens and
// red-and-blue light, two officers run in to the tiger, the cuffs click, and
// the late news says who was caught. The magpies, out in the van, get the
// lights and the news. Each player sees it on their own screen.
//
// Comes with the room's own part (game/escape-jewel-ui.js), never in the first download.
import * as THREE from 'three';
import { createCharacter } from '../core/character.js';

const css = `
.jw-police { position: fixed; inset: 0; z-index: 4000; pointer-events: none; animation: jw-police .5s steps(1) infinite; }
@keyframes jw-police { 0% { background: rgba(255, 40, 40, .28); } 50% { background: rgba(50, 90, 255, .28); } }
`;
const OFFICER = { model: 'shirt-denim', pants: 'navy', shoes: 'black', head: 'cap-black', hair: 'black', hairStyle: 'short', skin: 'light' };

// A badge for the back and the chest: POLICE on navy.
function badge() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 40;
  const g = c.getContext('2d');
  g.fillStyle = '#16203c'; g.fillRect(0, 0, 128, 40);
  g.fillStyle = '#ffe14a'; g.font = '900 26px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText('POLICE', 64, 21);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshBasicMaterial({ map: tex });
}
// Two steel rings and the links between them.
function cuffs() {
  const g = new THREE.Group(), steel = new THREE.MeshStandardMaterial({ color: '#c9ced6', metalness: 0.8, roughness: 0.3 });
  const ring = new THREE.TorusGeometry(0.055, 0.013, 8, 18);
  for (const sx of [-1, 1]) { const m = new THREE.Mesh(ring, steel); m.position.x = sx * 0.085; m.rotation.y = Math.PI / 2; g.add(m); }
  const link = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.014, 0.014), steel);
  g.add(link);
  return g;
}
function siren(sfx, secs) {
  const ctx = sfx?.on === false ? null : sfx?._ctx?.();
  if (!ctx) return;
  const o = ctx.createOscillator(), gain = ctx.createGain(), t0 = ctx.currentTime;
  o.type = 'sawtooth';
  for (let i = 0; i < secs * 2; i++) { o.frequency.setValueAtTime(i % 2 ? 620 : 880, t0 + i * 0.5); }
  gain.gain.setValueAtTime(0, t0); gain.gain.linearRampToValueAtTime(0.05, t0 + 0.1); gain.gain.setValueAtTime(0.05, t0 + secs - 0.4); gain.gain.linearRampToValueAtTime(0, t0 + secs);
  o.connect(gain).connect(ctx.destination);
  o.start(t0); o.stop(t0 + secs);
}
// The picture on the news: the cuffs, and the mask on the floor.
function drawBusted(g, w, h) {
  g.fillStyle = '#1c2540'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? 'rgba(217,43,43,.35)' : 'rgba(50,90,255,.35)'; g.fillRect(i * w / 6, 0, w / 6, h * 0.34); }
  g.fillStyle = '#141a2e'; g.fillRect(0, h * 0.72, w, h * 0.28);
  g.strokeStyle = '#c9ced6'; g.lineWidth = 9;
  for (const sx of [-1, 1]) { g.beginPath(); g.arc(w / 2 + sx * 52, h * 0.5, 34, 0, 7); g.stroke(); }
  g.lineWidth = 6; g.beginPath(); g.moveTo(w / 2 - 18, h * 0.5); g.lineTo(w / 2 + 18, h * 0.5); g.stroke();
  g.save(); g.translate(w * 0.5, h * 0.84); g.rotate(-0.25);
  g.fillStyle = '#e0962f'; g.beginPath(); g.ellipse(0, 0, 44, 30, 0, 0, 7); g.fill();
  g.fillStyle = '#1b1b1f'; for (const x of [-16, 16]) { g.beginPath(); g.arc(x, -6, 6, 0, 7); g.fill(); }
  g.lineWidth = 4; g.strokeStyle = '#1b1b1f'; for (const x of [-22, 0, 22]) { g.beginPath(); g.moveTo(x, -29); g.lineTo(x, -18); g.stroke(); }
  g.fillStyle = '#fff6e0'; g.beginPath(); g.ellipse(0, 12, 16, 9, 0, 0, 7); g.fill();
  g.restore();
}

// game: { me, sfx, interior }; text(key, vars); toast(msg); who: 'tiger' (on the floor), or anyone else; names: the team.
export function playBusted(game, text, toast, { who, names }, done) {
  if (!document.getElementById('jw-police-css')) { const s = document.createElement('style'); s.id = 'jw-police-css'; s.textContent = css; document.head.append(s); }
  const flash = document.createElement('div');
  flash.className = 'jw-police';
  document.body.append(flash);
  siren(game.sfx, 4);
  toast('🚨 ' + text('ui.police'));
  const me = game.me, scene = me.root.parent, at = me.root.position.clone(), onFloor = who === 'tiger' && !!scene;
  const things = [], officers = [];
  let raf = 0, last = performance.now(), t = 0, cuffed = false, over = false;
  if (onFloor) {
    const free = (x, z) => !game.interior?.collision?.blocked(x, z, 0.3);
    const dirs = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => i * Math.PI / 4 + 0.4).filter((a) => [1, 2, 3].every((d) => free(at.x + Math.sin(a) * d, at.z + Math.cos(a) * d)));
    const pick = dirs.length >= 2 ? [dirs[0], dirs[Math.floor(dirs.length / 2)]] : [0.6, 0.6 + Math.PI];
    const mat = badge(), plate = new THREE.PlaneGeometry(0.3, 0.095);
    for (const a of pick) {
      const ch = createCharacter(OFFICER);
      const back = new THREE.Mesh(plate, mat), front = new THREE.Mesh(plate, mat);
      back.position.set(0, 1.02, -0.2); back.rotation.y = Math.PI; front.position.set(0, 1.02, 0.2); front.scale.setScalar(0.6);
      ch.root.add(back, front);
      ch.root.position.set(at.x + Math.sin(a) * 3.2, at.y, at.z + Math.cos(a) * 3.2);
      ch.root.rotation.y = a + Math.PI; // (facing the tiger)
      scene.add(ch.root);
      officers.push({ ch, a });
      things.push(ch.root);
    }
  }
  const step = () => {
    const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000);
    last = now; t += dt;
    if (onFloor) {
      me.root.position.x = at.x; me.root.position.z = at.z; // (nowhere to run)
      const k = Math.min(1, t / 1.5), far = 3.2 - (3.2 - 0.8) * k;
      for (const o of officers) { o.ch.root.position.set(at.x + Math.sin(o.a) * far, at.y, at.z + Math.cos(o.a) * far); o.ch.animate(dt, k < 1 ? 1 : 0); }
      if (k >= 1 && !cuffed) {
        cuffed = true;
        // wrists together in front, head down; each officer with a hand on the tiger's shoulder
        me.playMoves?.(() => ({ spine: [0.18, 0, 0], head: [0.3, 0, 0], armL: [-0.75, 0.22, 0], armR: [-0.75, -0.22, 0], foreL: [-0.55, 0, 0], foreR: [-0.55, 0, 0] }), 9);
        for (const o of officers) o.ch.playMoves?.(() => ({ armR: [-1.35, 0, 0], foreR: [-0.2, 0, 0] }), 9);
        const c = cuffs();
        c.position.set(0, 0.86, 0.3);
        me.root.add(c);
        things.push(c);
        game.sfx?.tock?.(1, 1500); setTimeout(() => game.sfx?.tock?.(1, 1300), 160);
        toast('⛓️ ' + text('ui.cuffed'));
      }
    }
    if (!over) raf = requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);
  const end = (box) => {
    if (over) return;
    over = true;
    cancelAnimationFrame(raf);
    box?.remove(); flash.remove();
    for (const o of things) o.removeFromParent();
    me.playMoves?.(() => ({}), 0.01);
    done();
  };
  setTimeout(() => {
    if (over) return;
    const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
    const box = el('div', 'jw-news jw-busted'), head = el('header'), main = el('main'), wrap = el('div'), body = el('div'), foot = el('footer');
    head.append(el('b', null, text('news.flash')), el('span', null, 'MODU NEWS'));
    const cv = el('canvas');
    cv.width = 300; cv.height = 360;
    drawBusted(cv.getContext('2d'), 300, 360);
    body.append(el('h1', null, text('news.bustHead')), el('p', null, text('news.bust1')), el('p', null, text('news.bust2')));
    wrap.append(cv, body);
    main.append(wrap);
    foot.append(el('span', null, `${text('news.bustTick', { names: (names || []).filter(Boolean).join(' · ') || '🐯🐦' })}   ●   ${text('news.bustHead')}   ●   `));
    box.append(head, main, foot);
    document.body.append(box);
    box.onclick = () => end(box);
    setTimeout(() => end(box), 9000);
  }, onFloor ? 4600 : 2600);
  return { get officers() { return officers.length; }, get cuffed() { return cuffed; } };
}
