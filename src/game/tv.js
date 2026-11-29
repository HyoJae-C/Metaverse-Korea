// TVs at home (core/tv-pieces.js). Loaded with import() the first time a TV
// is switched on, bought or remounted (game/decor.js), never with the game.
//   - Switched on, a TV shows MODU NEWS: the operators' pinned notices first
//     (supabase/030_pinned_notices.sql, the ones at the top of the chat),
//     then the game's update news (data/news.js), one headline at a time.
//     One picture for every TV in the room, drawn again only when the
//     headline changes.
//   - Buying a big TV asks first: on a stand or on the wall.
//   - Later an installer changes it for ₩50,000 (TV_SWAP_FEE): asked in the
//     game's own "Spend ₩…?" panel, paid through the wallet (so the server's
//     ledger has it), then the installer stands at the TV for a moment.
import * as THREE from 'three';
import { getLanguage, localName, t } from '../core/i18n.js';
import { furnitureById, outsideRoom, pieceBlocked } from '../core/furniture.js';
import { TV_SWAP_FEE, hangOnWall, setTvMount, wallId } from '../core/tv-pieces.js';
import { cleanNotice } from '../core/announce.js';
import { createCharacter } from '../core/character.js';
import { NEWS } from '../data/news.js';

const SLIDE_S = 7, VISIT_S = 3.5; // seconds a headline stays; seconds the installer works
const W = 512, H = 288;
const won = (n) => '₩' + n.toLocaleString('en-US');
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

// The lines a headline takes at this width: broken at spaces, or anywhere
// for a language written without them.
export function wrapLines(measure, text, maxW) {
  const spaced = /\s/.test(text), seg = globalThis.Intl?.Segmenter && new Intl.Segmenter();
  const units = spaced ? text.split(/(?<=\s)/) : seg ? [...seg.segment(text)].map((s) => s.segment) : [...text];
  const lines = [];
  let line = '';
  for (const u of units) {
    if (line && measure((line + u).trimEnd()) > maxW) { lines.push(line.trimEnd()); line = u; } else line += u;
  }
  if (line.trim()) lines.push(line.trimEnd());
  return lines;
}
// What the news shows: pinned notices (newest first), then the update news (newest first).
export function slidesOf(notices, news, lang) {
  return [
    ...[...notices].sort((a, b) => b.id - a.id).map((n) => ({ e: '📢', notice: true, text: cleanNotice(n.body) })).filter((s) => s.text),
    ...[...news].sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : 0)).map((n) => ({ e: n.e, d: n.d, text: localName(n.t, lang) })),
  ];
}

