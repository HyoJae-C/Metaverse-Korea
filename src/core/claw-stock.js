// What is left in a claw or ten-second machine (no DOM). Nothing goes back in
// until the hour strikes, so someone good can't empty it over and over
// (Yozi 2026-12-28). Kept on this device; the clock hour, not an hour after
// your last win, so everyone's machines fill at the same time.
export const RESTOCK_MS = 3600 * 1000;

// key: the machine; full(): its kinds when it is filled; storage: null keeps it in memory.
export function createStock({ key, full, storage = null, every = RESTOCK_MS, now = () => Date.now() }) {
  const KEY = 'mk.clawStock';
  let mem = {};
  const all = () => { if (!storage) return mem; try { return JSON.parse(storage.getItem(KEY) || '{}') || {}; } catch { return mem; } };
  const slot = () => Math.floor(now() / every);
  const save = (kinds, at) => { mem = { ...all(), [key]: { h: slot(), kinds, ...(at && { at }) } }; try { storage?.setItem(KEY, JSON.stringify(mem)); } catch { /* storage blocked: this visit only */ } return kinds; };
  const fresh = () => { const s = all()[key]; return s?.h === slot() && Array.isArray(s.kinds) ? s : null; };
  const list = () => fresh()?.kinds ?? save(full());
  return {
    slot, list,
    take(kind) { const l = [...list()], i = l.indexOf(kind); if (i >= 0) { l.splice(i, 1); save(l, fresh()?.at); } },
    // how they lie (any JSON), for a machine whose rounds build on each other
    note(at) { save(list(), at); },
    noted: () => fresh()?.at,
    wait: () => every - (now() % every), // ms until it is filled again
  };
}
export const waitText = (ms) => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
