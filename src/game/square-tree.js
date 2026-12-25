// The big tree on Seongsu Square that everyone decorates together
// (core/square-tree.js has the rules and the server). Downloaded a few
// seconds after the game starts; the tree itself is built the first time you
// come near the square in December.
//
// Drawn as: the trunk and the green tiers merged, a star, a spiral of warm
// bulbs (lit at night), a red skirt at its foot, and the players' ornaments
// as one InstancedMesh per shape (each in its owner's colour). The nearest
// few show their owner's name and message as you stand under it; mine
// sparkle.
//
// game: { scene, collision, labels (the name tags' layer), hud, at: [x, z],
// cloud, name(), toast(msg), dark() (0 day … 1 night), sfx, onHung() }.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { t, localName } from '../core/i18n.js';
import { filterText } from '../core/safety.js';
import { TREE, SHAPES, SHAPE_EMOJI, COLORS, WISHES, cleanNote, treeSeason, treeSlots, slotOf, newRequestId, LocalSquareTree, SupabaseSquareTree } from '../core/square-tree.js';
import { PEOPLE_K } from '../core/world-scale.js';
import '../ui/panels.css';

const BUILD_NEAR = 160; // m: built from this far off
const SHOW_NEAR = 260; // drawn within this many metres
const REFRESH = 45; // s between looks at the server while near
const TAG_NEAR = 6.5; // m: names show for ornaments this close
const MAX_TAGS = 5;
const REACH = 2.4; // m beyond the green's foot: close enough to hang one

const lambert = (color, o = {}) => new THREE.MeshLambertMaterial({ color, ...o });
const el = (tag, cls = '', text = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
// What an ornament says: its owner's own message (rude words, links and
// numbers masked) or the picked wish in my language.
const says = (r) => (r.note ? filterText(r.note) : localName(WISHES[r.wish] || WISHES[0]));

// One ornament of each shape, about 30 cm across, its back to the tree
// (+z faces out).
function shapeGeometry(kind) {
  const ext = (shape, depth = 0.06) => new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 6 }).translate(0, 0, -depth / 2);
  if (kind === 'ball') return new THREE.SphereGeometry(0.16, 10, 8);
  if (kind === 'star') {
    const s = new THREE.Shape();
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2, r = i % 2 ? 0.08 : 0.19; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); }
    return ext(s);
  }
  if (kind === 'heart') {
    const s = new THREE.Shape(), k = 0.016;
    s.moveTo(0, -9 * k);
    s.bezierCurveTo(-3 * k, -6 * k, -11 * k, -1 * k, -10 * k, 4 * k);
    s.bezierCurveTo(-9 * k, 9 * k, -2 * k, 10 * k, 0, 5 * k);
    s.bezierCurveTo(2 * k, 10 * k, 9 * k, 9 * k, 10 * k, 4 * k);
    s.bezierCurveTo(11 * k, -1 * k, 3 * k, -6 * k, 0, -9 * k);
    return ext(s, 0.08);
  }
  if (kind === 'bell') {
    const pts = [[0, 0.17], [0.03, 0.17], [0.06, 0.14], [0.08, 0.06], [0.1, -0.04], [0.15, -0.12], [0.15, -0.14], [0, -0.14]].map(([x, y]) => new THREE.Vector2(x, y));
    const bell = new THREE.LatheGeometry(pts, 10);
    const clapper = new THREE.SphereGeometry(0.035, 6, 4).translate(0, -0.16, 0);
    return mergeGeometries([bell.toNonIndexed(), clapper.toNonIndexed()]);
  }
  if (kind === 'cane') {
    const path = new THREE.CurvePath();
    path.add(new THREE.LineCurve3(new THREE.Vector3(0.05, -0.2, 0), new THREE.Vector3(0.05, 0.08, 0)));
    path.add(new THREE.QuadraticBezierCurve3(new THREE.Vector3(0.05, 0.08, 0), new THREE.Vector3(0.05, 0.2, 0), new THREE.Vector3(-0.04, 0.18, 0)));
    path.add(new THREE.LineCurve3(new THREE.Vector3(-0.04, 0.18, 0), new THREE.Vector3(-0.08, 0.1, 0)));
    return new THREE.TubeGeometry(path, 16, 0.032, 6, false);
  }
  // gift: a box with a ribbon cross on top
  const box = new THREE.BoxGeometry(0.24, 0.22, 0.24);
  const bow = new THREE.TorusGeometry(0.05, 0.018, 4, 8).translate(0, 0.14, 0);
  return mergeGeometries([box.toNonIndexed(), bow.toNonIndexed()]);
}

