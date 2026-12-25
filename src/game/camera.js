// A camera's viewfinder, the camera corner's counter and the photo album
// (Yozi 2026-11-30; core/camera.js has the cameras, core/camera-lab.js the
// till and the looks). Loaded by game/camera-kit.js the first time a camera
// is used or bought, so none of it is in the first download.
//
// The viewfinder is the first-person view (game/first-person.js) with the
// lens's angle: the wheel or a pinch zooms, a frame in the middle shows what
// the photo will hold. A photo is drawn once, off screen, from the same
// place (as game/ride-photo.js does): name tags and chat bubbles are page
// elements, not part of the 3D view, so they are never in a photo.
//
// game: { cloud, wallet, bag, held (getter), setHeld(h), toast(m), sfx, hud,
//   panels (where sheets go), renderer, camera, canvas, renderScenes(),
//   firstPerson, me, refreshWallet(), storeName() }; kit: game/camera-kit.js.
import * as THREE from 'three';
import { getLanguage, localName, t } from '../core/i18n.js';
import { CAMERAS, CAMERA_ITEMS, cameraEntry, unloaded } from '../core/camera.js';
import { ADJUST, CAMERA_LOOK, LOOKS, LOOK_IDS, LocalCameraLab, adjusted, bokeh, SupabaseCameraLab, applyLook, frameFov, frameSize, newRequestId, zoomFov } from '../core/camera-lab.js';
import { filmDate } from '../core/ride-photos.js';
import { wonText } from './spend-ask.js';

