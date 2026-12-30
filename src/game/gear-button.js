// The gear button beside the ride button, only while you ride a bike, board or
// scooter: each press goes 1, 2, 3 and round again (core/bike-gear.js). G does
// the same on a keyboard.
import '../ui/gear-button.css';

// game: { hud, gear, t, can(): riding something with gears on the street, busy() }
export function createGearButton({ hud, gear, t, can, busy }) {
  const el = document.createElement('button');
  el.className = 'gear-btn';
  el.id = 'gear-btn';
  el.hidden = true;
  el.innerHTML = '<b></b><span><i></i><i></i><i></i></span>';
  const draw = () => {
    el.dataset.gear = el.firstChild.textContent = gear.n;
    el.ariaLabel = el.title = t('bike.gear', { n: gear.n });
  };
  const press = () => { gear.next(); draw(); };
  el.onclick = press;
  addEventListener('keydown', (e) => {
    if (e.code === 'KeyG' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !el.hidden && !busy() && !e.target.closest?.('input, textarea, [contenteditable]')) press();
  });
  hud.append(el);
  draw();
  return {
    redraw: draw,
    update() { const off = !can(); if (el.hidden !== off) el.hidden = off; },
  };
}