export function createTv(game, decor) {
  const { shop } = game;
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const g = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const picture = new THREE.MeshBasicMaterial({ map: tex });
  let notices = [], asked = 0, slide = 0, since = 0, anyOn = false;

  // The pinned notices, asked for again at most every five minutes.
  function askNotices() {
    const client = game.cloud?.client;
    if (!client || Date.now() - asked < 300000) return;
    asked = Date.now();
    try {
      Promise.resolve(client.rpc('pinned_announcements')).then(({ data }) => { if (Array.isArray(data)) { notices = data.filter((n) => n?.pinned !== false).slice(0, 5); if (anyOn) draw(); } }, () => {});
    } catch { /* offline: the update news alone */ }
  }
  function draw() {
    const lang = getLanguage(), rtl = lang === 'ar', list = slidesOf(notices, NEWS, lang);
    const s = list[slide % list.length];
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#0a1d47'); bg.addColorStop(1, '#16428c');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.direction = rtl ? 'rtl' : 'ltr';
    g.textBaseline = 'middle';
    // The top band: the channel, and the day (or "Notice").
    g.fillStyle = '#d7263d'; g.fillRect(0, 0, 178, 44);
    g.fillStyle = '#ffffff'; g.font = 'bold 24px sans-serif'; g.textAlign = 'left'; g.direction = 'ltr';
    g.fillText('MODU NEWS', 14, 23);
    g.fillStyle = 'rgba(255,255,255,0.14)'; g.fillRect(178, 0, W - 178, 44);
    g.fillStyle = '#ffe9a8'; g.font = 'bold 20px sans-serif'; g.textAlign = 'right';
    g.fillText(s.notice ? t('tv.notice') : s.d.slice(5).replace('-', '.'), W - 14, 23);
    // The picture and the headline.
    g.font = '64px sans-serif'; g.textAlign = 'center';
    g.fillText(s.e, rtl ? W - 54 : 54, 142);
    g.direction = rtl ? 'rtl' : 'ltr';
    g.fillStyle = '#ffffff';
    let size = 40, lines;
    do { size -= 2; g.font = `bold ${size}px sans-serif`; lines = wrapLines((x) => g.measureText(x).width, s.text, W - 120); } while (lines.length * (size + 8) > 186 && size > 16);
    const lh = size + 8, y0 = 142 - ((lines.length - 1) * lh) / 2;
    g.textAlign = rtl ? 'right' : 'left';
    lines.forEach((l, i) => g.fillText(l, rtl ? W - 104 : 104, y0 + i * lh));
    // The bottom band: what this is, and where we are in the list.
    g.fillStyle = '#081430'; g.fillRect(0, H - 40, W, 40);
    g.fillStyle = '#ffd24a'; g.fillRect(0, H - 40, W, 3);
    g.fillStyle = '#dfe8ff'; g.font = '18px sans-serif'; g.textAlign = rtl ? 'right' : 'left';
    g.fillText(t('tv.ticker'), rtl ? W - 14 : 14, H - 18);
    g.direction = 'ltr'; g.textAlign = rtl ? 'left' : 'right';
    g.fillText(`${(slide % list.length) + 1} / ${list.length}`, rtl ? 14 : W - 14, H - 18);
    tex.needsUpdate = true;
  }
  // Every TV in the room: the news on the ones that are on, their own dark
  // screens on the others.
  function paint() {
    const was = anyOn;
    anyOn = false;
    for (const it of decor.decor?.items || []) {
      if (!it.mesh || !furnitureById(it.id)?.tv) continue;
      it.mesh.traverse((o) => {
        if (!o.userData.screen) return;
        o.userData.offMat ||= o.material;
        o.material = it.on ? picture : o.userData.offMat;
      });
      anyOn ||= !!it.on;
    }
    if (anyOn && !was) { since = 0; askNotices(); draw(); }
  }
  function tick(dt) {
    if (!anyOn) return;
    since += dt;
    if (since < SLIDE_S) return;
    since = 0;
    slide++;
    askNotices();
    draw();
  }

  // Buying a big TV: on a stand or on the wall? buy(mount) pays (main.js
  // onFurniture). The "Spend ₩…?" panel plays the tap on the same button
  // again, so the sheet stays open until the TV is mine.
  const sheet = el('div', 'sheet order-panel tank-panel tv-pick');
  sheet.hidden = true;
  game.$('wallet-panel').parentElement.append(sheet);
  const closeSheet = () => { sheet.hidden = true; };
  function pickMount(product, buy) {
    const id = product.furniture, x = el('button', 'sheet-x', '✕');
    x.setAttribute('aria-label', t('order.close'));
    x.onclick = closeSheet;
    const row = el('div', 'tank-row');
    for (const [mount, icon] of [['stand', '📺'], ['wall', '🖼️']]) {
      const b = el('button', 'chip', icon + ' ' + t('tv.' + mount));
      b.dataset.mount = mount;
      b.style.flex = '1';
      b.onclick = () => {
        if (game.inventory.has(id)) return closeSheet();
        buy(mount);
        if (!game.inventory.has(id)) return; // (asked first, or not enough money)
        setTvMount(id, mount);
        closeSheet();
        decor.labelDecor();
        if (!game.$('product-panel').hidden) shop.openProduct(product); // ("You have it")
      };
      row.append(b);
    }
    sheet.replaceChildren(x, el('h3', null, '📺 ' + localName(product.name, getLanguage())), el('p', null, t('tv.pickMount')), row, el('p', 'tank-empty', t('tv.pickNote', { n: won(TV_SWAP_FEE) })));
    sheet.hidden = false;
  }

  // The installer's visit: the TV near me changes between its stand and the
  // wall. Where it will go is worked out first, so nobody pays for a TV
  // that has nowhere to go.
  let busy = false, worker = null;
  function swap(it) {
    const d = decor.decor;
    if (busy || !d || d.guest || d.carry || !d.items.includes(it)) return;
    const f = furnitureById(it.id), base = f.item, toWall = !f.wall, room = game.interior.room;
    const next = furnitureById(toWall ? wallId(base) : base);
    const spot = { id: next.id, x: it.x, z: it.z, ry: it.ry };
    if (toWall) hangOnWall(spot, next.size, room);
    else { // down from the wall: its cabinet against the same wall
      const out = (next.size[1] - f.size[1]) / 2;
      spot.x += Math.sin(it.ry) * out; spot.z += Math.cos(it.ry) * out;
    }
    const others = d.items.filter((o) => o !== it);
    if ((pieceBlocked(spot, others) || outsideRoom(spot, room.w, room.d)) && !decor.freeSpot(spot)) return shop.toast(t('tv.noRoom'));
    const note = { k: 'ledger.tvInstall' };
    game.wallet.confirm(TV_SWAP_FEE, note, () => {
      if (busy || decor.decor !== d || !d.items.includes(it)) return;
      if (!game.wallet.spend(TV_SWAP_FEE, note, { ask: false })) return shop.toast(t('tv.poor', { n: won(TV_SWAP_FEE) }));
      game.refreshWallet?.();
      busy = true;
      game.action = game.STALE;
      shop.toast(t('tv.installer'));
      try { // the installer, in work clothes, at the TV
        worker = createCharacter({ model: 'basic', shirt: 'charcoal', pants: 'charcoal', hair: 'black', skin: 'light' });
        const side = f.size[0] / 2 - 0.2; // at one end of it, facing it
        worker.root.position.set(it.x + Math.sin(it.ry) * 0.7 + Math.cos(it.ry) * side, 0, it.z + Math.cos(it.ry) * 0.7 - Math.sin(it.ry) * side);
        worker.root.rotation.y = it.ry + Math.PI;
        d.built.scene.add(worker.root);
        worker.wave?.();
      } catch { worker = null; }
      setTimeout(() => done(d, it, base, toWall, spot), VISIT_S * 1000);
    });
  }
  function done(d, it, base, toWall, spot) {
    busy = false;
    worker?.root.removeFromParent();
    worker = null;
    setTvMount(base, toWall ? 'wall' : 'stand'); // (paid for: it counts even if I left home meanwhile)
    if (decor.decor === d && d.items.includes(it)) {
      it.id = spot.id;
      if (d.carry !== it) { it.x = spot.x; it.z = spot.z; it.ry = spot.ry; }
      if (spot.y) it.y = spot.y; else delete it.y;
      decor.rebuildDecor();
      game.sfx?.pop?.();
      shop.toast(t(toWall ? 'tv.onWall' : 'tv.onStand'));
    }
    decor.labelDecor();
    game.action = game.STALE;
  }

  function close() {
    anyOn = false;
    closeSheet();
    worker?.root.removeFromParent();
    worker = null;
  }
  return { paint, tick, pickMount, swap, close, get busy() { return busy; }, get on() { return anyOn; }, get slide() { return slide; } };
}
