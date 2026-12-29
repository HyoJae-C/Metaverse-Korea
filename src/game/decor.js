// Home decorating: place furniture from a catalogue, then tap it again in the
// catalogue (or walk up to it) to rotate, carry or put it away. One of each
// free piece; bought pieces as many as you own (inventory.count). Saved in mk.home.<id>, which rides
// along in the cloud save. A first home starts with a few basics.
import { CollisionMap } from '../core/collision.js';
import { foldHomes } from '../core/home-fold.js';
import { PlantCare, growScale, isPlant } from '../core/plant-growth.js';
import { CELL, carrySide, cellSnap, nudgeStep, nudgeTo } from '../core/piece-nudge.js';
import { FURNITURE, buildFurniture, furnitureById, furnitureCollider, furnitureSeats, hangs, hangY, isLamp, outsideRoom, pieceBlocked, isSmall, placeRiders, ridersOf, setPhotoBase, setPhotoSrc, starterLayout, topUnder, TOPS, COMPUTERS, CLOSETS } from '../core/furniture.js';
import { frameId, photoOfFrame } from '../core/ride-photos.js';
import { frameOf, parseFramed } from '../core/photo-frames.js';
import * as THREE from 'three';
import { getLanguage, localName, onLanguageChange, t } from '../core/i18n.js';
import { OLD_HOME_LEVEL, fitsHome, homeRoom, readHomeLevel } from '../core/home-stages.js';
import { TankStore, cleanList, isTank, tankById } from '../core/fish-tank.js';
import { createHomeFinish } from './home-finish.js';
import { freeSpot as walkableSpot, shutInArea } from '../core/free-spot.js';
import { isPartition } from '../core/partitions.js';
import { canHaveMany } from '../core/inventory.js';
import { FIRE_TEXT } from '../core/furniture-winter.js';
import { TREE_ID, readDress, writeDress } from '../core/xmas-decor.js';
import { TV_SWAP_FEE, hangOnWall, tvMount } from '../core/tv-pieces.js';
import { coverKind, hangOnWindow } from '../core/window-covers.js';
import { RECORD_PLAYERS, recordSong } from '../data/carol-records.js';
import { did } from '../core/did.js';

