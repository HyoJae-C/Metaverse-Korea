// Metal detecting on top of Haneul Park (금속탐지 보물찾기; core/dig.js has
// the rules, core/dig-till.js the keeper): the detector stall where 하늘길
// comes up, the detector's beeps (while you hold it, on the top) towards the
// nearest buried thing, digging it up, and the stall's panel with the
// collection. Loaded by game/dig-near.js when you come near the hill.
//
// Draw calls: the stall (merged) and its sign, the keeper, the fresh holes
// (one instanced mesh). The detector in the hand is core/held.js's.
import * as THREE from 'three';
import { mergeStatic } from '../core/merge-static.js';
import { lazyPanel } from '../core/lazy-panel.js';
import { t } from '../core/i18n.js';
import { won } from '../core/money.js';
import { DIG, DIG_DISTRICTS, DIG_ITEMS, DIG_STALL, DIG_ZONE_MIN, areaSpots, beepEvery, dexCount, digById, digSpots, inArea, isDigGround, junkWorth, onTop, signal, spotOfSeed } from '../core/dig.js';
import { LocalDig, SupabaseDig, newRequestId } from '../core/dig-till.js';
import { DEFAULT_LOOK } from '../data/appearance.js';
import '../ui/dig.css';

const SHOW = 220; // m: the stall is drawn from here
const ASK_EVERY = 300e3; // ms: ask the keeper again (another device may have dug)
const STALL_NEAR = 2.6; // m from where you stand at the counter
const HOLES = 6; // fresh holes left behind
const BLOCK = 110; // m: a big park's ground is split into blocks this wide
const KEEPER_LOOK = { ...DEFAULT_LOOK, model: 'basic', shirt: 'olive', pants: 'charcoal', hair: 'espresso', skin: 'warm', head: 'bucket-grey' };
const KEEPER_LINES = [
  ['삐삐 소리가 빨라지면 거기를 파 보세요!', 'ppippi soriga ppallajimyeon geogireul pa boseyo!', 'dig.hi1'],
  ['여긴 옛날에 쓰레기 산이었어요. 별게 다 나와요!', 'yeogin yennare sseuregi sanieosseoyo. byeolge da nawayo!', 'dig.hi2'],
];

function signTexture(top, bottom, bg) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 160;
  const x = c.getContext('2d');
  x.fillStyle = bg; x.fillRect(0, 0, 512, 160);
  x.strokeStyle = '#ffffff'; x.lineWidth = 6; x.strokeRect(8, 8, 496, 144);
  x.fillStyle = '#ffffff'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = '800 56px "Apple SD Gothic Neo", "Noto Sans KR", system-ui, sans-serif';
  x.fillText(top, 256, 62);
  x.font = '600 28px system-ui, sans-serif';
  x.fillText(bottom, 256, 122);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// The stall, in its own metres: the counter faces +z, the keeper behind it.