const CSS = `
html.cam-on #hud > :not(.cam-vf, .cam-print), html.cam-on #labels, html.cam-on .credit, html.cam-on .ui-eye { visibility: hidden !important; }
html.cam-on #hud :is(.joystick, .toast, .spend-ask) { visibility: visible !important; }
html.cam-lift #hud .joystick:not(.float, .custom) { bottom: var(--cam-lift) !important; }
#hud > .cam-vf { position: fixed; inset: 0; z-index: 30; pointer-events: none; font: 600 13px/1.2 system-ui, sans-serif; color: #fff; }
.cam-frame { position: absolute; left: 50%; top: 40%; transform: translate(-50%, -50%); box-shadow: 0 0 0 200vmax rgba(8, 8, 10, 0.78); border: 1.5px solid rgba(255, 255, 255, 0.85); border-radius: 3px; }
.cam-frame::before, .cam-frame::after { content: ''; position: absolute; left: 50%; top: 50%; background: rgba(255, 255, 255, 0.8); }
.cam-frame::before { width: 22px; height: 1.5px; margin: -0.75px 0 0 -11px; }
.cam-frame::after { width: 1.5px; height: 22px; margin: -11px 0 0 -0.75px; }
.cam-frame i { position: absolute; width: 16px; height: 16px; border: 2.5px solid #ffd34d; }
.cam-frame i:nth-child(1) { left: 8px; top: 8px; border-right: 0; border-bottom: 0; }
.cam-frame i:nth-child(2) { right: 8px; top: 8px; border-left: 0; border-bottom: 0; }
.cam-frame i:nth-child(3) { left: 8px; bottom: 8px; border-right: 0; border-top: 0; }
.cam-frame i:nth-child(4) { right: 8px; bottom: 8px; border-left: 0; border-top: 0; }
.cam-frame.flash { animation: cam-flash 0.28s ease-out; }
@keyframes cam-flash { 0% { background: #fff; } 100% { background: transparent; } }
.cam-info { position: absolute; left: 32px; right: 32px; top: 10px; display: flex; justify-content: space-between; text-shadow: 0 1px 2px #000; font-variant-numeric: tabular-nums; }
.cam-brand { position: absolute; left: 0; right: 0; bottom: 8px; text-align: center; font: 700 11px/1 system-ui, sans-serif; letter-spacing: 0.08em; opacity: 0.75; text-shadow: 0 1px 2px #000; }
.cam-brand b { color: #ffd34d; }
.cam-bar { position: absolute; left: 0; right: 0; bottom: max(14px, env(safe-area-inset-bottom)); display: flex; flex-direction: column; align-items: center; gap: 8px; }
.cam-bar > * { pointer-events: auto; }
.cam-row { display: flex; align-items: center; gap: 14px; }
.cam-btn { width: 46px; height: 46px; border-radius: 50%; border: 0; background: rgba(30, 30, 34, 0.85); color: #fff; font-size: 20px; cursor: pointer; }
.cam-btn[aria-pressed="true"] { background: #ffd34d; }
.cam-shutter { width: 68px; height: 68px; border-radius: 50%; border: 4px solid #fff; background: #e5484d; cursor: pointer; box-shadow: 0 2px 10px rgba(0, 0, 0, 0.5); }
.cam-shutter:active { transform: scale(0.93); }
.cam-shutter:disabled { background: #777; }
.cam-zoom { display: flex; align-items: center; gap: 8px; background: rgba(30, 30, 34, 0.8); padding: 5px 12px; border-radius: 16px; }
.cam-zoom input { width: min(46vw, 220px); }
.cam-looks { display: flex; gap: 6px; max-width: 96vw; overflow-x: auto; padding: 2px 8px; scrollbar-width: none; }
.cam-looks::-webkit-scrollbar { display: none; }
.cam-looks button { flex: none; }
.cam-tune { display: grid; grid-template-columns: auto 1fr; align-items: center; gap: 5px 10px; background: rgba(30, 30, 34, 0.86); padding: 8px 14px; border-radius: 14px; width: min(92vw, 330px); box-sizing: border-box; }
.cam-tune[hidden], .cam-vf.tuning .cam-looks, .cam-vf.tuning .cam-zoom { display: none; }
.cam-tune input { width: 100%; min-width: 0; margin: 0; }
.cam-tune button { grid-column: 1 / -1; justify-self: center; border: 0; border-radius: 12px; padding: 5px 14px; background: rgba(255, 255, 255, 0.16); color: #fff; font: 600 12px/1 system-ui, sans-serif; cursor: pointer; }
.cam-peek { position: absolute; inset: 0; width: 100%; height: 100%; border-radius: 2px; }
.cam-peek[hidden] { display: none; }
.cam-looks button { border: 0; border-radius: 14px; padding: 6px 11px; background: rgba(30, 30, 34, 0.85); color: #fff; font: 600 12px/1 system-ui, sans-serif; cursor: pointer; }
.cam-looks button.on { background: #ffd34d; color: #222; }
.cam-print { position: fixed; left: 50%; top: 44%; transform: translate(-50%, -50%) rotate(-2deg); z-index: 41; background: #fbf8f1; padding: 10px 10px 34px; box-shadow: 0 8px 28px rgba(0, 0, 0, 0.4); border-radius: 3px; width: min(64vw, 260px); pointer-events: auto; animation: cam-out 0.6s ease-out; }
.cam-print img { display: block; width: 100%; background: #2a2622; animation: cam-develop 3.2s ease-in; }
.cam-print p { position: absolute; left: 0; right: 0; bottom: 9px; margin: 0; text-align: center; font: 600 12px/1.2 system-ui, sans-serif; color: #6a5a48; }
@keyframes cam-out { from { transform: translate(-50%, 40%) rotate(4deg); opacity: 0; } }
@keyframes cam-develop { 0% { filter: brightness(0.12) contrast(0.4); } 100% { filter: none; } }
.cam-panel h4 { margin: 12px 0 4px; font-size: 13px; }
.cam-panel .cam-line { display: flex; align-items: center; gap: 8px; padding: 7px 0; border-top: 1px solid rgba(0, 0, 0, 0.08); }
.cam-panel .cam-line span { flex: 1; font-size: 13px; }
.cam-panel .cam-line small { display: block; opacity: 0.7; }
.cam-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(84px, 1fr)); gap: 8px; max-height: 52vh; overflow: auto; padding: 2px; }
.cam-grid button { border: 0; padding: 4px 4px 12px; background: #fbf8f1; box-shadow: 0 1px 4px rgba(0, 0, 0, 0.25); cursor: pointer; }
.cam-grid img { display: block; width: 100%; aspect-ratio: 1; object-fit: cover; background: #ddd; }
.cam-big { position: fixed; inset: 0; z-index: 59; background: rgba(0, 0, 0, 0.82); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 12px; pointer-events: auto; }
.cam-big figure { margin: 0; background: #fbf8f1; padding: 12px 12px 14px; max-width: min(92vw, 560px); box-shadow: 0 8px 30px #000; }
.cam-big img { display: block; max-width: 100%; max-height: 62vh; }
.cam-big figcaption { margin-top: 8px; text-align: center; font: 600 13px/1.2 system-ui, sans-serif; color: #6a5a48; }
.cam-big .cam-row button, .cam-big .cam-row a { border: 0; border-radius: 16px; padding: 9px 16px; font: 600 14px/1 system-ui, sans-serif; background: #fff; color: #222; cursor: pointer; text-decoration: none; }
.cam-big .cam-row .warn { background: #e5484d; color: #fff; }
.cam-big .cam-row { flex-wrap: wrap; justify-content: center; max-width: 94vw; }
.cam-big .cam-row[hidden] { display: none; }
.cam-big .cam-friends { display: flex; flex-direction: column; gap: 6px; max-height: 30vh; overflow: auto; min-width: min(80vw, 280px); }
.cam-big .cam-friends button { border: 0; border-radius: 12px; padding: 10px 14px; font: 600 14px/1.2 system-ui, sans-serif; background: #fff; color: #222; cursor: pointer; text-align: left; }
.cam-big .cam-friends .cam-thumbs { display: flex; flex-wrap: wrap; gap: 6px; justify-content: center; }
.cam-big .cam-friends .cam-thumbs button { padding: 3px; }
.cam-big .cam-friends .cam-thumbs img { display: block; width: 72px; aspect-ratio: 4 / 3; object-fit: cover; max-height: none; }
.cam-pick { position: fixed; inset: 0; z-index: 59; background: rgba(0, 0, 0, 0.35); display: flex; align-items: flex-end; justify-content: center; pointer-events: auto; }
.cam-drawer { width: min(100vw, 460px); max-height: 62dvh; display: flex; flex-direction: column; background: #fff; border-radius: 18px 18px 0 0; padding: 6px 6px max(8px, env(safe-area-inset-bottom)); box-shadow: 0 -6px 24px rgba(0, 0, 0, 0.25); animation: cam-up 0.18s ease-out; }
@keyframes cam-up { from { transform: translateY(40%); opacity: 0.5; } }
.cam-drawer-top { display: flex; align-items: center; gap: 8px; padding: 4px 6px 8px; font: 700 15px/1 system-ui, sans-serif; color: #222; }
.cam-drawer-top b { flex: 1; }
.cam-drawer-top button { border: 0; border-radius: 999px; min-width: 38px; height: 38px; padding: 0 12px; font: 800 16px/1 system-ui, sans-serif; cursor: pointer; background: #f2f2f2; color: #333; }
.cam-drawer-top .cam-drawer-go { background: #ffe14d; color: #3b2b00; }
.cam-drawer-top button[hidden] { display: none; }
.cam-drawer-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 3px; overflow-y: auto; overscroll-behavior: contain; }
.cam-drawer-grid button { position: relative; border: 0; padding: 0; margin: 0; background: #eee; cursor: pointer; aspect-ratio: 1; overflow: hidden; }
.cam-drawer-grid img { display: block; width: 100%; height: 100%; object-fit: cover; }
.cam-drawer-grid i { position: absolute; top: 6px; right: 6px; width: 24px; height: 24px; border-radius: 50%; border: 2px solid #fff; background: rgba(0, 0, 0, 0.25); color: #3b2b00; font: 800 13px/20px system-ui, sans-serif; font-style: normal; text-align: center; box-sizing: border-box; }
.cam-drawer-grid .on i { background: #ffe14d; }
.cam-drawer-grid .on img { opacity: 0.75; }
.cam-drawer-note { margin: 18px 10px; text-align: center; font: 600 14px/1.4 system-ui, sans-serif; color: #666; }
.cam-drawer-note[hidden] { display: none; }
.cam-big .cam-friends p { margin: 0; color: #fff; font: 600 13px/1.3 system-ui, sans-serif; text-align: center; }
.cam-grid button { position: relative; }
.cam-grid .cam-gift { position: absolute; right: 2px; top: 2px; font-size: 13px; line-height: 1; background: #fbf8f1; border-radius: 8px; padding: 2px 3px; }
.cam-grid .cam-gift.new { background: #ffd34d; }
`;
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const COOL_MS = 1200; // between two shots
const PICK_MAX = 5; // prints sent to a friend in one go (Yozi 2026-12-25)
const SELFIE_HALF = 0.5; // a selfie shows this far above and below the middle of the face (m): the head and shoulders, not the hands (Yozi 2026-12-24)
export const FLASH_MSG = 'camflash', FLASH_MS = 340;
const when = (ms) => new Date(ms).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });

