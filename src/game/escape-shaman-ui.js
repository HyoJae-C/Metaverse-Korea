// Night at the Shrine's screens (신당의 밤): what each thing shows when looked
// into, the bag, the doors, and what the room shows (core/escape-shaman.js).
// The rules: core/escape-shaman-rules.js. The frame that calls this:
// game/escape-room.js (roomApi).
//
// What is written inside the house (the notes, the clients' book, the
// diary) is in Korean and Hanja on purpose: the room is for players who read
// them (Yozi 2026-12-11). Buttons, hints and the story are translated
// (escape.shaman.* in src/i18n).
import { animal } from './escape-shaman-animals.js';
import { DAYS, NUMS, ANIMALS, BRANCHES, STEMS, FIVE, SLOTS, CHARM_PROPS, MOVE_PROPS, SHOE_SPOTS, BOARDS, BOK, bokOnStroke, compose, jamo } from '../core/escape-shaman-rules.js';
import { FLAG_HEX } from '../core/escape-shaman.js';
import { MODELS } from './escape-shaman-closeup.js';
import { CARD_ART } from './escape-shaman-cards.js';

const ORD = ['첫째', '둘째', '셋째', '넷째'];
const ANIMAL_KO = ['쥐', '소', '범', '토끼', '용', '뱀', '말', '양', '원숭이', '닭', '개', '돼지'];
const ANIMAL_ICON = ['🐀', '🐂', '🐅', '🐇', '🐉', '🐍', '🐎', '🐐', '🐒', '🐓', '🐕', '🐖'];
const COLOR_KO = { blue: '청', red: '적', yellow: '황', white: '백', black: '흑' };
// The diary's riddles: each easy Hanja told in words, never named.
const STORY_PAGE = '그날 밤 굿을 끝내지 못했다. 아이는 아직 마루 끝에 신을 벗어 두고 서 있다. 누가 그 아이 이름을 불러 줄까.';
// The cycle of generation, one line each (the torn page of the book).
const CYCLE = ['木生火', '火生土', '土生金', '金生水', '水生木'];
// Easy Hanja numbers: 3 → 三, 11 → 十一, 23 → 二十三.
export const hanNum = (n) => {
  const d = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
  if (n < 10) return d[n] || '〇';
  return (n >= 20 ? d[Math.floor(n / 10)] : '') + '十' + d[n % 10];
};
const has = (done, k) => ((done >> k) & 1) === 1;

