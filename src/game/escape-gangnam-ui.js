// The Gangnam escape room's screens ("the night before the auction"): what
// looking into each thing shows, the bag, the doors, the hints. The frame
// (game/escape-room.js) calls createUi(api); the rules and the answers are
// core/escape-gangnam-rules.js (signed in: supabase/123_escape_gangnam.sql).
// Everything here can be read without Korean: numbers, colours, shapes,
// clocks, money drawn as coins, notes and gold bars.
//
// Downloaded when you walk into the gallery, with the rules.
import { GRID, HOLD_MS, SHAPES, traceLight } from '../core/escape-gangnam-rules.js';
import { MODELS, live } from './escape-gangnam-closeup.js';

const STYLE = `
.gn-row { display: flex; flex-wrap: wrap; gap: 8px; justify-content: center; margin: 10px 0; }
.gn-card { min-width: 64px; padding: 8px 10px; border-radius: 12px; background: #fff; border: 2px solid #e6dfd2; text-align: center; font-weight: 800; }
.gn-card.off { opacity: .45; }
.gn-card big { display: block; font-size: 24px; }
.gn-card small { display: block; font-size: 12px; color: #6a6560; font-weight: 700; }
.gn-note { width: 46px; height: 46px; border-radius: 6px; box-shadow: 2px 3px 0 rgba(0,0,0,.18); display: grid; place-items: center; font-weight: 900; color: rgba(0,0,0,.35); }
.gn-frame { padding: 7px; border-radius: 6px; }
.gn-frame div { width: 92px; height: 70px; background: #e9e1cc; display: grid; grid-template-columns: repeat(3, 20px); place-content: center; place-items: center; gap: 2px 4px; font-size: 16px; line-height: 1; overflow: hidden; }
.gn-frame div span { width: 20px; text-align: center; }
.gn-grid { display: grid; gap: 3px; margin: 10px auto; width: max-content; padding: 10px 26px; background: #2e333a; border-radius: 12px; position: relative; }
.gn-grid button, .gn-grid span { width: 46px; height: 46px; border-radius: 8px; border: 0; font: inherit; font-size: 28px; font-weight: 900; display: grid; place-items: center; background: #444b55; color: #cfe6ee; padding: 0; }
.gn-grid button { background: #b8923a; color: #fff; box-shadow: 0 3px 0 #6b5220; cursor: pointer; }
.gn-grid .fixed { background: #5a5f66; }
.gn-grid .block { background: #d9d4c8; }
.gn-grid .red { box-shadow: inset 0 0 0 4px #ff4d4d; }
.gn-grid .lit { outline: 3px solid #fff3a0; outline-offset: -3px; }
.gn-grid .lit.redlit { outline-color: #ff4d4d; }
.gn-grid .edge { position: absolute; width: 22px; height: 22px; border-radius: 50%; display: grid; place-items: center; font-size: 15px; }
.gn-strip { width: 40px; height: 120px; border-radius: 4px; background: #efe7d2; position: relative; border: 0; padding: 0; cursor: pointer; box-shadow: 0 2px 0 rgba(0,0,0,.2); }
.gn-strip i { position: absolute; top: 0; bottom: 0; width: 7px; }
.gn-strip i.l { left: 0; } .gn-strip i.r { right: 0; }
.gn-strip.used { opacity: .3; }
.gn-slots { display: flex; gap: 2px; justify-content: center; min-height: 124px; padding: 2px; border: 2px dashed #d8c9a8; border-radius: 8px; margin: 8px 0; }
.gn-paint { display: grid; gap: 6px; justify-items: center; padding: 8px; border-radius: 12px; background: #fff; border: 2px solid #e6dfd2; }
.gn-paint canvas { width: 120px; height: 90px; border: 5px solid #c9a24a; border-radius: 3px; background: #1d2a44; }
.gn-paint.tried { opacity: .35; }
.gn-sq { display: grid; grid-template-columns: repeat(4, 40px); gap: 2px; margin: 8px auto; width: max-content; padding: 6px; background: #c9a24a; border-radius: 6px; }
.gn-sq span { width: 40px; height: 40px; display: grid; place-items: center; font-weight: 900; color: #fff; text-shadow: 0 1px 2px #000; }
.gn-clock { width: 64px; height: 64px; }
.gn-hand { font-size: 28px; }
.gn-press { display: flex; gap: 8px; justify-content: center; margin: 8px 0; }
.gn-press .on { background: #3fd07a; color: #fff; }
`;
let styled = false;