export function createSquareTree(game) {
  const [TX, TZ] = game.at;
  const th = TREE.h, tr = th * 0.3; // (its own size; on the square K times that, core/world-scale.js)
  const K = PEOPLE_K, TR = tr * K;
  const tiers = [[1, 0.1, 0.45], [0.75, 0.38, 0.4], [0.5, 0.62, 0.38]];
  const surface = (y) => {
    let r = 0;
    for (const [rk, y0, hk] of tiers) { const a = th * y0, b = a + th * hk; if (y >= a && y <= b) r = Math.max(r, tr * rk * (1 - (y - a) / (b - a))); }
    return r;
  };
  const pin = new URLSearchParams(globalThis.location?.search || '').get('xmas'); // ?xmas=1: in season whatever the date
  const inSeason = () => !!pin || treeSeason();

  // The backend: in Supabase when signed in, else this browser.
  let backend = null;
  const store = () => {
    const live = game.cloud?.status === 'cloud' && game.cloud.client && game.cloud.user;
    if (live && !(backend instanceof SupabaseSquareTree)) backend = new SupabaseSquareTree(game.cloud);
    if (!live && !backend) backend = new LocalSquareTree();
    return backend;
  };

  let built = null, rows = [], today = false, refreshT = 0, sparkleT = 0;
  const slots = treeSlots(surface, th, TREE.slots);

  function build() {
    const group = new THREE.Group();
    group.name = 'square-tree';
    group.position.set(TX, 0, TZ);
    group.scale.setScalar(K);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.45, th * 0.12, 10).translate(0, th * 0.06, 0), lambert('#5b3a22'));
    const leaf = tiers.map(([rk, y0, hk]) => new THREE.ConeGeometry(tr * rk, th * hk, 16).translate(0, th * y0 + th * hk / 2, 0));
    const green = new THREE.Mesh(mergeGeometries(leaf), lambert('#1f5a35', { flatShading: true }));
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(tr * 0.62, tr * 0.7, 0.28, 20).translate(0, 0.14, 0), lambert('#b8232c'));
    const skirtTrim = new THREE.Mesh(new THREE.CylinderGeometry(tr * 0.71, tr * 0.71, 0.06, 20).translate(0, 0.03, 0), lambert('#f4f1ea'));
    const star = new THREE.Mesh(new THREE.OctahedronGeometry(th * 0.065, 0), new THREE.MeshBasicMaterial({ color: '#e6c24a' }));
    star.position.y = th + th * 0.03;
    group.add(trunk, green, skirt, skirtTrim, star);
    // Warm bulbs in a spiral, seven turns.
    const bulbMat = new THREE.MeshBasicMaterial({ color: '#d9cdb0' });
    const lightN = 110, m4 = new THREE.Matrix4();
    const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(th * 0.011, 6, 4), bulbMat, lightN);
    for (let i = 0; i < lightN; i++) {
      const u = i / lightN, y = th * (0.12 + 0.82 * u), a = u * Math.PI * 2 * 7, r = surface(y) + 0.03;
      bulbs.setMatrixAt(i, m4.makeTranslation(Math.sin(a) * r, y, Math.cos(a) * r));
    }
    group.add(bulbs);
    // The tree's own few gold and silver balls, so it never stands quite bare
    // (players' ornaments are bigger and in their colours).
    const ownN = 28, own = new THREE.InstancedMesh(new THREE.SphereGeometry(0.1, 8, 6), lambert('#ffffff'), ownN);
    for (let i = 0; i < ownN; i++) {
      const u = (i * 0.7549 + 0.6) % 1, y = th * (0.14 + 0.74 * (1 - Math.sqrt(1 - u))), a = ((i * 0.5698 + 0.3) % 1) * Math.PI * 2, r = surface(y) + 0.04;
      own.setMatrixAt(i, m4.makeTranslation(Math.sin(a) * r, y, Math.cos(a) * r));
      own.setColorAt(i, new THREE.Color(i % 2 ? '#d9b44a' : '#cfd3d8'));
    }
    group.add(own);
    // A soft warm pool on the ground at night (fades out at its edge).
    const cv = document.createElement('canvas');
    cv.width = cv.height = 64;
    const cx = cv.getContext('2d'), grad = cx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255,220,150,1)'); grad.addColorStop(0.45, 'rgba(255,210,140,0.45)'); grad.addColorStop(1, 'rgba(255,200,130,0)');
    cx.fillStyle = grad; cx.fillRect(0, 0, 64, 64);
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(th * 1.3, th * 1.3).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    glow.position.y = 0.05; glow.renderOrder = 1;
    group.add(glow);
    // The players' ornaments: one InstancedMesh per shape.
    const mat = lambert('#ffffff');
    const meshes = SHAPES.map((k) => {
      const m = new THREE.InstancedMesh(shapeGeometry(k), mat, TREE.slots);
      m.count = 0;
      m.setColorAt(0, new THREE.Color('#ffffff'));
      m.frustumCulled = false; // (the instances are spread over the whole tree)
      group.add(m);
      return m;
    });
    // A twinkle over my newest ornament.
    const sparkle = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), new THREE.MeshBasicMaterial({ color: '#fff6c8' }));
    sparkle.visible = false;
    group.add(sparkle);
    game.scene.add(group);
    // Round the skirt: you walk round the tree, not through it.
    const ring = Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return [TX + Math.sin(a) * TR * 0.72, TZ + Math.cos(a) * TR * 0.72]; });
    game.collision?.add([{ p: ring, low: true, off: () => !inSeason() }]);
    // Name tags: a few divs, reused.
    const tags = Array.from({ length: MAX_TAGS }, () => {
      const d = el('div', 'nametag npc temple-tag');
      d.style.display = 'none';
      game.labels?.appendChild(d);
      return d;
    });
    built = { group, meshes, bulbMat, glow, sparkle, tags };
    paint();
  }

  // The ornaments onto the tree: the newest take a spot first.
  const q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), pos = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), m4 = new THREE.Matrix4(), col = new THREE.Color();
  function paint() {
    if (!built) return;
    const taken = new Set(), counts = SHAPES.map(() => 0);
    let mine = null;
    for (const r of [...rows].sort((a, b) => b.id - a.id)) {
      const s = slotOf(r.id);
      if (taken.has(s)) continue;
      taken.add(s);
      r.slot = s;
      const m = built.meshes[r.shape], i = counts[r.shape]++;
      const [x, y, z] = slots[s];
      q.setFromAxisAngle(up, Math.atan2(x, z));
      m.setMatrixAt(i, m4.compose(pos.set(x, y, z), q, one));
      m.setColorAt(i, col.set(COLORS[r.color] || '#ffffff'));
      if (r.mine && !mine) mine = r;
    }
    built.meshes.forEach((m, k) => { m.count = counts[k]; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; });
    built.mine = mine;
    if (mine) { const [x, y, z] = slots[mine.slot]; built.sparkle.position.set(x * 1.06, y + 0.24, z * 1.06); }
    built.sparkle.visible = !!mine;
  }
  const shown = () => rows.filter((r) => r.slot != null);

  async function refresh() {
    const st = store();
    const r = await st.list();
    if (r.error) return;
    rows = r.rows;
    today = await st.hungToday();
    paint();
  }

  // The panel: pick a shape, a colour and a message, and hang it; or, once
  // today's is up, see that. Either way 🚩 reports someone's ornament.
  let sheet = null, pick = { shape: 0, color: 0, wish: 0 }, own = false, note = '', busy = false, requestId = newRequestId();
  let reporting = false, asking = null, lastP = null; // asking: the ornament row picked to report
  function close() { if (sheet && !busy) sheet.hidden = true; }
  const reportBtn = () => {
    const b = el('button', 'chip sqtree-report', '🚩 ' + t('sqtree.report'));
    b.type = 'button';
    b.onclick = () => { reporting = true; asking = null; render(); };
    return b;
  };
  // Others' ornaments on the tree, the nearest to me first.
  function others() {
    const p = lastP || { x: TX, z: TZ };
    return shown().filter((r) => !r.mine).map((r) => { const [x, y, z] = slots[r.slot].map((q) => q * K); return { r, d: Math.hypot(TX + x - p.x, y - 1.4 * K, TZ + z - p.z) }; })
      .sort((a, b) => a.d - b.d).slice(0, 12).map((o) => o.r);
  }
  function renderReport(parts) {
    parts.push(el('p', 'fine', t('sqtree.reportWho')));
    const list = others();
    if (!list.length) parts.push(el('p', 'board-empty', t('sqtree.noOthers')));
    const box = el('div', 'wish-list sqtree-report-list');
    for (const r of list) {
      const b = el('button', 'wish-item' + (asking?.id === r.id ? ' on' : ''), `${SHAPE_EMOJI[r.shape]} ${r.name} · ${says(r)}`);
      b.type = 'button';
      b.onclick = () => { asking = asking?.id === r.id ? null : r; render(); };
      box.append(b);
    }
    parts.push(box);
    if (asking) {
      parts.push(el('p', 'fine', t('report.treeAsk', { name: asking.name })));
      const go = el('button', 'chip report-go', busy ? '…' : '🚩 ' + t('report.btn'));
      go.type = 'button';
      go.disabled = busy;
      go.onclick = sendReport;
      parts.push(go);
    }
    const back = el('button', 'chip', t('report.back'));
    back.type = 'button';
    back.onclick = () => { reporting = false; asking = null; render(); };
    parts.push(back);
  }
  async function sendReport() {
    const r = asking;
    if (!r || busy) return;
    busy = true;
    render();
    const res = await store().report(r.id);
    busy = false;
    asking = null;
    reporting = false;
    game.toast(t(res === 'ok' || res === 'invalid' ? 'report.done' : res === 'rate' ? 'report.rate' : res === 'missing' ? 'report.missing' : 'report.network'));
    render();
  }
  function render() {
    const st = store();
    const x = el('button', 'sheet-x', '✕');
    x.type = 'button'; x.setAttribute('aria-label', 'Close'); x.onclick = close;
    const parts = [x, el('strong', 'wallet-title', '🎄 ' + t(reporting ? 'sqtree.report' : today ? 'sqtree.mine' : 'sqtree.hang'))];
    if (st.missing) { parts.push(el('p', 'board-empty', t('sqtree.missing'))); sheet.replaceChildren(...parts); return; }
    if (reporting) { renderReport(parts); sheet.replaceChildren(...parts); return; }
    if (today) {
      parts.push(el('p', 'fine', t('sqtree.limit')), el('small', 'fine', t('sqtree.count', { n: shown().length })), reportBtn());
      sheet.replaceChildren(...parts);
      return;
    }
    parts.push(el('p', 'fine', t('sqtree.how')));
    if (!st.shared) parts.push(el('p', 'fine board-warn', t('sqtree.local')));
    const radio = (cls, list, key, make) => {
      const box = el('div', cls);
      box.setAttribute('role', 'radiogroup');
      list.forEach((v, i) => {
        const b = make(v, i);
        b.type = 'button';
        b.classList.toggle('on', pick[key] === i);
        b.setAttribute('role', 'radio');
        b.setAttribute('aria-checked', String(pick[key] === i));
        b.onclick = () => { pick[key] = i; render(); };
        box.append(b);
      });
      return box;
    };
    parts.push(el('b', 'lock-sub', t('sqtree.shape')));
    parts.push(radio('xtree-row', SHAPE_EMOJI, 'shape', (e) => el('button', 'xtree-item', e)));
    parts.push(el('b', 'lock-sub', t('sqtree.color')));
    parts.push(radio('wish-colors', COLORS, 'color', (c) => { const b = el('button', 'wish-color'); b.style.setProperty('--c', c); b.setAttribute('aria-label', c); return b; }));
    parts.push(el('b', 'lock-sub', t('sqtree.wish')));
    const wishes = radio('wish-list', WISHES, 'wish', (w) => el('button', 'wish-item', localName(w)));
    if (own) for (const b of wishes.children) { b.classList.remove('on'); b.setAttribute('aria-checked', 'false'); }
    for (const b of wishes.children) b.addEventListener('click', () => { own = false; render(); });
    if (st.notes) {
      // Or a message of my own (Yozi 2026-12-17).
      const w = el('button', 'wish-item sqtree-own' + (own ? ' on' : ''), '✏️ ' + t('sqtree.write'));
      w.type = 'button';
      w.setAttribute('role', 'radio');
      w.setAttribute('aria-checked', String(own));
      w.onclick = () => { own = true; render(); sheet.querySelector('.sqtree-note')?.focus(); };
      wishes.append(w);
    }
    parts.push(wishes);
    if (own && st.notes) {
      const box = el('input', 'sqtree-note');
      box.type = 'text';
      box.maxLength = TREE.maxNote * 2; // (emoji count twice here; cleanNote cuts by character)
      box.value = note;
      box.placeholder = t('sqtree.notePh', { n: TREE.maxNote });
      box.setAttribute('aria-label', t('sqtree.write'));
      box.oninput = () => { note = box.value; };
      box.onkeydown = (e) => { if (e.key === 'Enter') hang(); };
      parts.push(box, el('small', 'fine', t('sqtree.noteRule')));
    }
    const go = el('button', 'primary', busy ? '…' : SHAPE_EMOJI[pick.shape] + ' ' + t('sqtree.go'));
    go.type = 'button';
    go.disabled = busy;
    go.onclick = hang;
    parts.push(go);
    parts.push(el('small', 'fine', t('sqtree.count', { n: shown().length })));
    parts.push(reportBtn());
    sheet.replaceChildren(...parts);
  }
  function open() {
    reporting = false;
    asking = null;
    if (!sheet) {
      sheet = el('div', 'sheet board-panel love-lock-panel wish-panel sqtree-panel');
      sheet.setAttribute('role', 'dialog');
      sheet.addEventListener('keydown', (e) => { if (e.key !== 'Escape') e.stopPropagation(); });
      game.hud.append(sheet);
    }
    sheet.hidden = false;
    render();
  }
  async function hang() {
    if (busy) return;
    busy = true;
    render();
    const text = own ? cleanNote(note) : '';
    if (own && !text) { game.toast(t('sqtree.notePh', { n: TREE.maxNote })); busy = false; render(); return; }
    const r = await store().hang({ requestId, ...pick, note: text, name: game.name() });
    busy = false;
    if (r.error) {
      if (r.error === 'limit') today = true;
      game.toast(t({ limit: 'sqtree.limit', missing: 'sqtree.missing', chat: 'sqtree.noChat' }[r.error] || 'sqtree.network'));
      if (r.error === 'limit') close(); else render();
      return;
    }
    requestId = newRequestId();
    note = '';
    own = false;
    today = true;
    rows = [...rows.filter((o) => o.id !== r.ornament.id), r.ornament];
    paint();
    game.sfx?.pop?.();
    game.toast(t('sqtree.done'));
    game.onHung?.();
    close();
  }

  const near = (p, r) => Math.hypot(p.x - TX, p.z - TZ) < r;
  function hideTags() { if (built) for (const d of built.tags) d.style.display = 'none'; }
  const v = new THREE.Vector3();
  return {
    get open() { return !!sheet && !sheet.hidden; },
    close,
    acts(p) {
      if (!built || !built.group.visible || !near(p, TR + REACH)) return [];
      lastP = { x: p.x, z: p.z };
      if (today) return [{ key: 'sqtree-mine', label: '🎄 ' + t('sqtree.mine'), run: () => { sparkleT = 3; open(); } }];
      return [{ key: 'sqtree-hang', label: '🎄 ' + t('sqtree.hang'), run: open }];
    },
    // Each frame on the street (on: walking the street, not in a room).
    update(dt, p, on, camera, w, h) {
      const season = on && inSeason();
      const d = Math.hypot(p.x - TX, p.z - TZ);
      if (!built) { if (season && d < BUILD_NEAR) build(); return; }
      built.group.visible = season && d < SHOW_NEAR;
      if (!built.group.visible) { hideTags(); if (sheet && !sheet.hidden) close(); return; }
      if (sheet && !sheet.hidden && !busy && !near(p, TR + REACH + 1.5)) close(); // walked away
      if ((refreshT -= dt) <= 0) { refreshT = REFRESH; refresh().catch(() => {}); }
      const k = Math.max(0, Math.min(1, game.dark() * 1.4));
      built.bulbMat.color.set('#d9cdb0').lerp(col.set('#fff0b0'), k);
      built.glow.material.opacity = 0.4 * k;
      built.glow.visible = k > 0.02;
      sparkleT = Math.max(0, sparkleT - dt);
      const tt = performance.now() / 1000;
      built.sparkle.rotation.y = tt * 2;
      built.sparkle.scale.setScalar((sparkleT > 0 ? 2.2 : 1) * (0.75 + 0.35 * Math.sin(tt * 5)));
      // Names of the nearest few (mine first), when standing under the tree.
      if (!camera || d > TR + TAG_NEAR) { hideTags(); return; }
      const list = shown().map((r) => { const [x, y, z] = slots[r.slot].map((q) => q * K); return { r, x: TX + x, y, z: TZ + z, d: Math.hypot(TX + x - p.x, y - 1.4 * K, TZ + z - p.z) }; })
        .filter((o) => o.d < TAG_NEAR || (o.r.mine && o.d < TAG_NEAR * 2)).sort((a, b) => (b.r.mine ? 1 : 0) - (a.r.mine ? 1 : 0) || a.d - b.d).slice(0, MAX_TAGS);
      built.tags.forEach((tag, i) => {
        const o = list[i];
        if (!o) { tag.style.display = 'none'; return; }
        v.set(o.x, o.y + 0.25 * K, o.z).project(camera);
        if (v.z > 1 || Math.abs(v.x) > 1.1 || Math.abs(v.y) > 1.1) { tag.style.display = 'none'; return; }
        const text = `${SHAPE_EMOJI[o.r.shape]} ${o.r.name} · ${says(o.r)}`;
        if (tag.textContent !== text) tag.textContent = text;
        tag.classList.toggle('mine', !!o.r.mine);
        tag.style.display = '';
        tag.style.transform = `translate(-50%, -100%) translate(${(v.x * 0.5 + 0.5) * w}px, ${(-v.y * 0.5 + 0.5) * h}px)`;
      });
    },
    state: () => ({ built: !!built, shown: !!built?.group.visible, at: [TX, TZ], rows: shown().length, today, mine: !!built?.mine, shared: !!backend?.shared }),
  };
}
