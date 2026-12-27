// The level reward window (Yozi 2026-12-27: "이미 달성한 사람은 바로 창에
// 뜨게", then rewards from Lv 1 to 60; what each level gives is in
// core/level-rewards.js). All you have reached and not taken come in one
// window, not one after another; where there is a choice (the ㅎㅇ
// headband's colour, the Lv 50 mat) you pick one first. The server keeps
// each pick and its receipt (supabase/165 + 167: level_prize_list and
// level_prize_pick), once per account on every device; a thing picked
// before that this device doesn't have is put back quietly. Closing the
// window leaves it for the next visit. Until 167 is run nothing shows.
//   offerLevelPrizes({ wallet, bag, inventory, items, t, toast, lv, calm(), wear(id), timed(id, left) })
// calm(): is it a good moment (on the street, no window open)? If not, the
// next time the level is read (once a minute). wear(id): put it on if that
// place is free. timed(id, left): start the clock of a limited-time one.
import * as THREE from 'three';
import { fireworksCanvas } from '../core/picnic-mat.js';
import { REWARD_PIECES, artReady, TOY_LOOKS, makeHiBand, nextPrize, prizesDue, prizesKept } from '../core/level-rewards.js';
import { HIBAND_COLORS, accessory } from '../data/appearance.js';
import { getLanguage, localName } from '../core/i18n.js';

// A new player's first minutes are busy: the welcome postcard waits a little.
const WELCOME_MS = 180000;
const born = Date.now();
let picked = null, busy = false, asked = 0; // asked: the highest reward shown in this visit

// (an rpc is only a thenable: it has no .catch of its own)
const call = (c, fn, args) => Promise.resolve(c.rpc(fn, args)).catch((e) => ({ error: e }));

export async function offerLevelPrizes(game) {
  const { wallet, inventory, lv, toast, t } = game;
  const c = wallet?.client;
  if (busy || !c?.rpc || !(lv >= 1)) return;
  if (picked && !prizesDue(lv, picked).some((p) => p.at > asked)) return;
  busy = true;
  try {
    if (!picked) {
      const res = await call(c, 'level_prize_list');
      if (res?.error || !res?.data || typeof res.data !== 'object') return; // (not on the server yet, or offline: ask again later)
      picked = res.data;
      for (const { id, left } of prizesKept(picked, game.items)) {
        if (!inventory.has(id)) inventory.add(id);
        if (left) game.timed?.(id, left); // (its clock runs from the pick, on every device)
      }
    }
    const due = prizesDue(lv, picked);
    if (!due.some((p) => p.at > asked)) return;
    if (due.length === 1 && due[0].at === 1) { // only the welcome postcard: a word, no window
      if (Date.now() - born < WELCOME_MS) return;
      asked = 1;
      if (await take(game, due[0], 0) === 'ok') toast(`${game.items['f-lv-postcard'].emoji} ${t('level.prize.welcome')}`);
      return;
    }
    if (!game.calm()) return;
    const shots = await pictures(due);
    if (!game.calm()) return; // (something opened while they were drawn)
    asked = due.at(-1).at;
    await show(game, due, shots);
  } finally { busy = false; }
}

const matEntry = (t, k, op) => ({ kind: 'gift', sips: 1, name: t('level.prize.mat' + k), icon: '🎆', g: 'mat', c: k, ...(op ? { op } : {}) });

// Ask the server for one reward and put it where it goes: 'ok', 'full' (the
// mat needs room in the bag) or 'later' (no answer).
export async function take({ wallet, bag, inventory, items, t, wear, timed }, p, choice) {
  if (!p.item && bag.fullFor?.(matEntry(t, choice))) return 'full';
  const { data, error } = await call(wallet.client, 'level_prize_pick', { p_kind: p.kind, p_c: choice }) || {};
  if (error || !data) return 'later';
  picked[p.kind] = { c: data.c, op: data.op, age: data.age };
  if (p.item) {
    const kept = prizesKept({ [p.kind]: picked[p.kind] }, items)[0];
    if (!kept) return 'ok'; // (taken on another device long ago, its days are up)
    inventory.add(kept.id);
    if (kept.left) timed?.(kept.id, kept.left);
    if (items[kept.id].wear) wear?.(kept.id); // (the postcard and the moon jar are home pieces: nothing to put on)
  } else if (!data.again) bag.add(matEntry(t, data.c, data.op));
  return 'ok';
}

