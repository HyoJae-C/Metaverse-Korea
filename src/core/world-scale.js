// The all-1/4 size switch (Yozi 2026-12-26: buildings and landmarks at 1/4
// of real, people at 40% of a real person = 0.57x today's 1.2 m chibi;
// 33% was tried first, 40% is easier to see on a phone).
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
// A person on the street, against today's size. (Also K in tools/seoul-city/
// build_lake.py and build_stream.py: build those again with it.)
// To try on the test page: ?scale=quarter&people=25 (Yozi 2026-12-26: people at
// 1/4 too, to compare), people=40 back again; kept for the tab. Modu Land's
// island and Cheonggyecheon have a file for each (BUILT).
function pickPeople() {
  try {
    const q = new URLSearchParams(location.search).get('people');
    if (q === '25') sessionStorage.setItem('mk.people', '25');
    else if (q) sessionStorage.removeItem('mk.people');
    return sessionStorage.getItem('mk.people') === '25' ? 0.25 / 0.7 : 0.57;
  } catch { return 0.57; }
}
export const PEOPLE_Q = pickPeople();
export const PEOPLE_K = QUARTER ? PEOPLE_Q : 1;
// What was set by eye beside the people at 40% goes by this, so that it follows them at 25%.
export const BY_40 = QUARTER ? PEOPLE_Q / 0.57 : 1;
export const BUILT = PEOPLE_Q < 0.5 ? '-25' : ''; // quarter/lake<BUILT>.json, quarter/stream<BUILT>.json
// How far the camera stands, against a body as many times smaller: a little
// nearer than today, so you see yourself well and as much of the street.
export const CAM_K = QUARTER ? 0.47 / 0.57 : 1;
// The taxi is a real car's size today, where a person is 0.7 of one: 40%
// of real, as the people are. (Benches are PEOPLE_K: lower, and the feet of
// someone sitting would go into the ground.)
export const TAXI_K = QUARTER ? PEOPLE_Q * 0.7 : 1;
// How high up its storey a shop's door goes: a little higher beside the people.
export const DOOR_TOP = QUARTER && PEOPLE_Q > 0.5 ? 0.91 : 0.82;
// The trees are 1/4 already but for their trunks and limbs, drawn stout for
// the bigger person: this much of that beside the smaller one.
export const TRUNK_K = QUARTER ? 0.55 : 1;
// Walking, running and riding on the street, against today's speed: halfway
// between today's and what the smaller body would do (Yozi 2026-12-26: "or
// something in between"), and 1.25 times that (2026-12-27). The legs move at
// today's pace.
export const PACE_K = QUARTER ? (1.25 * (1 + PEOPLE_Q)) / 2 : 1;
// A storey and a window bay of the made walls (core/facades.js).
export const STOREY_NOW = 3.2, BAY_NOW = 3;
export const STOREY_M = QUARTER ? 3.3 / 4 : STOREY_NOW, BAY_M = QUARTER ? 3 / 4 : BAY_NOW;
// A shop's front (door, sign, ring; core/storefronts.js) against today's: as its storey.
export const FRONT_K = STOREY_M / STOREY_NOW;

// Shop signs against the rest of the front: at a true quarter a shop is hard to
// spot on its wall, so its sign is 1.6 times that.
export const SIGN_UP = QUARTER ? 1.6 : 1;

// How tall today's buildings are against the real ones, by district (medians
// against the buildings whose height is known, 2026-12-25; the rest 0.55).
// Used until every building has its own height (step 3 of the move).
const HEIGHT_NOW = { seongsu: 0.83, myeongdong: 0.85, gyeongbokgung: 0.52, gangnam: 0.52, hongdae: 0.55 };
// How much smaller a building was made: what hangs on its walls (screens,
// posters) shrinks by as much.
export const wallK = (b) => (b?.h0 ? b.h / b.h0 : 1);
// The map's plain buildings at 1/4 of real height, in place. h0 keeps the old
// height: it picks a building's kind of wall (core/facades.js), so a brick
// house stays the same brick house. Hanok, landmarks' own buildings and
// raised decks have their own sizes.
export function quarterHeights(buildings) {
  for (const b of buildings) {
    if (b.hanok || b.custom || b.m || typeof b.wall === 'string' || b.h0 != null || !(b.h > 0)) continue;
    b.h0 = b.h;
    const at = HEIGHT_NOW[b.d] || 0.55;
    b.h = Math.max(1, Math.round(b.h / at / 4 / STOREY_M)) * STOREY_M;
  }
}