function makeStall() {
  const g = new THREE.Group();
  const mats = {};
  const m = (c) => (mats[c] ||= new THREE.MeshLambertMaterial({ color: c }));
  const box = (sx, sy, sz, x, y, z, c) => { const b = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), m(c)); b.position.set(x, y, z); g.add(b); return b; };
  const WOOD = '#8a6a48', WHITE = '#f3f1ea';
  box(2.4, 0.9, 0.8, 0, 0.45, 0, WOOD);
  box(2.5, 0.08, 0.95, 0, 0.94, 0, '#c79a6b');
  for (const px of [-1.15, 1.15]) for (const pz of [-0.4, 0.5]) box(0.07, 2.3, 0.07, px, 1.15, pz, WHITE);
  for (let i = 0; i < 6; i++) { const a = box(0.42, 0.06, 1.3, -1.05 + i * 0.42, 2.34, 0.05, i % 2 ? '#f3f5f1' : '#d9a52c'); a.rotation.x = 0.12; }
  // On the counter: a tray of finds, a tin box. Beside it: detectors on a rack, a spade.
  box(0.7, 0.05, 0.45, -0.7, 1.0, 0, '#5b4a3a');
  [['#b87333', -0.9, 0.05], ['#c9ced6', -0.7, -0.08], ['#d9b23c', -0.52, 0.08], ['#7a8088', -0.74, 0.12]].forEach(([c, x, z]) => box(0.09, 0.05, 0.09, x, 1.05, z, c));
  box(0.34, 0.2, 0.24, 0.6, 1.08, 0, '#7f9aa0');
  box(0.36, 0.03, 0.26, 0.6, 1.19, 0, '#6b858b');
  box(0.9, 0.06, 0.06, 1.9, 1.1, 0, WOOD);
  for (const px of [1.5, 2.3]) box(0.06, 1.1, 0.06, px, 0.55, 0, WOOD);
  for (const px of [1.7, 2.1]) {
    const s = box(0.035, 1.25, 0.035, px, 0.66, 0.14, '#c9ced6'); s.rotation.x = -0.14;
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.035, 14), m('#2b2d31'));
    c.position.set(px, 0.05, 0.3); c.rotation.x = 0.5; g.add(c);
    box(0.09, 0.07, 0.14, px, 1.2, 0.04, '#e2a52c');
  }
  { const s = box(0.04, 1.0, 0.04, -1.5, 0.5, 0.1, WOOD); s.rotation.z = 0.12; box(0.2, 0.26, 0.03, -1.44, 0.14, 0.1, '#8b8f96'); }
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 0.72), new THREE.MeshBasicMaterial({ map: signTexture('📡 보물 탐지기', 'Metal Detectors', '#2f6f4f') }));
  sign.position.set(0, 2.75, 0.62);
  g.add(sign);
  for (const px of [-1.1, 1.1]) box(0.06, 0.5, 0.06, px, 2.6, 0.6, WHITE);
  mergeStatic(g, [sign]);
  return g;
}

