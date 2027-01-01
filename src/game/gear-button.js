// The gear button beside the ride button, only while you ride a bike, board or
// scooter: each press goes 1, 2, 3 and round again (core/bike-gear.js). G does
// the same on a keyboard. It says how fast that gear goes on the very bike you
// are on, in km/h (Yozi 2027-01-01, instead of 1, 2, 3); the bars say which gear.
import '../ui/gear-button.css';

// game: { hud, gear, t, can(): riding something with gears on the street,
// speed(): this gear's, in m/s, busy() }
export function createGearButton({ hud, gear, t, can, speed, busy }) {
  const el = document.createElement('button');
  el.className = 'gear-btn';
  el.id = 'gear-btn';
  el.hidden = true;
  el.innerHTML = '<b></b><small>km/h</small><span><i></i><i></i><i></i></span>';
  let shown = 0;
  const kmh = () => Math.round(speed() * 3.6);
  const draw = () => {
    el.firstChild.textContent = shown = kmh();
    el.dataset.gear = gear.n;
    el.ariaLabel = el.title = `${shown} km/h · ${t('bike.gear', { n: gear.n })}`;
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
    update() {
      const off = !can();
      if (el.hidden !== off) el.hidden = off;
      if (!off && kmh() !== shown) draw(); // (another bike, or one that has worn down)
    },
  };
}