// A colour's swatch for the names the rules use.
const COLOR = { red: '#d8452f', blue: '#2f6fd6', green: '#2f8f4b', yellow: '#e3b341', purple: '#7b3fe4', orange: '#e07a1f', black: '#222', white: '#ffffff' };
const SHAPE = { circle: '●', triangle: '▲', square: '■', diamond: '◆', star: '★' };
const THING = ['🍎', '🐟', '⭐', '🌸']; // (what each small painting has in it, frame by frame)
const PALETTE = ['#c0392b', '#e67e22', '#f1c40f', '#27ae60', '#16a085', '#2980b9', '#8e44ad', '#7f5539', '#2c2c2c']; // 1-9, as on the lab's colour chart
// A swatch light enough that white text on it can't be read.
// (Yozi 2026-12-12: no move needs a second person and no clue is dealt out; a team plays as one alone does.)
const light = (hex) => { const n = parseInt(hex.slice(1), 16); return ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 > 150; };
// A lanyard colour as a card's border; a white one gets a dark rim so it shows on the white card.
const lanyard = (d, color, w) => { d.style.borderColor = COLOR[color]; d.style.borderWidth = w + 'px'; if (color === 'white') d.style.boxShadow = '0 0 0 2px #6a6560, inset 0 0 0 2px #6a6560'; };
const hhmm = (h) => `${Math.floor(h)}:${h % 1 ? '30' : '00'}`;

// The painting itself, drawn: night sky, the moon, birds, a house with lit
// windows, a tree; a copy differs in one of them (the detail the catalog shows).
function drawPainting(c, what, value, { sketch = null } = {}) {
  c.width = 240; c.height = 180;
  const g = c.getContext('2d');
  if (sketch != null) { // an X-ray film: grey, and the boat underneath if there is one
    g.fillStyle = '#1b1d20'; g.fillRect(0, 0, 240, 180);
    g.strokeStyle = 'rgba(220,230,240,.55)'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(0, 150); g.lineTo(80, 70); g.lineTo(140, 120); g.lineTo(190, 80); g.lineTo(240, 140); g.stroke();
    if (sketch) { g.strokeStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.moveTo(60, 130); g.lineTo(170, 130); g.lineTo(150, 150); g.lineTo(80, 150); g.closePath(); g.moveTo(115, 130); g.lineTo(115, 75); g.lineTo(150, 125); g.stroke(); }
    return;
  }
  g.fillStyle = '#1d2a44'; g.fillRect(0, 0, 240, 180);
  g.fillStyle = '#2d3a2a'; g.fillRect(0, 140, 240, 40);
  const moon = what === 'moon' ? value : 'full';
  g.fillStyle = '#f6e7a1';
  g.beginPath(); g.arc(190, 40, 22, 0, Math.PI * 2); g.fill();
  if (moon === 'half') { g.fillStyle = '#1d2a44'; g.fillRect(168, 16, 22, 48); }
  const birds = what === 'birds' ? value : 3;
  g.strokeStyle = '#e8e8e8'; g.lineWidth = 3;
  for (let i = 0; i < birds; i++) { const x = 30 + i * 30, y = 40 + (i % 2) * 14; g.beginPath(); g.moveTo(x - 9, y - 5); g.quadraticCurveTo(x - 4, y - 8, x, y); g.quadraticCurveTo(x + 4, y - 8, x + 9, y - 5); g.stroke(); }
  g.fillStyle = '#4a3a2e'; g.fillRect(70, 100, 80, 45);
  g.fillStyle = '#6b2732'; g.beginPath(); g.moveTo(62, 100); g.lineTo(110, 72); g.lineTo(158, 100); g.fill();
  const lit = what === 'windows' ? value : 2;
  for (let i = 0; i < 3; i++) { g.fillStyle = i < lit ? '#ffd970' : '#2a2a2a'; g.fillRect(80 + i * 24, 112, 14, 14); }
  const side = what === 'tree' ? value : 'left';
  const tx = side === 'left' ? 30 : 210;
  g.fillStyle = '#5a3d25'; g.fillRect(tx - 4, 110, 8, 32);
  g.fillStyle = '#2f5a35'; g.beginPath(); g.arc(tx, 102, 18, 0, Math.PI * 2); g.fill();
}
// A clock face with one hand pointing at h o'clock.
function drawClock(c, h) {
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#f4f2ee'; g.beginPath(); g.arc(64, 64, 60, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#7b3fe4'; g.lineWidth = 5; g.stroke();
  g.fillStyle = '#333';
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; g.fillRect(64 + Math.sin(a) * 50 - 2, 64 - Math.cos(a) * 50 - 2, 4, 4); }
  const a = (h / 12) * Math.PI * 2;
  g.strokeStyle = '#7b3fe4'; g.lineWidth = 7; g.lineCap = 'round';
  g.beginPath(); g.moveTo(64, 64); g.lineTo(64 + Math.sin(a) * 40, 64 - Math.cos(a) * 40); g.stroke();
}