// game: { scene, collision, landmark (the map's `skypark`), groundY(x, z),
// root (the panel's element), cloud, wallet, refreshWallet(), toast(m), sfx,
// areas (the map's), districtOf(x, z), clearIn(x0, z0, x1, z1) → (x, z) =>
// nothing in the way and not a path, me, mode(), riding(), heldKind (what is in my hand), haveDetector(take)
// (puts the detector in my bag, or my hand, if it is in neither),
// makeNpc(name, look), say(npc, phrase) }.
export function createDig(game) {
  const l = game.landmark;
  const spots = digSpots(l).map((s) => ({ x: l.x + s.x, z: l.z + s.z }));
  const topY = l.topH;
  // The grounds to detect on: the park's top, and any park or lawn of the
  // map in DIG_DISTRICTS (its spots are worked out when I first stand in it).
  const hill = { id: 'skypark', spots };
  const grounds = (game.areas || []).filter(isDigGround).map((a, i) => {
    const xs = a.p.map((q) => q[0]), zs = a.p.map((q) => q[1]);
    return { id: 'a' + i, a, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs), spots: null };
  });
  const allowed = new Set(DIG_DISTRICTS);
  // (a park drawn over the hill itself: its slopes are not ground you can stand on)
  const foot = l.foot?.map(([x, z]) => [l.x + x, l.z + z]);
  const spotsOf = (g) => { const ok = game.clearIn(g.x0, g.z0, g.x1, g.z1); return areaSpots(g.a, (x, z) => ok(x, z) && !(foot && inArea({ p: foot }, x, z))); };
  function zoneAt(x, z) {
    if (onTop(l, x, z)) return hill;
    for (const g of grounds) {
      if (x < g.x0 || x > g.x1 || z < g.z0 || z > g.z1 || !inArea(g.a, x, z)) continue;
      g.spots ||= allowed.has(game.districtOf((g.x0 + g.x1) / 2, (g.z0 + g.z1) / 2)) ? spotsOf(g) : [];
      if (g.spots.length < DIG_ZONE_MIN) continue;
      // A big park is taken a block at a time, so that something is always within a short walk.
      const k = Math.floor(x / BLOCK) + ',' + Math.floor(z / BLOCK);
      let b = (g.blocks ||= new Map()).get(k);
      if (!b) { const [bx, bz] = k.split(',').map(Number); b = { id: g.id + ':' + k, spots: g.spots.filter((q) => Math.floor(q.x / BLOCK) === bx && Math.floor(q.z / BLOCK) === bz) }; g.blocks.set(k, b); }
      return b.spots.length >= DIG_ZONE_MIN ? b : { id: g.id, spots: g.spots };
    }
    return null;
  }

  // ---------- The stall and its keeper ----------
  const group = new THREE.Group();
  group.name = 'dig';
  const stall = makeStall();
  const sx = l.x + DIG_STALL.x, sz = l.z + DIG_STALL.z, ry = DIG_STALL.ry, cs = Math.cos(ry), sn = Math.sin(ry);
  const W = (lx, lz) => [sx + lx * cs + lz * sn, sz - lx * sn + lz * cs];
  stall.position.set(sx, topY, sz);
  stall.rotation.y = ry;
  group.add(stall);
  game.collision.add([{ p: [W(-1.25, -0.45), W(2.4, -0.45), W(2.4, 0.5), W(-1.25, 0.5)], low: true }]);
  const stand = W(0, 1.3);
  const keeper = game.makeNpc('📡 ' + t('dig.keeper'), KEEPER_LOOK);
  { const [x, z] = W(0, -0.75); keeper.ch.root.position.set(x, topY, z); keeper.ch.root.rotation.y = ry; keeper.tag.style.display = 'none'; game.scene.add(keeper.ch.root); }

  // ---------- The fresh holes ----------
  const holes = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 6), new THREE.MeshLambertMaterial({ color: '#5a4030' }), HOLES);
  holes.frustumCulled = false;
  holes.count = 0;
  group.add(holes);
  group.updateMatrixWorld(true);
  game.scene.add(group);
  const dug = []; // [{ x, z }], the newest last
  const m4 = new THREE.Matrix4(), q0 = new THREE.Quaternion(), v3 = new THREE.Vector3(), sc = new THREE.Vector3();
  function drawHoles() {
    dug.forEach((h, i) => holes.setMatrixAt(i, m4.compose(v3.set(h.x, h.y + 0.02, h.z), q0, sc.set(0.42, 0.1, 0.42))));
    holes.count = dug.length;
    holes.instanceMatrix.needsUpdate = true;
  }

  // The signal over the game: five bars.
  const meter = document.createElement('div');
  meter.className = 'dig-meter';
  meter.hidden = true;
  meter.append('📡', ...Array.from({ length: 5 }, () => document.createElement('i')), document.createElement('small'));
  document.body.append(meter);
  let bars = -1;
  function drawMeter(n, hot) {
    const key = n * 2 + (hot ? 1 : 0);
    if (key === bars) return;
    bars = key;
    meter.querySelectorAll('i').forEach((b, i) => b.classList.toggle('on', i < n));
    meter.classList.toggle('hot', hot);
    meter.querySelector('small').textContent = hot ? t('dig.here') : n ? '' : t('dig.quiet');
  }

  // ---------- Mine as the keeper last said ----------
  let has = false, seeds = [], finds = {}, cfg = { ...DIG }, prices = null, known = false, problem = null;
  let busy = false, askedAt = -Infinity, lastDig = -Infinity, live = [], bagFull = false, hinted = false;
  const name = (id) => t('dig.i.' + id);
  let zone = null; // the ground I stand on
  const place = () => { live = zone ? seeds.map((seed) => ({ seed, ...spotOfSeed(seed, zone.spots) })).filter((s) => s.x != null) : []; };
  const setSeeds = (s) => { seeds = s || []; place(); };

  let till = null;
  const store = () => {
    const on = game.cloud.status === 'cloud' && game.cloud.client && game.cloud.user;
    if (on && !(till instanceof SupabaseDig)) till = new SupabaseDig(game.cloud, game.wallet);
    if (!on && !till) till = new LocalDig(game.wallet);
    return till;
  };
  async function ask() {
    askedAt = performance.now();
    const r = await store().info();
    if (r.error) { problem = r.error; if (ui.open) ui.refresh(); return; }
    problem = null; known = true;
    has = r.detector; cfg = r.cfg;
    if (has && !game.haveDetector(false) && !bagFull) { bagFull = true; game.toast(t('dig.bagFull')); } prices = r.prices; finds = r.finds;
    setSeeds(r.seeds);
    if (ui.open) ui.refresh();
  }
  ask();
  const whyNot = (e, v = {}) => t({ coins: 'dig.poor', price: 'dig.price', have: 'dig.have', none: 'dig.noJunk', missing: 'dig.missing', gone: 'dig.gone', fast: 'dig.fast', nodetector: 'dig.need' }[e] || 'dig.network', v);

  // ---------- What you do ----------
  async function dig(s) {
    if (busy) return;
    const wait = lastDig + cfg.gapMs - Date.now();
    if (wait > 0) { game.toast(t('dig.fast', { n: Math.ceil(wait / 1000) })); return; }
    busy = true;
    game.me?.play?.('bow');
    game.sfx?.tock?.(0.5, 260);
    await new Promise((r) => setTimeout(r, 900));
    game.sfx?.tock?.(0.6, 220);
    const r = await store().dig(s.seed);
    busy = false;
    if (r.error === 'fast') { game.toast(t('dig.fast', { n: Math.max(1, Math.ceil((r.wait || 1000) / 1000)) })); return; }
    if (r.error === 'gone') { if (r.seeds) setSeeds(r.seeds); else ask(); game.toast(t('dig.gone')); return; }
    if (r.error) { if (r.error === 'missing') problem = 'missing'; game.toast(whyNot(r.error)); return; }
    lastDig = Date.now();
    finds = r.finds; setSeeds(r.seeds);
    dug.push({ x: s.x, z: s.z, y: game.me?.root?.position.y ?? topY });
    if (dug.length > HOLES) dug.shift();
    drawHoles();
    const it = digById(r.item), label = `${it?.emoji || '❔'} ${name(r.item)}`, stars = '★'.repeat(it?.star || 1);
    if ((it?.star || 1) >= 3) { game.sfx?.reveal?.(it.star >= 5); game.me?.play?.('cheer'); } else game.sfx?.pop?.();
    game.toast(t(it?.box ? 'dig.gotBox' : 'dig.got', { name: label, stars }) + (r.first ? ' ' + t('dig.new') : ''));
    if (ui.open) ui.refresh();
  }
  let sellId = null, buyId = null;
  async function sell() {
    if (busy || !junkWorth(finds).n) return;
    busy = true; ui.refresh();
    sellId ||= newRequestId();
    const r = await store().sell({ requestId: sellId }, { k: 'ledger.digSell' });
    busy = false;
    if (r.error) { game.toast(whyNot(r.error)); if (r.error === 'none') { sellId = null; ask(); } ui.refresh(); return; }
    sellId = null; finds = r.finds;
    game.refreshWallet();
    game.sfx?.pop?.();
    if (r.sold) game.toast(t('dig.sold', { n: r.sold, price: won(r.paid) }));
    ui.refresh();
  }
  function buy() {
    if (busy || has) return;
    const price = cfg.price;
    if (game.wallet.coins < price) { game.toast(t('dig.poor', { n: won(price) })); return; }
    game.wallet.confirm(price, { k: 'ledger.digDetector' }, async () => {
      busy = true; ui.refresh();
      buyId ||= newRequestId();
      const r = await store().buy({ requestId: buyId, price }, { k: 'ledger.digDetector' });
      busy = false;
      if (r.error === 'have') { buyId = null; await ask(); ui.refresh(); return; }
      if (r.error) { game.toast(whyNot(r.error, { n: won(r.price ?? price) })); if (r.error === 'price') await ask(); ui.refresh(); return; }
      buyId = null; has = true; setSeeds(r.seeds);
      game.haveDetector(true);
      game.refreshWallet();
      game.sfx?.pop?.(); game.me?.play?.('clap');
      game.toast(t('dig.bought'));
      ui.refresh();
    });
  }

  const view = {
    get busy() { return busy; }, get known() { return known; }, get problem() { return problem; }, get local() { return !store().shared; },
    get detector() { return has; }, get finds() { return finds; }, get cfg() { return cfg; }, get coins() { return game.wallet.coins; },
    get dex() { return dexCount(finds); },
    items: () => DIG_ITEMS.map((i) => ({ ...i, price: prices?.[i.id] ?? i.price })), name,
    junk: () => junkWorth(finds, prices), buy, sell,
  };
  const ui = lazyPanel(() => import('../ui/dig-ui.js').then(({ DigUI }) => new DigUI({ root: game.root, view })), { refresh: () => {} });

  // The nearest thing buried for me: { s, d } or null.
  const nearest = (p) => { let s = null, d = Infinity; for (const q of live) { const k = Math.hypot(q.x - p.x, q.z - p.z); if (k < d) { d = k; s = q; } } return s && { s, d }; };

  let seen = false, beep = 0, near = null, held = false, zoneTick = 0;
  return {
    group, ui,
    get spots() { return spots; },
    // (for tests: every ground, its neighbourhood and how many spots it has)
    survey() { return grounds.map((g) => { const t0 = performance.now(), d = game.districtOf((g.x0 + g.x1) / 2, (g.z0 + g.z1) / 2); const n = allowed.has(d) ? (g.spots ||= spotsOf(g)).length : -1; return { id: g.id, d, k: g.a.k, n, at: [Math.round((g.x0 + g.x1) / 2), Math.round((g.z0 + g.z1) / 2)], ms: Math.round(performance.now() - t0) }; }); },
    state: () => ({ spots: spots.length, zone: zone?.id || null, zoneSpots: zone?.spots.length || 0, grounds: grounds.length, detector: has, seeds: [...seeds], live: live.map((s) => ({ seed: s.seed, x: s.x, z: s.z })), finds: JSON.parse(JSON.stringify(finds)), known, problem, held, holes: dug.length, stand, y: topY }),
    update(p, dt) {
      const street = game.mode() === 'street', d = Math.hypot(p.x - sx, p.z - sz);
      group.visible = street && (d < SHOW || dug.length > 0);
      stall.visible = d < SHOW;
      const close = street && d < 40;
      keeper.ch.root.visible = close;
      if (close) keeper.ch.animate(dt, 0); else keeper.tag.style.display = 'none';
      // The detector works in my hand, on foot, on ground you can dig.
      const out = street && has && !game.riding(), holding = out && game.heldKind === 'detector';
      if ((zoneTick -= dt) <= 0) {
        zoneTick = 0.4;
        const z = out ? zoneAt(p.x, p.z) : null;
        if (z?.id !== zone?.id) { zone = z; place(); }
      }
      const on = holding && !!zone;
      held = on;
      if (street && (d < SHOW || on) && (!seen || performance.now() - askedAt > ASK_EVERY)) { seen = true; if (!busy) ask(); }
      if (zone === hill && !holding && !hinted) { hinted = true; game.toast(t('dig.takeOut')); }
      if (zone !== hill) hinted = false;
      meter.hidden = !holding || ui.open;
      near = on ? nearest(p) : null;
      if (!holding) return;
      const s = near ? signal(near.d, cfg.range) : 0, hot = !!near && near.d < cfg.reach;
      drawMeter(s <= 0 ? 0 : Math.min(5, 1 + Math.floor(s * 4.999)), hot);
      if (s > 0 && !busy && (beep -= dt) <= 0) {
        beep = beepEvery(s);
        game.sfx?.blip?.(620 + s * s * 900, 0.03 + s * 0.04);
      }
    },
    staffNear: () => (keeper.ch.root.visible ? [keeper] : []),
    // The button: at the stall, or over something buried.
    act(p) {
      if (game.mode() !== 'street') return null;
      if (Math.hypot(p.x - stand[0], p.z - stand[1]) < STALL_NEAR) {
        return { key: 'dig-stall', label: '📡 ' + t('dig.stall'), run: () => { keeper.ch.wave?.(); const [ko, rom, k] = KEEPER_LINES[Math.floor(Math.random() * KEEPER_LINES.length)]; game.say?.(keeper, [ko, rom, t(k)]); if (!busy) ask(); ui.show(); } };
      }
      if (near && near.d < cfg.reach && !busy) return { key: 'dig:' + near.s.seed, label: '⛏️ ' + t('dig.dig'), run: () => dig(near.s) };
      return null;
    },
  };
}
