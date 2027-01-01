// The speedometer, in the ride button's place while you ride a bike, board or
// scooter (Yozi 2027-01-01: fewer buttons). The action button gets you off; where
// it does something else (a shop's door), the ride button comes back beside it. Each press picks the next of its three speeds and
// round again (core/bike-gear.js); G does the same on a keyboard. The number is
// the speed picked, in km/h, on the very bike you are on; the three marks are
// the speeds there are, and the needle is how fast you are going right now.
import { kmh } from '../core/bike-gear.js';
import '../ui/gear-button.css';

const TOP = 40, SWEEP = 120; // km/h at the end of the dial; degrees each way from straight up
export const dialAngle = (v) => (Math.max(0, Math.min(TOP, v)) / TOP) * 2 * SWEEP - SWEEP;

const at = (deg, r) => { const a = (deg * Math.PI) / 180; return `${(32 + Math.sin(a) * r).toFixed(1)} ${(32 - Math.cos(a) * r).toFixed(1)}`; };
const arc = (from, to, r) => `M${at(from, r)}A${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${at(to, r)}`;

// game: { hud, gear, t, can(): riding something with gears on the street,
// speed(): the ride's, as core/bike-garage.js counts it, busy(), ride: the ride
// button, leaves(): the action button gets you off now (undefined: not known yet) }
export function createGearButton({ hud, gear, t, can, speed, busy, ride, leaves }) {
  const el = document.createElement('button');
  el.className = 'gear-btn';
  el.id = 'gear-btn';
  el.hidden = true;
  el.innerHTML = `<svg viewBox="0 0 64 64" aria-hidden="true"><path class="dial" d="${arc(-SWEEP, SWEEP, 26)}"/><path class="lit"/><path class="marks"/><path class="needle" d="M30.2 32L32 12.5L33.8 32Z"/><circle cx="32" cy="32" r="3.4"/></svg><b></b><small>km/h</small>`;
  const [, lit, marks, needle] = el.querySelectorAll('path'), num = el.querySelector('b');
  let shown = 0, now = 0, drawn = null, last = null;
  const draw = () => {
    shown = speed();
    const all = [1, 2, 3].map((n) => dialAngle(kmh(shown, n))), v = Math.round(kmh(shown, gear.n));
    lit.setAttribute('d', arc(-SWEEP, all[gear.n - 1], 26));
    marks.setAttribute('d', all.map((a) => `M${at(a, 21.5)}L${at(a, 30)}`).join(''));
    num.textContent = v;
    el.dataset.gear = gear.n;
    el.ariaLabel = el.title = `${v} km/h · ${t('bike.gear', { n: gear.n })}`;
  };
  const press = () => { gear.next(); draw(); };
  el.onclick = () => { press(); el.blur(); }; // (or Space, the action key, would press it again)
  addEventListener('keydown', (e) => {
    if (e.code === 'KeyG' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !el.hidden && !busy() && !e.target.closest?.('input, textarea, [contenteditable]')) press();
  });
  hud.append(el);
  draw();
  return {
    redraw: draw,
    // Each frame; p: where you are.
    update(dt, p) {
      const off = !can();
      if (el.hidden !== off) { el.hidden = off; last = null; now = 0; ride.classList.toggle('geared', !off); }
      if (off) return;
      const out = leaves();
      if (out !== undefined) ride.classList.toggle('aside', !out);
      if (Math.abs(speed() - shown) > 0.05) draw(); // (another bike, or one that has worn down)
      const v = last && dt > 0 ? (Math.hypot(p.x - last.x, p.z - last.z) / dt) * 3.6 : 0;
      last = { x: p.x, z: p.z };
      now += (Math.min(v, TOP) - now) * (1 - Math.exp(-dt * 6));
      const deg = Math.round(dialAngle(now));
      if (deg !== drawn) { drawn = deg; needle.setAttribute('transform', `rotate(${deg} 32 32)`); }
    },
  };
}
