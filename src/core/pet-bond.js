// How close a pet is to its owner (친밀도, Yozi 2026-12-01), and the tricks
// a closer pet learns. The points live on the server
// (supabase/076_pet_bond.sql: what each thing is worth, how often it counts,
// 20 a day for each pet); this file is what the game shows from them.
// Yozi: "not a trick after one day: keep it for 3 to 7 days first", so the
// first one comes after five full days, the last after five weeks.
export const BOND_STEPS = [100, 240, 440, 700];
export const BOND_DAY_MAX = 20;
// The tricks of each kind of animal, in the order they are learned.
export const TRICKS = { dog: ['sit', 'paw', 'spin', 'stand'], cat: ['come', 'roll', 'jump', 'shoulder'] };
export const isTrick = (kind, trick) => !!TRICKS[kind]?.includes(trick);
export const bondLevel = (pts) => BOND_STEPS.filter((s) => pts >= s).length;
// The points the next trick comes at (null: it knows them all).
export const bondNext = (pts) => BOND_STEPS.find((s) => pts < s) ?? null;
export const tricksOf = (kind, pts) => (TRICKS[kind] || []).slice(0, bondLevel(pts));
// "♥ 37/100", or "♥ 712" once every trick is learned.
export const bondLabel = (pts) => '♥ ' + (bondNext(pts) ? `${pts}/${bondNext(pts)}` : pts);
