// The all-1/4 size switch (Yozi 2026-12-26: buildings and landmarks at 1/4
// of real) with people a little larger than that, at 40% (0.57x the 1.2 m
// chibi of before; they were at 25% from 2026-12-27 until the 40% came).
// This is the game's one size (Yozi 2026-12-27: no way back to the old one). The
// old size, which can't be reached on the site, is still here for local tests
// (localhost with ?scale=now) until its maps are taken out.
//
// Only the street is resized: interiors (shops, homes, rooms) keep today's
// size, so a person is 1x indoors and PEOPLE_K outdoors (core/character.js).
export const local = typeof location !== 'undefined' && location.hostname === 'localhost';
const asked = (key) => local && new URLSearchParams(location.search).get(key);
export const QUARTER = typeof location !== 'undefined' && asked('scale') !== 'now';
// A person on the street, against today's size. (Also K in tools/seoul-city/
// build_lake.py and build_stream.py: build those again with it.)
// 40% of real (Yozi 2026-12-30: at 25%, as the city, many found them too
// small); local tests can look at 25% with ?people=25. Modu Land's island and
// Cheonggyecheon have a file for each (BUILT).
export const PEOPLE_Q = asked('people') === '25' ? 0.25 / 0.7 : 0.57;
export const PEOPLE_K = QUARTER ? PEOPLE_Q : 1;
// m: the streets, paths and squares are drawn up to 0.06 above the ground, one
// over another. At a quarter that hid people's shoes everywhere, so feet stand
// this much higher (Yozi 2026-12-27: "땅에파묻혀"). Nothing drawn flat on the
// ground may be more than 0.08 high, or it needs its own height to stand at.
export const FEET = QUARTER ? 0.04 : 0;
// What was set by eye beside the people at 40% goes by this, so that it follows them at 25%.
export const BY_40 = QUARTER ? PEOPLE_Q / 0.57 : 1;
export const BUILT = PEOPLE_Q < 0.5 ? '-25' : ''; // quarter/lake<BUILT>.json, quarter/stream<BUILT>.json
// How far the camera stands, against a body as many times smaller. From
// nearer (0.82) the street flew past at the feet of so small a person (Yozi
// 2026-12-27: many find it looks too fast); this is a quarter further back.
// In metres it stands where it did behind the people at 25%, so bigger people
// are bigger on the screen, and the street passes no faster.
export const AIM_K = QUARTER ? 0.25 / 0.7 / PEOPLE_Q : 1; // (how high it stands and looks, likewise: your feet stay clear of the phone's action button)
export const CAM_K = QUARTER ? 1.03 * AIM_K : 1;
// How much quicker the legs of the small people on the street go than the same
// clip indoors: at the clip's own pace they slid along, a step every 2.7 m at a
// walk. Not all the way to a foot that never slides: that is about ten times,
// a blur.
export const LEGS = QUARTER ? { walk: 1.35, run: 1.2 } : { walk: 1, run: 1 };
// The taxi is a real car's size today, where a person is 0.7 of one: 40%
// of real, as the people are. (Benches are PEOPLE_K: lower, and the feet of
// someone sitting would go into the ground.)
export const TAXI_K = QUARTER ? PEOPLE_Q * 0.7 : 1;
// How high up its storey a shop's door goes at the old size.
export const DOOR_TOP = 0.82;
// The trees are 1/4 already but for their trunks and limbs, drawn stout for
// the bigger person: this much of that beside the smaller one.
export const TRUNK_K = QUARTER ? 0.55 : 1;
// Walking, running and riding on the street, against today's speed: halfway
// between today's and what the smaller body would do (Yozi 2026-12-26: "or
// something in between"), and 1.25 times that (2026-12-27). The legs move at
// today's pace. (Set beside the people at 25% and kept: it has nothing to do
// with their size any more.)
export const PACE_K = QUARTER ? (1.25 * (1 + 0.25 / 0.7)) / 2 : 1;
// On foot on the street, m/s: walking, the steady walk (a setting) and running;
// and the basic bike. Walk 1, run 2, bike 4, as a real person's are, with the
// walk half of what it was (Yozi 2026-12-27: running felt far too fast beside
// the smaller city), then all three 18% lower, the same way round (the same
// day, tried side by side). Then running and riding a quarter slower again, the
// walk kept (Yozi 2026-12-29: many players felt dizzy; the camera had come
// closer since, core/cam-zoom.js, which makes the street pass faster).
// Run 3.5 (2026-12-30) and the bike's second gear, 25 km/h (2027-01-01), are
// Yozi's own numbers (the other gears: core/bike-gear.js).
// The steady walk stays halfway to the run. Indoors has its own (main.js STORE_WALK).
export const ON_FOOT = QUARTER ? { walk: 2.25, steady: 2.85, run: 3.5 } : { walk: 6.5, steady: 9, run: 12 };
export const BIKE_BASIC = 13.5; // (core/bike-garage.js: every bike, board and scooter against this one)
export const BIKE_K = QUARTER ? 25 / 3.6 / (BIKE_BASIC * PACE_K) : 1;
// A storey and a window bay of the made walls (core/facades.js).
export const STOREY_NOW = 3.2, BAY_NOW = 3;
export const STOREY_M = QUARTER ? 3.3 / 4 : STOREY_NOW, BAY_M = QUARTER ? 3 / 4 : BAY_NOW;
// A shop's front (door, sign, ring; core/storefronts.js) against today's: as its storey.
export const FRONT_K = STOREY_M / STOREY_NOW;

// Shop signs against the rest of the front: at a true quarter a shop is hard to
// spot on its wall, so its sign is 1.6 times that.
export const SIGN_UP = QUARTER ? 1.6 : 1;
// The band of a wall a shop's sign has, in storeys up: from the top of the
// shop's door (a head over the people at 40%, past the ground floor's glass) to the foot of the next floor's windows (Yozi
// 2026-12-27: signs lay over the windows and past the ends of their walls).
export const SIGN_BAND = [PEOPLE_Q > 0.5 ? 0.9 : 0.77, 1.22];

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
