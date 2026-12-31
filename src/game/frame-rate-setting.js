// Settings: how many frames a second (Yozi 2026-12-27). Computers: 30, 60 or
// no limit but the screen's; phones: 30 or 60. Both start at 60; phones since
// 2026-12-30 (Yozi), 60 while moving and 30 standing still.
// core/graphics-quality.js draws by it.
//
// Battery saver, the row below, always draws 30. The rate row went on saying 60
// then, and tapping it changed the number but nothing on the screen (Yozi
// 2026-12-31). Now it shows 30 while Battery saver is on, and a tap picks 60
// and turns Battery saver off. Turning Battery saver off by its own row goes
// back to the rate chosen before.
const KEY = 'mk.frameRate', SAVER_KEY = 'mk.batterySaver';
const get = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const RATES = { 30: 30, 60: 60, max: Infinity };
const choices = (phone) => (phone ? ['30', '60'] : ['30', '60', 'max']);

// The rate to start at.
export function savedRate(phone, read = get) {
  const v = read(KEY);
  if (choices(phone).includes(v)) return RATES[v];
  return 60;
}

export const savedSaver = (read = get) => read(SAVER_KEY) === '1';

// row: the Settings row, its value in .setting-val; a tap goes to the next one.
// saverRow: Battery saver's row, a switch.
export function createFrameRateSetting({ row, saverRow, gfx, phone, t, onLanguageChange }) {
  const list = choices(phone), val = row.querySelector('.setting-val');
  const now = () => list.find((v) => RATES[v] === (gfx.saver ? 30 : gfx.rate)); // (what is drawn, not only what was chosen)
  const show = () => {
    val.textContent = now() === 'max' ? t('settings.fpsMax') : now();
    saverRow.setAttribute('aria-pressed', String(gfx.saver));
  };
  const keep = (k, v) => { try { localStorage.setItem(k, v); } catch { /* ignore */ } };
  const setSaver = (on) => { gfx.setSaver(on); keep(SAVER_KEY, on ? '1' : '0'); };
  saverRow.onclick = () => { setSaver(!gfx.saver); show(); };
  row.onclick = () => {
    const next = list[(list.indexOf(now()) + 1) % list.length];
    if (gfx.saver) setSaver(false);
    gfx.setRate(RATES[next]);
    keep(KEY, next);
    show();
  };
  onLanguageChange(show);
  show();
}