export function createUi(api) {
  const { el, button, hint, t, has } = api;
  if (!styled && typeof document !== 'undefined') { const s = document.createElement('style'); s.textContent = STYLE; document.head.append(s); styled = true; }
  const T = (key, vars) => t('escape.gangnam.' + key, vars);
  const clue = (r) => r?.clue || {};
  const mineNot = () => hint('🙈 ' + T('ui.notMine'));
  const canvas = (cls) => { const c = document.createElement('canvas'); if (cls) c.className = cls; return c; };
  const card = (big, small, extra) => { const d = el('div', 'gn-card' + (extra ? ' ' + extra : '')); d.append(el('big', null, big)); if (small != null) d.append(el('small', null, small)); return d; };
  const row = (...kids) => { const d = el('div', 'gn-row'); d.append(...kids); return d; };
  // A move, then the panel drawn again.
  const doing = async (what, arg) => { const d = await api.act(what, arg); api.redraw(); return d; };
  // Two places to press, in any order and with no seconds to beat (Yozi 2026-12-12).
  function together(r, key, what, labels, arg = (i) => ({ spot: i })) {
    const s = clue(r).state?.[key] || {};
    const now = Date.now();
    const box = el('div', 'gn-press');
    labels.forEach((label, i) => {
      const fresh = s[i] && now - s[i].at < HOLD_MS;
      const b = button(fresh ? 'on' : null, (fresh ? '✋ ' : '') + label, async () => { await doing(what, arg(i)); });
      box.append(b);
    });
    return [box, hint(T('ui.togetherSolo'))];
  }
  // Pick things in order (strips, lot cards): tap to add, ⌫ to take back, ✔ to try.
  function orderPicker(items, draw, onTry) {
    const chosen = [];
    const slots = el('div', 'gn-slots'), pool = el('div', 'gn-row');
    const ok = button('primary', '✔', async () => { ok.disabled = true; await onTry(chosen.map((x) => x.id)); ok.disabled = false; });
    const back = button(null, '⌫', () => { chosen.pop(); paint(); });
    function paint() {
      slots.replaceChildren(...chosen.map((x) => draw(x, null)));
      pool.replaceChildren(...items.map((x) => {
        const n = draw(x, () => { if (!chosen.includes(x)) { chosen.push(x); api.typing(true); paint(); } });
        if (chosen.includes(x)) n.classList.add('used');
        return n;
      }));
      ok.disabled = chosen.length < items.length;
    }
    paint();
    const btns = el('div', 'esc-btns');
    btns.append(back, ok);
    return [slots, pool, btns];
  }
  const strip = (x, fn) => {
    const b = el('button', 'gn-strip');
    for (const side of ['l', 'r']) { const i = el('i', side); i.style.background = COLOR[x[side]]; if (x[side] === 'white') i.style.background = '#efe7d2'; b.append(i); }
    if (fn) b.onclick = fn;
    return b;
  };
  const money = (c) => { // a lot card's estimate: gold bars, notes, coins (or hidden: someone else's card)
    if (c.bars == null) return card('🂠', c.id);
    return card(`${'🟨'.repeat(c.bars)}${'💵'.repeat(c.notes)}${'🪙'.repeat(c.coins)}` || '—', c.id);
  };
  // The mirror floor, seen from above. view: 'vault' (turn the mirrors) or 'screen' (the lab's screen: the light shows).
  function board(r, view) {
    const b = clue(r).board;
    if (!b) return [];
    const turns = b.mirrors.map((m) => m.m);
    const lit = new Map();
    const showLight = true; // (everyone sees the light where it falls)
    if (showLight) {
      let x = -1, y = b.lamp, d = [1, 0], red = false;
      const at = new Map(b.mirrors.map((m, i) => [`${m.x},${m.y}`, turns[i]]));
      const blocks = new Set(b.blocks.map(([bx, by]) => `${bx},${by}`));
      for (let s = 0; s < 40; s++) {
        x += d[0]; y += d[1];
        if (x < 0 || y < 0 || x >= GRID || y >= GRID || blocks.has(`${x},${y}`)) break;
        if (x === b.filter[0] && y === b.filter[1]) red = true;
        lit.set(`${x},${y}`, red);
        const m = at.get(`${x},${y}`);
        if (m) d = m === '/' ? [-d[1], -d[0]] : [d[1], d[0]];
      }
    }
    const grid = el('div', 'gn-grid');
    grid.style.gridTemplateColumns = `repeat(${GRID}, 46px)`;
    for (let y = 0; y < GRID; y++) for (let x = 0; x < GRID; x++) {
      const i = b.mirrors.findIndex((m) => m.x === x && m.y === y);
      const key = `${x},${y}`;
      let c;
      if (i >= 0) {
        const m = b.mirrors[i];
        c = el(m.fixed || view === 'screen' || has(r.done, 3) ? 'span' : 'button', m.fixed ? 'fixed' : null, m.m === '/' ? '╱' : '╲');
        if (c.tagName === 'BUTTON') c.onclick = () => doing('turn', { i });
      } else c = el('span', b.blocks.some(([bx, by]) => bx === x && by === y) ? 'block' : null, '');
      if (b.filter[0] === x && b.filter[1] === y) c.classList.add('red');
      if (lit.has(key)) { c.classList.add('lit'); if (lit.get(key)) c.classList.add('redlit'); }
      grid.append(c);
    }
    const edge = (gx, gy, icon, bg) => { const d = el('i', 'edge', icon); d.style.left = `${26 + gx * 49 + 12}px`; d.style.top = `${10 + gy * 49 + 12}px`; d.style.background = bg; grid.append(d); };
    edge(-1, b.lamp, '💡', '#fff6c8');
    edge(b.sensor[0], b.sensor[1], has(r.done, 3) || (showLight && traceLight({ ...b, mirrors: b.mirrors }, turns).hit) ? '🟢' : '🔴', '#1d1c1f');
    const out = [grid];
    return out;
  }
  // The five paintings on the rack (once the light opened it).
  function rack(r) {
    const c = clue(r), s = c.state || {};
    if (!c.racks) return [hint('🔒 ' + T('ui.rackShut'))];
    const out = [];
    const wrap = el('div', 'gn-row');
    for (const p of c.racks) {
      const d = el('div', 'gn-paint' + (s.tried.includes(p.shape) ? ' tried' : ''));
      const cv = canvas();
      drawPainting(cv, c.photo?.what || 'birds', p.detail);
      d.append(cv, el('b', null, `${SHAPE[p.shape]}  📏 ${p.size[0]} × ${p.size[1]}`));
      if (s.rackOpen && !has(r.done, 6) && !s.tried.includes(p.shape)) d.append(button('primary', '🖐️ ' + T('ui.take'), () => doing('pick', { shape: p.shape })));
      wrap.append(d);
    }
    out.push(wrap);
    if (!has(r.done, 6) && !s.rackOpen && api.ready(6)) out.push(...together(r, 'p6', 'handle', ['⬅️ ' + T('ui.handle'), T('ui.handle') + ' ➡️']));
    if (!has(r.done, 6) && !api.ready(6)) out.push(hint('🖼️ ' + T('ui.notSure')));
    return out;
  }

  const holds = {
    // --- the lobby
    crate1: (r) => crateLabel(r, 0), crate2: (r) => crateLabel(r, 1),
    catalog: (r) => (clue(r).star != null ? [row(card('★', null), card(`#${clue(r).star}`, null))] : [mineNot()]),
    badges: (r) => [row(...clue(r).badges.map((b) => (b ? (() => { const d = card(`🏷️ ${b.paddle}`, `${hhmm(b.in)} – ${hhmm(b.out)}`); lanyard(d, b.color, 5); return d; })() : card('🂠', null, 'off'))))],
    // --- the office
    // (what is in a frame: one span each, three to a row. A run of emoji in one piece of text does not wrap on a phone.)
    paintings: (r) => [row(...clue(r).frames.map((f, i) => { const d = el('div', 'gn-frame'); d.style.background = COLOR[f.color]; const inner = el('div'); for (let k = 0; k < f.count; k++) inner.append(el('span', '', THING[i])); d.append(inner); return d; }))],
    desk: (r) => {
      const c = clue(r);
      const notes = row(...c.notes.map((n) => { const d = el('div', 'gn-note', n ? '' : '?'); d.style.background = n ? COLOR[n] : '#ddd'; return d; }));
      if (has(r.done, 0)) return [notes, hint('🔍 🪪 ' + T('ui.gotDesk'))];
      return [notes, ...(api.ready(0) ? api.lock({ k: 0, min: 4, max: 4 }) : [])];
    },
    carecard: (r) => (clue(r).hum != null ? [row(card('💧', null), card(`${clue(r).hum}%`, null))] : [mineNot()]),
    trash: (r) => {
      const c = clue(r);
      if (has(r.done, 2)) return photo(r);
      if (!api.ready(2)) return [hint('✂️ ' + T('ui.tooSmall'))]; // (the strips are tiny: the loupe from the desk first; said as what is seen, not what is needed: Yozi 2026-12-12)
      if (!api.hand.used('loupe')) return [hint('✂️ ' + T('ui.tooSmall')), ...(api.hand.is('loupe') ? [api.hand.useButton(() => { api.hand.markUsed('loupe'); api.hand.drop(); api.redraw(); })] : [])]; // (the loupe works from the hand: Yozi 2026-12-19)
      return [hint('✂️ ' + T('ui.strips')), ...orderPicker(c.strips, strip, (order) => doing('strips', { order }))];
    },
    // --- the hall
    'dial-temp': (r) => dial(r, 0, 18, 24, 1, '🌡️', '℃'),
    'dial-hum': (r) => dial(r, 1, 40, 60, 5, '💧', '%'),
    terminal: (r) => (has(r.done, 5) ? [hint('🚫 🏷️ ' + T('ui.banned'))] : api.ready(5) ? [hint('🏷️ → 🚫'), ...api.lock({ k: 5, min: 3, max: 3 })] : [hint('🖥️ ' + T('ui.needCctv'))]),
    // --- the vault
    grid: (r) => [...board(r, 'vault')],
    racks: rack,
    cctv: (r) => {
      const cc = clue(r).cctv || {};
      const out = [];
      out.push(row(cc.at != null ? card('📹', `🕘 ${hhmm(cc.at)}`) : card('📹', '🙈'), cc.color ? (() => { const d = card('📹', '🧍'); lanyard(d, cc.color, 6); return d; })() : card('📹', '🙈')));
      return out;
    },
    // --- the lab
    easel: (r) => {
      const c = clue(r).restore;
      const sq = (list, mirror) => {
        const g = el('div', 'gn-sq');
        for (let i = 0; i < 16; i++) {
          const j = mirror ? Math.floor(i / 4) * 4 + (3 - (i % 4)) : i;
          const v = list[j];
          const s = el('span', null, v == null ? String(c.blanks.indexOf(j) + 1) : '');
          s.style.background = v == null ? '#efe7d2' : PALETTE[v - 1];
          if (v == null) s.style.color = '#6b4a2e';
          g.append(s);
        }
        return g;
      };
      if (has(r.done, 4)) return [hint('🗄️ ✓')];
      return [hint('🖼️'), sq(c.squares, false), hint('✏️ ' + T('ui.toCabinet'))];
    },
    magnifier: (r) => { // the photo of the painting before it was damaged, pinned under the lamp: mirrored
      const c = clue(r).restore;
      if (has(r.done, 4)) return [];
      const g = el('div', 'gn-sq');
      for (let i = 0; i < 16; i++) {
        const j = Math.floor(i / 4) * 4 + (3 - (i % 4));
        const s = el('span'); s.style.background = PALETTE[c.photo[j] - 1]; g.append(s);
      }
      return [hint('🪞'), g];
    },
    colorchart: () => [row(...PALETTE.map((c, i) => { const d = card(String(i + 1), null); d.style.background = c; d.style.color = light(c) ? '#222' : '#fff'; return d; }))],
    cabinet: (r) => (has(r.done, 4) ? [hint('🎞️ ✓ ' + T('ui.films'))] : api.ready(4) ? [...api.lock({ k: 4, min: 4, max: 4 })] : [hint('🔒')]), // (the lock is on the cabinet: the easel's blanks give its numbers)
    lightbox: (r) => {
      const f = clue(r).films;
      if (!f) return [hint('🎞️ ✗')];
      return [row(...f.map((x) => { const d = el('div', 'gn-paint'); const cv = canvas(); drawPainting(cv, null, null, { sketch: x.sketch }); d.append(cv, el('b', null, SHAPE[x.shape])); return d; }))];
    },
    'curator-note': (r) => (clue(r).sketchNote === false ? [mineNot()] : [row(card('🎨', '⛵'), card('➡️', null), card('🎨', '⛰️'), card('=', null), card('✔', '🖼️'))]),
    monitor: (r) => [hint('📺 ' + T('ui.screen')), ...board(r, 'screen')],
    uv: (r) => {
      const c = clue(r);
      if (c.hands) return [row(...c.hands.map((h) => { const d = el('div', 'gn-card'); const cv = canvas('gn-clock'); drawClock(cv, h); d.append(cv); return d; }))];
      if (has(r.done, 6) && api.hand.is('painting')) return [hint('🟣'), api.hand.useButton(() => { api.hand.drop(); doing('use', { item: 'painting', target: 'uv' }); })];
      return [hint('🟣')];
    },
    // --- behind the stage
    lotboard: (r) => {
      const c = clue(r).cards;
      if (!c) return [hint('🔒')];
      if (has(r.done, 8)) return [row(...c.map(money))];
      return [...orderPicker(c, (x, fn) => { const d = money(x); d.style.cursor = 'pointer'; if (fn) d.onclick = fn; return d; }, (order) => doing('cards', { order }))];
    },
    lectern: (r) => {
      const s = clue(r).state || {};
      if (!has(r.done, 8)) return [hint('🔒 🔨')];
      if (has(r.done, 10)) return [hint('🔨 SOLD!')];
      if (s.onStage) return [button('primary', '🔨 ' + '●'.repeat(s.strikes) + '○'.repeat(3 - s.strikes), () => doing('strike'))];
      return [hint('🔨 ✓')];
    },
    safe: (r) => (has(r.done, 9) ? [hint('📜 ✓')] : api.ready(9) ? [hint('🕛🕒🕕🕘'), ...api.lock({ k: 9, min: 4, max: 4 })] : [hint('🔒')]),
    crate: (r) => {
      const s = clue(r).state || {};
      if (has(r.done, 10) || s.onStage) return [hint('📦 → 🖼️ ✓')];
      if (!api.ready(10)) return [hint('📦')]; // (empty: what goes in it is the hint's to say)
      if (!s.packed) return [button('primary', '🖼️📜🔖 → 📦 ' + T('ui.pack'), () => doing('pack'))];
      return together(r, 'p10', 'lift', ['🛒 ' + T('ui.cart'), '➡️ ' + T('ui.push')]);
    },
  };
  function crateLabel(r, i) {
    const c = clue(r).crates;
    if (!c) return [mineNot()];
    const x = c[i];
    return [row(card(`#${x.lot}`, null), card(`🌡️ ${x.temp}℃`, null), card(`📏 ${x.size[0]} × ${x.size[1]}`, null))];
  }
  function photo(r) {
    const p = clue(r).photo || {};
    if (!has(r.done, 0)) return [hint('📰 ' + T('ui.tooSmall'))];
    const out = [];
    if (p.value != null) { const cv = canvas(); drawPainting(cv, p.what, p.value); const d = el('div', 'gn-paint'); d.append(cv, el('b', null, '★')); out.push(row(d)); } else out.push(mineNot());
    if (p.size) out.push(row(card(`📏 ${p.size[0]} × ${p.size[1]}`, null)));
    return out;
  }
  // A climate dial by the vault door: set it, then press (together with the other one).
  const dialValue = {};
  function dial(r, spot, min, max, step, icon, unit) {
    if (has(r.done, 1)) return [hint('🔓 ✓')];
    if (!api.ready(1)) return [];
    const s = clue(r).state || {};
    let v = dialValue[spot] ?? s.dials?.[spot] ?? min;
    const read = el('div', 'esc-read', `${icon} ${v}${unit}`);
    const set = (d) => { v = Math.max(min, Math.min(max, v + d)); dialValue[spot] = v; read.textContent = `${icon} ${v}${unit}`; api.typing(true); };
    const btns = el('div', 'esc-btns');
    btns.append(button(null, '◀', () => set(-step)), button(null, '▶', () => set(step)));
    const pressed = s.p1?.[spot] && Date.now() - s.p1[spot].at < HOLD_MS;
    const go = button(pressed ? 'primary on' : 'primary', (pressed ? '✋ ' : '') + '🔒 ' + T('ui.setDial'), async () => {
      const d = await api.act('dial', { spot, value: v });
      if (d.wrong) api.toast('❌ ' + T('ui.dialWrong'));
      else if (!d.open && !d.error) api.toast('✋ ' + T('ui.otherDial'));
      api.typing(false);
      api.redraw();
    });
    btns.append(go);
    return [read, btns, hint(T('ui.togetherSolo'))];
  }

  // Where each puzzle's things are (hints: ✨ on them).
  const HINT_PROPS = [['paintings', 'desk'], ['crate1', 'crate2', 'catalog', 'carecard', 'dial-temp', 'dial-hum'], ['trash'], ['grid', 'monitor'], ['easel', 'magnifier', 'colorchart', 'cabinet'],
    ['badges', 'cctv', 'terminal'], ['racks', 'trash', 'crate1', 'crate2', 'lightbox', 'curator-note'], ['uv'], ['lotboard'], ['safe'], ['crate', 'lectern']];
  // What each puzzle gave, and where to go next ("check the bag").
  const SOLVED = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10'];

  const labOpen = (r) => has(r?.done || 0, 0) && api.hand.used('keycard');
  return {
    holds: (id, r) => holds[id]?.(r) || [],
    bag(r, item) {
      const d = r.done;
      let any = false;
      const add = (k, icon, key) => { if (has(d, k)) { item(icon, key); any = true; } };
      const held = (k, icon) => api.hand.holdButton(k, icon, T('item.' + k)); // (taken in hand, used where I think it goes)
      if (has(d, 0)) { item('🔍', 'loupe', ...(api.hand.used('loupe') ? [] : [held('loupe', '🔍')])); item('🪪', 'keycard', ...(api.hand.used('keycard') ? [] : [held('keycard', '🪪')])); any = true; }
      add(2, '📰', 'photo'); add(4, '🎞️', 'films');
      if (has(d, 6) && !has(d, 10) && !clue(r).state?.packed) { item('🖼️', 'painting', ...(clue(r).hands ? [] : [held('painting', '🖼️')])); any = true; }
      add(8, '🔨', 'gavel'); add(9, '📜', 'certificate');
      return any;
    },
    // The doors: the vault's (the climate dials), the lab's (the keycard), the stage's (the terminal).
    action(p, r, L) {
      const near = (q, d = 1.6) => Math.hypot(p.x - q.x, p.z - q.z) < d;
      const D = L.doors;
      if (near(D.vault) && !has(r.done, 1)) return { key: 'gn-vault', label: '🔒 ' + t('escape.locked'), run: () => api.toast('🚪 ' + T('ui.vaultLocked')) };
      if (near(D.lab) && !labOpen(r)) {
        // (the keycard opens it only from my hand: the server keeps only that it was found)
        if (has(r.done, 0) && api.hand.is('keycard')) return { key: 'gn-lab-use', label: '✋ 🪪 ' + t('escape.use'), run: () => { api.hand.markUsed('keycard'); api.hand.drop(); api.game.sfx?.door?.(); api.toast('🟢 ' + T('ui.labOpen')); } };
        return { key: 'gn-lab', label: '🔒 ' + t('escape.locked'), run: () => api.toast('🚪 ' + T('ui.labLocked')) };
      }
      if (near(D.stage) && !has(r.done, 5)) return { key: 'gn-stage', label: '🔒 ' + t('escape.locked'), run: () => api.toast('🔴 ' + T('ui.stageLocked')) };
      return null;
    },
    dress(built, r, { playing }) {
      const b = built?.escape || built; // (the frame passes the room's escape part: { layout, set })
      if (!b) return;
      if (r?.state === 'clear') { b.set({ open: { front: true, vault: true, lab: true, stage: true }, racks: true, safe: true, crate: true, out: true, beam: true }); return; }
      if (!playing || !r) { b.set({ open: { front: false, vault: false, lab: false, stage: false }, racks: false, board: null, safe: false, crate: false, out: false }); return; }
      const c = clue(r), d = r.done, me = api.atMe();
      b.set({
        open: { front: me.z > b.layout.walls[0] - 0.9, vault: has(d, 1), lab: labOpen(r), stage: has(d, 5) },
        racks: has(d, 3), board: c.board || null, turns: c.board ? c.board.mirrors.map((m) => m.m) : null,
        beam: true, safe: has(d, 9), crate: !!c.state?.onStage || has(d, 10), out: has(d, 10),
      });
    },
    // Getting out: the gavel's third stroke, the stage lights up with the crate on it, then the result.
    finale(done) {
      // Getting out: the lot on the stage under three spots, the footlights flashing, the hammer's last word.
      const b = api.built?.()?.escape || api.built?.(); // (the room's escape part)
      b?.set({ open: { front: true, vault: true, lab: true, stage: true }, racks: true, safe: true, crate: true, out: true, beam: true, show: true });
      api.game.sfx?.reveal?.();
      api.toast('🔨 SOLD!');
      setTimeout(() => api.toast('🖼️ ✨ ' + T('done.10')), 1600);
      setTimeout(() => { b?.set({ show: false }); done(); }, 4200);
    },
    solved(k) {
      if (!SOLVED.includes(String(k))) return false;
      api.toast('✓ ' + T('done.' + k));
      return true;
    },
    // The gallery's own music (core/music.js recipes; only with music on):
    // late-night cool jazz, soft keys over a walking bass and brushes; the
    // last five minutes, the same key hurried, a ticking rim and an eighth hat.
    tune: {
      id: 'escape-gangnam', bpm: 84, swing: 1.5,
      chords: [[57, 60, 64, 67], [62, 65, 69, 72], [55, 59, 62, 65], [60, 64, 67, 71]], chordVol: 0.05,
      bass: [45, 50, 43, 48], walk: true,
      kick: [], snare: [2, 6], brush: true, rim: [], hat: 'ride',
      scale: [69, 72, 74, 76, 79, 81], melodyFrom: 8, melody: 0.3, lead: 'bell',
    },
    rush: {
      id: 'escape-gangnam-rush', bpm: 132, swing: 1,
      chords: [[57, 60, 64], [58, 62, 65], [57, 61, 64], [55, 58, 62]],
      bass: [45, 46, 45, 43], octaveBass: true,
      kick: [0, 4], snare: [2, 6], rim: [3, 7], hat: 'all',
      scale: [69, 70, 72, 74, 76], melodyFrom: 8, melody: 0.35, lead: 'pluck',
    },
    // The close-ups (game/escape-gangnam-closeup.js): what each shows open, its lock, what the hand does.
    models: MODELS,
    closeup(id, r, playing) {
      const d = r?.done || 0, st = clue(r).state || {};
      const fresh = (key) => { const p = st[key] || {}, w = HOLD_MS; return p[0] && Date.now() - p[0].at < w ? 1 : 0; }; // (a second hand takes the other spot)
      const c = clue(r);
      Object.assign(live, { frames: c.frames || null, badges: c.badges || null, squares: c.restore?.squares || null, board: c.board || null });
      if (id === 'grid') live.update?.();
      const drag = (done) => ({ label: '👆 ' + t('escape.drag'), done });
      switch (id) {
        case 'desk': return { open: has(d, 0), dial: 0 };
        case 'easel': return { open: has(d, 4) };
        case 'terminal': return { open: has(d, 5), dial: 5 };
        case 'safe': return { open: has(d, 9), dial: 9 };
        case 'racks': return { open: !!st.rackOpen || has(d, 6), doing: playing && api.ready(6) && !st.rackOpen ? drag(() => doing('handle', { spot: fresh('p6') })) : null };
        case 'crate': return { open: !!st.onStage || has(d, 10), doing: playing && api.ready(10) && st.packed && !st.onStage ? drag(() => doing('lift', { spot: fresh('p10') })) : null };
        case 'lectern': return { open: has(d, 10), doing: playing && st.onStage && !has(d, 10) ? drag(() => doing('strike')) : null };
        case 'trash': return { open: has(d, 2) };
        case 'cabinet': return { open: has(d, 4), dial: 4 };
        case 'uv': return { open: has(d, 7) };
        case 'grid': return { open: has(d, 3) };
        default: return {};
      }
    },
    hintProps: (k, level) => (level >= 1 ? HINT_PROPS[k] || [] : []),
    // The first hint's line while a thing found waits in the bag for my hand.
    hintWhere(k, r) {
      const D = r?.done || 0;
      if (has(D, 0) && !api.hand.used('keycard')) return T('ui.whereCard');
      if (k === 2 && api.ready(2) && !api.hand.used('loupe')) return T('ui.whereLoupe');
      if (k === 7 && has(D, 6) && !clue(r).hands) return T('ui.whereUv');
      return null;
    },
    reveal: (k, a) => (k === 6 ? el('div', 'esc-read', SHAPE[a] || a) : null),
    shapes: SHAPES,
  };
}
