// Getting closer to my pets (core/pet-bond.js): patting one at home, walking
// with it, cleaning up after it and a caught frisbee each tell the server
// (supabase/076_pet_bond.sql), which keeps the points and decides what counts.
// A pet that reaches the next step learns a trick; at home the tricks it knows
// are on the action list beside it (game/home-pets.js plays them).
// Loaded with import() the first time a pet is patted, walked or at home.
// game: { cloud, shop, t, petName(id), kindOf(id), me, pets (the room's animals), sendTrick(id, trick, who), refresh(),
//   myName(), here() ([{ id, name }] in the room with me), friends() (names) }.
import { BOND_DAY_MAX, bondLabel, greetKey, nameToCall, parrotSays, tricksOf } from '../core/pet-bond.js';

const SOON = { pat: 600e3, walk: 290e3, poop: 60e3, frisbee: 60e3 }; // ms: the server won't count it sooner, so don't ask

export function createPetBond(game) {
  const { cloud, shop, t } = game;
  const bonds = new Map(); // pet id → { pts, today }
  const asked = new Map(); // pet id + kind → when it last counted
  let loading = null, onChange = null;

  // My pets' points, once (again after a failure: no account yet, offline).
  function load() {
    return (loading ||= cloud.call('pet_bonds').then((r) => {
      if (r.error || !Array.isArray(r.data)) { setTimeout(() => { loading = null; }, 60e3); return false; }
      for (const b of r.data) if (b && typeof b.pet === 'string') bonds.set(b.pet, { pts: b.pts | 0, today: b.today | 0 });
      onChange?.(); game.refresh?.();
      return true;
    }));
  }
  const pts = (pet) => bonds.get(pet)?.pts || 0;

  // Something that brings us closer: 'pat', 'walk', 'poop' or 'frisbee'.
  async function add(pet, kind) {
    const key = pet + ':' + kind, now = Date.now();
    if (!pet || !(kind in SOON) || now - (asked.get(key) || 0) < SOON[kind]) return;
    await load();
    if ((bonds.get(pet)?.today || 0) >= BOND_DAY_MAX) { if (kind === 'pat') shop.toast(t('pet.bondFull', { name: game.petName(pet) })); return; }
    asked.set(key, now);
    const before = pts(pet);
    const r = await cloud.call('pet_bond_add', { p_pet: pet, p_kind: kind });
    if (r.error || !r.data) { asked.delete(key); return; } // (not signed in, offline, or the server isn't set up: nothing counts)
    bonds.set(pet, { pts: r.data.pts | 0, today: r.data.today | 0 });
    if (!(r.data.added > 0)) return;
    const animal = game.kindOf(pet), knew = tricksOf(animal, before).length, knows = tricksOf(animal, pts(pet));
    const name = game.petName(pet);
    shop.toast(knows.length > knew
      ? t('pet.learned', { name, trick: t('trick.' + knows[knows.length - 1]) })
      : !greetKey(animal, before) && greetKey(animal, pts(pet)) ? t('pet.greets', { name })
      : t('pet.bondUp', { n: r.data.added, name, bond: bondLabel(pts(pet)) }));
    onChange?.();
  }

  // Beside my own pet at home: one button for each trick it knows.
  function homeActs(p) {
    if (!p?.mine || p.trick || (p.den && !(p.kind === 'bird' && p.den.phase === 'stay'))) return []; // (a parrot does its tricks on its perch too)
    return tricksOf(p.kind, pts(p.mine)).map((name) => ({ key: 'trick:' + p.mine + ':' + name, label: '🎓 ' + t('trick.' + name), run: () => {
      const me = game.me.root;
      const call = name === 'name' ? nameToCall(game.myName?.() || '', game.here?.() || [], game.friends?.() || []) : null;
      const says = call ? parrotSays(t, name, call.name) : parrotSays(t, name);
      if (game.pets?.trick?.(p, name, () => ({ x: me.position.x, y: me.position.y, z: me.position.z, ry: me.rotation.y }), says)) game.sendTrick?.(p.mine, name, call?.id || ''); // (visitors see it too)
      game.refresh?.();
    } }));
  }

  // Beside my own pet at home: one button that opens its own list (pat it,
  // then each trick it knows), so its buttons don't crowd the others (Yozi
  // 2026-12-07). pat: the pat button. Null when it knows no tricks yet or
  // can't do one now: then just pat it.
  function homeMenu(p, pat, name) {
    const tricks = homeActs(p);
    if (!tricks.length) return null;
    const gid = 'petmenu:' + p.mine;
    return { key: gid + '|' + pat.key + '|' + tricks.map((a) => a.key).join('|'), gid, label: '🐾 ' + name + ' · ' + bondLabel(pts(p.mine)) + ' ▸', sub: [pat, ...tricks], run: () => {} };
  }

  // I just came home: the pets that are close enough say so (pets: the room's animals, game/home-pets.js).
  async function greet(pets) {
    await load();
    for (const p of pets?.list || []) {
      const key = p.mine && greetKey(p.kind, pts(p.mine));
      if (key) pets.welcome?.(p, t(key), game.me?.root.position, game.me?.root.rotation.y);
    }
  }

  return {
    load, add, pts, homeActs, homeMenu, greet,
    label: (pet) => bondLabel(pts(pet)),
    tricks: (pet) => tricksOf(game.kindOf(pet), pts(pet)),
    set onChange(f) { onChange = f; },
  };
}
