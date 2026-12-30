// The cute buildings' trial (core/cute.js), for operators alone until Yozi has
// walked round with it on a real phone: "/귀여운건물" (/cute) in the chat turns it
// on or off on this device and loads the game again. For anyone else the code
// reads like a typo (am_operator, supabase/009_admin.sql). It changes only what
// this one screen shows. On localhost ?cute does the same.
import { local } from './world-scale.js';

const KEY = 'mk.cute';
export const cuteCode = (code) => /^(귀여운\s?건물|cute)$/i.test(String(code ?? '').trim());
export function cuteOn(storage = globalThis.localStorage) {
  if (local && new URLSearchParams(location.search).has('cute')) return true;
  try { return storage?.getItem(KEY) === '1'; } catch { return false; }
}
// Returns whether it is on now, or null when this account may not (or the device keeps nothing).
export async function toggleCute(client, storage = globalThis.localStorage) {
  try {
    const { data, error } = await client.rpc('am_operator');
    if (error || data !== true) return null;
    const on = storage.getItem(KEY) !== '1';
    if (on) storage.setItem(KEY, '1'); else storage.removeItem(KEY);
    return on;
  } catch { return null; }
}
export const CUTE_TEXT = {
  on: { en: '🏠 Cute buildings on: loading again…', ko: '🏠 귀여운 건물 켜는 중… 게임을 다시 불러와.' },
  off: { en: '🏠 Cute buildings off: loading again…', ko: '🏠 귀여운 건물 끄는 중… 게임을 다시 불러와.' },
};