// ---- The window ----
function show(game, due, shots) {
  const { t, items, lv, toast } = game;
  return new Promise((resolve) => {
    const el = (tag, cls, text) => { const o = document.createElement(tag); if (cls) o.className = cls; if (text != null) o.textContent = text; return o; };
    const nameOf = (id) => localName(items[id].name, getLanguage());
    const back = el('div', 'level-back'), card = el('div', 'level-card level-prize');
    card.setAttribute('role', 'dialog');
    const close = () => { back.remove(); resolve(); };
    const x = el('button', 'sheet-x', '✕');
    x.setAttribute('aria-label', 'Close');
    x.onclick = close;
    card.append(x, el('small', 'lv-head', '🎁 ' + t('level.prize.head')));
    const chosen = {};
    const go = el('button', 'primary lp-take', t('level.prize.take'));
    const ready = () => { go.disabled = due.some((p) => p.choices && !chosen[p.kind]); };
    for (const p of due) {
      const row = el('div', 'lp-item');
      const what = p.kind === 'mat50' ? t('level.prize.mat') : p.choices ? nameOf(p.item(p.choices[0])).replace(/\s*[(（].*$/, '') : nameOf(p.item(0));
      const head = el('div', 'lp-name');
      head.append(el('b', '', 'Lv ' + p.at), el('span', '', what));
      if (p.choices) {
        row.classList.add('lp-choose');
        const opts = el('div', 'lp-row');
        for (const k of p.choices) {
          const b = el('button', 'lp-pick'), label = p.item ? localName(HIBAND_COLORS[k].name, getLanguage()) : t('level.prize.mat' + k);
          b.setAttribute('aria-pressed', 'false');
          b.append(p.item ? shots.get(p.item(k)) : fireworksCanvas(k), el('span', '', label));
          b.onclick = () => {
            chosen[p.kind] = k;
            for (const o of opts.children) o.setAttribute('aria-pressed', String(o === b));
            ready();
          };
          opts.append(b);
        }
        const secs = p.item && items[p.item(p.choices[0])].secs;
        row.append(head, el('small', 'lp-hint', (secs ? t('level.prize.days', { d: secs / 86400 }) + ' · ' : '') + t('level.prize.pick')), opts);
      } else row.append(shots.get(p.item(0)), head);
      card.append(row);
    }
    go.onclick = async () => {
      card.querySelectorAll('button').forEach((o) => { o.disabled = true; });
      const got = [];
      for (const p of due) got.push(await take(game, p, chosen[p.kind] || 0).catch((e) => { console.error(e); return 'later'; })); // (one that goes wrong never keeps the others, or the window, stuck)
      if (got.includes('ok')) toast('🎁 ' + t('level.prize.got'));
      const bad = got.find((r) => r !== 'ok');
      if (bad) setTimeout(() => toast(t('level.prize.' + bad)), got.includes('ok') ? 2600 : 0);
      close();
    };
    card.append(go);
    const next = nextPrize(lv);
    if (next) card.append(el('p', 'lv-how lp-next', t('level.prize.next', { n: next.at })));
    ready();
    if (!document.getElementById('level-prize-css')) {
      const st = el('style');
      st.id = 'level-prize-css';
      st.textContent = `.level-prize .lp-item{display:flex;align-items:center;gap:12px;margin-top:8px;padding:8px 12px;border-radius:14px;background:#f6efdf}
.level-prize .lp-item>img{width:64px;height:64px;flex:none}
.level-prize .lp-choose{display:block}
.level-prize .lp-name{display:flex;flex-direction:column;gap:2px;font-weight:700;font-size:14px}
.level-prize .lp-choose .lp-name{flex-direction:row;gap:8px}
.level-prize .lp-name b{color:#a98a55}
.level-prize .lp-hint{opacity:.75}
.level-prize .lp-row{display:flex;gap:8px;margin-top:6px}
.level-prize .lp-pick{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;gap:4px;padding:6px;border-radius:12px;border:2px solid #e5dccb;background:#fffaf0;color:inherit;font:inherit;cursor:pointer}
.level-prize .lp-pick[aria-pressed=true]{border-color:#e0a21b;background:#fff3cf}
.level-prize .lp-pick img,.level-prize .lp-pick canvas{width:100%;max-width:84px;height:auto;border-radius:6px}
.level-prize .lp-pick span{font-weight:700;font-size:12px;text-align:center}
.level-prize .lp-take{width:100%;margin-top:12px}
.level-prize .lp-take:disabled{opacity:.45}
.level-prize .lp-next{text-align:center}`;
      document.head.append(st);
    }
    back.append(card);
    document.body.append(back);
  });
}

// A picture of each thing (inventory id → <img>), shot from the real models
// in a small 3D view that is let go at once.
async function pictures(due, px = 168) {
  const out = new Map();
  const ids = due.flatMap((p) => (p.item ? (p.choices || [0]).map((k) => p.item(k)) : []));
  if (!ids.length) return out;
  const things = new Map(ids.map((id) => {
    const g = new THREE.Group();
    if (id.startsWith('acc-')) g.add(makeHiBand(accessory('head', id.slice(4))));
    else if (id.startsWith('toy-')) TOY_LOOKS[id.slice(4)](g);
    else REWARD_PIECES.find((p) => p.id === id).build(g);
    return [id, g];
  }));
  await Promise.race([artReady(), new Promise((ok) => setTimeout(ok, 4000))]); // (the pictures on them)
  let r = null;
  try { r = new THREE.WebGLRenderer({ canvas: document.createElement('canvas'), antialias: true, alpha: true, preserveDrawingBuffer: true }); } catch { /* no second 3D view: names only */ }
  r?.setSize(px, px, false);
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, 0.01, 20);
  const sun = new THREE.DirectionalLight(0xfff1d6, 1.5);
  sun.position.set(1.5, 3, 3);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xd8ccb4, 2), sun);
  const box = new THREE.Box3(), size = new THREE.Vector3(), mid = new THREE.Vector3();
  for (const id of ids) {
    const img = document.createElement('img');
    img.alt = '';
    out.set(id, img);
    if (!r) continue;
    const g = things.get(id);
    g.rotation.y = id === 'toy-pinwheel' ? 0.25 : -0.3;
    scene.add(g);
    box.setFromObject(g); box.getSize(size); box.getCenter(mid);
    const d = Math.max(size.x, size.y) * 0.56 / Math.tan(THREE.MathUtils.degToRad(13)) + size.z / 2;
    cam.position.set(mid.x, mid.y + d * 0.16, mid.z + d);
    cam.lookAt(mid);
    r.render(scene, cam);
    img.src = r.domElement.toDataURL('image/png');
    scene.remove(g);
  }
  r?.dispose();
  r?.forceContextLoss();
  return out;
}