const STYLE = `
.shm-cal { display: grid; grid-template-columns: repeat(7, 1fr); gap: 2px; width: min(300px, 100%); margin: 8px auto; font-weight: 800; text-align: center; }
.shm-cal b { padding: 4px 0; background: #2a1712; color: #e9c75a; border-radius: 4px; font-family: serif; }
.shm-cal b:first-child { color: #ff8a80; }
.shm-cal span { padding: 5px 0; background: #efe6cf; color: #4a3520; border-radius: 4px; font-variant-numeric: tabular-nums; }
.shm-note { display: inline-block; margin: 4px; padding: 8px 12px; background: #fff7d6; border-radius: 4px; box-shadow: 0 2px 0 rgba(0,0,0,.15); font-weight: 900; font-size: 18px; transform: rotate(-2deg); }
.shm-gen { display: flex; gap: 5px; justify-content: center; margin: 8px 0; padding: 8px 6px; background: #4a5e7a; border-radius: 6px; }
.shm-gen i { flex: 1 1 0; max-width: 84px; padding: 3px; border-radius: 4px; }
.shm-gen svg { display: block; width: 100%; height: auto; border-radius: 2px; }
.shm-note.off { background: #ddd; color: #888; font-weight: 600; font-size: 14px; }
.shm-ring { position: relative; width: 230px; height: 230px; margin: 8px auto; border-radius: 50%; background: radial-gradient(circle closest-side, #efe6cf 93%, #4e351f 94%); }
.shm-ring span { position: absolute; width: 44px; margin: -22px 0 0 -22px; text-align: center; font-size: 13px; line-height: 1.1; font-weight: 800; color: #4a3520; }
.shm-ring span b { display: block; font-size: 20px; font-family: serif; }
.shm-ring span.top b { color: #c0392b; }
.shm-sticks { display: grid; grid-template-columns: repeat(6, 1fr); gap: 6px; margin: 8px 0; }
.shm-sticks button { padding: 14px 0 8px; border-radius: 6px 6px 2px 2px; background: #efe0b8; border: 2px solid #b89a5a; font: inherit; font-family: serif; font-size: 18px; font-weight: 900; }
.shm-sticks button.on { background: #c0392b; color: #fff; }
.shm-charm { display: grid; grid-template-columns: repeat(3, 64px); gap: 4px; justify-content: center; margin: 8px 0; }
.shm-charm button { width: 64px; height: 64px; border: 0; border-radius: 4px; background: #e9c75a; color: #b0251b; font: 900 30px serif; touch-action: manipulation; transition: transform .2s; }
.shm-charm button.num { color: rgba(176, 37, 27, .72); font-family: 'Ma Shan Zheng', 'Brush Script MT', cursive, serif; font-style: italic; text-shadow: 1px 1px 2px rgba(120, 20, 10, .5), -2px 0 0 rgba(176, 37, 27, .2); }
.shm-charm button.mark { color: rgba(176, 37, 27, .55); }
.shm-charm button.gone { background: #5a4a3a; color: transparent; }
.shm-plan { position: relative; width: 240px; height: 220px; margin: 10px auto; border: 6px solid #4e351f; background: #8a6a48; border-radius: 4px; }
.shm-plan .door { position: absolute; bottom: -8px; left: 50%; width: 50px; margin-left: -25px; height: 10px; background: #e8dcc0; }
.shm-plan .hole { position: absolute; width: 40px; height: 40px; margin: -20px 0 0 -20px; border-radius: 50%; background: #2a1f17; border: 2px dashed #c9b98a; font-size: 18px; display: grid; place-items: center; }
.shm-plan .needle { position: absolute; left: 50%; top: 50%; width: 6px; height: 80px; margin: -80px 0 0 -3px; background: linear-gradient(#c0392b 50%, #23262b 50%); transform-origin: 50% 100%; border-radius: 3px; }
.shm-plan .needle::after { content: '子'; position: absolute; top: -26px; left: -9px; font: 900 18px serif; color: #fff; }
.shm-flags { display: flex; justify-content: center; gap: 8px; margin: 6px 0; }
.shm-flags button { width: 46px; height: 46px; border-radius: 8px; border: 3px solid transparent; font: 900 18px serif; }
.shm-flags button.on { border-color: #23262b; transform: translateY(-3px); }
.shm-photo { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; margin: 8px 0; padding: 8px; background: #f4f1ea; border-radius: 4px; box-shadow: 0 3px 8px rgba(0,0,0,.25); }
.shm-photo div { min-height: 120px; background: #3a2c22; border-radius: 2px; padding: 4px; color: #efe6cf; font-size: 12px; line-height: 1.6; }
.shm-photo div.off { background: repeating-linear-gradient(45deg, #ccc, #ccc 6px, #bbb 6px, #bbb 12px); }
.shm-slip { display: flex; justify-content: center; gap: 6px; flex-wrap: wrap; margin: 8px 0; }
.shm-slip span { padding: 10px 8px; min-width: 52px; text-align: center; background: #f4ecd8; border: 1px solid #c9b98a; font: 900 20px serif; color: #2a1712; writing-mode: vertical-rl; }
.shm-slip span.off { color: transparent; background: #ddd; }
.shm-fan { margin: 8px auto; width: 240px; height: 120px; border-radius: 120px 120px 0 0; background: conic-gradient(from 270deg at 50% 100%, #efe6cf 0 18deg, #e3d4b0 18deg 36deg, #efe6cf 36deg 54deg, #e3d4b0 54deg 72deg, #efe6cf 72deg 90deg, #e3d4b0 90deg 108deg, #efe6cf 108deg 126deg, #e3d4b0 126deg 144deg, #efe6cf 144deg 162deg, #e3d4b0 162deg 180deg); display: grid; place-items: end center; padding-bottom: 6px; font-size: 40px; }
.shm-fan.folded { width: 60px; border-radius: 6px 6px 0 0; background: #efe6cf; font: 900 22px serif; color: #c0392b; writing-mode: vertical-rl; place-items: center; height: 150px; letter-spacing: 6px; }
.shm-bell { font-size: 64px; text-align: center; margin: 6px 0; cursor: pointer; user-select: none; touch-action: manipulation; }
.shm-bell.ring { animation: shm-ring .25s; }
@keyframes shm-ring { 25% { transform: rotate(-14deg); } 75% { transform: rotate(14deg); } }
.shm-counts { display: flex; justify-content: center; gap: 8px; }
.shm-counts span { min-width: 40px; padding: 6px; border-radius: 8px; background: #efe6cf; text-align: center; font-weight: 900; font-size: 20px; }
.shm-counts span.now { background: #e9c75a; }
.shm-diary { padding: 14px; background: #f4ecd8; border-left: 6px solid #8a3b32; font-family: serif; font-size: 17px; line-height: 1.7; color: #2a1712; margin: 6px 0; }
.shm-diary.off { color: #999; font-style: italic; font-family: inherit; font-size: 14px; }
.shm-tiles { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; margin: 8px 0; }
.shm-tiles button { width: 44px; height: 44px; border-radius: 8px; background: #fff; border: 2px solid #c9b98a; font: 900 22px inherit; }
.shm-tiles button.on { background: #e9c75a; }
.shm-tiles button.used { opacity: .3; }
.shm-name { display: flex; justify-content: center; gap: 14px; margin: 8px 0; }
.shm-name > div { display: grid; grid-template-columns: repeat(3, 40px); gap: 3px; padding: 6px; background: #f4ecd8; border-radius: 6px; }
.shm-name button { height: 40px; border-radius: 6px; border: 2px dashed #b89a5a; background: #fff; font: 900 20px inherit; }
.shm-name b { grid-column: 1 / 4; text-align: center; font: 900 30px serif; color: #2a1712; min-height: 36px; }
.shm-candles { display: flex; justify-content: center; gap: 10px; margin: 10px 0; }
.shm-candles button { width: 40px; height: 90px; border-radius: 6px 6px 3px 3px; border: 2px solid rgba(0,0,0,.2); position: relative; font: 900 14px serif; padding-top: 50px; }
.shm-candles button.lit::before { content: ''; position: absolute; top: -18px; left: 50%; margin-left: -7px; width: 14px; height: 22px; border-radius: 50% 50% 40% 40%; background: radial-gradient(#fff6c8, #ffb347); }
.shm-board { display: flex; justify-content: center; align-items: center; gap: 10px; margin: 8px 0; }
.shm-board b { font: 900 34px serif; color: #e9c75a; text-shadow: 0 2px 0 #2a1712; }
.shm-board button { width: 64px; height: 80px; border-radius: 8px; border: 3px dashed #c9b98a; background: #2a1f17; padding: 0; }
.shm-cards { display: grid; grid-template-columns: repeat(4, minmax(0, 72px)); gap: 6px; justify-content: center; margin: 6px 0; }
.shm-card { aspect-ratio: 104 / 128; border-radius: 8px; border: 0; padding: 4px; background: linear-gradient(#8a3b32, #5a2420); box-shadow: 0 2px 0 #2a1712; touch-action: manipulation; }
.shm-card i { display: grid; place-items: center; height: 100%; border-radius: 5px; border: 2px solid #e9c75a; background: radial-gradient(circle at 50% 40%, #fbf3df, #e8d9b5); }
.shm-card svg { width: 88%; height: auto; }
.shm-card .shm-pic { width: 100%; aspect-ratio: 240 / 228; background-size: 400% 400%; }
.shm-card i:has(.shm-pic) { background: #f7ebce; }
.shm-card.used { opacity: .3; }
.shm-board .shm-card { width: 64px; height: 80px; border-style: solid; }
.shm-bok { display: flex; flex-direction: column; gap: 4px; align-items: center; justify-content: center; margin: 6px 0; }
.shm-bok > b { font: 900 34px serif; color: #e9c75a; text-shadow: 0 2px 0 #2a1712; }
.shm-grid { position: relative; display: grid; grid-template-columns: repeat(15, 1fr); width: min(100%, 360px); aspect-ratio: 15 / 11; background: #f4ead2; border: 3px solid #2a1712; touch-action: none; }
.shm-grid i { border: 1px solid rgba(138, 118, 80, .45); }
.shm-grid i.ink { background: #1f1a17; }
.shm-grid i.on { background: rgba(179, 38, 30, .16); }
.shm-grid i.on.ink { background: #1f1a17; }
.shm-grid svg { position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; }
.shm-grid i.hot { background: rgba(179, 38, 30, .35); }
.shm-tray { display: flex; flex-wrap: wrap; gap: 10px; justify-content: center; align-items: center; padding: 10px; margin: 6px 0; border-radius: 10px; background: #2a1f17; touch-action: none; }
.shm-piece { padding: 4px; border-radius: 6px; background: #f4ead2; cursor: grab; touch-action: none; }
.shm-piece svg { display: block; pointer-events: none; }
.shm-piece.sel { outline: 3px solid #e9c75a; }
.shm-piece.gone { display: none; }
.shm-ghost { position: fixed; z-index: 60; pointer-events: none; opacity: .85; }
.shm-scare { position: fixed; inset: 0; z-index: 50; background: #000; display: grid; place-items: center; pointer-events: none; animation: shm-scare 1.6s forwards; }
.shm-scare canvas { width: min(70vw, 360px); height: auto; }
@keyframes shm-scare { 0% { opacity: 0; } 8% { opacity: 1; } 70% { opacity: 1; } 100% { opacity: 0; } }
`;

