// TVs at home (core/tv-pieces.js). Loaded with import() the first time a TV
// is switched on, bought or remounted (game/decor.js), never with the game.
//   - Switched on, a TV shows MODU NEWS: the operators' pinned notices first
//     (supabase/030_pinned_notices.sql, the ones at the top of the chat),
//     then the game's update news (data/news.js), one headline at a time.
//     One picture for every TV in the room, drawn again only when the
//     headline changes.
//   - Channel 2 is MODU ECON (Yozi 2026-12-02: "그럼 tv채널도 여러 개 해야겠네"):
//     모두증권's rumours and how they came out, the sectors that moved most
//     and the two indexes (asked of the server every five minutes while a TV
//     is on it; the words come with ui/invest-ui.js, loaded then).
//   - Buying a big TV asks first: on a stand or on the wall.
//   - Later an installer changes it for ₩50,000 (TV_SWAP_FEE): asked in the
//     game's own "Spend ₩…?" panel, paid through the wallet (so the server's
//     ledger has it), then the installer (a blue MODU ELECTRONICS vest,
//     모두전자) comes in at the door, walks to the TV, says they're here
//     on a house call, works a moment and walks back out. Visitors see
//     the same (Yozi 2026-12-01).
import * as THREE from 'three';
import { getLanguage, localName, t } from '../core/i18n.js';
import { furnitureById, outsideRoom, pieceBlocked } from '../core/furniture.js';
import { TV_SWAP_FEE, hangOnWall, setTvMount, wallId } from '../core/tv-pieces.js';
import { cleanNotice } from '../core/announce.js';
import { createCharacter } from '../core/character.js';
import { NEWS } from '../data/news.js';
import { pctText, priceText, sectorOf, THEME_ICON } from '../core/invest.js';
import { did } from '../core/did.js';

const SLIDE_S = 7, VISIT_S = 3.5; // seconds a headline stays; seconds the installer works
const WALK = 2.4; // m/s the installer walks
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

// Channel 2's slides, from the market (invest_market) and the last days'
// news (invest_news), in the words of ui/invest-ui.js (K): the news lines
// (newest first, six at most), then the sectors that moved most and the two
// indexes as small tables. [] when there is nothing to show.
export function econSlides(mk, items, K) {
  if (!mk?.themes?.length || !K) return [];
  const news = K.newsFeed(items).slice(0, 6).map((n) => ({ e: n.icon, d: String(n.at || '').slice(5).replace('-', '.'), text: n.text, dir: n.dir }));
  const by = {};
  for (const t of mk.themes) { const sec = t.sector || sectorOf(t.id); if (sec) (by[sec] ||= []).push(Number(t.change) || 0); }
  const sectors = Object.entries(by).map(([id, c]) => ({ id, change: c.reduce((a, b) => a + b, 0) / c.length }))
    .sort((a, b) => Math.abs(b.change) - Math.abs(a.change)).slice(0, 5)
    .map((x) => ({ name: `${THEME_ICON[x.id] || ''} ${K.themeName(x.id)}`, change: x.change, pct: pctText(x.change) }));
  const idx = mk.themes.filter((t) => !(t.sector || sectorOf(t.id)))
    .map((t) => ({ name: `${THEME_ICON[t.id] || ''} ${K.themeName(t.id)}`, price: priceText(t.id, t.price), change: Number(t.change) || 0, pct: pctText(t.change) }));
  const mood = K.moodText(mk);
  return [...news, ...(sectors.length ? [{ rows: sectors, board: 'sectors' }] : []), ...(idx.length ? [{ rows: idx, board: 'index', foot: mood }] : [])];
}

