// Screen layout (Settings › Game settings):
// - Hide buttons: the top chips, tool buttons, emotes, minimap, chat and
//   quest bars go away for a clean view; the joystick, the action button and
//   whatever is open stay, so you can still walk and go into shops. The eye
//   button in the top-left corner (or the U key) hides and shows them; the
//   map button sits beside it and stays; the 📷 shows under it then. On
//   phones held upright the 👣 / 🟢 count sits under the joystick.
// - Minimap: shown while you are being guided somewhere (its route line is
//   what the guide arrow lacks), or always with a switch here.
// - Joystick (phones): "Fixed" (bottom left, as before), "Under your thumb"
//   (invisible until a thumb touches the lower left; it appears there), or
//   "My spot" (drag it where you like, e.g. the right side for left-handers).
// Loaded after the street is up, so none of it is in the first download.
const HIDE_KEY = 'mk.hideUi';
const MINIMAP_KEY = 'mk.minimap'; // '1': always on
const JOY_KEY = 'mk.joyMode'; // 'fixed' | 'float' | 'custom'
const POS_KEY = 'mk.joyPos'; // { x, y }: the stick's centre, as a share of the screen
const MODES = ['fixed', 'float', 'custom'];
const HALF = 62; // half the stick's size (px) plus its rim: keeps it on screen

const load = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const save = (k, v) => { try { localStorage.setItem(k, v); } catch { /* storage blocked */ } };

// The stick's centre in px for a saved { x, y } on a w × h screen, kept on it.
export function placeOnScreen(pos, w, h) {
  const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), Math.max(lo, hi));
  return { x: clamp(pos.x * w, HALF, w - HALF), y: clamp(pos.y * h, HALF, h - HALF) };
}