// The face in the mirror: a pale, quiet child's face, drawn (no picture to download).
function face() {
  const c = document.createElement('canvas');
  c.width = c.height = 360;
  const g = c.getContext('2d');
  g.fillStyle = '#1a140f'; g.beginPath(); g.arc(180, 180, 176, 0, Math.PI * 2); g.fill();
  const r = g.createRadialGradient(180, 170, 20, 180, 190, 150);
  r.addColorStop(0, '#d8d4c8'); r.addColorStop(1, 'rgba(60,55,50,0)');
  g.fillStyle = r; g.beginPath(); g.ellipse(180, 190, 92, 118, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#0b0907';
  g.fillRect(88, 70, 184, 60); // her bangs
  for (const x of [146, 214]) { g.beginPath(); g.ellipse(x, 182, 13, 17, 0, 0, Math.PI * 2); g.fill(); }
  g.fillRect(168, 250, 24, 4);
  return c;
}

export function createUi(api) {
  const { el, button, hint, t } = api;
  if (!document.getElementById('shm-css')) {
    const s = el('style');
    s.id = 'shm-css';
    s.textContent = STYLE;
    document.head.append(s);
  }
  const T = (key, vars) => t('escape.shaman.' + key, vars);
  const row = (...kids) => { const d = el('div', 'esc-btns'); d.append(...kids); return d; };
  // What my hands are doing, kept while the panel is redrawn.
  const local = { pull: [], turns: null, flag: null, counts: [], call: [], called: false, fanOpen: true, tile: null, blocks: [[null, null, null], [null, null, null]], candles: [], board: { gil: [], hyung: [], hwa: [] }, bok: null, darkUntil: 0, scared: false, lastDone: -1, shoeAt: 0, gateAt: 0 };
  const act = async (what, arg) => { const d = await api.act(what, arg); api.redraw(); return d; };

  // --- What each thing shows --------------------------------------------------
  const calendar = (start) => {
    const g = el('div', 'shm-cal');
    for (const d of DAYS) g.append(el('b', null, d));
    for (let i = 0; i < start; i++) g.append(el('i'));
    for (let d = 1; d <= 31; d++) g.append(el('span', null, String(d)));
    return g;
  };
  const notes = (c) => {
    const d = el('div');
    d.style.textAlign = 'center';
    for (const n of c.notes) d.append(el('span', 'shm-note', `${ORD[n.nth - 1]} ${DAYS[n.wd]}`));
    return d;
  };
  const ring = () => {
    const d = el('div', 'shm-ring');
    BRANCHES.forEach((h, i) => {
      const a = -Math.PI / 2 + (i / 12) * Math.PI * 2;
      const s = el('span', i === 0 ? 'top' : null);
      s.style.left = `${115 + Math.cos(a) * 92}px`;
      s.style.top = `${115 + Math.sin(a) * 92}px`;
      s.append(el('b', null, h), document.createTextNode(ANIMAL_ICON[i]));
      d.append(s);
    });
    return d;
  };
  const clients = (c) => {
    const d = el('div', 'shm-diary');
    d.append(el('div', null, '오늘 손님'));
    c.clients.forEach((x, i) => d.append(el('div', null, `${i + 1}. ${x.name} — ${ANIMAL_KO[x.animal]}띠`)));
    return d;
  };
  function sticks() {
    const g = el('div', 'shm-sticks');
    NUMS.forEach((h, i) => {
      const n = i + 1;
      const b = button(local.pull.includes(n) ? 'on' : null, h, () => {
        if (local.pull.includes(n)) local.pull = local.pull.filter((x) => x !== n);
        else if (local.pull.length < 3) local.pull.push(n);
        api.redraw();
      });
      g.append(b);
    });
    const go = button('primary', T('pull', { n: local.pull.length }), async () => {
      const d = await act('sticks', { pull: local.pull });
      if (d.right === false) api.toast('❌ ' + T('wrongSticks'));
      local.pull = [];
    });
    go.disabled = local.pull.length !== 3;
    return [hint('🎋 ' + T('sticksHow')), g, el('div', 'esc-read', local.pull.map((n) => NUMS[n - 1]).join(' · ') || '·'), row(go)];
  }
  function charm(c) {
    if (!c.charm) return [];
    if (!c.charm.digits) return [hint('🧩 ' + T('charmPieces', { n: c.charm.pieces }))];
    local.turns ||= [...c.charm.turn];
    const g = el('div', 'shm-charm');
    const glyph = ['', '', '', '', '', ''];
    // The three numbers on the top row, left to right; the marks below are only pattern.
    c.charm.digits.forEach((d, i) => { glyph[i] = NUMS[d - 1]; glyph[i + 3] = ['卍', '☰', '☷'][i]; });
    const done = local.turns.every((x) => x === 0);
    local.turns.forEach((turn, i) => {
      const b = button(i < 3 ? 'num' : 'mark', glyph[i], () => { local.turns[i] = (local.turns[i] + 1) % 4; api.redraw(); });
      b.style.transform = `rotate(${turn * 90}deg)`;
      g.append(b);
    });
    return [hint('🧩 ' + T(done ? 'charmDone' : 'charmTurn')), g];
  }
  function compass(c) {
    if (c.shrine?.north == null) return [];
    const p = el('div', 'shm-plan');
    p.append(el('div', 'door'));
    const n = el('div', 'needle');
    n.style.transform = `rotate(${[180, 270, 0, 90][c.shrine.north]}deg)`; // (wall 0 is the door's, at the bottom)
    p.append(n);
    return [hint('🧭 ' + T('compassHow')), p];
  }
  // The generals' painting: five panels, each general in his colour before his own sky or
  // ground (Yozi 2026-12-14: characters that name the direction are "an instruction sheet"):
  // a rooster and the rising sun (east), the sun at its highest over a short shadow (south),
  // the sun going down under a thin moon (west), the Big Dipper (north), a crossroads seen
  // from above (the middle). Nothing written.
  const SKY = {
    E: '<rect width="80" height="62" fill="#f6d9a8"/><circle cx="40" cy="50" r="15" fill="#f08a3a"/><g stroke="#f08a3a" stroke-width="2" stroke-linecap="round"><path d="M40 28V20M22 36l-6-6M58 36l6-6M15 50H8M65 50h7"/></g><path d="M0 62V48l18-14 14 12 12-16 18 18 18-10v24Z" fill="#6f8f5a"/><path d="M12 58q2-8 8-8l-2-4 4 2 1-4 2 4 4-1-3 4q5 3 3 9Z" fill="#fff" stroke="#3a2418" stroke-width="1.2"/><path d="M20 47l3-2 1 3Z" fill="#c0392b"/><path d="M26 51l4 1-4 1Z" fill="#e2b93b"/>',
    S: '<rect width="80" height="62" fill="#cfe6f2"/><circle cx="40" cy="14" r="9" fill="#f5c518"/><g stroke="#f5c518" stroke-width="2" stroke-linecap="round"><path d="M40 1v-2M24 14h-5M56 14h5M29 4l-3-3M51 4l3-3M29 24l-3 3M51 24l3 3M40 27v4"/></g><rect y="50" width="80" height="12" fill="#d8c08a"/><path d="M40 50V36" stroke="#6e4a2c" stroke-width="3"/><circle cx="40" cy="33" r="8" fill="#5f8f4a"/><ellipse cx="40" cy="52" rx="7" ry="2" fill="#8a7a55"/>',
    W: '<rect width="80" height="62" fill="#e88a5a"/><rect y="20" width="80" height="14" fill="#d9683f"/><rect y="34" width="80" height="12" fill="#b84a34"/><path d="M24 46a16 16 0 0 1 32 0Z" fill="#ffd36b"/><rect y="46" width="80" height="16" fill="#3a2f4a"/><path d="M30 50h20M34 54h12M37 58h6" stroke="#ffd36b" stroke-width="1.5" stroke-linecap="round"/><path d="M64 8a8 8 0 1 0 6 13a6.5 6.5 0 1 1-6-13Z" fill="#fff7d6"/><path d="M10 14q3-3 6 0q3-3 6 0M16 24q2-2 4 0q2-2 4 0" fill="none" stroke="#3a2418" stroke-width="1.3"/>',
    N: '<rect width="80" height="62" fill="#1b2140"/><g fill="#fff7d6"><circle cx="10" cy="20" r="2.2"/><circle cx="22" cy="14" r="2.2"/><circle cx="34" cy="18" r="2.2"/><circle cx="45" cy="26" r="2.2"/><circle cx="47" cy="40" r="2.2"/><circle cx="64" cy="42" r="2.2"/><circle cx="66" cy="27" r="2.2"/></g><path d="M10 20L22 14 34 18 45 26 47 40 64 42 66 27 45 26" fill="none" stroke="#8fa0d8" stroke-width="1"/><g fill="#8fa0d8"><circle cx="70" cy="8" r="1"/><circle cx="6" cy="44" r="1"/><circle cx="28" cy="50" r="1"/><circle cx="56" cy="10" r="1"/></g><path d="M0 62V56l20-6 22 5 20-6 18 5v6Z" fill="#0d1124"/>',
    C: '<rect width="80" height="62" fill="#7f9a5c"/><rect x="31" width="18" height="62" fill="#d8c08a"/><rect y="22" width="80" height="18" fill="#d8c08a"/><circle cx="40" cy="31" r="10" fill="#e2b93b" stroke="#8a6a22" stroke-width="1.5"/><circle cx="40" cy="31" r="3" fill="#8a6a22"/><g fill="#5f7a44"><circle cx="12" cy="10" r="5"/><circle cx="68" cy="10" r="5"/><circle cx="12" cy="52" r="5"/><circle cx="68" cy="52" r="5"/></g>',
  };
  function generals(c) {
    if (!c.shrine?.generals) return [];
    const d = el('div', 'shm-gen');
    for (const f of FIVE) {
      const hex = FLAG_HEX[f.color], line = f.color === 'black' ? '#8a8f99' : '#3a2418';
      const s = el('i');
      s.style.background = hex;
      s.innerHTML = `<svg viewBox="0 0 80 124" aria-hidden="true"><rect width="80" height="124" fill="#efe6cf"/>${SKY[f.dir]}<path d="M0 62H80" stroke="#3a2418" stroke-width="1.5"/>`
        + `<path d="M18 124Q18 88 40 86Q62 88 62 124Z" fill="${hex}" stroke="${line}" stroke-width="2"/><path d="M40 88V124" stroke="${line}" stroke-width="1.2"/>`
        + `<circle cx="40" cy="78" r="10" fill="#f2c9a0" stroke="#3a2418" stroke-width="2"/><path d="M29 73Q40 60 51 73Z" fill="${hex}" stroke="${line}" stroke-width="2"/><circle cx="40" cy="64" r="2.5" fill="#c0392b"/>`
        + `<circle cx="36.500" cy="78" r="1.2" fill="#3a2418"/><circle cx="43.500" cy="78" r="1.2" fill="#3a2418"/><path d="M34 83Q40 87 46 83" fill="none" stroke="#3a2418" stroke-width="1.2"/><path d="M66 124V84" stroke="#6e4a2c" stroke-width="2.5"/><path d="M66 78l-3 8h6Z" fill="#9aa0a6" stroke="#3a2418"/></svg>`;
      d.append(s);
    }
    return [d];
  }
  const SLOT_POS = [[50, 84], [16, 50], [50, 16], [84, 50], [50, 50]]; // (% left, % top on the plan: a cross like the holes in the floor, the door's wall at the bottom)
  function flags(c) {
    const p = el('div', 'shm-plan');
    p.append(el('div', 'door'));
    const planted = c.shrine?.flags || {};
    SLOTS.forEach((_, s) => {
      const h = el('button', 'hole');
      h.style.left = SLOT_POS[s][0] + '%';
      h.style.top = SLOT_POS[s][1] + '%';
      const i = Object.keys(planted).find((k) => planted[k] === s);
      if (i != null) { h.style.background = FLAG_HEX[FIVE[i].color]; h.textContent = '🚩'; }
      h.onclick = async () => {
        if (local.flag == null) { api.toast(T('pickFlag')); return; }
        const d = await act('flag', { i: local.flag, slot: s });
        if (d.fell) { api.toast('💨 ' + T('flagsFell')); local.flag = null; }
        else if (d.open) api.toast('🚩 ' + T('flagsStand'));
      };
      p.append(h);
    });
    const pick = el('div', 'shm-flags');
    FIVE.forEach((f, i) => {
      const b = button(local.flag === i ? 'on' : null, COLOR_KO[f.color], () => { local.flag = i; api.redraw(); });
      b.style.background = FLAG_HEX[f.color];
      b.style.color = f.color === 'white' || f.color === 'yellow' ? '#2a1712' : '#fff';
      pick.append(b);
    });
    return [hint('🚩 ' + T('flagsHow')), pick, p];
  }
  // The photo she took of the shrine: three parts, what stood where.
  const PART = (x) => (x < -2 ? 0 : x < 2 ? 1 : 2);
  function photo(c, layout) {
    const g = el('div', 'shm-photo');
    [0, 1, 2].forEach((part) => {
      const d = el('div', c.photo[part] == null ? 'off' : null);
      if (c.photo[part] != null) {
        for (const id of MOVE_PROPS) {
          const q = layout.props.find((p) => p.id === id);
          if (q && PART(q.x) === part) d.append(el('div', null, '• ' + T('prop.' + id + '.short')));
        }
      }
      g.append(d);
    });
    return g;
  }
  function slip(c) {
    const s = c.slip || {};
    const g = el('div', 'shm-slip');
    const parts = [s.year ? STEMS[s.year[0]] + BRANCHES[s.year[1]] + '年' : null, s.month ? hanNum(s.month) + '月' : null, s.day ? hanNum(s.day) + '日' : null, s.si != null ? BRANCHES[s.si] + '時' : null];
    for (const x of parts) g.append(el('span', x ? null : 'off', x || '〇〇'));
    return g;
  }
  const hourTable = () => {
    const d = el('div', 'esc-table');
    for (let i = 0; i < 12; i += 3) {
      const r = el('div');
      for (let j = i; j < i + 3; j++) r.append(el('span', null, `${BRANCHES[j]}時 ${String((23 + 2 * j) % 24).padStart(2, '0')}~${String((25 + 2 * j) % 24).padStart(2, '0')}`));
      d.append(r);
    }
    return d;
  };
  function fan(c) {
    if (!c.fan) return [];
    const f = el('div', 'shm-fan' + (local.fanOpen ? '' : ' folded'), local.fanOpen ? '🌸' : c.fan.map((n) => NUMS[n - 1]).join(''));
    return [f, row(button(null, local.fanOpen ? T('fold') : T('unfold'), () => { local.fanOpen = !local.fanOpen; api.redraw(); }))];
  }
  function bell() {
    const b = el('div', 'shm-bell', '🔔');
    if (local.counts.length === 0) local.counts = [0];
    b.onclick = () => {
      local.counts[local.counts.length - 1] += 1;
      b.classList.remove('ring'); void b.offsetWidth; b.classList.add('ring');
      api.game.sfx?.tock?.();
      api.redraw();
    };
    const counts = el('div', 'shm-counts');
    for (let i = 0; i < 4; i++) counts.append(el('span', i === local.counts.length - 1 ? 'now' : null, local.counts[i] != null ? String(local.counts[i]) : '·'));
    const next = button(null, T('rest'), () => { if (local.counts.length < 4 && local.counts.at(-1) > 0) { local.counts.push(0); api.redraw(); } });
    const again = button(null, T('again'), () => { local.counts = [0]; api.redraw(); });
    const go = button('primary', T('ringDone'), async () => {
      const d = await act('bell', { counts: local.counts });
      if (d.right === false) api.toast('🔕 ' + T('bellWrong'));
      local.counts = [0];
    });
    go.disabled = local.counts.length !== 4 || local.counts.at(-1) === 0;
    return [hint('🔔 ' + T('bellHow')), b, counts, row(next, again, go)];
  }
  // How the grandmother called the child: two runs of the bell, different every game
  // (from the name's tiles, so the whole team reads the same line). Ringing it so
  // brings her shadow to the paper door, where she writes the name's two Hanja
  // (game/escape-shaman-cut.js). It only shows what the diary's pages already hold.
  const callOf = (c) => { const n = [...c.diary.tiles.join('')].reduce((a, ch) => (a * 31 + ch.codePointAt(0)) % 9973, 7); return [2 + (n % 3), 1 + ((n >> 3) % 3)]; };
  const calledKey = (c) => 'mk.shm.called.' + c.diary.tiles.join('');
  const called = (c) => { try { return sessionStorage.getItem(calledKey(c)) === '1'; } catch { return local.called; } };
  function diary(c) {
    if (!c.diary) return [];
    const out = [el('div', 'shm-diary', STORY_PAGE)];
    const [a, b] = callOf(c), KO = ['', '한', '두', '세', '네'];
    out.push(el('div', 'shm-diary', `그 아이를 부를 때면 나는 방울을 ${KO[a]} 번 흔들고, 숨을 한 번 쉬고, 다시 ${KO[b]} 번 흔들었다. 그러면 어디서든 달려왔다.`));
    const hanja = c.diary.pages.filter((p) => p !== 'story');
    if (called(c) || local.called) {
      out.push(el('div', 'shm-diary', `창호지에 젖은 손가락으로 쓴 두 글자가 남아 있다.  ${hanja.join(' ')}`));
    } else {
      const bell = el('div', 'shm-bell', '🔔');
      if (local.call.length === 0) local.call = [0];
      bell.onclick = () => {
        local.call[local.call.length - 1] += 1;
        bell.classList.remove('ring'); void bell.offsetWidth; bell.classList.add('ring');
        api.game.sfx?.tock?.();
        api.redraw();
      };
      const counts = el('div', 'shm-counts');
      for (let i = 0; i < 2; i++) counts.append(el('span', i === local.call.length - 1 ? 'now' : null, local.call[i] != null ? String(local.call[i]) : '·'));
      const next = button(null, T('rest'), () => { if (local.call.length < 2 && local.call.at(-1) > 0) { local.call.push(0); api.redraw(); } });
      const again = button(null, T('again'), () => { local.call = [0]; api.redraw(); });
      const go = button('primary', T('ringDone'), async () => {
        const ok = local.call[0] === a && local.call[1] === b;
        local.call = [0];
        if (!ok) { api.toast('🔕 …'); api.redraw(); return; }
        local.called = true;
        try { sessionStorage.setItem(calledKey(c), '1'); } catch { /* private mode */ }
        api.close?.();
        const { playGranny } = await import('./escape-shaman-cut.js');
        playGranny(hanja, '할머니가 그 아이의 이름을 적어 주었다.', api.game.sfx, () => api.redraw());
      });
      go.disabled = local.call.length !== 2 || local.call.at(-1) === 0;
      out.push(hint('🔔 방울을 들고 할머니처럼 흔들어 본다.'), bell, counts, row(next, again, go));
    }
    if (c.born) out.push(el('div', 'shm-diary', `그 아이는 ${DAYS[c.born.day]}요일에 태어났다.`));
    return out;
  }
  function nameBoard(c) {
    const tiles = c.diary.tiles;
    const used = local.blocks.flat().filter((x) => x != null);
    const tb = el('div', 'shm-tiles');
    tiles.forEach((j, i) => {
      const b = button(local.tile === i ? 'on' : used.includes(i) ? 'used' : null, j, () => { if (!used.includes(i)) { local.tile = i; api.redraw(); } });
      tb.append(b);
    });
    const board = el('div', 'shm-name');
    local.blocks.forEach((blk, s) => {
      const d = el('div');
      const shown = blk.map((i) => (i == null ? '' : tiles[i]));
      d.append(el('b', null, shown[0] && shown[1] ? compose(shown) || '?' : ''));
      blk.forEach((i, part) => {
        const b = button(null, i == null ? ['초', '중', '종'][part] : tiles[i], () => {
          if (local.tile != null) { blk[part] = local.tile; local.tile = null; } else blk[part] = null;
          api.redraw();
        });
        if (i == null) b.style.color = '#c9b98a';
        d.append(b);
      });
      board.append(d);
    });
    const go = button('primary', T('setName'), async () => {
      const blocks = local.blocks.map((b) => b.map((i) => (i == null ? '' : tiles[i])).filter((x, k) => k < 2 || x));
      const d = await act('name', { blocks });
      if (d.right === false) api.toast('… ' + T('nameWrong'));
      else if (d.right) scare();
    });
    go.disabled = local.blocks.some((b) => b[0] == null || b[1] == null);
    return [hint('🪧 ' + T('nameHow')), tb, board, row(go)];
  }
  function candles(c) {
    const g = el('div', 'shm-candles');
    FIVE.forEach((f) => {
      const on = local.candles.includes(f.color) || c.born?.lit;
      const b = button(on ? 'lit' : null, f.hanja, () => {
        if (c.born?.lit || local.candles.includes(f.color)) return;
        local.candles.push(f.color);
        api.redraw();
      });
      b.style.background = FLAG_HEX[f.color];
      b.style.color = f.color === 'white' || f.color === 'yellow' ? '#2a1712' : '#fff';
      g.append(b);
    });
    if (c.born?.lit) return [g, hint('🕯️ ' + T('litGoYard'))];
    const go = button('primary', T('candlesDone'), async () => {
      const d = await act('candles', { order: local.candles });
      if (d.right === false) api.toast('💨 ' + T('candlesOut'));
      else api.toast('🕯️ ' + T('litGoYard'));
      local.candles = [];
    });
    go.disabled = local.candles.length !== 5;
    return [hint('🕯️ ' + T('candlesHow')), g, row(button(null, T('again'), () => { local.candles = []; api.redraw(); }), go)];
  }
  function cycleLines(c) {
    if (!c.born) return [];
    const d = el('div', 'esc-table');
    c.born.lines.forEach((x) => { const r = el('div'); r.append(el('span', null, x == null ? '……' : CYCLE[x])); d.append(r); });
    return [hint('📖 ' + T('tornPage')), d];
  }
  // A fortune board (길 or 흉): sixteen picture cards, two places on the board.
  // Board 길's cards are painted pictures (Yozi 2026-12-13): one 4×4 sheet in public/assets/escape,
  // fetched the first time the board opens.
  const PICS = BOARDS.gil.cards;
  const PIC_URL = (import.meta.env.BASE_URL || '/') + 'assets/escape/shaman-gil.webp';
  const cardFace = (id) => {
    const b = el('i');
    const n = PICS.indexOf(id);
    if (n >= 0) {
      const p = el('span', 'shm-pic');
      p.style.backgroundImage = `url(${PIC_URL})`;
      p.style.backgroundPosition = `${(n % 4) * 100 / 3}% ${Math.floor(n / 4) * 100 / 3}%`;
      b.append(p);
    } else b.innerHTML = `<svg viewBox="0 0 100 106" aria-hidden="true">${CARD_ART[id]}</svg>`;
    return b;
  };
  function fortune(id) {
    const B = BOARDS[id], on = local.board[id];
    const top = el('div', 'shm-board');
    top.append(el('b', null, { gil: '길', hyung: '흉', hwa: '화' }[id]));
    for (let i = 0; i < 2; i++) {
      const c = on[i];
      const s = c ? button('shm-card', '', () => { on.splice(i, 1); api.redraw(); }) : el('button');
      if (c) { s.replaceChildren(cardFace(c)); s.ariaLabel = c; }
      top.append(s);
    }
    const g = el('div', 'shm-cards');
    for (const c of B.cards) {
      const b = button('shm-card' + (on.includes(c) ? ' used' : ''), '', () => {
        if (on.includes(c) || on.length >= 2) return;
        on.push(c);
        api.game.sfx?.tock?.();
        api.redraw();
      });
      b.replaceChildren(cardFace(c));
      b.ariaLabel = c;
      g.append(b);
    }
    const go = button('primary', T('boardGo'), async () => {
      const d = await act('board', { board: id, cards: [...on] });
      local.board[id] = [];
      if (d?.error === 'wait') api.toast('⏳ ' + T('boardWait'));
      else if (d?.wrong) api.toast('🌀 ' + T('boardWrong'));
      else if (d?.got) { api.game.sfx?.reveal?.(); api.toast({ gil: '🪭 ' + T('altarFan'), hyung: '🚪 ' + T('innerOpen'), hwa: '🪧 ' + T('tabletFree') }[id]); }
      api.redraw();
    });
    go.disabled = on.length !== 2;
    return [hint('🎴 ' + T('boardHow')), top, g, row(go)];
  }
  // The page of a book of radicals in the mother-of-pearl cabinet: twenty parts, three of them 禍福's.
  const RADICALS = [['夋', '천천히 걸을 준', '俊 峻'], ['礻 (示)', '보일 시 · 신에게 올리는 제단 모양', '神 祭 福'], ['攸', '바 유', '修 悠'], ['冓', '얽을 구', '構 講'], ['堇', '진흙 근', '勤 謹'],
    ['咼', '입 비뚤어질 와 · 입이 한쪽으로 삐뚤어짐', '禍 過 鍋'], ['侖', '둥글 륜', '論 輪'], ['屰', '거스를 역', '逆'], ['甬', '길 용', '通 勇'], ['戔', '쌓일 전', '錢 殘'],
    ['襄', '도울 양', '讓 壤'], ['畐', '가득할 복 · 배 불룩한 술독 모양', '福 富 副'], ['睘', '놀라서 볼 경', '環 還'], ['夌', '언덕 릉', '陵'], ['叚', '빌 가', '假 暇'],
    ['肙', '장구벌레 연', '絹 捐'], ['嗇', '아낄 색', '牆'], ['臽', '함정 함', '陷'], ['啇', '밑동 적', '適 敵'], ['彖', '판단할 단', '緣']];
  const okpyeon = () => {
    const d = el('div', 'esc-table');
    for (const [h, m, e] of RADICALS) { const r = el('div'); r.append(el('span', null, `${h}  ${m}  (${e})`)); d.append(r); }
    return d;
  };
  // Board 복: ink blocks dragged up onto the grid (or tapped, then a cell tapped); a tap turns a block.
  const line = (n, v) => Array.from({ length: n }, (_, i) => (v ? [0, i] : [i, 0]));
  const frame = (w, h, mx, my) => { const o = []; for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) if (!x || !y || x === w - 1 || y === h - 1 || x === mx || y === my) o.push([x, y]); return o; };
  const PIECES = [line(3), line(7), line(8, true), line(2, true), line(2, true), line(7), frame(5, 3), frame(7, 5, 3, 2),
    frame(7, 3), frame(5, 5, -1, 2), [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2]], line(9), [[0, 0], [1, 0], [2, 0], [2, 1], [2, 2]], [[0, 0]], line(5)]; // (the last seven are decoys: a wide 口, 日, 十, a long bar, ㄱ, a dot, a bar of five)
  // Each piece is an animal of the twelve (game/escape-shaman-animals.js); the frames are flocks of sheep.
  const KIND = ['snake', 'snake', 'dragon', 'rabbit', 'rabbit', 'snake', 'pen', 'pen', 'pen', 'pen', 'rooster', 'snake', 'monkey', 'mouse', 'snake'];
  const HUE = ['#7a9a2e', '#4f8a3c', '#2f6fa8', '', '', '#3c7a6a', '', '', '', '', '', '#8a5a3c', '#9a6a34', '', '#5a7a8a'];
  const PX = 16; // (a cell of a piece in the tray)
  const turn = (cells, r) => {
    let c = cells;
    for (let i = 0; i < r; i++) c = c.map(([x, y]) => [-y, x]);
    const mx = Math.min(...c.map((q) => q[0])), my = Math.min(...c.map((q) => q[1]));
    return c.map(([x, y]) => [x - mx, y - my]);
  };
  function bok() {
    const B = (local.bok ||= { rot: PIECES.map((p) => (p.length > 1 ? Math.floor(Math.random() * 4) : 0)), order: PIECES.map((_, i) => i).sort(() => Math.random() - 0.5), at: {}, sel: null });
    const cellsOf = (i, [ax, ay]) => turn(PIECES[i], B.rot[i]).map(([x, y]) => [x + ax, y + ay]);
    const owner = new Map();
    for (const [i, at] of Object.entries(B.at)) for (const [x, y] of cellsOf(+i, at)) owner.set(x + ',' + y, +i);
    const fits = (i, at) => cellsOf(i, at).every(([x, y]) => x >= 0 && y >= 0 && x < BOK.w && y < BOK.h && (!owner.has(x + ',' + y) || owner.get(x + ',' + y) === i));
    const place = (i, at) => { if (!fits(i, at)) { api.toast(T('bokNoRoom')); return; } B.at[i] = at; B.sel = null; api.game.sfx?.tock?.(); api.redraw(); };
    const grid = el('div', 'shm-grid');
    for (let y = 0; y < BOK.h; y++) for (let x = 0; x < BOK.w; x++) {
      const k = x + ',' + y;
      const c = el('i', [owner.has(k) && 'on', BOK.inked.includes(k) && 'ink'].filter(Boolean).join(' ') || null); // (a block over an inked cell keeps the ink showing, ringed)
      c.dataset.cell = k;
      c.onclick = () => {
        if (owner.has(k)) { delete B.at[owner.get(k)]; api.redraw(); } // (a placed block back to the tray)
        else if (B.sel != null) place(B.sel, [x, y]);
      };
      grid.append(c);
    }
    grid.insertAdjacentHTML('beforeend', `<svg viewBox="0 0 ${BOK.w} ${BOK.h}">${Object.entries(B.at).map(([i, at]) => animal(KIND[i], HUE[i], cellsOf(+i, at))).join('')}</svg>`);
    const cellAt = (cx, cy) => {
      const r = grid.getBoundingClientRect();
      return [Math.floor(((cx - r.left) / r.width) * BOK.w), Math.floor(((cy - r.top) / r.height) * BOK.h)];
    };
    const tray = el('div', 'shm-tray');
    for (const i of B.order) {
      const cells = turn(PIECES[i], B.rot[i]);
      const w = Math.max(...cells.map((q) => q[0])) + 1, h = Math.max(...cells.map((q) => q[1])) + 1;
      const d = el('div', 'shm-piece' + (B.sel === i ? ' sel' : '') + (B.at[i] ? ' gone' : ''));
      d.dataset.piece = i;
      d.dataset.rot = B.rot[i];
      d.innerHTML = `<svg viewBox="0 0 ${w} ${h}" width="${w * PX}" height="${h * PX}">${animal(KIND[i], HUE[i], cells)}</svg>`;
      // A tap turns it (and picks it); a drag carries it onto the grid.
      d.onpointerdown = (e) => {
        e.preventDefault();
        const r0 = d.getBoundingClientRect();
        const grab = [Math.floor((e.clientX - r0.left - 4) / PX), Math.floor((e.clientY - r0.top - 4) / PX)];
        let ghost = null;
        const move = (m) => {
          if (!ghost && Math.hypot(m.clientX - e.clientX, m.clientY - e.clientY) < 8) return;
          if (!ghost) { ghost = d.cloneNode(true); ghost.classList.add('shm-ghost'); document.body.append(ghost); }
          ghost.style.left = m.clientX - (e.clientX - r0.left) + 'px';
          ghost.style.top = m.clientY - (e.clientY - r0.top) + 'px';
        };
        const up = (u) => {
          removeEventListener('pointermove', move);
          removeEventListener('pointerup', up);
          if (!ghost) { if (B.sel === i && PIECES[i].length > 1) B.rot[i] = (B.rot[i] + 1) % 4; B.sel = i; api.redraw(); return; }
          ghost.remove();
          const [cx, cy] = cellAt(u.clientX, u.clientY);
          if (cx >= 0 && cy >= 0 && cx < BOK.w && cy < BOK.h) place(i, [cx - grab[0], cy - grab[1]]);
        };
        addEventListener('pointermove', move);
        addEventListener('pointerup', up);
      };
      tray.append(d);
    }
    const top = el('div', 'shm-bok');
    top.append(el('b', null, '복'), grid);
    const go = button('primary', T('bokGo'), async () => {
      const d = await act('bok', { cells: [...owner.keys()] });
      if (d?.error === 'wait') api.toast('⏳ ' + T('boardWait'));
      else if (d?.wrong) { // (pieces lying on a stroke stay; the rest go back to the box)
        for (const [i, at] of Object.entries(B.at)) if (!bokOnStroke(cellsOf(+i, at).map(([x, y]) => x + ',' + y))) delete B.at[i];
        api.toast('🌀 ' + T('bokWrong'));
      }
      else if (d?.got) { api.game.sfx?.reveal?.(); api.toast('📜 ' + T('bokDone')); }
      api.redraw();
    });
    go.disabled = !owner.size;
    return [hint('📜 ' + T('bokPaper')), hint('🧱 ' + T('bokHow')), top, tray, row(button(null, T('again'), () => { B.at = {}; B.sel = null; api.redraw(); }), go)];
  }
  function scare() {
    if (local.scared) return;
    local.scared = true;
    const s = el('div', 'shm-scare');
    s.append(face());
    document.body.append(s);
    api.game.sfx?.bump?.();
    setTimeout(() => s.remove(), 1700);
  }

  const ready = (k) => api.ready(k);
  const holds = (id, r) => {
    const c = r.clue || {}, D = r.done;
    switch (id) {
      case 'calendar': return [calendar(c.calendar.start)];
      case 'fortuneTable': return [notes(c), ...(ready(0) ? [hint('🔒 ' + T('drawerLock')), ...api.lock({ k: 0, min: 4, max: 8 })] : [hint('✓ ' + T('drawerOpen'))])];
      case 'zodiac': return [ring()];
      case 'sticks': return ready(1) ? sticks() : has(D, 1) ? [hint('✓ ' + T('sticksDone'))] : [hint(T('sticksLater'))];
      case 'wardrobe':
        if (c.used?.wardrobe) return [hint('✓ ' + T('wardrobeOpen'))];
        if (!has(D, 1)) return [hint('🔒 ' + T('wardrobeShut'))];
        return [hint('🔒 ' + T('wardrobeKey')), row(button('primary', '🗝️ ' + T('useKey'), async () => {
          const d = await act('use', { what: 'wardrobe' });
          if (d?.got) api.toast('🧧 ' + T('wardrobeGot') + ' ' + T('checkBag'));
        }))];
      case 'shrineDoor':
        if (!has(D, 1)) return [hint('🔒 ' + T('doorDial'))];
        return ready(2) ? [hint('🔒 ' + T('doorDial')), ...api.lock({ k: 2, min: 3, max: 3, keys: NUMS.slice(0, 9).map((h, i) => [String(i + 1), h]) })] : [hint('✓')];
      case 'generals': return generals(c);
      case 'compass': return compass(c);
      case 'flags': return ready(3) ? flags(c) : has(D, 3) ? [hint('✓ ' + T('flagsStand'))] : [];
      case 'book': return [hourTable(), ...cycleLines(c)];
      case 'chest': return ready(5) ? [hint('🔒 ' + T('chestLock')), ...api.lock({ k: 5, min: 6, max: 6 })] : has(D, 5) ? [hint('✓ ' + T('chestOpen'))] : [hint('🔒 ' + T('chestLock'))];
      case 'bell': return ready(6) ? bell() : has(D, 6) ? [hint('✓ ' + T('bellDone'))] : [];
      case 'altar':
        if (ready(9) || has(D, 8)) return candles(c);
        if (!has(D, 3)) return [];
        return c.used?.altar ? [hint('✓ ' + T('altarDrawer'))] : [hint('🎴 ' + T('altarBoard')), ...fortune('gil')];
      case 'innerBoard':
        if (c.used?.inner) return [hint('✓ ' + T('innerOpen'))];
        return has(D, 6) ? fortune('hyung') : [hint('🔒 ' + T('door2Shut'))];
      case 'mirror': return has(D, 8) ? [hint('🪞 ' + T('mirrorAfter'))] : [];
      case 'diary': return has(D, 7) ? diary(c) : has(D, 5) ? [hint('🔒 ' + T('diaryLocked'))] : [];
      case 'tablet':
        if (has(D, 8)) return [hint('🪧 ' + T('nameSet'))];
        if (!ready(8) || !c.diary) return [];
        return c.used?.hwa ? nameBoard(c) : [hint('🎴 ' + T('tabletBoard')), ...fortune('hwa')];
      case 'jagae': return [hint('📖 ' + T('okpyeon')), okpyeon()];
      case 'circle':
        if (!has(D, 8)) return [];
        if (c.born?.lit && !c.used?.bok) return bok();
        return [hint('⭕ ' + T('circleHow'))];
      default: return [];
    }
  };
  // On looking in: searching the room (charm pieces, what moved, the shoes).
  const look = async (id, r) => {
    const D = r.done;
    const try1 = CHARM_PROPS.includes(id) || (MOVE_PROPS.includes(id) && has(D, 3)) || (SHOE_SPOTS.includes(id) && has(D, 6) && !has(D, 7));
    if (!try1 || (r.clue?.found || []).includes(id)) return SHOE_SPOTS.includes(id) && has(D, 6) ? '👞 ' + T('grownShoes') : null;
    const d = await api.act('search', { prop: id });
    if (!d.got) return SHOE_SPOTS.includes(id) ? '👞 ' + T('grownShoes') : MOVE_PROPS.includes(id) ? T('inPlace') : null;
    api.game.sfx?.reveal?.();
    if (d.piece === 'charm') return '🧩 ' + T('foundCharm', { n: (r.clue?.charm?.pieces ?? 0) + 1 }) + ' ' + T('checkBag');
    if (d.piece === 'slip') return '📜 ' + T('foundSlip') + ' ' + T('checkBag');
    if (d.key) return '🗝️ ' + T('foundKey') + ' ' + T('checkBag');
    return null;
  };

  // --- The bag ------------------------------------------------------------------
  const bag = (r, item) => {
    const c = r.clue, D = r.done;
    if (!c) return false;
    let any = false;
    const add = (...a) => { item(...a); any = true; };
    if (has(D, 0)) add('📒', 'clients', clients(c));
    if (has(D, 0)) add('📷', 'photo', ...(has(D, 3) ? [photo(c, api.layout()), hint(T('photoHow'))] : [hint(T('photoLater'))]));
    if (has(D, 1) && !c.used?.wardrobe) add('🗝️', 'potKey', hint(T('potKey')));
    if (c.charm?.pieces && !has(D, 2)) add('🧧', 'charm', ...charm(c));
    if (c.used?.wardrobe) add('🔥', 'matches', hint(T('matches')));
    if (c.used?.altar) add('🪭', 'fan', ...fan(c));
    if (has(D, 3) && !has(D, 5)) add('📜', 'slip', slip(c));
    if (has(D, 5)) add('📕', 'diary', ...(has(D, 7) ? diary(c) : [hint('🔒 ' + T('diaryLocked'))]));
    if (has(D, 5) && !has(D, 8)) add('📜', 'slip', slip(c));
    return any;
  };

  // --- The doors and the circle ---------------------------------------------------
  const near = (p, q, d) => Math.hypot(p.x - q.x, p.z - q.z) < d;
  const action = (p, r, L) => {
    const D = r.done, c = r.clue;
    // A door answers only right in front of it, so the lock beside it is easy to pick (Yozi 2026-12-11).
    const front = (z) => Math.abs(p.x) < 0.9 && near(p, { x: 0, z }, 1.6);
    if (!has(D, 2) && p.z > L.walls[1] && front(L.walls[1])) return { key: 'shm-door1', label: '🔒 ' + T('doorShut'), run: () => api.toast(T('doorLockSide')) };
    if (p.z > L.walls[2] && p.z < L.walls[1] && front(L.walls[2])) {
      if (has(D, 6) && !c?.used?.inner) return { key: 'shm-door2-board', label: '🎴 ' + T('innerBoard'), run: () => api.show({ id: 'innerBoard', x: 0, z: L.walls[2] }) };
      if (!has(D, 6)) return { key: 'shm-door2', label: '🔒 ' + T('doorShut'), run: () => api.toast(T('door2Shut')) };
    }
    if (ready(9) && r.clue?.born?.lit && r.clue?.used?.bok && near(p, L.circle, L.circle.r)) {
      return { key: 'shm-stand', label: '⭕ ' + T('stand'), run: () => api.act('stand') };
    }
    return null;
  };

  // --- What the room shows ---------------------------------------------------------
  const dress = (b, r, { playing, now }) => {
    const c = r?.clue, D = r?.done || 0;
    if (r?.state === 'clear') { b.set({ open: [true, true, true], wardrobe: true, chest: true, drawer: true, dark: false, lit: 5, moved: false, shoeStep: 0, out: Date.now() >= local.gateAt, burnt: true }); return; }
    if (!playing || !c) { b.set({ open: [false, false, false], wardrobe: false, chest: false, drawer: false, dark: false, flags: {}, lit: 0, moved: false, shoeStep: 0, out: false, burnt: false }); return; }
    // The flags just stood: the candles go out for a breath, and things move in the dark.
    if (has(D, 3) && !has(local.lastDone, 3) && local.lastDone >= 0) { local.darkUntil = now + 3200; api.game.sfx?.bump?.(); }
    local.lastDone = D;
    const me = api.atMe();
    b.set({
      open: [me.z > b.layout.walls[0] - 0.9, has(D, 2), !!c.used?.inner],
      wardrobe: !!c.used?.wardrobe, chest: has(D, 5), drawer: has(D, 0),
      dark: now < local.darkUntil,
      flags: has(D, 3) ? Object.fromEntries(FIVE.map((_, i) => [i, c.shrine?.flags?.[i] ?? SLOTS.length - 1])) : c.shrine?.flags || {},
      lit: c.born?.lit || has(D, 9) ? 5 : 0,
      moved: has(D, 3) && now >= local.darkUntil,
      movedIds: c.movedIds || [],
      shoeSpot: c.shoes?.spot || null,
      shoeStep: has(D, 7) ? 0 : c.shoes?.step || 0,
      out: false, burnt: false,
    });
    // The child's shoes come a step closer when nobody is near them (the leader's game sends it, every 40 s).
    if (r.leader && has(D, 6) && !has(D, 7) && now - local.shoeAt > 40000) {
      local.shoeAt = now;
      const watched = [me, ...api.peers()].some((q) => q.z < b.layout.walls[2] && q.z > -12);
      if (!watched && local.shoeAt) api.act('shoe');
    }
  };

  const solved = (k) => {
    const words = { 0: 'got.0', 1: 'got.1', 2: 'got.2', 3: 'got.3', 5: 'got.5', 6: 'got.6', 7: 'got.7', 8: 'got.8' };
    if (words[k]) { api.game.sfx?.reveal?.(); api.toast('✓ ' + T(words[k])); return true; }
    return false;
  };
  const HINT_AT = { 0: ['calendar', 'fortuneTable'], 1: ['zodiac', 'sticks'], 2: ['shrineDoor'], 3: ['generals', 'compass', 'flags'], 4: MOVE_PROPS.slice(0, 4), 5: ['book', 'chest'], 6: ['bell'], 7: SHOE_SPOTS, 8: ['diary', 'tablet'], 9: ['book', 'altar', 'circle'] };
  // Hints, level 1 already points at the exact things: the moved things not yet
  // looked into, the extra shoes, the charm's hiding places not yet searched.
  const left = (ids, r) => ids.filter((id) => !(r.clue?.found || []).includes(id));
  const hintProps = (k, level, r) => {
    if (k === 2) return [...left(CHARM_PROPS, r), ...(r.clue?.used?.wardrobe ? [] : ['wardrobe']), ...(r.clue?.charm?.digits ? ['shrineDoor'] : [])];
    if (k === 4) return left(r.clue?.movedIds || [], r);
    if (k === 5) return ['book', 'chest', ...(r.clue?.slip && Object.values(r.clue.slip).some((v) => v == null) ? left(r.clue?.movedIds || [], r) : [])];
    if (k === 6 && !r.clue?.used?.altar) return ['altar'];
    if (k === 8 && !r.clue?.used?.hwa && has(r.done, 7)) return ['tablet', 'jagae'];
    if (k === 9 && r.clue?.born?.lit && !r.clue?.used?.bok) return ['circle'];
    if (k === 7) return r.clue?.used?.inner ? [r.clue?.shoes?.spot].filter(Boolean) : [];
    return HINT_AT[k] || [];
  };
  const hintWhere = (k, r) => {
    const n = k === 2 ? r.clue?.charm?.pieces ?? 0 : k === 4 ? left(r.clue?.movedIds || [], r).length : 0;
    return T('hint.where.' + k).replace('{n}', n);
  };
  const reveal = (k, a) => {
    const show = (text) => el('div', 'esc-read', text);
    if (k === 1) return show(a.map((n) => NUMS[n - 1]).join(' · '));
    if (k === 2) return show([...String(a)].map((d) => NUMS[+d - 1]).join(' '));
    if (k === 3) return show(a.map((s, i) => `${COLOR_KO[FIVE[i].color]}→${['⬇', '⬅', '⬆', '➡', '⏺'][s]}`).join(' '));
    if (k === 4) return show(a.map((id) => T('prop.' + id + '.short')).join(', '));
    if (k === 6) return show(a.join(' · '));
    if (k === 7) return show('👟 ' + (SHOE_SPOTS.indexOf(a) + 1));
    if (k === 9) return show(a.map((c) => COLOR_KO[c]).join(' → '));
    return show(Array.isArray(a) ? a.join(' ') : String(a ?? ''));
  };
  // Music: a low drone and a far drum; in the last five minutes the drum hurries.
  const tune = {
    id: 'escape-shaman', bpm: 60, swing: 1,
    chords: [[45, 52, 57, 60], [44, 51, 56, 59], [45, 52, 57, 60], [41, 48, 53, 56]], pad: true,
    bass: [33, 32, 33, 29], bassHits: [[0, 0, 3.6]],
    kick: [0], snare: [], rim: [6], hat: null,
    scale: [57, 59, 60, 64, 65, 69], melodyFrom: 8, melody: 0.18, lead: 'bell',
  };
  const rush = {
    id: 'escape-shaman-rush', bpm: 118, swing: 1,
    chords: [[45, 48, 52, 57], [44, 48, 51, 56], [45, 48, 52, 57], [46, 49, 53, 58]],
    bass: [33, 32, 33, 34], octaveBass: true,
    kick: [0, 2, 4, 6], snare: [], rim: [3, 7], hat: null,
    scale: [57, 58, 60, 64, 65], melodyFrom: 16, melody: 0.2, lead: 'pluck',
  };
  // Out: the paper burns on the circle, a rooster, and the gate swings open; then the result.
  const finale = (done) => {
    local.gateAt = Date.now() + 2400;
    const b = api.built?.();
    b?.set({ burnt: true, out: false, lit: 5 });
    api.game.sfx?.reveal?.();
    api.toast('🔥 ' + T('burnPaper'));
    setTimeout(() => { b?.set({ out: true }); api.game.sfx?.door?.(); }, 2400);
    setTimeout(done, 4600);
  };
  // Close-ups (game/escape-shaman-closeup.js): what is open, and which number lock is its own wheels.
  const closeup = (id, r) => {
    const D = r?.done || 0;
    switch (id) {
      case 'fortuneTable': return { open: has(D, 0), dial: 0 };
      case 'sticks': return { open: has(D, 1) };
      case 'shrineDoor': return { open: has(D, 2) };
      case 'flags': return { open: has(D, 3) };
      case 'chest': return { open: has(D, 5), dial: 5 };
      case 'bell': return { open: has(D, 6) };
      case 'mirror': return { open: has(D, 8) };
      case 'altar': return { open: !!r?.clue?.born?.lit || has(D, 9) };
      case 'wardrobe': return { open: !!r?.clue?.used?.wardrobe };
      case 'tablet': return { open: has(D, 8) };
      default: return {};
    }
  };
  return { holds, look, bag, action, dress, solved, hintProps, reveal, tune, rush, finale, models: MODELS, closeup, hintWhere };
}

// (tests: the name a set of blocks makes)
export const nameFrom = (blocks) => blocks.map((b) => compose(b) || '?').join('');
export { jamo, ANIMALS };
