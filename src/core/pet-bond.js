// How close a pet is to its owner (친밀도, Yozi 2026-12-01), and the tricks
// a closer pet learns. The points live on the server
// (supabase/076_pet_bond.sql: what each thing is worth, how often it counts,
// 20 a day for each pet); this file is what the game shows from them.
// Yozi: "not a trick after one day: keep it for 3 to 7 days first", so the
// first one comes after five full days. The steps are Yozi's own (2026-12-02):
// "100, 250, 500, 750, in total", and at 1000 a dog or a cat greets its owner
// who comes home ("주인님 오셨습니까?" / "집사야 왔느냐").
export const BOND_GREET = 1000;
export const BOND_STEPS = [100, 250, 500, 750, BOND_GREET];
export const BOND_DAY_MAX = 20;
// The tricks of each kind of animal, in the order they are learned.
export const TRICKS = { dog: ['sit', 'paw', 'spin', 'stand'], cat: ['come', 'roll', 'jump', 'shoulder'],
  // A grey parrot (Yozi 2026-12-01): it dances first, then learns to say hello, then to call people by name.
  // (A phrase its owner teaches it comes last, once the server keeps and checks the words.)
  bird: ['dance', 'hello', 'name'] };
export const isTrick = (kind, trick) => !!TRICKS[kind]?.includes(trick);
export const bondLevel = (pts) => BOND_STEPS.filter((s) => pts >= s).length;
// The points the next trick comes at (null: it knows them all).
export const bondNext = (pts) => BOND_STEPS.find((s) => pts < s) ?? null;
// Whose name a parrot calls: a friend who is visiting first, else its owner mostly, a friend now and then.
// here: [{ id, name }] in the room; friends: names. Returns { id ('' unless they are here), name }.
export function nameToCall(owner, here = [], friends = [], rnd = Math.random) {
  if (here.length && rnd() < 0.7) return here[Math.floor(rnd() * here.length)];
  if (!here.length && friends.length && rnd() < 0.25) return { id: '', name: friends[Math.floor(rnd() * friends.length)] };
  return { id: '', name: owner };
}
export const tricksOf = (kind, pts) => (TRICKS[kind] || []).slice(0, bondLevel(pts));
// "♥ 37/100", or "♥ 712" once every trick is learned.
export const bondLabel = (pts) => '♥ ' + (bondNext(pts) ? `${pts}/${bondNext(pts)}` : pts);
// What a parrot says with a trick ('' for the silent ones). Only a greeting or a player's name, never typed words.
export const parrotSays = (t, trick, name = '') => (trick === 'hello' ? t('parrot.hello') : trick === 'name' && name ? `${name}! ${name}!` : '');
// The words a pet meets its owner with at the door (an i18n key), once it is that close; '' if it doesn't.
export const greetKey = (kind, pts) => (pts >= BOND_GREET && (kind === 'dog' || kind === 'cat') ? (kind === 'dog' ? 'pet.greetDog' : 'pet.greetCat') : '');
// A parrot as close as BOND_GREET plays one prank (Yozi 2026-12-02): on a friend
// who comes to visit, one roll for each visit, it flies a dropping onto their
// head and says its owner told it to. The friend smells for a while, like after
// a squashed ginkgo nut (game/ginkgo.js). Nobody can ask for it.
export const POOP_CHANCE = 0.2; // of visits (Yozi chose "20% once a visit")
export const POOP_WAIT = [60, 180]; // s after the friend comes in
// Seconds until it happens on this visit, or 0: it doesn't.
export function poopPlan(kind, pts, rnd = Math.random) {
  if (kind !== 'bird' || pts < BOND_GREET || rnd() >= POOP_CHANCE) return 0;
  return POOP_WAIT[0] + rnd() * (POOP_WAIT[1] - POOP_WAIT[0]);
}