export function createCamera(game, kit) {
  const { renderer, camera, firstPerson } = game;
  document.head.append(Object.assign(el('style'), { textContent: CSS }));

  // The till: in Supabase when signed in, else in this browser.
  let till = null;
  const lab = () => {
    const live = game.cloud.status === 'cloud' && game.cloud.client && game.cloud.user;
    if (live && !(till instanceof SupabaseCameraLab)) { till = new SupabaseCameraLab(game.cloud, game.wallet); till.flush(); }
    if (!live && !till) till = new LocalCameraLab(game.wallet, undefined, () => game.self?.() || { uid: 'me', name: '' });
    return till;
  };
  let info = null;
  const getInfo = async () => { const r = await lab().info(); if (!r.error) info = r; return r; };
  const why = (e, v = {}) => t({ coins: 'cam.poor', price: 'cam.price', missing: 'cam.missing', signin: 'cam.missing', full: 'cam.full', empty: 'cam.noFilm', sent: 'cam.noFilm', wait: 'cam.wait', none: 'cam.nothing' }[e] || 'cam.network', v);
  const note = (item) => ({ k: 'cam.item.' + item, at: game.storeName?.() });

  // ---------- The viewfinder ----------
  let vf = null; // { root, frame, bar, left, zoomText, shutter, slider, cam, zoom, look, selfie, base, w, h }
  let want = false, busy = false, coolUntil = 0, print = null;
  const mine = () => cameraEntry(game.held);
  const lookOf = () => (vf.cam === 'pro' ? adjusted(LOOKS[vf.look], vf.adj) : CAMERA_LOOK[vf.cam]);

  function layout() {
    if (!vf) return;
    const c = CAMERAS[vf.cam];
    // On a narrow phone the joystick would sit on the buttons: it goes above them.
    const joy = game.hud.querySelector('.joystick:not(.float):not(.custom)'), root = document.documentElement;
    let lift = 0;
    if (joy && joy.getClientRects().length) {
      let edge = innerWidth;
      for (const k of vf.bar.children) if (k.offsetWidth) edge = Math.min(edge, k.getBoundingClientRect().left);
      if (joy.getBoundingClientRect().right > edge - 6) lift = joy.offsetHeight + 8;
    }
    root.classList.toggle('cam-lift', lift > 0);
    root.style.setProperty('--cam-lift', vf.bar.offsetHeight + 22 + 'px');
    const room = Math.max(120, innerHeight - vf.bar.offsetHeight - 36 - lift); // (above the buttons)
    [vf.w, vf.h] = frameSize(innerWidth, room, c.w, c.h, 0.94);
    vf.frame.style.width = vf.w + 'px';
    vf.frame.style.height = vf.h + 'px';
    vf.mid = Math.round(10 + room / 2);
    vf.frame.style.top = vf.mid + 'px';
  }
  function refresh() {
    if (!vf) return;
    const e = mine();
    if (!e || e.c !== vf.cam) { close(); return; }
    vf.left.textContent = e.roll && e.left > 0 ? '🎞️ ' + e.left : '🎞️ 0';
    vf.zoomText.textContent = vf.selfie ? '🤳' : vf.zoom.toFixed(1) + '×';
    if (vf.slider) vf.slider.value = String(vf.zoom);
    game.canvas.style.filter = lookOf().css;
    peekAt = 0; // (the still picture in the frame is old now)
  }
  function setZoom(z) {
    if (!vf) return;
    const [a, b] = CAMERAS[vf.cam].zoom;
    vf.zoom = Math.max(a, Math.min(b, z));
    refresh();
  }
  // Say once a visit that the cameras are a trial version (Yozi 2026-12-23).
  let told = false;
  const trial = () => { if (!told) { told = true; game.toast(t('cam.beta')); } };

  function open() {
    const e = mine();
    if (!e) return;
    if (vf) { close(); return; }
    if (!firstPerson.canHold()) { game.toast(t('cam.notHere')); return; }
    trial();
    const c = CAMERAS[e.c];
    const root = el('div', 'cam-vf');
    root.dataset.cam = e.c;
    const frame = el('div', 'cam-frame');
    frame.append(el('i'), el('i'), el('i'), el('i'));
    const infoRow = el('div', 'cam-info'), left = el('span'), zoomText = el('span');
    infoRow.append(left, zoomText);
    const brand = el('div', 'cam-brand');
    if (e.c === 'disp') brand.textContent = filmDate(Date.now());
    else brand.append('me', el('b', null, 'MODU'), 'ry ' + (e.c === 'pro' ? 'Pro' : 'Insta'));
    const peek = Object.assign(el('canvas', 'cam-peek'), { hidden: true });
    frame.append(peek, infoRow, brand);
    const bar = el('div', 'cam-bar');
    vf = { root, frame, bar, left, zoomText, cam: e.c, zoom: c.zoom[0], look: 'none', selfie: false, base: camera.fov, w: 0, h: 0, slider: null, adj: { bri: 0, con: 0, warm: 0, sat: 0 }, blur: 0, peek };
    if (e.c === 'pro') {
      const looks = el('div', 'cam-looks');
      for (const id of LOOK_IDS) {
        const b = el('button', id === 'none' ? 'on' : '', t('cam.look.' + id));
        b.onclick = () => { vf.look = id; for (const x of looks.children) x.classList.toggle('on', x === b); refresh(); };
        looks.append(b);
      }
      // Fine tuning and the background's blur (Yozi 2026-12-24), behind 🎚️.
      const tune = Object.assign(el('div', 'cam-tune'), { hidden: true });
      const sliders = [];
      for (const k of ['blur', ...ADJUST]) {
        const s = Object.assign(el('input'), { type: 'range', min: k === 'blur' ? '0' : '-1', max: '1', step: '0.05', value: '0' });
        s.dataset.k = k;
        s.setAttribute('aria-label', t('cam.adj.' + k));
        s.oninput = () => { if (k === 'blur') vf.blur = Number(s.value); else vf.adj[k] = Number(s.value); refresh(); };
        sliders.push(s);
        tune.append(el('span', null, t('cam.adj.' + k)), s);
      }
      const reset = el('button', null, t('cam.adj.reset'));
      reset.onclick = () => { vf.blur = 0; for (const k of ADJUST) vf.adj[k] = 0; for (const s of sliders) s.value = '0'; refresh(); };
      tune.append(reset);
      vf.tune = tune;
      bar.append(looks, tune);
    }
    if (c.zoom[1] > c.zoom[0]) {
      const z = el('label', 'cam-zoom');
      const s = Object.assign(el('input'), { type: 'range', min: String(c.zoom[0]), max: String(c.zoom[1]), step: '0.1', value: String(c.zoom[0]) });
      s.setAttribute('aria-label', t('cam.zoom'));
      s.oninput = () => setZoom(Number(s.value));
      z.append('🔍', s);
      vf.slider = s;
      bar.append(z);
    }
    const row = el('div', 'cam-row');
    const x = el('button', 'cam-btn', '✕'); x.setAttribute('aria-label', t('order.close')); x.onclick = close;
    const flip = el('button', 'cam-btn', '🤳'); flip.setAttribute('aria-label', t('cam.selfie')); flip.setAttribute('aria-pressed', 'false');
    flip.onclick = () => { vf.selfie = !vf.selfie; flip.setAttribute('aria-pressed', String(vf.selfie)); if (vf.selfie) setZoom(c.zoom[0]); else refresh(); };
    const shutter = el('button', 'cam-shutter'); shutter.setAttribute('aria-label', t('cam.shoot')); shutter.onclick = shoot;
    const alb = el('button', 'cam-btn', '📒'); alb.setAttribute('aria-label', t('cam.album')); alb.onclick = () => { close(); showAlbum(); };
    row.append(x, flip, shutter, alb);
    if (vf.tune) {
      const tb = el('button', 'cam-btn', '🎚️'); tb.setAttribute('aria-label', t('cam.adjust')); tb.setAttribute('aria-pressed', 'false');
      tb.onclick = () => { const on = vf.tune.hidden; vf.tune.hidden = !on; root.classList.toggle('tuning', on); tb.setAttribute('aria-pressed', String(on)); layout(); };
      row.append(tb);
    }
    vf.shutter = shutter;
    bar.append(row);
    root.append(frame, bar);
    game.hud.append(root);
    document.documentElement.classList.add('cam-on'); // (only the view and the camera's buttons)
    firstPerson.hold({ scale: () => 1 / vf.zoom, zoom: (dz) => { if (!vf.selfie) setZoom(vf.zoom * (dz > 0 ? 0.9 : 1.1)); }, selfie: () => vf.selfie, offset: () => 0.5 - vf.mid / innerHeight, reach: () => Math.max(0.7, Math.min(2.4, SELFIE_HALF / Math.tan((frameFov(camera.fov, vf.h / innerHeight) * Math.PI) / 360))) }); // (offset: how far above the screen's middle the frame's is)
    addEventListener('resize', layout);
    addEventListener('keydown', onKey);
    layout();
    refresh();
    if (!(e.roll && e.left > 0)) game.toast(t(e.c === 'disp' ? 'cam.usedUp' : 'cam.noFilm'));
    getInfo();
  }
  function onKey(e) {
    if (!vf || e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
    if (e.code === 'Escape') close();
    else if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); e.stopPropagation(); shoot(); }
  }
  function close() {
    if (!vf) return;
    removeEventListener('resize', layout);
    removeEventListener('keydown', onKey);
    firstPerson.hold(null);
    document.documentElement.classList.remove('cam-on', 'cam-lift');
    game.canvas.style.filter = '';
    if (camera.fov !== vf.base) { camera.fov = vf.base; camera.updateProjectionMatrix(); }
    vf.root.remove();
    vf = null;
    want = false;
  }
  // Each frame: the lens's angle (and away with it when a ride starts).
  function update() {
    if (!vf) return;
    if (!firstPerson.active() || !mine()) { close(); return; }
    const fov = zoomFov(vf.base, vf.selfie ? 1 : vf.zoom);
    if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix(); }
  }

  // Draw what the frame holds, off screen, at twice the print's size (k: a
  // smaller one for the frame's still picture). With a blurred background,
  // also how far each of the print's pixels is.
  let depthPass = null;
  function draw(k = 1) {
    const c = CAMERAS[vf.cam], w = Math.round(c.w * k), h = Math.round(c.h * k), W = w * 2, H = h * 2;
    const far = vf.cam === 'pro' && vf.blur > 0;
    const rt = new THREE.WebGLRenderTarget(W, H, { colorSpace: THREE.SRGBColorSpace, depthTexture: far ? new THREE.DepthTexture(W, H) : null });
    const keep = { fov: camera.fov, aspect: camera.aspect };
    let small = null;
    try {
      camera.fov = frameFov(camera.fov, vf.h / innerHeight);
      camera.aspect = W / H;
      camera.updateProjectionMatrix();
      renderer.setRenderTarget(rt);
      renderer.clear();
      game.renderScenes();
      const px = new Uint8Array(W * H * 4);
      renderer.readRenderTargetPixels(rt, 0, 0, W, H, px);
      let depth = null;
      if (far) { // the depth, as two bytes a pixel of near / distance
        depthPass ||= (() => {
          const mat = new THREE.ShaderMaterial({
            uniforms: { tDepth: { value: null }, near: { value: 0.3 }, far: { value: 2000 } }, depthTest: false, depthWrite: false,
            vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
            fragmentShader: '#include <packing>\nvarying vec2 vUv; uniform sampler2D tDepth; uniform float near; uniform float far;\nvoid main() { float z = -perspectiveDepthToViewZ(texture2D(tDepth, vUv).x, near, far); float v = clamp(near / z, 0.0, 1.0) * 255.0; gl_FragColor = vec4(floor(v) / 255.0, fract(v), 0.0, 1.0); }',
          });
          const scene = new THREE.Scene();
          scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat));
          return { mat, scene, cam: new THREE.Camera() };
        })();
        small = new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });
        Object.assign(depthPass.mat.uniforms, { tDepth: { value: rt.depthTexture }, near: { value: camera.near }, far: { value: camera.far } });
        renderer.setRenderTarget(small);
        renderer.render(depthPass.scene, depthPass.cam);
        const dp = new Uint8Array(w * h * 4);
        renderer.readRenderTargetPixels(small, 0, 0, w, h, dp);
        depth = new Float32Array(w * h);
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { // (rows come bottom first)
          const i = ((h - 1 - y) * w + x) * 4;
          depth[y * w + x] = camera.near / Math.max(1e-5, (dp[i] + dp[i + 1] / 255) / 255);
        }
      }
      return { px, W, H, w, h, depth };
    } finally {
      renderer.setRenderTarget(null);
      rt.depthTexture?.dispose();
      rt.dispose();
      small?.dispose();
      Object.assign(camera, keep);
      camera.updateProjectionMatrix();
    }
  }
  // The print: shrink, the background's blur, the camera's look, the date.
  function printOf({ px, W, H, w, h, depth }, at, out = el('canvas')) {
    const big = el('canvas');
    big.width = W; big.height = H;
    const bg = big.getContext('2d'), img = bg.createImageData(W, H);
    for (let y = 0; y < H; y++) img.data.set(px.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4); // (rows come bottom first)
    bg.putImageData(img, 0, 0);
    out.width = w; out.height = h;
    const g = out.getContext('2d');
    g.imageSmoothingQuality = 'high';
    const look = lookOf();
    g.drawImage(big, 0, 0, w, h);
    const d = g.getImageData(0, 0, w, h);
    if (depth) bokeh(d.data, w, h, depth, vf.blur);
    applyLook(d.data, w, h, look);
    g.putImageData(d, 0, 0);
    if (vf.cam === 'disp') { // the date, in a film camera's orange
      g.font = `700 ${Math.round(h * 0.07)}px "Courier New", monospace`;
      g.textAlign = 'right';
      g.textBaseline = 'bottom';
      g.shadowColor = 'rgba(255, 120, 30, 0.8)';
      g.shadowBlur = 4;
      g.fillStyle = '#ff9a3c';
      g.fillText(filmDate(at), w - 10, h - 8);
    }
    return out;
  }
  const develop = (shot, at) => printOf(shot, at).toDataURL('image/jpeg', 0.8); // a JPEG data: URL
  // With a blurred background the view itself can't show the photo, so when
  // the camera is held still the frame shows a small print of it, and the
  // live view again as soon as the camera moves (light on a phone: one
  // small picture a second, and only while standing still).
  let peekAt = 0, stillAt = 0;
  const pose = new THREE.Matrix4(), PEEK_MS = 1000, STILL_MS = 250;
  function peekTick() {
    const now = performance.now();
    if (!pose.equals(camera.matrixWorld) || vf.fov !== camera.fov) { pose.copy(camera.matrixWorld); vf.fov = camera.fov; stillAt = now; vf.peek.hidden = true; peekAt = 0; }
    if (!(vf.cam === 'pro' && vf.blur > 0) || busy) { vf.peek.hidden = true; return; }
    if (now - stillAt < STILL_MS || (peekAt && now - peekAt < PEEK_MS)) return;
    peekAt = now;
    try { printOf(draw(0.75), Date.now(), vf.peek); vf.peek.hidden = false; } catch { vf.peek.hidden = true; }
  }
  function shoot() {
    const e = mine();
    if (!vf || busy || !e || performance.now() < coolUntil) return;
    if (!(e.roll && e.left > 0)) { game.toast(t(e.c === 'disp' ? 'cam.usedUp' : 'cam.noFilm')); return; }
    if (info && info.count >= info.max) { game.toast(t('cam.full', { n: info.max })); return; }
    want = true; // (taken right after this frame is drawn)
  }
  // After the frame is drawn (main.js): take the picture now.
  function afterRender() {
    if (vf && !want) peekTick();
    if (!want || !vf) return;
    want = false;
    const e = mine(), at = Date.now();
    let src;
    try { src = develop(draw(), at); } catch { game.toast(t('cam.network')); return; }
    busy = true;
    coolUntil = performance.now() + COOL_MS;
    vf.shutter.disabled = true;
    vf.frame.classList.remove('flash');
    void vf.frame.offsetWidth;
    vf.frame.classList.add('flash');
    game.sfx?.tock?.(0.8, 1400); // the shutter
    game.send?.(FLASH_MSG); // (the people round me see a flash)
    const id = newRequestId(), cam = e.c, look = cam === 'pro' ? vf.look : cam;
    lab().shot({ id, roll: e.roll, look }).then(async (r) => {
      if (r.error) {
        game.toast(why(r.error, { n: info?.max || 100 }));
        if (r.error === 'empty' || r.error === 'sent') setLeft(e.roll, 0);
        return;
      }
      if (info) info.count = r.count;
      setLeft(e.roll, r.left);
      const kept = await lab().put(id, src);
      if (cam === 'insta') showPrint(src);
      else game.toast(t(r.left > 0 ? 'cam.snap' : cam === 'disp' ? 'cam.snapLastDisp' : 'cam.snapLast', { n: r.left }));
      if (!kept) game.toast(t('cam.later'));
    }).catch(() => game.toast(t('cam.network'))).finally(() => {
      busy = false;
      if (vf) { vf.shutter.disabled = false; refresh(); }
    });
  }
  // The shots left on a roll, wherever its camera is (hand or bag).
  function setLeft(roll, left) {
    const h = cameraEntry(game.held);
    if (h?.roll === roll) { game.setHeld({ ...h, left }); return; }
    const i = game.bag.list().findIndex((x) => x.kind === 'camera' && x.roll === roll);
    if (i >= 0) game.bag.swap(i, { ...game.bag.list()[i], left });
  }
  function hidePrint() { print?.remove(); print = null; }
  function showPrint(src) {
    hidePrint();
    print = el('div', 'cam-print');
    print.setAttribute('role', 'dialog');
    const img = Object.assign(el('img'), { src, alt: t('cam.photo') });
    print.append(img, el('p', null, t('cam.instaOut')));
    print.onclick = hidePrint;
    game.hud.append(print);
    const mine = print;
    setTimeout(() => { if (print === mine) hidePrint(); }, 7000);
  }

  // ---------- The counter ----------
  const panel = el('div', 'sheet order-panel cam-panel');
  panel.hidden = true;
  game.panels.append(panel);
  panel.addEventListener('keydown', (e) => { if (e.key !== 'Escape') e.stopPropagation(); });
  let big = null;
  const closePanels = () => { panel.hidden = true; big?.remove(); big = null; };
  function head(title) {
    const x = el('button', 'sheet-x', '✕');
    x.setAttribute('aria-label', t('order.close'));
    x.onclick = closePanels;
    panel.replaceChildren(x, el('h3', null, title), el('p', 'fine', t('cam.beta'))); // (a trial version: Yozi 2026-12-23)
    panel.hidden = false;
  }
  const line = (text, small, label, fn) => {
    const r = el('div', 'cam-line'), s = el('span', null, text);
    if (small) s.append(el('small', null, small));
    r.append(s);
    if (label) { const b = el('button', 'chip on', label); b.onclick = () => fn(b); r.append(b); }
    return r;
  };
  const ownsCam = (c) => [game.held, ...game.bag.list()].some((e) => e?.kind === 'camera' && e.c === c);

  // Buy a camera or film (a product with "camera": '<item>').
  async function buy(product) {
    const item = product.camera, it = CAMERA_ITEMS[item];
    if (!it || busy) return;
    trial();
    if (it.cam && it.cam !== 'disp' && ownsCam(it.cam)) { game.toast(t('cam.haveOne')); return; }
    if (game.bag.full) { game.toast(t('cam.bagFull')); return; }
    const r = await getInfo();
    if (r.error) { game.toast(why(r.error)); return; }
    const price = r.prices[item];
    if (game.wallet.coins < price) { game.toast(t('cam.poor', { n: wonText(price) })); return; }
    game.wallet.confirm(price, note(item), async () => {
      if (busy) return;
      busy = true;
      try {
        const id = newRequestId();
        const got = await lab().buy({ requestId: id, item, price }, note(item));
        if (got.error) { game.toast(why(got.error, { n: wonText(got.price ?? price) })); return; }
        const n = got.shots || r.shots[item] || it.shots;
        const entry = it.cam === 'disp' ? { kind: 'camera', c: 'disp', roll: id, left: n } : it.cam ? { kind: 'camera', c: it.cam, roll: null, left: 0 } : { kind: 'film', f: it.film, roll: id, left: n };
        game.bag.add(entry);
        game.refreshWallet();
        game.sfx?.pop?.();
        game.toast(t(it.film ? 'cam.boughtFilm' : it.cam === 'disp' ? 'cam.boughtDisp' : 'cam.boughtCam', { name: t('cam.item.' + item) }));
      } finally { busy = false; }
    });
  }

  // The developing counter: hand rolls in, pick prints up.
  async function showLab() {
    head('🎞️ ' + t('cam.lab'));
    panel.append(el('p', 'fine', t('cam.loading')));
    const [r, a, op] = await Promise.all([getInfo(), lab().album(), Promise.resolve(game.operator?.()).catch(() => false)]);
    if (panel.hidden) return;
    head('🎞️ ' + t('cam.lab'));
    if (r.error || a.error) { panel.append(el('p', 'board-empty', why(r.error || a.error))); return; }
    panel.append(el('p', 'fine', t('cam.labHow', { h: r.hours, n: wonText(r.prices.dev) })));
    const name = (k) => t(k === 'disp' ? 'cam.name.disp' : 'cam.film.roll');
    const fresh = a.rolls.filter((x) => !x.sent), sent = a.rolls.filter((x) => x.sent);
    panel.append(el('h4', null, t('cam.toDevelop')));
    if (!fresh.length) panel.append(el('p', 'tank-empty', t('cam.nothing')));
    for (const x of fresh) {
      const inCam = [game.held, ...game.bag.list()].find((e) => e?.kind === 'camera' && e.roll === x.id);
      const lost = inCam && x.kind === 'roll' && inCam.left > 0 ? t('cam.lose', { n: inCam.left }) : '';
      panel.append(line(`${name(x.kind)} · ${t('cam.taken', { n: x.used })}`, lost, `${t('cam.develop')} ${wonText(r.prices.dev)}`, () => handIn(x, r.prices.dev)));
    }
    panel.append(el('h4', null, t('cam.atCounter')));
    if (!sent.length) panel.append(el('p', 'tank-empty', t('cam.noneSent')));
    for (const x of sent) {
      const ready = x.readyAt <= a.now;
      // An operator need not wait the day (Yozi 2026-12-24; the server checks who asks).
      panel.append(line(`${name(x.kind)} · ${t('cam.taken', { n: x.used })}`, ready ? t('cam.ready') : t('cam.readyAt', { when: when(Date.now() + (x.readyAt - a.now)) }), ready ? '📬 ' + t('cam.pickup') : op ? '⚡ ' + t('cam.rush') : '', () => (ready ? pickUp(x) : rush(x))));
    }
    const alb = el('button', 'chip', '📒 ' + t('cam.album'));
    alb.onclick = showAlbum;
    panel.append(alb);
  }
  function handIn(x, price) {
    if (busy) return;
    if (game.wallet.coins < price) { game.toast(t('cam.poor', { n: wonText(price) })); return; }
    game.wallet.confirm(price, note('dev'), async () => {
      if (busy) return;
      busy = true;
      try {
        const got = await lab().develop({ requestId: newRequestId(), roll: x.id, price }, note('dev'));
        if (got.error) { game.toast(why(got.error, { n: wonText(got.price ?? price) })); return; }
        // The roll leaves its camera; a disposable goes over the counter whole.
        const h = cameraEntry(game.held);
        if (h?.roll === x.id) game.setHeld(h.c === 'disp' ? null : unloaded(h));
        const i = game.bag.list().findIndex((e) => e.kind === 'camera' && e.roll === x.id);
        if (i >= 0) { if (game.bag.list()[i].c === 'disp') game.bag.take(i); else game.bag.swap(i, unloaded(game.bag.list()[i])); }
        if (vf) close();
        kit.waitFor(got.ready);
        game.refreshWallet();
        game.sfx?.pop?.();
        game.toast(t('cam.handedIn', { when: when(got.ready) }));
      } finally { busy = false; }
      if (!panel.hidden) showLab();
    });
  }
  async function rush(x) {
    const got = await lab().rush(x.id);
    if (got.error) { game.toast(why(got.error)); return; }
    game.sfx?.pop?.();
    if (!panel.hidden) showLab();
  }
  async function pickUp(x) {
    const got = await lab().pickup(x.id);
    if (got.error) { game.toast(why(got.error)); return; }
    game.sfx?.pop?.();
    game.toast(t('cam.picked', { n: x.used }));
    showAlbum();
  }

  // ---------- The album ----------
  const shown = new Map(); // '<owner>/<file>' → the picture's address, of the album as last shown
  async function showAlbum() {
    head('📒 ' + t('cam.album'));
    panel.append(el('p', 'fine', t('cam.loading')));
    const a = await lab().album();
    if (panel.hidden) return;
    head('📒 ' + t('cam.album'));
    if (a.error) { panel.append(el('p', 'board-empty', why(a.error))); return; }
    const ready = a.photos.filter((p) => p.ready && p.src), waiting = a.photos.length - ready.length;
    shown.clear();
    for (const p of ready) { shown.set(p.owner + '/' + p.file, p.src); if (!lab().shared && game.framed?.of(p.owner + '/' + p.file).length) game.setPhotoSrc?.(p.owner + '/' + p.file, p.src); }
    panel.append(el('p', 'tank-space', t('cam.count', { n: a.photos.length, max: a.max })));
    if (waiting) panel.append(el('p', 'fine', t('cam.waiting', { n: waiting })));
    if (!ready.length) { panel.append(el('p', 'tank-empty', t('cam.empty'))); return; }
    const grid = el('div', 'cam-grid');
    for (const p of ready) {
      const b = el('button');
      b.append(Object.assign(el('img'), { src: p.src, alt: t('cam.photo'), loading: 'lazy' }));
      if (p.from != null) b.append(el('i', 'cam-gift' + (p.isNew ? ' new' : ''), '🎁')); // (a friend gave it; yellow until seen once)
      b.onclick = () => showBig(p);
      grid.append(b);
    }
    panel.append(grid);
  }
  // A copy went to a friend: say so where I can see it (over the big
  // photo too), and the line it left in our talk (game/chat.js).
  function gaveTo(f, p, got) {
    game.sfx?.pop?.();
    game.toast(t('cam.gave', { name: f.name }));
    game.gave?.(f.uid, { key: got.key || p.owner + '/' + p.file, msg: got.msg });
  }
  // My developed prints in a sheet that comes up from the bottom, like a
  // messenger's photo drawer (Yozi 2026-12-25): newest first, three across.
  // One tap picks (→ the photo or null); with many, taps number the prints
  // and ↑ sends them (→ the photos in that order, or []).
  function pick({ many = false } = {}) {
    return new Promise((done) => {
      const sheet = el('div', 'cam-pick');
      sheet.setAttribute('role', 'dialog');
      const picked = [];
      const end = (v) => { sheet.remove(); done(v); };
      const box = el('div', 'cam-drawer');
      const top = el('div', 'cam-drawer-top');
      const no = el('button', 'cam-drawer-x', '✕');
      no.setAttribute('aria-label', t('order.close'));
      no.onclick = () => end(many ? [] : null);
      const go = el('button', 'cam-drawer-go', '↑');
      go.hidden = true;
      go.onclick = () => end(picked.slice());
      top.append(no, el('b', null, '📒 ' + t('cam.album')), go);
      const grid = el('div', 'cam-drawer-grid');
      const note = el('p', 'cam-drawer-note', t('cam.loading'));
      box.append(top, grid, note);
      sheet.append(box);
      sheet.onclick = (e) => { if (e.target === sheet) end(many ? [] : null); };
      game.hud.append(sheet);
      const marks = new Map();
      const number = () => { for (const [x, m] of marks) { const i = picked.indexOf(x); m.textContent = i < 0 ? '' : String(i + 1); m.parentElement.classList.toggle('on', i >= 0); } go.hidden = !picked.length; go.textContent = '↑ ' + picked.length; };
      lab().album().then((a) => {
        const ready = a.error ? [] : a.photos.filter((x) => x.ready && x.src);
        note.textContent = a.error ? why(a.error) : ready.length ? '' : t('cam.empty');
        note.hidden = !note.textContent;
        for (const x of ready) {
          const b = el('button');
          b.append(Object.assign(el('img'), { src: x.src, alt: t('cam.photo'), loading: 'lazy' }));
          if (many) { const m = el('i'); marks.set(x, m); b.append(m); }
          b.onclick = () => {
            if (!many) { end(x); return; }
            const i = picked.indexOf(x);
            if (i >= 0) picked.splice(i, 1); else if (picked.length < PICK_MAX) picked.push(x);
            number();
          };
          grid.append(b);
        }
      }, () => { note.textContent = t('cam.network'); });
    });
  }
  // MODUTALK's 📷: pick prints and send them to this friend (a copy of each
  // into their album, mine stay; the photos show in our talk). One they
  // already have is passed over.
  async function sendTo(f) {
    const list = await pick({ many: true });
    if (!list.length || busy) return false;
    busy = true;
    let sent = 0, fail = null;
    try {
      for (const p of list) {
        const got = await lab().give({ id: newRequestId(), photo: p.id, friend: f.uid });
        if (got.error) { fail = got.error; if (got.error === 'has') continue; break; }
        sent++;
        game.gave?.(f.uid, { key: got.key || p.owner + '/' + p.file, msg: got.msg });
      }
    } finally { busy = false; }
    if (sent) { game.sfx?.pop?.(); game.toast(t('cam.gave', { name: f.name })); }
    else if (fail) game.toast(t({ full: 'cam.friendFull', has: 'cam.friendHas', notfriend: 'cam.notFriend', rate: 'cam.giveLimit', missing: 'cam.missing', signin: 'cam.missing' }[fail] || 'cam.network', { name: f.name }));
    return sent > 0;
  }
  // A photo of a talk, big: look at it, save it.
  async function view(key) {
    const src = srcOf(key);
    if (!src) return;
    big?.remove();
    const mine = big = el('div', 'cam-big');
    big.setAttribute('role', 'dialog');
    const fig = el('figure');
    fig.append(Object.assign(el('img'), { src, alt: t('cam.photo') }));
    const row = el('div', 'cam-row');
    const back = el('button', null, t('order.close'));
    const shut = () => { mine.remove(); if (big === mine) big = null; };
    back.onclick = shut;
    big.onclick = (e) => { if (e.target === mine) shut(); };
    row.append(back, Object.assign(el('a', null, '⬇ ' + t('cam.save')), { href: src, download: 'moduseoul-photo.jpg', target: '_blank', rel: 'noopener' }));
    big.append(fig, row);
    game.hud.append(big);
  }
  const srcOf = (key) => shown.get(key) || lab().srcOf?.(key) || null;
  function showBig(p) {
    big?.remove();
    big = el('div', 'cam-big');
    big.setAttribute('role', 'dialog');
    const fig = el('figure');
    fig.append(Object.assign(el('img'), { src: p.src, alt: t('cam.photo') }), el('figcaption', null, (p.from != null ? `🎁 ${t('cam.from', { name: p.from })} · ` : '') + new Date(p.at).toLocaleDateString()));
    const row = el('div', 'cam-row');
    const back = el('button', null, t('order.close'));
    back.onclick = () => { big?.remove(); big = null; };
    const save = Object.assign(el('a', null, '⬇ ' + t('cam.save')), { href: p.src, download: `moduseoul-${new Date(p.at).toISOString().slice(0, 10)}.jpg`, target: '_blank', rel: 'noopener' });
    const del = el('button', 'warn', '🗑 ' + t('cam.delete'));
    let sure = false;
    del.onclick = async () => {
      if (!sure) { sure = true; del.textContent = t('cam.deleteSure'); return; }
      del.disabled = true;
      if (await lab().remove(p.id)) {
        for (const id of game.framed?.of(p.owner + '/' + p.file) || []) { game.framed.remove(id); game.reframe(id, null); } // (out of its frames too: the frames stay mine)
        if (info) info.count = Math.max(0, info.count - 1); big?.remove(); big = null; showAlbum();
      }
      else { del.disabled = false; game.toast(t('cam.network')); }
    };
    // 🎁 To a friend: a copy into their album, mine stays (Yozi 2026-12-24).
    const give = el('button', null, '🎁 ' + t('cam.give'));
    give.onclick = async () => {
      give.disabled = true;
      const fl = await game.friends?.().catch(() => null), friends = fl?.friends || [];
      give.disabled = false;
      if (!big) return;
      const box = el('div', 'cam-friends');
      box.append(el('p', null, t(friends.length ? 'cam.givePick' : 'cam.noFriends')));
      for (const f of friends) {
        const fb = el('button', null, f.name);
        fb.onclick = async () => {
          if (busy) return;
          busy = true;
          let got;
          try { got = await lab().give({ id: newRequestId(), photo: p.id, friend: f.uid }); } finally { busy = false; }
          if (got.error) { game.toast(t({ full: 'cam.friendFull', has: 'cam.friendHas', notfriend: 'cam.notFriend', rate: 'cam.giveLimit', missing: 'cam.missing', signin: 'cam.missing' }[got.error] || 'cam.network', { name: f.name })); return; }
          gaveTo(f, p, got);
          row.hidden = false; box.remove();
        };
        box.append(fb);
      }
      const no = el('button', null, t('order.close'));
      no.onclick = () => { row.hidden = false; box.remove(); };
      box.append(no);
      row.hidden = true;
      big.append(box);
    };
    // 🖼️ Into a frame I own (core/photo-frames.js): it then stands in Decorate's
    // list at home. Tapping the frame it is in takes it out again.
    const frame = el('button', null, '🖼️ ' + t('cam.frame'));
    frame.onclick = () => {
      const st = game.framed, inv = game.inventory, key = p.owner + '/' + p.file;
      const { FRAMES, parseFramed } = game.frames; // (core/photo-frames.js, by way of the game: no chunk of its own)
      const box = el('div', 'cam-friends');
      const done = () => { row.hidden = false; box.remove(); };
      const said = (k) => { game.sfx?.pop?.(); game.toast(t(k)); done(); };
      const put = (id) => { if (!id) return game.toast(t('cam.network')); if (!lab().shared) game.setPhotoSrc?.(key, p.src); game.reframe(null); said('cam.framed'); };
      const mine = FRAMES.filter((f) => inv.count(f.id) > 0), inFrames = st.of(key);
      box.append(el('p', null, t(mine.length ? 'cam.framePick' : 'cam.noFrames')));
      for (const f of mine) {
        const own = inv.count(f.id), used = st.used(f.id), has = inFrames.find((id) => parseFramed(id).frame === f.id);
        const b = el('button', null, `🖼️ ${localName(f.name, getLanguage())} · ${has ? t('cam.frameIn') : t('cam.frameUsed', { m: used, n: own })}`);
        b.onclick = () => {
          if (has) { st.remove(has); game.reframe(has, null); said('cam.unframed'); return; }
          if (used < own) { put(st.add(f.id, p.owner, p.file, own)); return; }
          // Every frame of this kind holds a photo: which one makes way?
          box.replaceChildren(el('p', null, t('cam.frameSwap')));
          const thumbs = el('div', 'cam-thumbs');
          for (const old of st.all().filter((id) => parseFramed(id).frame === f.id)) {
            const k = parseFramed(old).key, tb = el('button');
            tb.append(Object.assign(el('img'), { src: shown.get(k) || '', alt: t('cam.photo') }));
            tb.onclick = () => { const id = st.swap(old, p.owner, p.file); if (id) { if (!lab().shared) game.setPhotoSrc?.(key, p.src); game.reframe(old, id); said('cam.framed'); } else game.toast(t('cam.network')); };
            thumbs.append(tb);
          }
          box.append(thumbs, no);
        };
        box.append(b);
      }
      const no = el('button', null, t('order.close'));
      no.onclick = done;
      box.append(no);
      row.hidden = true;
      big.append(box);
    };
    row.append(back, save, give, frame, del);
    big.append(fig, row);
    big.onclick = (e) => { if (e.target === big) back.onclick(); };
    game.hud.append(big);
  }

  const face = () => { const p = game.me?.root.position; if (!p) return null; const v = new THREE.Vector3(p.x, p.y + 0.9, p.z).project(camera); return { x: (v.x + 1) / 2, y: (1 - v.y) / 2 }; }; // where my face is on the screen (0 to 1; standing)
  const inHand = () => { let v = null; game.me?.root.traverse((o) => { if (v === null && o.name.startsWith('held:camera')) v = o.visible; }); return v; }; // is the held camera drawn (tests)
  // Someone near me took a photo (Yozi 2026-12-24): a short flash where
  // their camera is. One sprite, gone in a third of a second.
  let glow = null;
  const flashes = new Map(); // their figure -> { sprite, until }
  function flashAt(root) {
    if (!root?.parent || !root.visible || flashes.has(root)) return;
    if (!glow) {
      const c = el('canvas');
      c.width = c.height = 64;
      const g = c.getContext('2d'), grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      grad.addColorStop(0, 'rgba(255,255,255,1)'); grad.addColorStop(0.25, 'rgba(255,250,230,0.85)'); grad.addColorStop(1, 'rgba(255,250,230,0)');
      g.fillStyle = grad; g.fillRect(0, 0, 64, 64);
      glow = new THREE.CanvasTexture(c);
    }
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
    sprite.position.set(0, 1.0, 0);
    sprite.renderOrder = 5;
    root.add(sprite);
    flashes.set(root, { sprite, at: performance.now() });
  }
  function flashTick() {
    if (!flashes.size) return;
    const now = performance.now();
    for (const [root, f] of flashes) {
      const k = (now - f.at) / FLASH_MS;
      if (k >= 1 || !root.parent) { f.sprite.removeFromParent(); f.sprite.material.dispose(); flashes.delete(root); continue; }
      const s = 0.6 + 2.2 * Math.sin(Math.min(1, k * 3) * Math.PI / 2) * (1 - k * 0.3);
      f.sprite.scale.setScalar(s);
      f.sprite.material.opacity = k < 0.25 ? 1 : 1 - (k - 0.25) / 0.75;
    }
  }
  return {
    flashAt, flashes: () => flashes.size, flashMe: () => flashAt(game.me?.root), inHand, // (the last three: tests)
    open, close, update: () => { flashTick(); update(); }, afterRender, refresh, buy, showLab, showAlbum, closePanels,
    pick, sendTo, srcOf, view, // (MODUTALK: a photo into a talk, a print as my face)
    get viewing() { return !!vf; },
    get panelOpen() { return !panel.hidden; },
    // (tests)
    lab, state: () => (vf ? { cam: vf.cam, zoom: vf.zoom, look: vf.look, blur: vf.blur, adj: { ...vf.adj }, peek: !vf.peek.hidden, selfie: vf.selfie, fov: camera.fov, frame: [vf.w, vf.h], face: face(), inHand: inHand() } : null),
  };
}
