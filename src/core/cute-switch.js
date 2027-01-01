// The cute buildings (core/cute.js), on for everyone. DEFAULT false brings the
// old ones back for all. An operator's "/귀여운건물" (/cute) in the chat turns them
// off or on on this device alone and loads the game again, to compare. For anyone
// else the code reads like a typo (am_operator, supabase/009_admin.sql). On
// localhost ?cute and ?cute=0 choose.
import { QUARTER, local } from './world-scale.js';

const KEY = 'mk.cute', DEFAULT = QUARTER; // (the old size, in local tests alone, keeps its old walls)
// Sweeter still (Yozi 2027-01-01), a draft to look at on localhost: ?sweet=1 plump (round
// corners, a fat roof edge, big windows with curtains), ?sweet=2 a storybook too (icing, hearts).
export const SWEET = QUARTER && local ? +(new URLSearchParams(location.search).get('sweet') ?? 0) : 0;
export const cuteCode = (code) => /^(귀여운\s?건물|cute)$/i.test(String(code ?? '').trim());
export function cuteOn(storage = globalThis.localStorage) {
  const asked = local ? new URLSearchParams(location.search).get('cute') : null;
  if (asked !== null) return asked !== '0';
  try { const kept = storage?.getItem(KEY); return kept ? kept === '1' : DEFAULT; } catch { return DEFAULT; }
}
// Returns whether it is on now, or null when this account may not (or the device keeps nothing).
export async function toggleCute(client, storage = globalThis.localStorage) {
  try {
    const { data, error } = await client.rpc('am_operator');
    if (error || data !== true) return null;
    const on = !cuteOn(storage);
    storage.setItem(KEY, on ? '1' : '0');
    return on;
  } catch { return null; }
}
export const CUTE_TEXT = {
  on: { en: '🏠 Cute buildings on: loading again…', ko: '🏠 귀여운 건물 켜는 중… 게임을 다시 불러와.' },
  off: { en: '🏠 Cute buildings off: loading again…', ko: '🏠 귀여운 건물 끄는 중… 게임을 다시 불러와.' },
};