// game: { input, hud, t, toast(text), isTouch, onMinimap(always) }
export function createScreenLayout(game) {
  const { t } = game;
  const $ = (id) => document.getElementById(id);
  const root = document.documentElement;

  // ---------- Hide buttons ----------
  const hideBtn = $('hideui-btn');
  const eye = document.createElement('button');
  eye.type = 'button';
  eye.className = 'ui-eye';
  eye.innerHTML = '<b class="fold" aria-hidden="true"></b>';
  game.hud.append(eye);
  let hidden = false;
  const setHidden = (on, say) => {
    hidden = on;
    root.classList.toggle('ui-hidden', on);
    hideBtn?.setAttribute('aria-pressed', String(on));
    eye.ariaLabel = eye.title = t(on ? 'hideUi.show' : 'hideUi.hide');
    eye.setAttribute('aria-pressed', String(on));
    save(HIDE_KEY, on ? '1' : '0');
    if (on && say) game.toast(t(game.isTouch ? 'hideUi.onTouch' : 'hideUi.on'));
  };
  setHidden(load(HIDE_KEY) === '1', false);
  if (hideBtn) hideBtn.onclick = () => {
    setHidden(!hidden, true);
    if (hidden) $('settings-panel').hidden = true; // (see the clean screen at once)
  };
  eye.onclick = () => setHidden(!hidden, true);
  // Phones and tablets: the map button moves from the tool row to beside the
  // eye (Android: out of the bottom bar too). PC keeps it in the tool row on
  // the right (Yozi). Either way it stays when the rest is hidden.
  const corner = $('map-btn');
  if (corner && game.isTouch) { corner.classList.add('corner-map'); game.hud.append(corner); }
  // Phones held upright (style.css: one solid panel at the top, 👁️ 🗺️ 📅
  // Lv+money ⚙️ over ride, chat, bag and notes; Yozi 2026-12-20): the 👣 /
  // 🟢 count sits in the bottom left, under the joystick (Yozi 2026-12-10),
  // and what you hold or shop for (☕ ☂️ 📥 🛍️) goes to a small bar above
  // the emote button, shown only while one of them is. Nothing is measured;
  // all of it goes back when the phone turns.
  const online = $('online'), chips = $('coin-btn')?.parentElement;
  const stats = document.createElement('div');
  stats.className = 'corner-stats';
  const panel = document.createElement('div');
  panel.className = 'top-panel';
  const heldBar = document.createElement('div');
  heldBar.className = 'held-bar';
  const tools = document.querySelector('.tools');
  const held = ['drink-btn', 'umb-btn', 'stow-btn', 'cart-btn'].map($).filter(Boolean);
  // The money goes atop the 📒 notes and the Lv atop the 📅 window (Yozi
  // 2026-12-20 "레벨은 출첵창에 돈은 노트에"); they keep their own taps.
  const coin = $('coin-btn'), settings = $('settings-btn');
  const line = (after) => {
    const el = document.createElement('div');
    el.className = 'me-line';
    after?.after(el);
    return el;
  };
  const moneyLine = line($('notes-panel')?.querySelector('.wallet-title'));
  // (the wallet opens in front: the notes close first)
  coin?.addEventListener('click', () => { if (coin.parentElement === moneyLine) $('notes-panel').hidden = true; }, true);
  const lvLine = line($('daily-panel')?.querySelector('.daily-title'));
  const placeLv = () => {
    const lv = $('level-chip'); // (player-level.js adds it before the money later)
    if (!lv) return;
    if (upright?.matches) { if (lv.parentElement !== lvLine) lvLine.append(lv); }
    else if (lv.nextElementSibling !== coin) coin?.before(lv);
  };
  if (typeof MutationObserver === 'function') new MutationObserver(placeLv).observe(moneyLine, { childList: true });
  const upright = typeof matchMedia === 'function' ? matchMedia('(max-width: 700px) and (orientation: portrait)') : null;
  const placeUpright = () => {
    if (!chips || !game.isTouch) return;
    if (upright?.matches) {
      if (!panel.isConnected) game.hud.prepend(panel);
      if (!stats.isConnected) game.hud.append(stats);
      if (!heldBar.isConnected) game.hud.append(heldBar);
      if (online && online.parentElement !== stats) stats.prepend(online);
      for (const el of held) if (el.parentElement !== heldBar) heldBar.append(el);
      if (coin && coin.parentElement !== moneyLine) moneyLine.append(coin);
    } else {
      if (coin && coin.parentElement !== chips) settings?.before(coin);
      if (online && online.parentElement !== chips) chips.prepend(online);
      for (const el of held) if (el.parentElement !== tools) el.id === 'cart-btn' ? tools?.append(el) : $('bag-btn')?.before(el);
    }
    placeLv();
  };
  placeUpright();
  upright?.addEventListener?.('change', placeUpright);
  const mapBtn = $('minimap-btn');
  const setMinimap = (on) => {
    mapBtn?.setAttribute('aria-pressed', String(on));
    game.onMinimap?.(on);
  };
  setMinimap(load(MINIMAP_KEY) === '1');
  if (mapBtn) mapBtn.onclick = () => {
    const on = mapBtn.getAttribute('aria-pressed') !== 'true';
    save(MINIMAP_KEY, on ? '1' : '0');
    setMinimap(on);
  };
  addEventListener('keydown', (e) => {
    if (e.code !== 'KeyU' || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    const el = e.target;
    if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el?.isContentEditable) return;
    setHidden(!hidden, true);
  });

  // ---------- Joystick ----------
  const stick = $('joystick');
  const knob = stick?.querySelector('.knob');
  const joyBtn = $('joy-btn'), joyVal = $('joy-val'), placeBtn = $('joy-place-btn');
  if (!stick || !knob || !game.isTouch) return { get hidden() { return hidden; }, setHidden };
  // A ring round the knob: the part that shows and moves in "Under your thumb".
  const ring = document.createElement('div');
  ring.className = 'joy-ring';
  stick.append(ring);
  ring.append(knob);

  let mode = MODES.includes(load(JOY_KEY)) ? load(JOY_KEY) : 'fixed';
  let pos = null;
  try { pos = JSON.parse(load(POS_KEY) || 'null'); } catch { pos = null; }
  if (!(pos && Number.isFinite(pos.x) && Number.isFinite(pos.y))) pos = null;

  const place = () => {
    if (mode === 'custom' && pos) {
      const p = placeOnScreen(pos, innerWidth, innerHeight);
      stick.style.left = p.x + 'px';
      stick.style.top = p.y + 'px';
    } else {
      stick.style.left = stick.style.top = '';
    }
  };
  const apply = () => {
    stick.classList.toggle('float', mode === 'float');
    stick.classList.toggle('custom', mode === 'custom' && !!pos);
    place();
    joyVal.textContent = t('joy.' + mode);
    placeBtn.hidden = mode !== 'custom';
  };
  joyBtn.hidden = false;
  apply();
  addEventListener('resize', place);

  // "My spot": drag the stick, then Done (or Reset to bottom left).
  const bar = document.createElement('div');
  bar.className = 'joy-place-bar';
  bar.hidden = true;
  const tip = document.createElement('p');
  const done = document.createElement('button');
  done.className = 'primary';
  const reset = document.createElement('button');
  reset.className = 'chip';
  bar.append(tip, reset, done);
  game.hud.append(bar);
  let drag = null;
  const startPlacing = () => {
    $('settings-panel').hidden = true;
    if (!pos) { // (from where it shows now: the ring, also in "Under your thumb")
      const r = ring.getBoundingClientRect();
      pos = { x: (r.left + r.width / 2) / innerWidth, y: (r.top + r.height / 2) / innerHeight };
    }
    mode = 'custom';
    apply();
    tip.textContent = t('joy.placeTip');
    done.textContent = t('joy.done');
    reset.textContent = t('joy.reset');
    stick.classList.add('placing');
    bar.hidden = false;
  };
  const stopPlacing = () => {
    stick.classList.remove('placing');
    bar.hidden = true;
    drag = null;
    save(JOY_KEY, mode);
    if (pos) save(POS_KEY, JSON.stringify({ x: +pos.x.toFixed(4), y: +pos.y.toFixed(4) }));
  };
  // Caught before the walking stick sees it (capture phase).
  stick.addEventListener('pointerdown', (e) => {
    if (!stick.classList.contains('placing')) return;
    e.stopImmediatePropagation();
    drag = e.pointerId;
    stick.setPointerCapture(drag);
  }, true);
  stick.addEventListener('pointermove', (e) => {
    if (drag !== e.pointerId) return;
    e.stopImmediatePropagation();
    pos = { x: e.clientX / innerWidth, y: e.clientY / innerHeight };
    place();
  }, true);
  const lift = (e) => { if (drag === e.pointerId) { drag = null; e.stopImmediatePropagation(); } };
  stick.addEventListener('pointerup', lift, true);
  stick.addEventListener('pointercancel', lift, true);
  done.onclick = stopPlacing;
  reset.onclick = () => { pos = null; mode = 'fixed'; save(POS_KEY, ''); apply(); stopPlacing(); };

  joyBtn.onclick = () => {
    mode = MODES[(MODES.indexOf(mode) + 1) % MODES.length];
    if (mode === 'custom') { startPlacing(); return; }
    save(JOY_KEY, mode);
    apply();
    if (mode === 'float') game.toast(t('joy.floatTip'));
  };
  placeBtn.onclick = startPlacing;

  return { get hidden() { return hidden; }, setHidden, get joyMode() { return mode; } };
}
