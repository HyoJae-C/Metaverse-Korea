// A new player's first look at the buttons (Yozi 2026-11-26): right after the
// high five with the guide, three buttons light up one at a time with a line
// on what each does: 🗺️ map, 🛵 rides, 🎒 bag. The rest of the screen dims.
// "Next" moves on, "Skip" ends it; shown once per device (mk.tour).
// Loaded with import() only for that moment (main.js onboardHi5).

const KEY = 'mk.tour';
export const TOUR_STEPS = [
  { btn: 'map-btn', k: 'map' },
  { btn: 'bike-btn', k: 'bike' },
  { btn: 'bag-btn', k: 'bag' },
];

export function tourSeen(storage = globalThis.localStorage) {
  try { return !!storage?.getItem(KEY); } catch { return true; }
}
function markSeen(storage = globalThis.localStorage) {
  try { storage?.setItem(KEY, '1'); } catch { /* storage blocked: it may show again */ }
}

// The steps whose button is on screen now (a hidden button is left out).
export function visibleSteps(steps, find) {
  return steps.filter((s) => {
    const el = find(s.btn);
    if (!el || el.hidden) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  });
}

// Shows the tour; resolves when it ends (done or skipped), at once when it
// was seen before or no button is on screen.
export function runButtonTour({ t, doc = globalThis.document, storage = globalThis.localStorage } = {}) {
  if (tourSeen(storage)) return Promise.resolve(false);
  const steps = visibleSteps(TOUR_STEPS, (id) => doc.getElementById(id));
  if (!steps.length) return Promise.resolve(false);
  markSeen(storage);
  return new Promise((resolve) => {
    const shade = doc.createElement('div');
    shade.className = 'tour-shade';
    shade.setAttribute('role', 'dialog');
    shade.setAttribute('aria-modal', 'true');
    const ring = doc.createElement('div');
    ring.className = 'tour-ring';
    const box = doc.createElement('div');
    box.className = 'tour-box';
    const title = doc.createElement('strong');
    const body = doc.createElement('p');
    const row = doc.createElement('div');
    row.className = 'tour-row';
    const skip = doc.createElement('button');
    skip.type = 'button';
    skip.className = 'tour-skip';
    const next = doc.createElement('button');
    next.type = 'button';
    next.className = 'primary tour-next';
    row.append(skip, next);
    box.append(title, body, row);
    shade.append(ring, box);
    doc.body.append(shade);
    let i = 0;
    const end = () => {
      shade.remove();
      removeEventListener('resize', place);
      resolve(true);
    };
    function place() {
      const s = steps[i];
      const el = doc.getElementById(s.btn);
      const r = el.getBoundingClientRect();
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      const rad = Math.max(r.width, r.height) / 2 + 6;
      shade.style.setProperty('--cx', cx + 'px');
      shade.style.setProperty('--cy', cy + 'px');
      shade.style.setProperty('--r', rad + 'px');
      Object.assign(ring.style, { left: cx - rad + 'px', top: cy - rad + 'px', width: rad * 2 + 'px', height: rad * 2 + 'px' });
      // The card on the open side of the button, kept inside the screen.
      const w = Math.min(300, innerWidth - 32);
      box.style.width = w + 'px';
      box.style.left = Math.min(Math.max(16, cx - w / 2), innerWidth - w - 16) + 'px';
      const below = cy < innerHeight / 2;
      box.style.top = below ? cy + rad + 14 + 'px' : '';
      box.style.bottom = below ? '' : innerHeight - cy + rad + 14 + 'px';
    }
    const show = () => {
      const s = steps[i];
      title.textContent = t(`tour.${s.k}`);
      body.textContent = t(`tour.${s.k}Body`);
      skip.textContent = `${i + 1} / ${steps.length} · ${t('tour.skip')}`;
      skip.hidden = i === steps.length - 1;
      next.textContent = t(i === steps.length - 1 ? 'tour.done' : 'tour.next');
      place();
      next.focus();
    };
    next.onclick = () => { if (++i >= steps.length) end(); else show(); };
    skip.onclick = end;
    addEventListener('resize', place);
    show();
  });
}