export function createTv(game, decor) {
  const { shop } = game;
  // A picture for each channel: 1 the update news, 2 the market's.
  const screen = () => {
    const canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return { g: canvas.getContext('2d'), tex, mat: new THREE.MeshBasicMaterial({ map: tex }) };
  };
  const ch1 = screen(), ch2 = screen();
  let notices = [], asked = 0, slide = 0, since = 0, anyOn = false, anyEcon = false;
  let econ = [], econAsked = 0;

  // The pinned notices, asked for again at most every five minutes.
  function askNotices() {
    const client = game.cloud?.client;
    if (!client || Date.now() - asked < 300000) return;
    asked = Date.now();
    try {
      Promise.resolve(client.rpc('pinned_announcements')).then(({ data }) => { if (Array.isArray(data)) { notices = data.filter((n) => n?.pinned !== false).slice(0, 5); if (anyOn) draw(); } }, () => {});
    } catch { /* offline: the update news alone */ }
  }
  // The market and its news for channel 2, at most every five minutes.
  function askEcon() {
    const cloud = game.cloud;
    if (!cloud?.investMarket || Date.now() - econAsked < 300000) return;
    econAsked = Date.now();
    Promise.all([import('../ui/invest-ui.js'), cloud.investMarket(), cloud.investNews(7)]).then(([K, mk, nw]) => {
      if (mk?.status !== 'ok') return;
      econ = econSlides(mk, nw?.status === 'ok' ? nw.items : [], K);
      if (anyEcon) draw();
    }, () => {});
  }
  // One slide on a channel's picture: the top band (the channel and the day),
  // the headline or a small table, the bottom band (what this is, where we are).
  function drawOn(scr, { brand, band, sky, list, ticker }) {
    const { g, tex } = scr, lang = getLanguage(), rtl = lang === 'ar';
    const s = list[slide % list.length];
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, sky[0]); bg.addColorStop(1, sky[1]);
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.direction = rtl ? 'rtl' : 'ltr';
    g.textBaseline = 'middle';
    g.fillStyle = band; g.fillRect(0, 0, 178, 44);
    g.fillStyle = '#ffffff'; g.font = 'bold 24px sans-serif'; g.textAlign = 'left'; g.direction = 'ltr';
    g.fillText(brand, 14, 23);
    g.fillStyle = 'rgba(255,255,255,0.14)'; g.fillRect(178, 0, W - 178, 44);
    g.fillStyle = '#ffe9a8'; g.font = 'bold 20px sans-serif'; g.textAlign = 'right';
    g.fillText(s.notice ? t('tv.notice') : s.rows ? t(s.board === 'index' ? 'tv.econIndex' : 'tv.econSectors') : s.d ? s.d.slice(-11).replace(/^\d{4}-/, '').replace('-', '.') : '', W - 14, 23);
    if (s.rows) {
      // A small table: name, price (the indexes), change (red up, blue down, as on Korean boards).
      const rh = Math.min(38, 176 / s.rows.length), y0 = 56 + (176 - rh * s.rows.length) / 2 + (s.foot ? -8 : 0);
      s.rows.forEach((r, i) => {
        const y = y0 + i * rh + rh / 2;
        g.font = `bold ${Math.round(rh * 0.6)}px sans-serif`;
        g.fillStyle = '#ffffff'; g.textAlign = 'left'; g.fillText(r.name, 28, y, r.price ? 230 : 320);
        g.textAlign = 'right';
        if (r.price) g.fillText(r.price, 370, y, 110);
        g.fillStyle = r.change > 0.0005 ? '#ff8a8e' : r.change < -0.0005 ? '#7cc0ff' : '#c9d1db';
        g.fillText(r.pct, W - 28, y, 100);
      });
      if (s.foot) { g.fillStyle = '#dfe8ff'; g.font = '18px sans-serif'; g.textAlign = 'center'; g.fillText(s.foot, W / 2, 232, W - 40); }
    } else {
      g.font = '64px sans-serif'; g.textAlign = 'center';
      g.fillText(s.e, rtl ? W - 54 : 54, 142);
      g.direction = rtl ? 'rtl' : 'ltr';
      g.fillStyle = s.dir > 0 ? '#ffc9cb' : s.dir < 0 ? '#c4e2ff' : '#ffffff';
      let size = 40, lines;
      do { size -= 2; g.font = `bold ${size}px sans-serif`; lines = wrapLines((x) => g.measureText(x).width, s.text, W - 120); } while (lines.length * (size + 8) > 186 && size > 16);
      const lh = size + 8, y0 = 142 - ((lines.length - 1) * lh) / 2;
      g.textAlign = rtl ? 'right' : 'left';
      lines.forEach((l, i) => g.fillText(l, rtl ? W - 104 : 104, y0 + i * lh));
    }
    g.direction = rtl ? 'rtl' : 'ltr';
    g.fillStyle = '#081430'; g.fillRect(0, H - 40, W, 40);
    g.fillStyle = '#ffd24a'; g.fillRect(0, H - 40, W, 3);
    g.fillStyle = '#dfe8ff'; g.font = '18px sans-serif'; g.textAlign = rtl ? 'right' : 'left';
    g.fillText(ticker, rtl ? W - 14 : 14, H - 18, W - 90);
    g.direction = 'ltr'; g.textAlign = rtl ? 'left' : 'right';
    g.fillText(`${(slide % list.length) + 1} / ${list.length}`, rtl ? 14 : W - 14, H - 18);
    tex.needsUpdate = true;
  }
  function draw() {
    if (anyOn) drawOn(ch1, { brand: 'MODU NEWS', band: '#d7263d', sky: ['#0a1d47', '#16428c'], list: slidesOf(notices, NEWS, getLanguage()), ticker: t('tv.ticker') });
    if (anyEcon) drawOn(ch2, { brand: 'MODU ECON', band: '#0b8a57', sky: ['#07251d', '#0f4a3a'], list: econ.length ? econ : [{ e: '📈', text: t('tv.econOff') }], ticker: t('tv.econTicker') });
  }
  // Every TV in the room: the news on the ones that are on, their own dark
  // screens on the others.
  function paint() {
    const was = anyOn, wasEcon = anyEcon;
    anyOn = false; anyEcon = false;
    for (const it of decor.decor?.items || []) {
      if (!it.mesh || !furnitureById(it.id)?.tv) continue;
      it.mesh.traverse((o) => {
        if (!o.userData.screen) return;
        o.userData.offMat ||= o.material;
        o.material = it.on === 2 ? ch2.mat : it.on ? ch1.mat : o.userData.offMat;
      });
      if (it.on === 2) anyEcon = true; else anyOn ||= !!it.on;
    }
    if ((anyOn && !was) || (anyEcon && !wasEcon)) {
      did('tv');
      if (!was && !wasEcon) since = 0;
      if (anyOn) askNotices();
      if (anyEcon) askEcon();
      draw();
    }
  }
  function tick(dt) {
    tickVisit(dt);
    if (!anyOn && !anyEcon) return;
    since += dt;
    if (since < SLIDE_S) return;
    since = 0;
    slide++;
    if (anyOn) askNotices();
    if (anyEcon) askEcon();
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
  let busy = false, visit = null, pending = null;
  // The blue vest over the shirt, the company's name across the back and on the chest.
  function vest() {
    const g = new THREE.Group();
    const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.262, 0.268, 0.22, 16, 1, true), new THREE.MeshLambertMaterial({ color: 0x1f5fd0, side: THREE.DoubleSide }));
    shell.position.y = 0.52;
    const c = document.createElement('canvas');
    c.width = 256; c.height = 64;
    const x = c.getContext('2d');
    x.fillStyle = '#1f5fd0'; x.fillRect(0, 0, 256, 64);
    x.fillStyle = '#ffffff'; x.font = 'bold 44px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText('모두전자', 128, 34);
    const name = new THREE.CanvasTexture(c);
    name.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.MeshBasicMaterial({ map: name });
    const back = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.1), m);
    back.position.set(0, 0.54, -0.272); back.rotation.y = Math.PI;
    const chest = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.0375), m);
    chest.position.set(0.1, 0.58, 0.266); chest.rotation.y = 0.38;
    g.add(shell, back, chest);
    return g;
  }
  // What the installer says, over their head.
  function bubble(text) {
    const c = document.createElement('canvas');
    c.width = 512; c.height = 112;
    const x = c.getContext('2d');
    x.fillStyle = '#ffffff'; x.beginPath(); x.roundRect(4, 4, 504, 104, 40); x.fill();
    x.strokeStyle = '#1f5fd0'; x.lineWidth = 6; x.stroke();
    x.fillStyle = '#2a2622'; x.textAlign = 'center'; x.textBaseline = 'middle';
    let size = 46;
    do { size -= 2; x.font = `bold ${size}px sans-serif`; } while (x.measureText(text).width > 460 && size > 16);
    x.fillText(text, 256, 58);
    const tex2 = new THREE.CanvasTexture(c);
    tex2.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex2, depthTest: false }));
    s.scale.set(1.5, 0.33, 1);
    s.position.y = 1.62;
    s.renderOrder = 9;
    // Right by the camera (they come in at the door, behind me) it would fill the screen: it fades in from 2 m.
    const at = new THREE.Vector3();
    s.onBeforeRender = (r, sc, cam) => { s.material.opacity = Math.min(1, Math.max(0, (cam.position.distanceTo(s.getWorldPosition(at)) - 2) / 1.5)); };
    s.material.transparent = true;
    return s;
  }
  function endVisit() {
    visit?.w.root.removeFromParent();
    visit = null;
  }
  // The installer's visit in home d: in at the door, to at ([x, z, facing]),
  // a moment's work (then after()), and back out. False if it couldn't start.
  function startVisit(d, at, after = null) {
    endVisit();
    try {
      const w = createCharacter({ model: 'basic', shirt: 'sky', pants: 'navy', hair: 'black', dye: 'black', hairStyle: 'short', skin: 'light' });
      w.addProp('body', vest());
      const room = game.interior.room, door = [0, (room.z1 ?? room.d / 2) - 0.9];
      w.root.position.set(door[0], 0, door[1]);
      const say = bubble(t('tv.hello'));
      w.root.add(say);
      d.built.scene.add(w.root);
      visit = { w, d, door, at, say, phase: 'in', t: 0, after };
      return true;
    } catch { visit = null; return false; }
  }
  function tickVisit(dt) {
    const v = visit;
    if (!v) return;
    if (decor.decor !== v.d) return endVisit();
    const p = v.w.root.position;
    if (v.phase === 'work') {
      v.w.animate(dt, 0);
      if ((v.t += dt) < VISIT_S) return;
      v.phase = 'out'; v.say.visible = false;
      const a = v.after; v.after = null; a?.();
      return;
    }
    const goal = v.phase === 'out' ? v.door : v.at, dx = goal[0] - p.x, dz = goal[1] - p.z, dist = Math.hypot(dx, dz), step = WALK * dt;
    if (dist > step) {
      p.x += (dx / dist) * step; p.z += (dz / dist) * step;
      v.w.root.rotation.y = Math.atan2(dx, dz);
      v.w.animate(dt, 0.6);
    } else if (v.phase === 'in') {
      p.x = goal[0]; p.z = goal[1];
      v.w.root.rotation.y = v.at[2];
      v.phase = 'work'; v.t = 0;
      v.w.wave?.();
    } else endVisit();
  }
  // In a home I'm visiting: the host's installer, as their game says ([x, z, facing]).
  function showVisit(a) {
    const d = decor.decor, r = game.interior?.room;
    if (!d?.guest || !r || !Array.isArray(a) || !a.slice(0, 3).every(Number.isFinite) || Math.abs(a[0]) > r.w / 2 || Math.abs(a[1]) > r.d / 2) return;
    startVisit(d, [a[0], a[1], a[2]]);
  }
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
      // The installer comes in at the door and walks over to one end of the TV, facing it.
      const side = f.size[0] / 2 - 0.2, at = [it.x + Math.sin(it.ry) * 0.7 + Math.cos(it.ry) * side, it.z + Math.cos(it.ry) * 0.7 - Math.sin(it.ry) * side, it.ry + Math.PI];
      pending = () => done(d, it, base, toWall, spot);
      game.onTvVisit?.(at); // (visitors see the installer too: game/home-visits.js)
      if (!startVisit(d, at, () => { const p = pending; pending = null; p?.(); })) setTimeout(() => { const p = pending; pending = null; p?.(); }, VISIT_S * 1000);
    });
  }
  function done(d, it, base, toWall, spot) {
    busy = false;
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
    anyOn = false; anyEcon = false;
    closeSheet();
    endVisit();
    if (pending) { const p = pending; pending = null; setTimeout(p, 0); } // (left home mid-visit: it's paid for, the mount still changes)
  }
  return { paint, tick, pickMount, swap, showVisit, close, get visiting() { return visit?.phase || null; }, get busy() { return busy; }, get on() { return anyOn || anyEcon; }, get econ() { return anyEcon ? econ.length : -1; }, get slide() { return slide; } };
}
