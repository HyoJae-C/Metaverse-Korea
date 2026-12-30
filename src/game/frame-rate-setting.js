// Settings: how many frames a second (Yozi 2026-12-27). Computers: 30, 60 or
// no limit but the screen's; phones: 30 or 60. Both start at 60; phones since
// 2026-12-30 (Yozi), 60 while moving and 30 standing still.
// core/graphics-quality.js draws by it.
const KEY = 'mk.frameRate';
const get = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const RATES = { 30: 30, 60: 60, max: Infinity };
const choices = (phone) => (phone ? ['30', '60'] : ['30', '60', 'max']);

// The rate to start at.
export function savedRate(phone, read = get) {
  const v = read(KEY);
  if (choices(phone).includes(v)) return RATES[v];
  return 60;
}

// row: the Settings row, its value in .setting-val; a tap goes to the next one.
export function createFrameRateSetting({ row, gfx, phone, t, onLanguageChange }) {
  const list = choices(phone), val = row.querySelector('.setting-val');
  const now = () => list.find((v) => RATES[v] === gfx.rate);
  const show = () => { val.textContent = now() === 'max' ? t('settings.fpsMax') : now(); };
  row.onclick = () => {
    const next = list[(list.indexOf(now()) + 1) % list.length];
    gfx.setRate(RATES[next]);
    try { localStorage.setItem(KEY, next); } catch { /* ignore */ }
    show();
  };
  onLanguageChange(show);
  show();
}
