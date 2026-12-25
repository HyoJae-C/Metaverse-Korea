// The all-1/4 size switch (Yozi 2026-12-26: buildings and landmarks at 1/4
// of real, people at a third of a real person = 0.47x today's 1.2 m chibi).
// Off unless the page is opened with ?scale=quarter, so the live game is
// unchanged while the move is built behind it; ?scale=now turns it off again.
// The choice stays for the tab (sessionStorage), so a reload keeps it.
//
// Only the street is resized: interiors (shops, homes, rooms) keep today's
// size, so a person is 1x indoors and PEOPLE_K outdoors (core/character.js).
const KEY = 'mk.scale';
function pick() {
  try {
    const q = new URLSearchParams(location.search).get('scale');
    if (q === 'quarter') sessionStorage.setItem(KEY, 'quarter');
    else if (q === 'now') sessionStorage.removeItem(KEY);
    return sessionStorage.getItem(KEY) === 'quarter';
  } catch { return false; }
}
export const QUARTER = typeof location !== 'undefined' && pick();
// A person on the street, against today's size.
export const PEOPLE_K = QUARTER ? 0.47 : 1;