export function createDecor(game) {
  const { $, STALE, inventory, shop } = game;
  const MAX_PIECES = 60;
  // The switch by the door and the home's ceiling light (game/home-lights.js,
  // loaded with the first home opened).
  let lights = null, lightsLoad = null;
  function openLights(built, guest) {
    (lightsLoad ||= import('./home-lights.js').then((m) => (lights = m.createHomeLights()))).then((l) => {
      if (decor?.built !== built) return; // (left meanwhile)
      l.open(built, guest);
      if (guest) l.show(decor.hostDark);
      l.refresh(decor.items);
      // The room sets its own lights with the hour, after this module's tick
      // (core/home-view.js through interior.animate): the switch has its say
      // straight after, so a dark room never shows a lit frame.
      const itr = game.interior, was = itr?.animate;
      if (was) itr.animate = (dt, x) => { was(dt, x); l.tick(); };
    }, () => { lightsLoad = null; });
  }
  let decor = null; // { home, built, items: [{ id, x, z, ry }], group, editing, piece, carry }
  const homeKey = (id) => 'mk.home.' + id;
  // How many of a piece can stand in the room: free pieces and photos one
  // each; a bought piece as many as I own (Yozi 2026-11-24: a second chair).
  // Someone else's home: as many as their game sent, up to 20.
  const many = (id) => { const item = furnitureById(id)?.item; return !!item && canHaveMany(item); };
  const limitOf = (id, guest = decor?.guest) => (!many(id) ? 1 : guest ? 20 : Math.max(1, inventory.count(furnitureById(id).item)));
  // A layout from storage or from another game: known pieces with real
  // numbers, no more of each than limitOf, at most MAX_PIECES.
  // A big TV's piece for the other mount than mine (core/tv-pieces.js): never in my room or my catalogue.
  const otherMount = (id) => { const f = furnitureById(id); return !!f?.mount && tvMount(f.item) !== f.mount; };
  const cleanFood = (a) => a.filter((r) => Array.isArray(r) && 'cgfd'.includes(r[0]) && String(r[0]).length === 1).slice(0, 24).map(([k, emoji, name]) => [k, String(emoji ?? '').slice(0, 8), String(name ?? '').slice(0, 40)]);
  function cleanLayout(a, guest = false) {
    if (!Array.isArray(a)) return [];
    const list = a.map((i) => (Array.isArray(i) ? { id: i[0], x: i[1], z: i[2], ry: i[3], y: i[4], off: i[5], fish: i[6], g: i[7], on: i[8], lp: i[9] } : i));
    const seen = {};
    return list.filter((i) => furnitureById(i?.id) && [i.x, i.z, i.ry].every(Number.isFinite) && (seen[i.id] = (seen[i.id] || 0) + 1) <= limitOf(i.id, guest) && (guest || !otherMount(i.id))
      && (guest || !(furnitureById(i.id).xmas || furnitureById(i.id).timed) || inventory.has(furnitureById(i.id).item))).slice(0, MAX_PIECES) // (a limited-time piece whose days are up: gone from the room)
      .map(({ id, x, z, ry, y, off, fish, g, on, dr, lp }) => ({ id, x, z, ry, ...(y > 0 && y < 1.5 ? { y } : {}), ...(off ? { off: true } : {}), // y: on a table (isSmall) or a wall (a wall TV); off: a lamp switched off
        ...(id === TREE_ID && writeDress(readDress(guest ? fish : dr)) ? { dr: writeDress(readDress(guest ? fish : dr)) } : {}), // dr: what hangs on a Christmas tree (core/xmas-decor.js); a host's comes in the fish place
        ...(RECORD_PLAYERS.includes(id) && recordSong(lp) ? { lp } : {}), // lp: the carol record on a record player (game/carol-music.js)
        ...(on && furnitureById(id).tv ? { on: on === 2 ? 2 : true } : {}), // on: a TV showing the news (game/tv.js); 2: on channel 2
        ...(isPlant(id) && g > 0 && g <= 100 ? { g: g | 0 } : {}), // g: watered days that show, on someone else's plant (mine: mk.plants)
        ...(isTank(id) && Array.isArray(fish) ? { fish: cleanList(id, fish) } : {}),
        ...(guest && furnitureById(id).appliance === 'fridge' && Array.isArray(fish) ? { food: cleanFood(fish) } : {}),
        ...(guest && id in TOPS && !(y > 0) && Array.isArray(fish) ? { food: cleanFood(fish).slice(0, 4) } : {}) })); // (and what's set out on someone else's table: game/table-food.js) // food: on the shelves of someone else's fridge (game/appliances.js shelf) // fish: in someone else's tank (my own come from mk.tanks)
  }
  function loadDecor(id, room) {
    foldHomes(localStorage); // (the old Sunny Villa layout moves into the one home)
    try {
      const raw = localStorage.getItem(homeKey(id));
      if (raw == null && room) return starterLayout(room.w, room.d); // never opened: not an empty floor
      const frames = {}; // (photo frames: no more of a kind in the room than I own, empty or not: core/photo-frames.js)
      return cleanLayout(JSON.parse(raw || '[]')).filter((i) => !photoOfFrame(i.id) || game.photos?.get(photoOfFrame(i.id))) // (a photo thrown away: its frame goes too)
        .filter((i) => { const f = frameOf(i.id); return !f || ((!parseFramed(i.id) || game.framed?.has(i.id)) && (frames[f] = (frames[f] || 0) + 1) <= inventory.count(f)); });
    } catch { return []; }
  }
  function saveDecor() {
    if (decor.guest) return; // (someone else's home: their game keeps it)
    game.onLayout?.(); // (visitors see the change: game/home-visits.js)
    const r = (v) => Math.round(v * 100) / 100;
    try { localStorage.setItem(homeKey(decor.home), JSON.stringify(decor.items.map((i) => ({ id: i.id, x: r(i.x), z: r(i.z), ry: r(i.ry), ...(i.y ? { y: i.y } : {}), ...(i.off ? { off: true } : {}), ...(i.on ? { on: i.on === 2 ? 2 : true } : {}), ...(i.dr ? { dr: i.dr } : {}), ...(i.lp ? { lp: i.lp } : {}) })))); } catch { /* storage blocked */ }
  }
  // Pot plants grow with watering (core/plant-growth.js): mine by the days in
  // mk.plants, a host's by what their game sent. Never through the ceiling.
  let care = null;
  const plantCare = () => (care ||= new PlantCare());
  const plantH = {};
  function plantScale(it, g) {
    const grown = decor.guest ? it.g || 0 : plantCare().grown(it.id);
    if (!grown) return 1;
    const height = plantH[it.id] ||= new THREE.Box3().setFromObject(g).max.y;
    return growScale(grown, { small: isSmall(it.id), height, room: (game.interior?.room?.h || 3.6) - 0.12 - (it.y || 0) });
  }
  const roomH = () => game.interior?.room?.h || 3.6;
  // What hangs on a Christmas tree: mine only what I still have (days run out), a host's as sent.
  const dressOf = (it) => (it.dr ? writeDress(readDress(it.dr, decor.guest ? undefined : (id) => inventory.has(id))) : '');
  // A wall piece goes to its wall; a blind or curtain to the nearest window (core/window-covers.js).
  const hang = (it, f, room) => (f.window ? hangOnWindow(it, room) : hangOnWall(it, f.size, room));
  function rebuildDecor() {
    decor.group.clear();
    let rugs = 0;
    for (const it of decor.items) {
      if (!decor.guest && it !== decor.carry && furnitureById(it.id)?.wall && game.interior?.room) hang(it, furnitureById(it.id), game.interior.room); // (a wall TV stays on its wall when the home grows)
      const g = buildFurniture(it.id, { off: it.off, dress: dressOf(it) });
      if (isPlant(it.id)) g.scale.setScalar(plantScale(it, g));
      // Rugs can overlap each other (×2 copies): each next one lies 8 mm
      // higher so two rugs never share a plane and flicker (Yozi 2026-11-25).
      const lift = furnitureById(it.id)?.walkable ? 0.008 * rugs++ : 0;
      g.position.set(it.x, (it.y || 0) + lift + hangY(it.id, roomH()), it.z); // (a chandelier: up at the ceiling)
      g.rotation.y = it.ry;
      decor.group.add(g);
      it.mesh = g;
    }
    // The piece being carried doesn't block you until it is put down.
    const extra = decor.items.filter((it) => it !== decor.carry).map(furnitureCollider).filter(Boolean);
    game.interior.collision = game.activeCollision = new CollisionMap(decor.built.colliders.concat(extra));
    game.interior.seats = decor.items.flatMap(furnitureSeats);
    unstick();
    saveDecor();
    markPlaced();
    fillTanks();
    lights?.refresh(decor.items);
    if (appl || decor.items.some((i) => furnitureById(i.id)?.appliance === 'fridge')) appliances().then((a) => { a.refill(); a.relook(); }, () => {}); // (what's in the fridge, on its shelves)
    if (tbl || foodOut()) tableFood().then((a) => { a.refill(); a.relook(); }, () => {}); // (what's set out on the tables)
    if (tvSet || decor.items.some((i) => i.on)) tv().then((m) => m.paint(), () => {}); // (the news on the TVs that are on)
  }
  // The fish in this room's tanks (core/tank-fish.js, loaded with the first
  // tank): mine from mk.tanks, a host's from the layout they sent.
  let tankFish = null, swimming = [], swimT = 0;
  function fillTanks() {
    for (const f of swimming) f.dispose();
    swimming = [];
    const tanks = decor?.items.filter((it) => isTank(it.id) && it.mesh);
    if (!tanks?.length) return;
    const store = decor.guest ? null : new TankStore();
    (tankFish ||= import('../core/tank-fish.js')).then((m) => {
      for (const it of tanks) {
        if (!decor || it.mesh.parent !== decor.group || swimming.some((f) => f.it === it)) continue; // (rebuilt or gone meanwhile)
        const list = store ? store.list(it.id) : it.fish || [];
        if (list.length) swimming.push({ it, ...m.fillTank(it.mesh, tankById(it.id), list) });
      }
    }).catch(() => { tankFish = null; });
  }
  function tick(dt) {
    appl?.tick(dt); // (appliance doors, a spinning washer)
    lights?.tick(); // (a carried lamp's light)
    tvSet?.tick(dt); // (the news moves on)
    if (!swimming.length) return;
    swimT += dt;
    for (const f of swimming) f.tick(swimT);
  }
  // Never shut in by furniture (Yozi 2026-11-16: stuck between a desk and a
  // stool): if a piece now overlaps where I stand, step to the nearest clear
  // spot I can walk to the door from (core/free-spot.js). (Not while sitting
  // or lying on a piece: that's inside it.) Getting up from a seat (main.js
  // standUp, `always`): the same, even when the spot is clear but walled in
  // by other pieces (Yozi 2026-11-20: up from a friend's sofa, stuck).
  function unstick(always = false) {
    const p = game.me?.root.position, col = game.interior?.collision, r = (game.PLAYER_R || 0.35) + 0.05;
    if (!decor || !p || !col || game.seated || (!always && !col.blocked(p.x, p.z, r))) return;
    const [x, z] = walkableSpot(col, [p.x, p.z], doorSpot(), game.interior.room, r);
    p.x = x; p.z = z;
  }
  function doorSpot() { // where you come in: main.js enterStore
    const { room, exit } = game.interior;
    return exit ? [exit.x, exit.z - 1.4] : [0, room.d / 2 - 1];
  }
  // A room divider never shuts anyone in (Yozi 2026-11-22: no getting stuck):
  // it can't go down where it would cut off floor you can't walk round to
  // from the door, so there's always a gap beside it (about 80 cm, a body and
  // a little). Asked for any piece once the room has a divider (a wardrobe
  // can't fill the gap either); without one, rooms work as before. Asked
  // every frame while a piece is carried, so the answer is kept until it moves.
  let shutKey = '', shutVal = false;
  function shutsIn(it) {
    if (it.y || hangs(it.id) || !furnitureCollider(it) || !game.interior?.room || !(isPartition(it.id) || decor.items.some((o) => isPartition(o.id)))) return false;
    const key = [it.id, it.x, it.z, it.ry, ...decor.items.flatMap((o) => (o === it ? [] : [o.id, o.x, o.z, o.ry]))].join();
    if (key === shutKey) return shutVal;
    const others = decor.items.filter((o) => o !== it).map(furnitureCollider).filter(Boolean);
    const { room } = game.interior, r = (game.PLAYER_R || 0.35) + 0.05, door = doorSpot();
    const before = shutInArea(new CollisionMap(decor.built.colliders.concat(others)), door, room, r);
    const after = shutInArea(new CollisionMap(decor.built.colliders.concat(others, [furnitureCollider(it)])), door, room, r);
    shutKey = key;
    shutVal = after > before + 0.5; // (half a square metre: a corner already tucked behind a bed doesn't count)
    return shutVal;
  }
  // Catalogue buttons show which pieces are already in the room.
  // A piece I own more than one of shows how many are out: "1/2".
  function markPlaced() {
    for (const b of $('decor-grid').children) {
      const n = decor?.items.filter((i) => i.id === b.dataset.id).length || 0, of = decor && !decor.guest ? limitOf(b.dataset.id) : 1;
      b.classList.toggle('placed', n > 0 && n >= of);
      const c = b.querySelector('b.decor-n') || b.appendChild(Object.assign(document.createElement('b'), { className: 'decor-n' }));
      c.textContent = of > 1 ? `${n}/${of}` : '';
      c.hidden = of <= 1;
    }
  }
  let homePets = null, petsOut = [];
  // In a home I'm visiting: the host's pets, as their game says (game/home-visits.js).
  function showPets(list) {
    const d = decor;
    if (!d?.guest) return;
    import('./home-pets.js').then((m) => {
      if (decor !== d || !game.interior) return;
      const key = JSON.stringify(list);
      if (homePets && d.petsKey === key) return; // (the same pets again: they stay where they are)
      d.petsKey = key;
      if (homePets) for (const p of homePets.list.slice()) homePets.remove(p);
      homePets = m.homePets(game, d.built, list, () => d.items);
      game.interior.pets = homePets;
    }, (e) => console.warn('home pets', e));
  }
  // In a home I'm visiting: the host's pet does a trick ([pet item id, trick]); who(): where the host stands.
  // In a home I'm visiting: where the host's pets are now (game/home-pets.js follow). Mine: what to tell visitors.
  const petStates = (list) => { if (decor?.guest) homePets?.follow?.(list); };
  const petSnapshot = () => (decor && !decor.guest && homePets?.snapshot?.()) || [];
  // says: what a parrot says with it, already written by this game (game/home-visits.js).
  function showTrick([id, name], says, who) {
    if (decor?.guest) homePets?.trick?.(homePets.list.find((p) => p.mine === id), name, who, says);
  }
  function openHome(store, built) {
    for (const p of game.photos?.all() || []) setPhotoSrc(p.id, p.src); // (my photos in their frames)
    setPhotoBase(game.photoBase?.()); // (the album's photos, in theirs: core/photo-frames.js)
    if (!built.decorGroup) { built.decorGroup = new THREE.Group(); built.scene.add(built.decorGroup); }
    decor = { home: store.id, built, items: loadDecor(store.id, game.interior?.room), group: built.decorGroup, editing: false, piece: null, carry: null };
    rebuildDecor();
    openLights(built, false);
    givePc();
    finish.open(built, false);
    $('decor-btn').hidden = false;
    const d = decor; // my pets are at home (game/home-pets.js)
    import('./home-pets.js').then((m) => { if (decor !== d || !game.interior || homePets) return; homePets = m.homePets(game, built, null, () => d.items); if (homePets) { game.interior.pets = homePets; petsOut = m.petsToSend(homePets); game.onLayout?.(); game.onHomePets?.(homePets); } }, (e) => console.warn('home pets', e));
  }
  // Someone else's home (game/home-visits.js): their furniture, sent by their
  // game, shown as it is; nothing to decorate and nothing saved here.
  function openGuest(store, built) {
    if (!built.decorGroup) { built.decorGroup = new THREE.Group(); built.scene.add(built.decorGroup); }
    decor = { home: store.id, built, items: [], group: built.decorGroup, editing: false, piece: null, carry: null, guest: true };
    rebuildDecor();
    openLights(built, true);
    finish.open(built, true);
    $('decor-btn').hidden = true;
  }
  function showLayout(list) {
    if (!decor?.guest) return;
    decor.items = cleanLayout(list, true);
    rebuildDecor();
  }
  // What this home looks like, to send to visitors.
  const layout = () => {
    if (!decor || decor.guest) return null;
    const store = new TankStore();
    return decor.items.filter((i) => i !== decor.carry).map((i) => {
      const a = [i.id, i.x, i.z, i.ry, i.y || 0, i.off ? 1 : 0];
      if (isTank(i.id) && store.list(i.id).length) a.push(store.list(i.id)); // (visitors see the fish too)
      else if (appl && furnitureById(i.id).appliance === 'fridge' && appl.shelf().length) a.push(appl.shelf()); // (and what's in the fridge)
      else if (tbl && i.id in TOPS && !i.y && tbl.shelf(i).length) a.push(tbl.shelf(i)); // (and the food set out on a table)
      else if (i.id === TREE_ID && dressOf(i)) a.push(dressOf(i)); // (and what hangs on a Christmas tree)
      const grown = isPlant(i.id) ? Math.min(100, plantCare().grown(i.id)) : 0;
      if (grown) a[7] = grown; // (and how far a plant has grown)
      if (i.on) { a[6] ??= 0; a[7] ??= 0; a[8] = i.on === 2 ? 2 : 1; } // (and a TV that is on, and its channel)
      if (i.lp) { a[6] ??= 0; a[7] ??= 0; a[8] ??= 0; a[9] = i.lp; } // (and the record on a record player: visitors hear it too)
      return a;
    });
  };
  function closeHome() {
    if (!decor) return;
    for (const f of swimming) f.dispose();
    swimming = [];
    tankPanel?.close();
    appl?.close();
    tbl?.close();
    if (homePets) { for (const p of homePets.list.slice()) homePets.remove(p); homePets = null; }
    petsOut = [];
    tvSet?.close();
    setDecorating(false);
    finish.close();
    lights?.close();
    hideFootprint();
    showGrid(false);
    $('decor-btn').hidden = true;
    decor = null;
  }
  function setDecorating(on) {
    if (decor.editing !== on) game.onDecorating?.(on);
    decor.editing = on;
    $('decor-bar').hidden = !on;
    $('decor-btn').classList.toggle('on', on);
    if (!on) closePiece();
    showGrid(on || !!decor.carry);
    game.action = STALE; // refresh the action button
  }
  // A spot about 1.6 m in front of the player, inside the room.
  function spotInFront() {
    const p = game.me.root.position, ry = game.me.root.rotation.y;
    const { w, d } = game.interior.room;
    return [
      THREE.MathUtils.clamp(p.x + Math.sin(ry) * 1.6, -w / 2 + 0.8, w / 2 - 0.8),
      THREE.MathUtils.clamp(p.z + Math.cos(ry) * 1.6, -d / 2 + 0.8, d / 2 - 1.8),
      ry + Math.PI, // facing you
    ];
  }
  // Where a carried piece goes: it keeps the side of you it was picked up on
  // (its near edge a step away, however big it is, so it never swallows you)
  // and moves only as you walk, one floor square at a time; turning doesn't
  // swing it (Yozi 2026-12-06: a long fish tank leapt several squares on a
  // small turn). Then kept inside the room, right up against a wall.
  function carrySpot(it) {
    const p = game.me.root.position;
    if (decor.carryDir?.it !== it) decor.carryDir = { it, ...carrySide(game.me.root.rotation.y) };
    const { ux, uz } = decor.carryDir;
    const [w, d] = furnitureById(it.id).size, c = Math.cos(it.ry), s = Math.sin(it.ry);
    const ex = (Math.abs(w * c) + Math.abs(d * s)) / 2, ez = (Math.abs(w * s) + Math.abs(d * c)) / 2; // half the room it takes along x and z
    const ahead = Math.abs(ux) * ex + Math.abs(uz) * ez + 0.6; // (0.6: a little more than you)
    const { w: rw, d: rd } = game.interior.room, gap = 0.03;
    // One floor square at a time, its edges on the floor's lines (core/piece-nudge.js cellSnap); the arrows do the half squares.
    const was = decor.carrySnap?.it === it ? decor.carrySnap : null;
    const fit = (v, lo, hi) => (lo > hi ? (lo + hi) / 2 : THREE.MathUtils.clamp(v, lo, hi));
    const cx = cellSnap(p.x + ux * ahead, ex, -rw / 2, was?.x), cz = cellSnap(p.z + uz * ahead, ez, -rd / 2, was?.z);
    decor.carrySnap = { it, x: cx, z: cz };
    const x = fit(cx, -rw / 2 + ex + gap, rw / 2 - ex - gap);
    const byDoor = Math.abs(x) - ex < DOOR_HALF; // (the door is in the middle of the front wall, +z)
    return [x, fit(cz, -rd / 2 + ez + gap, rd / 2 - ez - (byDoor ? DOOR_CLEAR : gap))];
  }
  function placePiece(id) {
    const placed = decor.items.filter((i) => i.id === id);
    if (placed.length && placed.length >= limitOf(id)) { // all out: tap again to edit one (the next each tap)
      openPiece(placed[(placed.indexOf(decor.piece) + 1) % placed.length], true);
      return;
    }
    const def = furnitureById(id);
    if (def?.item && !inventory.has(def.item)) return; // a prize you haven't won yet
    const fr = frameOf(id); // (a photo frame, empty or with a photo: as many in the room as I own)
    const sameFrame = fr ? decor.items.filter((i) => frameOf(i.id) === fr) : [];
    if (fr && sameFrame.length >= inventory.count(fr)) return openPiece(sameFrame[(sameFrame.indexOf(decor.piece) + 1) % sameFrame.length], true); // (all out: edit one of them)
    if (!fitsHome(def, readHomeLevel())) return shop.toast(t('home.needLevel', { n: def.needsHomeLevel })); // (a big fish tank: a bigger home first)
    if (decor.items.length >= MAX_PIECES) return shop.toast(t('home.full'));
    const [x, z, ry] = spotInFront();
    const it = { id, x, z, ry: Math.round(ry / (Math.PI / 4)) * (Math.PI / 4) };
    const { w: rw, d: rd } = game.interior.room;
    if (Math.min(...def.size) > Math.min(rw, rd) - 1 || Math.max(...def.size) > Math.max(rw, rd) - 1) return shop.toast(t('home.noRoom')); // (bigger than the room)
    if (!freeSpot(it)) return shop.toast(t('home.blocked'));
    decor.items.push(it);
    rebuildDecor();
  }
  // A small piece over a table stands on it; anything else on the floor.
  // A wall TV goes on the nearest wall (core/tv-pieces.js).
  function settle(it) {
    const f = furnitureById(it.id);
    if (f?.wall) hang(it, f, game.interior.room);
    else it.y = topUnder(it, decor.items)?.y || 0;
  }
  // While decorating or carrying: squares on the floor (50 cm), and under a
  // carried piece its footprint, green where it can go down, red where not.
  const DOOR_HALF = 0.9, DOOR_CLEAR = 1.6; // keep the way in clear: the door's width and a step and a half in front of it
  let floorGrid = null, footprint = null;
  const ok = new THREE.Color(0x3fbf5f), no = new THREE.Color(0xe0453a);
  function showGrid(on) {
    if (on && !floorGrid && decor && game.interior?.room) {
      const { w, d } = game.interior.room, pts = [];
      for (let x = -w / 2; x <= w / 2 + 1e-6; x += CELL) pts.push(x, 0, -d / 2, x, 0, d / 2);
      for (let z = -d / 2; z <= d / 2 + 1e-6; z += CELL) pts.push(-w / 2, 0, z, w / 2, 0, z);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
      floorGrid = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7, depthWrite: false }));
      floorGrid.position.y = 0.015;
      floorGrid.renderOrder = 1;
      decor.built.scene.add(floorGrid);
    } else if (!on && floorGrid) {
      floorGrid.removeFromParent(); floorGrid.geometry.dispose(); floorGrid.material.dispose(); floorGrid = null;
    }
  }
  function showFootprint(it) {
    if (!footprint) {
      const geo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
      footprint = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.5, depthWrite: false, depthTest: false })); // (seen through what it's over: red under a sofa shows)
      footprint.renderOrder = 2;
      decor.built.scene.add(footprint);
    }
    const [w, d] = furnitureById(it.id).size, { w: rw, d: rd } = game.interior.room;
    footprint.scale.set(w + 0.1, 1, d + 0.1); // (a little wider than the piece, so it shows round it)
    footprint.position.set(it.x, (it.y || 0) + 0.02, it.z);
    footprint.rotation.y = it.ry;
    const bad = pieceBlocked(it, decor.items) || outsideRoom(it, rw, rd) || shutsIn(it); // (not you: put down on your toes, you step out of it)
    footprint.material.color.copy(bad ? no : ok);
    footprint.userData.bad = bad;
  }
  function hideFootprint() {
    if (!footprint) return;
    footprint.removeFromParent(); footprint.geometry.dispose(); footprint.material.dispose(); footprint = null;
  }
  // Nudge a new piece to the nearest clear spot (rings round where it
  // landed, inside the room). False if the room has no clear spot near.
  function freeSpot(it) {
    const { w, d } = game.interior.room, p = game.me.root.position;
    const x0 = it.x, z0 = it.z;
    for (let r = 0; r <= 4; r += 0.5) {
      for (let k = 0, n = r ? Math.round(r * 8) : 1; k < n; k++) {
        const a = (k / n) * Math.PI * 2;
        it.x = THREE.MathUtils.clamp(x0 + Math.cos(a) * r, -w / 2 + 0.8, w / 2 - 0.8);
        it.z = THREE.MathUtils.clamp(z0 + Math.sin(a) * r, -d / 2 + 0.8, d / 2 - 1.8);
        settle(it);
        if (!pieceBlocked(it, decor.items, p) && !outsideRoom(it, w, d) && !shutsIn(it)) return true;
      }
    }
    it.x = x0; it.z = z0;
    return false;
  }
  function nearestPiece(p, reach = 1.6) {
    let best = null, bd = reach;
    for (const it of decor.items) {
      const d = Math.hypot(p.x - it.x, p.z - it.z) - Math.max(...furnitureById(it.id).size) / 2;
      if (d < bd) { bd = d; best = it; }
    }
    return best;
  }
  function openPiece(it, picked = false) {
    if (decor.carry && decor.carry !== it && !putDown()) return;
    decor.piece = it;
    decor.picked = picked; // chosen from the catalogue: stays open while you walk
    $('piece-move-label').textContent = t(decor.carry === it ? 'home.putDown' : 'home.carry');
    $('piece-name').textContent = furnitureById(it.id).emoji + ' ' + localName(furnitureById(it.id).name, getLanguage());
    showPad();
    $('piece-bar').hidden = false;
  }
  // The arrows are for a piece that stands on the floor or a table: not one being carried, not one on a wall.
  function showPad() { const it = decor?.piece; $('piece-pad').hidden = !it || it === decor.carry || !!furnitureById(it.id).wall; }
  function closePiece() {
    if (decor?.carry && !putDown()) { // blocked here: it goes back where it was
      Object.assign(decor.carry, decor.carryFrom);
      if (decor.riders) placeRiders(decor.carry, decor.riders);
      putDown(true);
    }
    if (decor) { decor.piece = null; decor.picked = false; }
    $('piece-bar').hidden = true;
  }
  // Carry a piece: it floats in front of you until you put it down.
  function putDown(force = false) {
    if (decor.carry) settle(decor.carry);
    if (!force && decor.carry && (pieceBlocked(decor.carry, decor.items) || outsideRoom(decor.carry, game.interior.room.w, game.interior.room.d))) { shop.toast(t('home.blocked')); return false; }
    if (!force && decor.carry && shutsIn(decor.carry)) { shop.toast(t('home.dividerGap')); return false; }
    if (decor.carry && !force) did('furnish');
    decor.carry = null;
    decor.riders = null;
    hideFootprint();
    showGrid(decor.editing);
    $('decor-bar').hidden = !decor.editing;
    rebuildDecor();
    if (decor.piece) $('piece-move-label').textContent = t('home.carry');
    showPad();
    return true;
  }
  function updateCarry() {
    const it = decor?.carry;
    if (!it?.mesh) return;
    [it.x, it.z] = carrySpot(it);
    settle(it);
    it.mesh.position.set(it.x, it.y + (hangs(it.id) ? hangY(it.id, roomH()) : 0.08), it.z); // lifted a little while carried (over a table: above it; a chandelier stays at the ceiling)
    it.mesh.rotation.y = it.ry; // (a wall TV turns to the wall it's nearest)
    showFootprint(it);
    if (decor.riders?.length) { // what stands on it comes along
      placeRiders(it, decor.riders);
      for (const r of decor.riders) { r.it.mesh?.position.set(r.it.x, r.it.y + 0.08, r.it.z); if (r.it.mesh) r.it.mesh.rotation.y = r.it.ry; }
    }
  }
  $('decor-btn').onclick = () => decor && setDecorating(!decor.editing);
  $('decor-close').onclick = () => decor && setDecorating(false);
  // Three tabs, one thing in sight at a time (Yozi 2026-11-30: everything
  // stacked in one sheet was dizzying): furniture, walls and floor, the home.
  for (const b of $('decor-tabs').children) b.onclick = () => {
    for (const o of $('decor-tabs').children) o.classList.toggle('on', o === b);
    for (const p of $('decor-bar').querySelectorAll('.decor-pane')) p.hidden = p.dataset.pane !== b.dataset.tab;
  };
  $('decor-grid').append(...FURNITURE.map((f) => {
    const b = document.createElement('button');
    b.className = 'decor-item';
    b.innerHTML = `<span>${f.emoji}</span><small></small>`;
    b.dataset.id = f.id;
    b.onclick = () => placePiece(f.id);
    return b;
  }));
  // My ride photos (core/ride-photos.js), each a framed print for the room,
  // after the catalogue's pieces; the picture is the button.
  function photoButtons() {
    const grid = $('decor-grid'), have = game.photos?.all() || [];
    for (const b of [...grid.querySelectorAll('[data-photo]')]) if (!have.some((p) => p.id === b.dataset.photo)) b.remove();
    for (const p of have) {
      if (grid.querySelector(`[data-photo="${p.id}"]`)) continue;
      setPhotoSrc(p.id, p.src);
      const b = document.createElement('button');
      b.className = 'decor-item decor-photo';
      b.innerHTML = '<img alt=""><small></small>';
      b.querySelector('img').src = p.src;
      b.dataset.id = frameId(p.id);
      b.dataset.photo = p.id;
      b.onclick = () => placePiece(b.dataset.id);
      grid.append(b);
    }
  }
  // The album photos I framed (core/photo-frames.js), after those: the picture is the button.
  function framedButtons() {
    const grid = $('decor-grid'), have = game.framed?.all() || [];
    for (const b of [...grid.querySelectorAll('[data-framed]')]) if (!have.includes(b.dataset.id)) b.remove();
    for (const id of have) {
      if ([...grid.querySelectorAll('[data-framed]')].some((b) => b.dataset.id === id)) continue;
      const b = document.createElement('button');
      b.className = 'decor-item decor-photo';
      b.innerHTML = '<img alt=""><small></small>';
      const src = game.photoBase?.() ? game.photoBase() + parseFramed(id).key + '.jpg' : '';
      if (src) b.querySelector('img').src = src;
      b.dataset.id = id;
      b.dataset.framed = '1';
      b.onclick = () => placePiece(id);
      grid.append(b);
    }
  }
  // A framed photo was changed for another (to: its new piece id) or taken
  // out of its frame (to: null): the same in my home's layout, where it stands.
  function reframe(from, to) {
    if (!from) return labelDecor(); // (a photo newly framed: its button)
    const swap = (list) => list.flatMap((i) => (i.id !== from ? [i] : to ? [{ ...i, id: to }] : []));
    if (decor && !decor.guest) {
      if (decor.piece?.id === from) closePiece();
      decor.items = swap(decor.items);
      rebuildDecor();
      saveDecor();
    } else {
      for (let k = 0; k < localStorage.length; k++) {
        const key = localStorage.key(k);
        if (!key.startsWith('mk.home.')) continue;
        try {
          const d = JSON.parse(localStorage.getItem(key));
          const list = Array.isArray(d) ? d : d?.items;
          if (!Array.isArray(list) || !list.some((i) => (Array.isArray(i) ? i[0] : i?.id) === from)) continue;
          const out = list.flatMap((i) => ((Array.isArray(i) ? i[0] : i.id) !== from ? [i] : !to ? [] : Array.isArray(i) ? [[to, ...i.slice(1)]] : [{ ...i, id: to }]));
          localStorage.setItem(key, JSON.stringify(Array.isArray(d) ? out : { ...d, items: out }));
        } catch { /* not a layout */ }
      }
    }
    labelDecor();
  }
  function labelDecor() {
    finish.label(); // (wallpaper and floors bought since)
    photoButtons();
    framedButtons();
    for (const b of $('decor-grid').children) {
      const f = furnitureById(b.dataset.id);
      b.querySelector('small').textContent = localName(f.name, getLanguage());
      b.hidden = (!!f.item && !inventory.has(f.item)) || otherMount(f.id); // plushies: once you've won one; a big TV: the way it's mounted
      b.classList.toggle('locked', !fitsHome(f, readHomeLevel())); // needs a bigger home
    }
    markPlaced(); // (one more bought since: "1/2")
  }
  const finish = createHomeFinish(game); // wallpaper and flooring (game/home-finish.js)
  labelDecor();
  onLanguageChange(labelDecor);
  function rotatePiece(turn) {
    const it = decor?.piece;
    if (!it || furnitureById(it.id).wall) return; // (a wall TV faces out from its wall)
    const riders = it === decor.carry ? null : ridersOf(it, decor.items); // (carried: they follow in updateCarry)
    it.ry += turn;
    if (it === decor.carry) decor.carrySnap = null; // (it takes other squares now)
    if (it !== decor.carry && (pieceBlocked(it, decor.items, game.me.root.position) || outsideRoom(it, game.interior.room.w, game.interior.room.d))) { it.ry -= turn; shop.toast(t('home.blocked')); return; }
    if (it !== decor.carry && shutsIn(it)) { it.ry -= turn; shop.toast(t('home.dividerGap')); return; } // (a carried piece is checked when put down)
    if (riders) placeRiders(it, riders);
    rebuildDecor();
  }
  $('piece-rotate').onclick = () => rotatePiece(Math.PI / 4);
  $('piece-rotate-back').onclick = () => rotatePiece(-Math.PI / 4);
  // The arrows: the chosen piece moves a quarter metre where it stands, the way
  // the arrow points on screen (core/piece-nudge.js). What stands on it comes
  // along. False (and it stays) where it can't go.
  function nudgePiece(arrow) {
    const it = decor?.piece;
    if (!it || it === decor.carry || furnitureById(it.id).wall) return false;
    const cam = game.camera, me = game.me.root.position;
    const [dx, dz] = nudgeStep(me.x - cam.position.x, me.z - cam.position.z, arrow);
    const from = { x: it.x, z: it.z, y: it.y || 0 }, riders = ridersOf(it, decor.items);
    const { w: rw, d: rd } = game.interior.room, gap = 0.03;
    const [w, d] = furnitureById(it.id).size, c = Math.cos(it.ry), s = Math.sin(it.ry);
    const ex = (Math.abs(w * c) + Math.abs(d * s)) / 2, ez = (Math.abs(w * s) + Math.abs(d * c)) / 2;
    it.x = nudgeTo(it.x, dx, -rw / 2 + ex + gap, rw / 2 - ex - gap, undefined, -rw / 2 + ex); // (only the way the arrow points; up to the wall, never into it)
    it.z = nudgeTo(it.z, dz, -rd / 2 + ez + gap, rd / 2 - ez - gap, undefined, -rd / 2 + ez); // (half a square: its edge on the lines or midway between)
    if (it.x === from.x && it.z === from.z) { shop.toast(t('home.blocked')); return false; }
    settle(it);
    const inDoor = Math.abs(it.x) - ex < DOOR_HALF && it.z > rd / 2 - ez - DOOR_CLEAR && (it.z > from.z || Math.abs(it.x) < Math.abs(from.x)); // (never further into the way in)
    const why = inDoor || pieceBlocked(it, decor.items, me) || outsideRoom(it, rw, rd) ? 'home.blocked' : shutsIn(it) ? 'home.dividerGap' : '';
    if (why) { Object.assign(it, from); shop.toast(t(why)); return false; }
    placeRiders(it, riders);
    rebuildDecor();
    return true;
  }
  for (const b of $('piece-pad').children) { // a tap moves one step; held, it keeps going
    let timer = 0;
    const stop = () => { clearTimeout(timer); clearInterval(timer); timer = 0; };
    b.onpointerdown = (e) => {
      e.preventDefault();
      stop();
      if (!nudgePiece(b.dataset.nudge)) return;
      timer = setTimeout(() => { timer = setInterval(() => { if (!nudgePiece(b.dataset.nudge)) stop(); }, 140); }, 380);
    };
    b.onpointerup = b.onpointerleave = b.onpointercancel = stop;
  }
  $('piece-move').onclick = () => startCarry();
  // Pick up the open piece (decorating, or straight from the room: pieceActs).
  function startCarry() {
    if (!decor?.piece) return;
    if (decor.carry) { if (putDown()) closePiece(); game.action = STALE; return; }
    decor.carry = decor.piece;
    decor.carryDir = decor.carrySnap = null; // (in front of me as I face now)
    decor.carryFrom = { x: decor.piece.x, z: decor.piece.z, ry: decor.piece.ry, y: decor.piece.y || 0 };
    decor.riders = ridersOf(decor.piece, decor.items);
    decor.picked = true;
    showGrid(true);
    $('decor-bar').hidden = true; // see where you're walking
    rebuildDecor();
    $('piece-move-label').textContent = t('home.putDown');
    $('piece-pad').hidden = true; // (carried: it goes where I walk)
    game.action = STALE;
  }
  $('piece-remove').onclick = () => removePiece();
  function removePiece() {
    if (!decor?.piece) return;
    if (decor.carry === decor.piece) { decor.carry = null; hideFootprint(); showGrid(decor.editing); }
    for (const r of ridersOf(decor.piece, decor.items)) r.it.y = 0; // what stood on it goes to the floor
    decor.items.splice(decor.items.indexOf(decor.piece), 1);
    rebuildDecor();
    closePiece();
    game.action = STALE;
  }
  $('piece-close').onclick = closePiece;
  // Standing by a piece in my own home (not decorating): carry it or put it
  // away right there, without opening Decorate first. Two choices on the
  // action button's list; a carried piece is put down with the same button.
  // The switch by the door's choices (both on the button's list).
  const switchActs = (p) => (decor && !decor.guest && !decor.editing && !decor.carry && lights ? lights.acts(p, (rebuild) => { if (rebuild) rebuildDecor(); game.action = STALE; game.onLayout?.(); }) : []);
  function pieceActs(p) {
    if (!decor || decor.guest || decor.editing || decor.carry) return [];
    const sw = switchActs(p);
    if (sw.length) return sw;
    // Two pieces at most: the one whose edge is nearest (a rug underfoot
    // counts last) and the one whose middle is nearest, so a little teddy
    // on a table or a lamp by the sofa gets its own buttons too.
    let byEdge = null, be = 1.1, byMid = null, bm = 0.9;
    for (const it of decor.items) {
      const f = furnitureById(it.id), mid = Math.hypot(p.x - it.x, p.z - it.z);
      const edge = mid - Math.max(...f.size) / 2 + (f.walkable || hangs(it.id) ? 1 : 0);
      if (edge < be) { be = edge; byEdge = it; }
      if (mid < bm) { bm = mid; byMid = it; }
    }
    return [...tvChannelActs(p), ...tvMountActs(p), ...new Set([byMid, byEdge].filter(Boolean))].flatMap((it) => {
      if (it.key) return [it];
      const k = decor.items.indexOf(it), f = furnitureById(it.id), name = f.emoji + ' ' + localName(f.name, getLanguage());
      return [
        ...(isLamp(it.id) && f.seat ? [lampSwitch(it)] : []),
        { key: 'piece-carry:' + k, label: '✋ ' + t('home.carry') + ' · ' + name, run: () => { openPiece(it, true); startCarry(); } },
        { key: 'piece-away:' + k, label: '🗑️ ' + t('home.remove') + ' · ' + name, run: () => { openPiece(it); removePiece(); } },
      ];
    });
  }
  // Who may visit this home: everyone, friends (the default) or nobody.
  // Kept in mk.homeVisit (it rides in the account save); game/home-visits.js
  // opens or closes the home when it changes.
  const VISITS = ['all', 'friends', 'none'];
  const visit = () => { try { const v = localStorage.getItem('mk.homeVisit'); return VISITS.includes(v) ? v : 'friends'; } catch { return 'friends'; } };
  const markVisit = () => { for (const b of $('visit-row').querySelectorAll('[data-visit]')) b.classList.toggle('on', b.dataset.visit === visit()); };
  for (const b of $('visit-row').querySelectorAll('[data-visit]')) {
    b.onclick = () => {
      if (b.dataset.visit === visit()) return;
      try { localStorage.setItem('mk.homeVisit', b.dataset.visit); } catch { /* storage blocked */ }
      markVisit();
      game.onVisit?.(visit());
    };
  }
  markVisit();

  // Switch a lamp on or off by walking up to it (not while decorating; only
  // in my own home). Saved with the room, and visitors see it.
  function lampAct(p) {
    if (!decor || decor.guest || decor.editing || decor.carry) return null;
    const sw = switchActs(p)[0];
    if (sw) return sw; // (the switch by the door)
    // A blind or curtain, standing at its window: open or close it.
    const cover = decor.items.find((it) => coverKind(it.id) && Math.abs(p.x - it.x) < 1.5 && p.z - it.z < 1.7);
    if (cover) {
      const blind = coverKind(cover.id) === 'blind', open = !!cover.off;
      return { key: 'cover:' + cover.id + ':' + cover.x + (open ? ':open' : ''), label: '🪟 ' + t(blind ? (open ? 'home.blindDown' : 'home.blindUp') : open ? 'home.curtainClose' : 'home.curtainOpen'),
        run: () => { cover.off = !cover.off; rebuildDecor(); game.action = STALE; } };
    }
    let best = null, bd = 1.2;
    for (const it of decor.items) {
      if (!isLamp(it.id) || furnitureById(it.id).seat) continue; // (one you sit or lie in: its switch is on the list, pieceActs)
      const d = Math.hypot(p.x - it.x, p.z - it.z);
      if (d < bd) { bd = d; best = it; }
    }
    if (!best) return null;
    return lampSwitch(best);
  }
  const lampSwitch = (it) => ({ key: 'lamp:' + it.id + (it.off ? ':off' : ''),
    label: it.id === 'f-fireplace' ? '🔥 ' + localName(FIRE_TEXT[it.off ? 'on' : 'off'], getLanguage()) : it.off ? '💡 ' + t('home.lampOn') : '🌙 ' + t('home.lampOff'),
    run: () => { it.off = !it.off; rebuildDecor(); game.action = STALE; } });
  // Water a pot plant by walking up to it: at once, once a day for each
  // plant, and it shows tomorrow (core/plant-growth.js). Only in my own home.
  // want: true for a plant still to water today, false for one that has had
  // its water (the button then only says so).
  let drops = null;
  function plantAct(p, want = true) {
    if (!decor || decor.guest || decor.editing || decor.carry) return null;
    const c = plantCare();
    let best = null, bd = 1.3;
    for (const it of decor.items) {
      if (!isPlant(it.id) || c.wateredToday(it.id) === want) continue;
      const d = Math.hypot(p.x - it.x, p.z - it.z);
      if (d < bd) { bd = d; best = it; }
    }
    if (!best) return null;
    const f = furnitureById(best.id), name = f.emoji + ' ' + localName(f.name, getLanguage());
    if (!want) return { key: 'plant-done:' + best.id, label: '💧 ' + t('plant.done', { n: c.days(best.id) }) + ' · ' + name, run: () => shop.toast(t('plant.tomorrow')) };
    return { key: 'plant:' + best.id, now: true, label: '💧 ' + t('plant.water') + ' · ' + name, run: () => {
      if (!c.water(best.id)) return;
      const n = c.days(best.id), full = growScale(n - 1, { small: isSmall(best.id) }) === growScale(n, { small: isSmall(best.id) });
      shop.toast(t(full ? 'plant.wateredFull' : 'plant.watered', { n }));
      game.sfx?.pop?.();
      const mesh = best.mesh, top = mesh ? new THREE.Box3().setFromObject(mesh).max.y : 1;
      (drops ||= import('./plant-water.js')).then((m) => { if (decor && mesh?.parent === decor.group) m.waterDrops(decor.group, best.x, top, best.z, Math.max(...f.size) * 0.3); }).catch(() => { drops = null; });
      game.action = STALE;
    } };
  }
  // Walk up to a tank in my home to put fish in or take them out
  // (game/fish-tank-ui.js, loaded the first time).
  let tankPanel = null, tankPanelLoading = null;
  function tankAct(p) {
    if (!decor || decor.guest || decor.editing || decor.carry) return null;
    let best = null, bd = Infinity;
    for (const it of decor.items) {
      if (!isTank(it.id)) continue;
      const d = Math.hypot(p.x - it.x, p.z - it.z), reach = Math.max(...tankById(it.id).size) / 2 + 0.9;
      if (d < reach && d < bd) { bd = d; best = it; }
    }
    if (!best) return null;
    return { key: 'tank:' + best.id, label: '🐟 ' + t('tank.open'), run: () => openTank(best.id) };
  }
  async function openTank(id) {
    tankPanelLoading ||= import('./fish-tank-ui.js').then((m) => (tankPanel = m.createTankPanel({
      root: $('wallet-panel').parentElement, bag: game.fishBag, toast: (s) => shop.toast(s),
      onChange: () => { fillTanks(); game.onLayout?.(); }, // (visitors see the fish move)
    }))).catch((e) => { tankPanelLoading = null; throw e; });
    await tankPanelLoading;
    if (decor && !decor.guest) tankPanel.open(id);
  }
  // Home appliances (core/appliances.js): the fridge keeps drinks and food,
  // the washer and the microwave run (game/appliances.js, loaded the first
  // time a home has a fridge or one is used). Only in my own home.
  let appl = null, applLoading = null;
  const appliances = () => (applLoading ||= import('./appliances.js').then((m) => { appl = m.createAppliances(game, api); if (decor && !decor.guest) game.onLayout?.(); return appl; }).catch((e) => { applLoading = null; throw e; }));
  const APPL_ICON = { fridge: '🧊', washer: '🧺', microwave: '♨️' };
  function applianceAct(p) {
    if (!decor || decor.editing || decor.carry) return null;
    let best = null, bd = Infinity;
    for (const it of decor.items) {
      const f = furnitureById(it.id);
      if (!f.appliance || (decor.guest && f.appliance !== 'fridge')) continue; // (a visitor may look in the fridge, no more)
      const d = Math.hypot(p.x - it.x, p.z - it.z);
      if (d < Math.max(...f.size) / 2 + 0.9 && d < bd) { bd = d; best = it; }
    }
    if (!best) return null;
    const kind = furnitureById(best.id).appliance; // (opens or runs at once, like watering a plant: carry and remove are in Decorate)
    return { key: 'appl:' + best.id, now: true, label: APPL_ICON[kind] + ' ' + t(kind + '.use'), run: () => appliances().then((a) => a.use(best.id), () => {}) };
  }
  // The home computer (Yozi 2026-12-02: everyone gets one): walk up to a
  // desk with a computer to trade investments (game/invest.js); a visitor
  // only sees the prices. A home made before it had none: the old desk is
  // put in once, where it fits (or it waits in Decorate).
  function pcAct(p) {
    if (!decor || decor.editing || decor.carry) return null;
    let best = null, bd = Infinity;
    for (const it of decor.items) {
      if (!COMPUTERS.has(it.id)) continue;
      const d = Math.hypot(p.x - it.x, p.z - it.z);
      if (d < Math.max(...furnitureById(it.id).size) / 2 + 0.9 && d < bd) { bd = d; best = it; }
    }
    return best && { key: 'pc:' + best.id, now: true, label: '📈 ' + t('pc.stocks'), run: () => game.openStocks?.(!!decor?.guest) };
  }
  // A keepsake at home (the Moon of Seoul in its case): look at it closely,
  // its plaque read out (game/keepsake-view.js). A visitor can too.
  const KEEPSAKE_IDS = new Set(['escape-jewel-case']);
  function keepsakeAct(p) {
    if (!decor || decor.editing || decor.carry) return null;
    const it = decor.items.find((i) => KEEPSAKE_IDS.has(i.id) && Math.hypot(p.x - i.x, p.z - i.z) < 1.1);
    return it && { key: 'keepsake:' + it.id, label: '🔍 ' + t('home.look'), run: () => import('./keepsake-view.js').then((m) => m.showKeepsake(it.id), () => {}) };
  }
  // A wardrobe at home (Yozi 2026-12-06): walk up to it to dress (🪞 Style).
  function closetAct(p) {
    if (!decor || decor.guest || decor.editing || decor.carry) return null;
    const it = decor.items.find((i) => CLOSETS.has(i.id) && Math.hypot(p.x - i.x, p.z - i.z) < Math.max(...furnitureById(i.id).size) / 2 + 0.9);
    return it && { key: 'closet:' + it.id, now: true, label: '🪞 ' + t('closet.open'), run: () => game.openCloset?.() };
  }
  function givePc() {
    try { if (localStorage.getItem('mk.pcGiven')) return; localStorage.setItem('mk.pcGiven', '1'); } catch { return; }
    if (!decor || decor.guest || decor.items.some((i) => COMPUTERS.has(i.id))) return;
    const room = game.interior?.room;
    const it = room && starterLayout(room.w, room.d).find((i) => i.id === 'desk');
    if (!it || decor.items.length >= MAX_PIECES || !freeSpot(it)) { shop.toast(t('pc.inDecor')); return; }
    decor.items.push(it);
    rebuildDecor();
    shop.toast(t('pc.given'));
  }
  // Food set out on a table (core/table-food.js): mine to put out and take
  // back, a friend's to eat from (game/table-food.js, loaded the first time
  // a table is used or a home has food out).
  let tbl = null, tblLoading = null;
  const tableFood = () => (tblLoading ||= import('./table-food.js').then((m) => { tbl = m.createTableFood(game, api); if (decor && !decor.guest) game.onLayout?.(); return tbl; }).catch((e) => { tblLoading = null; throw e; }));
  const foodOut = () => { try { return decor.guest ? decor.items.some((i) => i.food?.length && i.id in TOPS) : (localStorage.getItem('mk.table') || '').length > 2; } catch { return false; } };
  function tableAct(p) {
    if (!decor || decor.editing || decor.carry) return null;
    let best = null, bd = Infinity;
    for (const it of decor.items) {
      if (!(it.id in TOPS) || it.y || (decor.guest && !it.food?.length)) continue; // (a visitor: only a table with something on it)
      const d = Math.hypot(p.x - it.x, p.z - it.z);
      if (d < Math.max(...furnitureById(it.id).size) / 2 + 0.9 && d < bd) { bd = d; best = it; }
    }
    return best && { key: 'table:' + best.id, now: true, label: '🍽️ ' + t(decor.guest ? 'table.eatHere' : 'table.use'), run: () => tableFood().then((a) => a.open(best), () => {}) };
  }
  // TVs (core/tv-pieces.js): walk up to one in my home to switch it on, and
  // the news comes on (game/tv.js, loaded with the first TV switched on). A
  // big TV can also change between its stand and the wall: an installer's
  // visit, for a fee.
  let tvSet = null, tvLoading = null;
  const tv = () => (tvLoading ||= import('./tv.js').then((m) => (tvSet = m.createTv(game, api))).catch((e) => { tvLoading = null; throw e; }));
  function nearTv(p) {
    if (!decor || decor.editing || decor.carry) return null; // (a visitor may switch the host's TV too, Yozi 2026-12-01)
    let best = null, bd = Infinity;
    for (const it of decor.items) {
      const f = furnitureById(it.id);
      if (!f.tv) continue;
      const d = Math.hypot(p.x - it.x, p.z - it.z);
      if (d < Math.max(...f.size) / 2 + 0.9 && d < bd) { bd = d; best = it; }
    }
    return best;
  }
  function tvAct(p) {
    const it = nearTv(p);
    return it && { key: 'tv:' + it.id + (it.on ? ':on' : ''), label: '📺 ' + t(it.on ? 'tv.off' : 'tv.on'),
      run: () => {
        if (decor.guest) { game.onTvFlip?.(it); game.sfx?.pop?.(); return; } // (the host's game switches it and sends the room back: game/home-visits.js)
        it.on = !it.on; saveDecor(); tv().then((m) => m.paint(), () => {}); game.action = STALE;
      } };
  }
  // A visitor asked for this TV ([id, x, z]) to be switched: mine only, the one standing there.
  function tvFlip([id, x, z]) {
    const it = decor && !decor.guest && decor.items.find((i) => i.id === id && furnitureById(i.id)?.tv && Math.hypot(i.x - x, i.z - z) < 0.05);
    if (!it) return false;
    it.on = !it.on; saveDecor(); tv().then((m) => m.paint(), () => {}); game.action = STALE;
    return true;
  }
  // A TV that is on: the other channel (1 MODU NEWS, 2 MODU ECON). The owner's remote only.
  function tvChannelActs(p) {
    const it = nearTv(p);
    if (!it?.on || decor.guest) return [];
    const to = it.on === 2 ? 1 : 2;
    return [{ key: 'tv-ch:' + it.id + ':' + to, label: '📺 ' + t('tv.channel', { n: to, name: to === 2 ? 'MODU ECON' : 'MODU NEWS' }),
      run: () => { it.on = to === 2 ? 2 : true; saveDecor(); tv().then((m) => m.paint(), () => {}); game.sfx?.pop?.(); game.action = STALE; } }];
  }
  function tvMountActs(p) {
    const it = nearTv(p), f = it && furnitureById(it.id);
    if (!f?.mount || tvSet?.busy || decor.guest) return []; // (only the owner calls the installer)
    return [{ key: 'tv-mount:' + it.id, label: '🔧 ' + t(f.wall ? 'tv.toStand' : 'tv.toWall', { n: '₩' + TV_SWAP_FEE.toLocaleString('en-US') }), run: () => tv().then((m) => m.swap(it), () => {}) }];
  }
  // Walked away from the tank (or the fridge): close its panel.
  function tankAway(p) {
    appl?.away(p);
    tbl?.away(p);
    if (!tankPanel?.isOpen) return;
    const it = decor?.items.find((i) => i.id === tankPanel.tankId);
    if (!it || Math.hypot(p.x - it.x, p.z - it.z) > Math.max(...tankById(it.id).size) / 2 + 1.6) tankPanel.close();
  }
  // A bigger home (core/home-stages.js): the buying sheet and the till load
  // the first time you go into your home (game/home-grow.js).
  let growing = null;
  const grow = () => (growing ||= import('./home-grow.js').then((m) => m.createHomeGrow(game, api)).catch((e) => { growing = null; throw e; }));
  // The home's door, sized for its level: mine (asking the server once a
  // session, at most a few seconds) or the host's when visiting. A promise
  // of the same item with store.roomDims (main.js enterStore builds that).
  function sizeHome(item) {
    const host = item.store.visitHost;
    const level = host ? Promise.resolve(host.level || OLD_HOME_LEVEL) : grow().then((g) => g.syncLevel(), () => readHomeLevel());
    return level.then((n) => ({ ...item, homeSized: true, store: { ...item.store, roomDims: homeRoom(n) } }));
  }
  $('grow-btn').onclick = () => grow().then((g) => g.open(), () => {});
  // The mini Christmas tree (core/xmas-decor.js): walk up to it in my home
  // to hang ornaments and lights (game/home-xmas-tree.js, loaded when first used).
  let treeKit = null;
  function treeAct(p) {
    if (!decor || decor.guest || decor.editing || decor.carry) return null;
    const it = decor.items.find((i) => i.id === TREE_ID && Math.hypot(p.x - i.x, p.z - i.z) < 1.3);
    if (!it) return null;
    return { key: 'xtree', label: '🎄 ' + t('xmas.dress'), run: () => {
      (treeKit ||= import('./home-xmas-tree.js').then((m) => m.createHomeXmasTree(game)).catch((e) => { treeKit = null; throw e; }))
        .then((k) => k.open(it, () => decor && rebuildDecor()), () => {}); // (rebuilt and saved: visitors see it too)
    } };
  }
  // A Christmas piece's days ran out (game/timed-wear.js): out of my room.
  function timedGone() {
    if (!decor || decor.guest) return;
    if (decor.editing || decor.carry) return labelDecor(); // (it goes when the room is next opened)
    const before = decor.items.length;
    decor.items = cleanLayout(decor.items);
    if (decor.items.length !== before || decor.items.some((i) => i.dr)) rebuildDecor();
    labelDecor();
  }
  // The room lights, as visitors see them: mine to send, the host's to show.
  const roomDark = () => { try { return localStorage.getItem('mk.homeLight') === 'off'; } catch { return false; } };
  const showRoomLight = (d) => { if (!decor?.guest) return; decor.hostDark = !!d; lights?.show(decor.hostDark); };
  const api = { roomDark, showRoomLight, finish, visit, labelDecor, pcAct, closetAct: (p) => closetAct(p) || keepsakeAct(p), lampAct: (p) => lampAct(p) || tvAct(p) || treeAct(p), plantAct, timedGone, freeSpot, pickMount: (product, buy) => tv().then((m) => m.pickMount(product, buy), () => {}), showTrick, petStates, petSnapshot, tvFlip, tableAct, tableEat: (a, who) => !!tbl?.eatBy(a, who), tvVisit: (a) => tv().then((m) => m.showVisit(a), () => {}), tvVisiting: () => tvSet?.visiting ?? null, showPets, petList: () => (decor && !decor.guest ? petsOut : []), pieceActs, footprint: () => (footprint ? (footprint.userData.bad ? 'red' : 'green') : null), grid: () => !!floorGrid, openHome, openGuest, showLayout, layout, closeHome, get decor() { return decor; }, nearestPiece, putDown,
    closePiece, openPiece, updateCarry, tankAct, applianceAct, tankAway, tick, sizeHome, unstick, saveDecor: () => decor && saveDecor(), reframe, rebuildDecor: () => decor && rebuildDecor(), cleanLayout };
  return api;
}
