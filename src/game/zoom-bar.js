// The zoom bar on the left (Yozi 2026-12-27): slide up to come closer, down to
// step back. The long mark is 1x, the everyday distance; the handle settles on
// it when let go close by, and shows how many times bigger or smaller you look
// while held. It moves the same distance as the wheel and the pinch
// (core/cam-zoom.js), so it follows those too.
// It is set once and then left alone, so only a faint handle shows until it is
// taken (Yozi 2026-12-27); the bar and its marks come up with it and fade a
// moment after. Only the handle takes a touch while the bar is out of sight.
// Loaded after the street is up, so none of it is in the first download.
import '../ui/zoom-bar.css';
import { barMarks, fromBar, toBar } from '../core/cam-zoom.js';

const LINGER = 1500; // ms the bar stays after it is let go
const SETTLE = 0.045; // share of the bar round 1x where the handle settles on it

// How far to go for a finger this far down the bar (0 top, 1 bottom).
export function distAt(at, range) {
  return Math.abs(at - toBar(range.base, range)) < SETTLE ? range.base : fromBar(at, range);
}

// game: { hud, cam, t, range(): { near, far, base }, onZoom() }
export function createZoomBar(game) {
  const { hud, cam } = game;
  const el = document.createElement('div');
  el.className = 'zoom-bar';
  el.hidden = true;
  el.tabIndex = 0;
  el.setAttribute('role', 'slider');
  el.setAttribute('aria-orientation', 'vertical');
  el.ariaLabel = el.title = game.t('zoom.bar');
  el.innerHTML = '<i class="zoom-sign">+</i><div class="zoom-track"><div class="zoom-marks"></div><b class="zoom-knob"><span></span></b></div><i class="zoom-sign">−</i>';
  const track = el.querySelector('.zoom-track'), marks = el.querySelector('.zoom-marks');
  const knob = el.querySelector('.zoom-knob'), says = knob.firstChild;
  hud.append(el);

  let range = game.range(), drawnRange = '', drawnDist = 0, held = null, grab = 0, fade = 0;
  const drawMarks = () => {
    marks.replaceChildren(...barMarks(range).map((m) => {
      const mark = document.createElement('i');
      mark.style.top = m.at * 100 + '%';
      if (m.base) { mark.className = 'base'; mark.textContent = '1×'; }
      return mark;
    }));
    el.setAttribute('aria-valuemin', (range.base / range.far).toFixed(1));
    el.setAttribute('aria-valuemax', (range.base / range.near).toFixed(1));
  };
  const draw = () => {
    drawnDist = cam.dist;
    knob.style.top = toBar(cam.dist, range) * 100 + '%';
    const times = (range.base / cam.dist).toFixed(1);
    says.textContent = times + '×';
    el.setAttribute('aria-valuenow', times);
  };
  const go = (dist) => { cam.dist = Math.min(Math.max(dist, range.near), range.far); game.onZoom(); draw(); };

  const slide = (e) => {
    const r = track.getBoundingClientRect();
    go(distAt(Math.min(Math.max((e.clientY - grab - r.top) / r.height, 0), 1), range));
  };
  const letGo = () => {
    held = null;
    el.classList.remove('held');
    clearTimeout(fade);
    fade = setTimeout(() => el.classList.remove('awake'), LINGER);
  };
  el.addEventListener('pointerdown', (e) => {
    if (held !== null || e.button) return;
    e.preventDefault(); // (no text selection, no focus: the arrow keys keep walking)
    held = e.pointerId;
    try { el.setPointerCapture(held); } catch { /* pointer already gone */ }
    clearTimeout(fade);
    el.classList.add('held', 'awake');
    // By the handle: it moves from where it is, so a tap on it changes nothing.
    const k = knob.getBoundingClientRect(), byKnob = knob.contains(e.target);
    grab = byKnob ? e.clientY - (k.top + k.height / 2) : 0;
    if (!byKnob) slide(e);
  });
  el.addEventListener('pointermove', (e) => { if (e.pointerId === held) slide(e); });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(type, (e) => { if (e.pointerId === held) letGo(); });
  el.addEventListener('wheel', (e) => { e.preventDefault(); go(cam.dist * (e.deltaY > 0 ? 1.12 : 1 / 1.12)); }, { passive: false });
  // Reached with Tab: up and down zoom instead of walking.
  el.addEventListener('keydown', (e) => {
    const k = { ArrowUp: 1 / 1.12, ArrowDown: 1.12 }[e.key];
    if (!k) return;
    e.preventDefault();
    e.stopPropagation();
    go(cam.dist * k);
  });

  return {
    // Each frame: shown in the everyday view only, and where the camera is now.
    update(plain) {
      if (el.hidden === plain) {
        el.hidden = !plain;
        hud.classList.toggle('zoom-on', plain); // (the chat lines step aside)
        if (!plain) letGo();
      }
      if (!plain) return;
      range = game.range();
      const key = range.near + ' ' + range.far + ' ' + range.base;
      const fresh = key !== drawnRange;
      if (fresh) { drawnRange = key; drawMarks(); }
      if (fresh || Math.abs(cam.dist - drawnDist) > 0.005) draw();
    },
  };
}
