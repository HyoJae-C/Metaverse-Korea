// 「오늘의 사람 찾기」 on the street (core/today-people.js has the rules):
// the day's people (three a day) stand near their meeting zones, each with a name
// tag. Talking opens a small window: their question and three answers, the
// favour that answer leads to, and, back with the favour done, three
// goodbyes. The list in the 📅 panel shows each person's clue or favour.
// Downloaded after the game has started (not in the first download), with
// the words of the language in use (i18n/people/<lang>.js).
//
// game: { scene, labels, panelHost, zones, storefronts, wallet, randomLook(),
// findFreeSpot(x, z), inPark(x, z, margin), toast(msg), setGuide(g), leaveStore(), closePanel(),
// held(), takeHeld(), today(), mode(), storeId(), me(), wave(), refresh(), onDone() }
import * as THREE from 'three';
import { createCharacter } from '../core/character.js';
import { addStrings, getLanguage, localName, onLanguageChange, t } from '../core/i18n.js';
import { makeNpc, placeLabels } from '../core/npcs.js';
import { makeAnimal } from '../core/pets.js';
import { streetSize } from '../core/street-size.js';
import { PEOPLE_K } from '../core/world-scale.js';
import { canReach, nearestOnRoads } from '../core/reach.js';
import { CYCLE_MS, NIGHT_FROM, cycleMs } from '../core/show-clock.js';
import { cartsOut } from './night-carts.js';
import { FAR_PAY, PEOPLE_PAY, PEOPLE_PAY_MIN, TodayPeople, fits as fitsIf, outfitsFor, taskNeed } from '../core/today-people.js';
import { TrackLap } from '../core/track-lap.js';
import { WEARABLES } from '../data/wearables.js';
import '../ui/today-people.css';

const LANGS = ['en', 'ko', 'ja', 'zh', 'es', 'fr', 'id', 'th', 'vi', 'pt', 'ar'];
const NEAR = 60; // their name tag and body from this close (m)
const TALK = 2.6; // close enough to talk
// English and the language in use only (zht reads zh).
function loadWords(lang) {
  const l = lang === 'zht' ? 'zh' : lang;
  const get = (x) => import(`../i18n/people/${x}.js`).then((m) => m.default, () => ({}));
  return Promise.all([get('en'), l !== 'en' && LANGS.includes(l) ? get(l) : null]).then(([en, mine]) => addStrings(mine ? { en, [l]: mine } : { en }));
}
const DID_ICON = { delivery: '🛵', job: '🧑‍🍳', sell: '🐟', checkin: '📅', meet: '🔎', deposit: '🏦', plant: '🌱', seedshop: '🌰', tv: '📺', furnish: '🪑', bowl: '🎳', sing: '🎤', board: '🎲', tarot: '🔮', photo: '📸', parkride: '🎢', skate: '⛸️', golf: '⛳', word: '📖', workout: '🧘', greet: '👋', catch: '🎣', at: '📍', duck: '🦆', picnic: '🧺', dal: '🎈', boattaxi: '⛴️', tandem: '🚲', bat: '⚾', aim: '🎯', hoop: '🏀', bumper: '🚗', busk: '🎸', hanbok: '👘', folk: '🪁', water: '💧', harvest: '🥬', potato: '🥔', invest: '📈', stamp: '🔖', food: '🍡', archery: '🏹' };
const TASK_ICON = { bring: '🎁', give: '🧺', emote: '😊', talk: '👋', sit: '🪑', bike: '🚲', eat: '🍚', pet: '🐾', fish: '🎣', cook: '🍳', job: '🧑‍🍳', subway: '🚇', visit: '🛍️', with: '🤝', taxi: '🚕', ride: '⛴️', highfive: '🙌', dance: '💃' };

const WITH_ICON = { salon: '💇', eat: '🍚', shop: '👕', cafe: '☕', walk: '🚶', fish: '🎣', emote: '🕺' };
const iconOf = (task) => (task.t === 'with' ? WITH_ICON[task.w] : task.t === 'did' ? DID_ICON[task.e] : TASK_ICON[task.t]) || '⭐';

export async function createTodayPeople(game) {
  await loadWords(getLanguage());
  const zoneOf = (id) => game.zones.items.find((z) => z.zone.id === id);
  // The kind of place a favour needs (null: anywhere, or beside the person).
  const COOK = new Set(['kimchi', 'japchae', 'kimbap', 'tteok', 'bibimbap', 'grill']);
  const WITH_PLACE = { salon: 'salon', eat: 'restaurant', shop: 'fashion', cafe: 'cafe', fish: 'water' };
  const kindOf = (task) => (!task ? null : task.t === 'with' ? WITH_PLACE[task.w] || null
    : task.t === 'bring' ? (task.k === 'coffee' ? 'cafe' : 'restaurant') : task.t === 'give' ? 'store:' + task.s : task.t === 'eat' ? 'restaurant' : task.t === 'visit' ? (task.s ? 'store:' + task.s : task.c)
      : task.t === 'fish' ? 'water' : ['cook', 'job', 'subway'].includes(task.t) ? task.t : null);
  const isKind = (kind, store) => (kind === 'salon' ? store.workshop === 'salon' && store.hairStyles?.length > 0
    : kind.startsWith('store:') ? store.id === kind.slice(6) : kind === 'water' ? !!store.hanpark : kind === 'cook' ? COOK.has(store.workshop) || (!!store.hanpark && !!store.kiosk)
      : kind === 'job' ? ['delivery', 'mart', 'serving'].includes(store.job) : store.category === kind && !store.carts && !store.movedTo && store.workshop !== 'livecafe');
  // ("visit a market" never leads to the night carts, out only after dark, or the greenhouse's stalls: the nearest market a player near Myeongdong was sent to was nothing in the day)
  // (a shop they come into with you)
  const fits = (task, store) => task.t === 'with' && task.w !== 'fish' && !!WITH_PLACE[task.w] && isKind(WITH_PLACE[task.w], store);
  // The nearest place of a kind to (x, z): { x, z, d, label, store }.
  function nearestKind(kind, x, z) {
    if (!kind) return null;
    let best = null;
    if (kind === 'subway') {
      for (const st of game.stations?.() || []) {
        for (const e of st.exits || []) {
          const d = Math.hypot(e.at[0] - x, e.at[1] - z);
          if (!best || d < best.d) best = { x: e.at[0], z: e.at[1], d, name: st.name };
        }
      }
    } else {
      for (const it of game.storefronts.items) {
        if (!it.door || !isKind(kind, it.store)) continue;
        const at = it.go || it.door, d = Math.hypot(at.x - x, at.z - z);
        if (!best || d < best.d) best = { x: at.x, z: at.z, d, name: it.store.name, store: it.store.id };
      }
    }
    return best;
  }
  // A favour that names its place (fish at Ttukseom, go to the bell at
  // night) is shown there; any other by the nearest place of its kind.
  function placeFor(task) {
    const sid = task.s || task.if?.park || task.to?.store, it = sid && game.storefronts.items.find((i) => i.store.id === sid);
    if (it?.door) { const at = it.go || it.door; return { x: at.x, z: at.z, name: it.store.name, store: sid }; }
    if (task.to?.pt) return { x: task.to.pt[0], z: task.to.pt[1], name: null };
    const z = task.to?.zone && zoneOf(task.to.zone);
    if (z) return { x: z.x, z: z.z, name: z.zone.name };
    const m = task.to?.mark && game.landmark?.(task.to.mark);
    return m ? { x: m.x, z: m.z, name: null } : null; // (a landmark has no name of its own: the favour's words say it)
  }
  // In Seoul Forest's room: something in there a favour asks to go and see, for the guide ({ x, z, label }).
  function roomGoal() {
    for (const p of quest.people) {
      const st = quest.state(p.i), task = st.st === 1 && quest.task(p.i);
      if (!task || st.n >= taskNeed(task)) continue;
      const l = task.e === 'stamp' ? game.roomStamp?.(task.id) : task.e === 'at' && task.to?.mark && game.landmark?.(task.to.mark);
      if (l && !l.inside && (task.e === 'stamp' || game.roomHas?.(l))) return { kind: 'people', id: p.i, x: l.x, z: l.z, label: taskText(task, p), room: true };
    }
    for (const p of quest.people) { // (done already: to whoever waits in there to pay)
      const at = quest.ready(p.i) && quest.spotIn(p.i, game.storeId());
      if (at) return { kind: 'people', id: p.i, x: at[0], z: at[1], label: label(p), room: true };
    }
    return null;
  }
  const nearestFor = (task, me) => (task.t === 'did' || task.t === 'give' || task.to ? placeFor(task) : null) || nearestKind(kindOf(task), me.x, me.z);
  // How far a favour's place is from a zone, in metres (0: anywhere does).
  // core peopleFor keeps people mostly where their favours are near (Yozi
  // 2026-12-15), and a far favour pays a little more.
  const farMemo = new Map();
  function farOf(zoneId, task) {
    const kind = kindOf(task);
    if (!kind) return 0;
    const key = zoneId + '/' + kind;
    if (!farMemo.has(key)) { const z = zoneOf(zoneId); farMemo.set(key, z ? nearestKind(kind, z.x, z.z)?.d ?? 1e6 : 0); }
    return farMemo.get(key);
  }
  const quest = new TodayPeople(game.wallet, game.zones.items.map((z) => z.zone.id), game.today, undefined, farOf);
  quest.level = () => game.level?.() ?? null; // (Seoul Outing's "from Lv N": null while the server has no levels)
  quest.night = () => !!game.night?.(); // (a favour "at night" doesn't hold its place in the day)
  quest.wet = () => !!game.wet?.(); // (nor one "in the rain" while it is dry)
  quest.bag = (g) => game.bagCount?.(g) || 0; // (an errand: the produce in your bag)
  let tickAt = 0, starsNext = 0;
  let watchAt = 0, wasNear = new Set();
  // Two people drawn on one spot (only the nearest can be talked to), or
  // you standing on someone's spot with nobody there to talk to.
  function watch(me) {
    const drawn = [...npcs.values()].filter((n) => n.ch.root.visible && !n.room && !quest.going(n.person.i));
    for (let a = 0; a < drawn.length; a++) {
      for (let b = a + 1; b < drawn.length; b++) {
        const pa = drawn[a].ch.root.position, pb = drawn[b].ch.root.position;
        if (Math.hypot(pa.x - pb.x, pa.z - pb.z) < 1.5) report(`two on one spot ${drawn[a].person.story} ${drawn[b].person.story}`);
      }
    }
    const near = new Set();
    for (const p of quest.people) {
      if (!p.first || homeOf(p) || quest.state(p.i).st === 2 || quest.locked(p.i) || quest.going(p.i)) continue;
      const sp = spotOf(p);
      if (!sp || Math.hypot(sp[0] - me.x, sp[1] - me.z) > 2.5) continue;
      near.add(p.story);
      const n = npcs.get(p.i);
      if (wasNear.has(p.story) && (!n || !n.ch.root.visible || Math.hypot(n.ch.root.position.x - me.x, n.ch.root.position.z - me.z) > TALK)) report(`nobody at spot ${p.story}`);
    }
    wasNear = near; // (twice in a row: the first look may come before they are drawn)
  }
  const npcs = new Map(); // person index -> npc (built when you come near)
  let builtDay = null;

  const label = (p) => (getLanguage() === 'ko' ? p.name : `${p.name} ${p.roman}`);
  const heldKind = () => game.held()?.kind || null;
  // What a favour cost you comes back when you return (Yozi 2026-12-15):
  // the snack or drink you bought and handed over, the meal you were asked
  // to eat. `bought`: the payment behind what is in your hand now;
  // `lastSpend`: the last payment (a meal is paid when it is ordered).
  let lastSpend = null, bought = null;
  game.wallet.onSpend?.((paid, n) => {
    const op = game.wallet.lastOp || 'local', before = game.held();
    if (!paid || !(n > 0) || !op) return;
    lastSpend = { op, n, at: Date.now() };
    setTimeout(() => { const h = game.held(); if (h && h !== before && (h.kind === 'food' || h.kind === 'coffee' || h.kind === 'glass')) bought = { op, n, name: h.name }; }, 0);
  });
  // Handing over what you brought: its price goes on the favour.
  function handOver(p, task) {
    if (task.t !== 'bring') return;
    if (bought && game.held()?.name === bought.name) quest.spent(p.i, bought.op, bought.n);
    bought = null;
  }
  // They take what you brought: the snack or drink in your hand, or the produce from your bag.
  function handIn(task) {
    if (task.t === 'bring') game.takeHeld();
    else if (task.t === 'give') game.bagTake?.(task.g, taskNeed(task));
  }
  const backNote = () => (quest.back ? ' · ' + t('people.cost', { n: quest.back.toLocaleString() }) : '');
  const costHint = (task) => (task.t === 'bring' || task.t === 'eat' ? ' · ' + t('people.cost.hint') : '');
  // The place a favour names: a shop or a park (task.s, if.park, to.store) or a meeting zone (to.zone).
  function placeOfTask(task) {
    if (task.e === 'stamp' && task.id) return game.stampName?.(task.id) || '';
    const sid = task.s || task.if?.park || task.to?.store, z = task.to?.zone && zoneOf(task.to.zone);
    return sid ? localName(game.storefronts.items.find((i) => i.store.id === sid)?.store.name || {}, getLanguage()) : z ? localName(z.zone.name, getLanguage()) : '';
  }
  // "Go there" favours ({ t: 'did', e: 'at', to: { store | zone | mark }, r }): am I there now?
  // (looked at twice a second, on the street only)
  let atNext = 0;
  function checkArrivals(me, inside = false) { // (inside: in Seoul Forest's room, for what stands in there)
    const now = performance.now();
    if (now < atNext) return;
    atNext = now + 500;
    runLap(me);
    for (const p of quest.people) {
      const st = quest.state(p.i), task = st.st === 1 && quest.task(p.i);
      if (!task || task.e !== 'at' || st.n >= taskNeed(task)) continue;
      const to = task.to || {}, door = to.store && game.storefronts.items.find((i) => i.store.id === to.store)?.door, z = to.zone && zoneOf(to.zone), mark = to.mark && game.landmark?.(to.mark);
      const g = to.pt ? { x: to.pt[0], z: to.pt[1] } : door || z || mark;
      if (inside ? !mark || g !== mark : mark?.inside) continue; // (at its gate isn't there yet)
      if (!g || Math.hypot(me.x - g.x, me.z - g.z) > (task.r || 20)) continue;
      const info = { night: !!game.night?.(), by: game.riding?.() || 0, wet: !!game.wet?.() };
      if (task.if && !fitsIf(task.if, info)) continue;
      quest.record('at:' + p.story, null, null, info); // (record looks at the condition again: without info "at night" never counted, JH 2026-12-19)
    }
  }
  // Once round the Olympic Stadium's track (core/track-lap.js), looked at
  // only while someone asks for it.
  let lap = null;
  function runLap(me) {
    const asked = quest.people.some((p) => { const task = quest.state(p.i).st === 1 && quest.task(p.i); return task && task.e === 'lap' && !quest.ready(p.i); });
    if (!asked) { lap = null; return; }
    const s = game.placeData?.('jamsil')?.stadium_;
    if (!s) return;
    lap ||= new TrackLap(s);
    const got = lap.step(me.x, me.z, !game.riding?.());
    if (got === 'half') game.toast('🏃 ' + t('people.lap.half'));
    else if (got === 'lap') api.record('lap');
  }
  // Favours whose wording says "once": asked for more than one, they use '<key>.n'.
  const MANY = new Set(['eat', 'cook', 'pet', 'did.sell', 'did.job', 'did.delivery', 'did.sing', 'did.bowl', 'did.board', 'did.parkride', 'did.workout', 'did.photo', 'did.plant', 'did.furnish', 'did.checkin', 'did.meet', 'did.deposit', 'did.potato'].map((k) => 'people.task.' + k));
  function taskText(task, p = null) {
    const base = task.key ? 'people.task.' + task.key : task.t === 'bring' ? 'people.task.bring.' + task.k : task.t === 'give' ? 'people.task.give.' + task.g : task.t === 'visit' ? 'people.task.visit.' + (task.s ? 'store' : task.c) : task.t === 'with' ? 'people.task.with.' + task.w : task.t === 'did' ? 'people.task.did.' + task.e : 'people.task.' + task.t;
    const key = !task.key && taskNeed(task) > 1 && MANY.has(base) ? base + '.n' : base; // ("두 번", "열 건": its own wording)
    const trip = task.t === 'subway' ? subwayTrip(p, task) : null, stop = (st) => localName(st?.name || {}, getLanguage());
    if (task.t === 'subway' && !trip) return t('people.task.subway.any');
    return t(key, { n: taskNeed(task), from: stop(trip?.from), star: task.if?.star || 0, score: task.if?.score || 0, place: trip ? stop(trip.to) : task.w === 'walk' ? placeName(walkGoal(p)) : placeOfTask(task) }) + nightFrom(task);
  }
  const clock = (d) => { const l = getLanguage(); try { return d.toLocaleTimeString(l === 'zht' ? 'zh-TW' : l, { hour: '2-digit', minute: '2-digit' }); } catch { return d.toTimeString().slice(0, 5); } };
  // "At night" in the day: when the night comes, on this device's clock
  // (JH 2026-12-19 didn't know; the game's night is 40 minutes in every 4 hours).
  function nightFrom(task) {
    if (task?.s === 'myeongdong-night-carts' && !cartsOut()) { // (the carts are out only from dusk)
      const now = Date.now();
      let m = 1;
      while (m < 240 && !cartsOut(now + m * 60e3)) m++; // (out from dusk: game/night-carts.js)
      return ' · 🌙 ' + t('people.carts.from', { time: clock(new Date(now + m * 60e3)) });
    }
    if (!task?.if?.night || game.night?.()) return '';
    const now = Date.now(), at = new Date(now + ((NIGHT_FROM - cycleMs(now) + CYCLE_MS) % CYCLE_MS));
    return ' · 🌙 ' + t('people.night.from', { time: clock(at) });
  }
  const placeName = (g) => g?.label || '';
  // "Ride the subway" names its stops (Yozi 2026-12-15: say what to do):
  // from the station nearest to them to one of the next three nearest, the
  // same as long as they wait. { from, to } (stations) or null.
  function subwayTrip(p, task = p && quest.task(p.i)) {
    const z = p && zoneOf(p.zone), all = game.stations?.() || [];
    if (!z || all.length < 2) return null;
    const dTo = (c) => (st) => Math.min(...st.exits.map((e) => Math.hypot(e.at[0] - c.x, e.at[1] - c.z)));
    const d = dTo(z), near = all.slice().sort((a, b) => d(a) - d(b)), rest = near.slice(1, 4);
    const end = task?.to && zoneOf(task.to); // (the story line names the stop: the one nearest that meeting place)
    if (end) return { from: near[0], to: all.slice().sort((a, b) => dTo(end)(a) - dTo(end)(b)).find((st) => st !== near[0]) };
    return { from: near[0], to: rest[dayPick(p, rest.length)] };
  }
  // "Walk me to …": a meeting place a good walk from where they stand (100
  // to 500 m), or where none is that near (Itaewon, Conext) a shop 150 to
  // 350 m away; the same all day. { x, z, label }
  const goals = new Map();
  function walkGoal(p) {
    if (!p) return null;
    const zone = whereOf(p).zone, key = p.i + zone + getLanguage();
    if (goals.has(key)) return goals.get(key);
    const from = zoneOf(zone);
    if (!from) return null;
    const far = (x, z) => Math.hypot(x - from.x, z - from.z);
    const fair = game.zones.items.filter((z) => z.zone.id !== zone && far(z.x, z.z) >= 100 && far(z.x, z.z) <= 500).sort((a, b) => (a.zone.id < b.zone.id ? -1 : 1));
    let goal = null;
    if (fair.length) { const z = fair[(p.age + p.i) % fair.length]; goal = { x: z.x, z: z.z, label: localName(z.zone.name, getLanguage()) }; } else {
      const shops = game.storefronts.items.filter((it) => !it.alt && it.door && far(it.door.x, it.door.z) >= 150 && far(it.door.x, it.door.z) <= 350).sort((a, b) => (a.store.id < b.store.id ? -1 : 1));
      const it = shops[(p.age + p.i) % (shops.length || 1)];
      if (it) goal = { x: it.door.x, z: it.door.z, label: localName(it.store.name, getLanguage()) };
    }
    goals.set(key, goal);
    return goal;
  }
  const outfitName = (m) => localName(WEARABLES['outfit-' + m]?.name || { en: m }, getLanguage());
  const dayPick = (p, n) => ([...p.story].reduce((s, c) => s + c.charCodeAt(0), 0) + p.age) % n; // (the same for a person as long as they wait)
  // Where they stand: a few steps off their zone's middle, on free ground,
  // and never on an open park's lawn (Modu Land's island by Seokchon
  // Lakeside): stepping onto it takes you into the park, where only someone
  // who came in with you is drawn, so a person there could not be talked to
  // (정재훈, 2026-12-16).
  // Nor behind a fence or a wall, on ground nobody can walk to from the
  // street (임옥순 in the zoo's fenced wood, 2026-12-18; core/reach.js).
  const walkable = (a, b) => {
    if (!game.blocked || !game.roads) return true;
    const road = nearestOnRoads(game.roads, a, b);
    return !road || canReach((x, z) => game.blocked(x, z, 0.6), a, b, road[0], road[1], { reach: road[2] / 2 + 2 });
  };
  function standSpot(x, z) {
    const ok = ([a, b]) => !game.inPark?.(a, b, TALK + 0.5) && walkable(a, b);
    const s = game.findFreeSpot(x, z);
    if (ok(s)) return s;
    for (let r = 4; r <= 160; r += 4) {
      for (let k = 0; k < 24; k++) {
        const g = (k / 24) * Math.PI * 2, c = game.findFreeSpot(x + Math.cos(g) * r, z + Math.sin(g) * r);
        if (ok(c)) return c;
      }
    }
    return s;
  }
  // Where they are now (the story line's people may stand inside a shop,
  // by a landmark, or have gone ahead after the first favour).
  const whereOf = (p) => quest.where(p.i) || { zone: p.zone, off: p.off };
  const homeOf = (p) => whereOf(p).in || null; // the shop they stand inside
  const byDoor = (w) => (w.by && game.storefronts.items.find((i) => i.store.id === w.by)?.door) || null;
  const byStore = (p) => { const w = whereOf(p); return (w.by && storeOf(w.by)) || null; }; // (the park or shop they wait by)
  // Two people never share a spot: several of the story line wait by the
  // same park's way in (seven by Ttukseom's), and two on one spot could not
  // both be talked to, the nearest one always answered (황보철 and 피영숙,
  // 2026-12-18). Someone already standing keeps their spot; the next one
  // takes free ground a few steps around it.
  const APART = 4; // m between two people's spots (more than TALK, so you reach each alone)
  // A spot is kept by the person (their story), not by the list's entry:
  // the list is made anew whenever someone comes in, and a spot worked out
  // again in another order gave the newcomer the spot of someone still
  // drawn there (반지호 on 봉덕수, JH 2026-12-19: the 📅 list asked for the
  // newcomer's spot first).
  const spots = new Map(); // story id -> { s: [x, z], key }
  const spotKeyOf = (p) => { const w = whereOf(p); return `${w.zone}|${w.in || ''}|${w.near || ''}|${w.by || ''}|${w.pt || ''}`; };
  const spotNow = (o) => { const k = spots.get(o.story); return k && k.key === spotKeyOf(o) ? k.s : null; };
  const crowded = (s, p) => quest.people.some((o) => {
    const at = o.story !== p.story && !homeOf(o) && spotNow(o);
    return !!at && Math.hypot(at[0] - s[0], at[1] - s[1]) < APART;
  });
  function spotNear(x, z, p) {
    const s = standSpot(x, z);
    if (!crowded(s, p)) return s;
    for (let r = APART; r <= APART * 5; r += APART) {
      for (let k = 0; k < 10; k++) {
        const g = (k / 10) * Math.PI * 2, c = standSpot(x + Math.cos(g) * r, z + Math.sin(g) * r);
        if (!crowded(c, p)) return c;
      }
    }
    return s;
  }
  function spotOf(p) {
    const w = whereOf(p), key = spotKeyOf(p);
    const kept = spots.get(p.story);
    if (kept && kept.key === key) { p.spot = kept.s; p.spotKey = key; return kept.s; }
    const door = w.in && game.storefronts.items.find((i) => i.store.id === w.in)?.door, mark = w.near && game.landmark?.(w.near), z = zoneOf(w.zone);
    const out = byDoor(w); // (outside, by a shop's or a park's way in)
    spots.delete(p.story); p.spot = null; // (their old spot is not in the way of their new one)
    const s = w.pt ? w.pt : door ? [door.x, door.z] : out ? spotNear(out.x + 2.5, out.z + 2.5, p) : mark ? spotNear(mark.x + 7, mark.z + 7, p) : z ? spotNear(z.x + w.off[0], z.z + w.off[1], p) : null;
    if (!s) return null;
    spots.set(p.story, { s, key });
    p.spot = s; p.spotKey = key;
    return s;
  }
  const hideNpc = (n) => { n.ch.root.visible = false; if (n.pet) n.pet.root.visible = false; n.tag.style.display = 'none'; if (n.bubble) n.bubble.style.display = 'none'; };
  function drop(i) {
    const n = npcs.get(i);
    if (!n) return;
    n.ch.root.parent?.remove(n.ch.root); n.tag.remove(); n.bubble?.remove(); n.pet?.root.parent?.remove(n.pet.root);
    npcs.delete(i);
  }
  function clearNpcs() {
    for (const n of npcs.values()) { n.ch.root.parent?.remove(n.ch.root); n.tag.remove(); n.bubble?.remove(); n.pet?.root.parent?.remove(n.pet.root); }
    npcs.clear();
    spots.clear(); // (a new day: everyone stands anew)
  }
  // A favour to pat an animal: one waits beside them (Yozi 2026-12-15: no
  // animal café may be near, "그 사람한테 고양이를 주던가 해야지"). A cat or
  // a dog, the same all day; not a dog by the granny who lost hers, not a
  // cat by the one looking for her cat.
  const PETS = [['cat', '#f2b56b', '#fff6ea'], ['dog', '#c99a6b', '#fff3e6'], ['cat', '#8d8f96', '#f3efe9'], ['dog', '#f8f6f2', '#ffffff'], ['cat', '#3b3b40', '#f3efe9']];
  // (the words of some favours say a dog or a cat; the granny who lost her dog gets a cat, the one looking for her cat a dog)
  const PET_DOG = new Set(['gift', 'office', 'brag', 'coin', 'dad', 'catmom']), PET_CAT = new Set(['angler', 'poet', 'novel', 'dance', 'dog']);
  const petLook = (p) => { const k = dayPick(p, PETS.length); return PET_DOG.has(p.story) ? PETS[k % 2 ? 1 : 3] : PET_CAT.has(p.story) ? PETS[[0, 2, 4][k % 3]] : PETS[k]; };
  const wantsPet = (p) => { const st = quest.state(p.i); return st.st === 1 && quest.task(p.i)?.t === 'pet'; };
  function petBeside(n, dt) {
    const want = wantsPet(n.person) && !n.room;
    if (!want) { if (n.pet) { n.pet.root.parent?.remove(n.pet.root); n.pet = null; } return; }
    if (!n.pet) {
      const [kind, color, accent] = petLook(n.person);
      n.pet = makeAnimal(kind, color, accent, kind === 'dog' ? 1.05 : 0.95);
      streetSize(n.pet.root);
      const at = n.ch.root.position, ry = n.ch.root.rotation.y + 1.3;
      const [x, z] = game.findFreeSpot(at.x + Math.sin(ry) * 0.95 * PEOPLE_K, at.z + Math.cos(ry) * 0.95 * PEOPLE_K);
      n.pet.root.position.set(x, 0, z);
      n.pet.root.rotation.y = n.ch.root.rotation.y;
      n.pet.t = 0; n.pet.hop = 0;
      game.scene.add(n.pet.root);
    }
    const a = n.pet;
    a.t += dt;
    a.hop = Math.max(0, a.hop - dt);
    a.body.position.y = a.hop > 0 ? Math.abs(Math.sin(a.hop * 9)) * 0.16 : 0;
    a.tail.rotation.z = Math.sin(a.t * (a.hop > 0 ? 14 : 3)) * (a.hop > 0 ? 0.7 : 0.25);
    a.head.rotation.z = Math.sin(a.t * 0.9) * 0.08;
  }
  function pat(n) {
    const me = game.me(), a = n.pet;
    if (!a) return;
    a.hop = 1.6;
    a.root.rotation.y = Math.atan2(me.x - a.root.position.x, me.z - a.root.position.z);
    n.ch.play?.('cheer');
    game.wave();
    api.record('pet');
    game.refresh();
  }
  function tagText(p) { return quest.locked(p.i) ? `🔒 Lv ${p.lv} · ${label(p)}` : quest.going(p.i) ? `🚶 ${label(p)} · ${t('people.along')}` : (quest.done(p.i) ? '✓ ' : quest.gaveUp(p.i) ? '✕ ' : '💬 ') + label(p); } // (why they walk after you)
  function build(p) {
    const [x, z] = spotOf(p);
    const cut = quest.state(p.i).h; // (the cut you picked for them at the salon)
    const worn = quest.state(p.i).o; // (and the outfit, at the clothes shop)
    const look = { ...game.randomLook(), ...p.look, ...(cut ? { hairStyle: cut } : {}), ...(worn ? { model: worn } : {}) };
    const n = makeNpc(game.labels, tagText(p), look);
    n.look = look;
    n.tag.classList.add('people-tag');
    n.person = p;
    n.spotKey = p.spotKey;
    if (p.age < 13) { n.ch.root.scale.setScalar(0.74); n.labelY = 1.2; }
    n.ch.root.position.set(x, game.groundY?.(x, z) || 0, z); // (on a hill's top too)
    n.ch.root.rotation.y = (p.i * 1.7) % (Math.PI * 2);
    n.act = () => ({ key: 'people:' + p.i + ':' + quest.state(p.i).st, label: '💬 ' + t('people.talk', { name: label(p) }), run: () => talk(p) });
    game.scene.add(n.ch.root);
    npcs.set(p.i, n);
    return n;
  }
  function refreshTags() { for (const n of npcs.values()) n.tag.textContent = tagText(n.person); }
  quest.onChange(refreshTags);

  // Their picture for the talk screen: the same look, drawn once off screen
  // with the game's renderer (as game/face-portrait.js draws a profile face),
  // from the waist up, and kept while they stand there.
  const PW = 576, PH = 768; // (shown at about half that: smooth edges)
  let shot = null; // { scene, cam }
  async function portrait(n) {
    if (n.face !== undefined) return n.face;
    n.face = null;
    const renderer = game.renderer;
    if (!renderer || !n.look) return null;
    if (!shot) {
      const scene = new THREE.Scene();
      scene.add(new THREE.HemisphereLight(0xffffff, 0xd8cfc0, 2.4));
      const sun = new THREE.DirectionalLight(0xffffff, 1.5);
      sun.position.set(1.2, 2, 3);
      scene.add(sun);
      shot = { scene, cam: new THREE.PerspectiveCamera(24, PW / PH, 0.1, 10) };
    }
    const ch = createCharacter(n.look);
    ch.shadow.visible = false;
    ch.root.userData.noSnow = true;
    ch.root.rotation.y = 0.22;
    shot.scene.add(ch.root);
    try {
      const on = await Promise.race([ch.ready.then(() => true), new Promise((r) => setTimeout(() => r(false), 10000))]);
      if (!on) return null;
      ch.shadow.visible = false;
      ch.animate?.(0.016, 0);
      ch.root.updateMatrixWorld(true);
      const head = ch.head.getWorldPosition(new THREE.Vector3());
      shot.cam.position.set(head.x, head.y - 0.06, head.z + 2.5);
      shot.cam.lookAt(head.x, head.y - 0.2, head.z);
      const rt = new THREE.WebGLRenderTarget(PW, PH, { colorSpace: THREE.SRGBColorSpace });
      const clear = renderer.getClearColor(new THREE.Color()), alpha = renderer.getClearAlpha();
      const px = new Uint8Array(PW * PH * 4);
      try {
        renderer.setRenderTarget(rt);
        renderer.setClearColor(0x000000, 0);
        renderer.clear();
        renderer.render(shot.scene, shot.cam);
        renderer.readRenderTargetPixels(rt, 0, 0, PW, PH, px);
      } finally {
        renderer.setRenderTarget(null);
        renderer.setClearColor(clear, alpha);
        rt.dispose();
      }
      const c = document.createElement('canvas');
      c.width = PW; c.height = PH;
      const g = c.getContext('2d'), img = g.createImageData(PW, PH);
      for (let y = 0; y < PH; y++) img.data.set(px.subarray((PH - 1 - y) * PW * 4, (PH - y) * PW * 4), y * PW * 4); // (rows come bottom first)
      g.putImageData(img, 0, 0);
      n.face = c.toDataURL('image/png');
      c.width = c.height = 0; // (iPhone: give the canvas memory back now)
      return n.face;
    } catch {
      return null;
    } finally {
      shot.scene.remove(ch.root);
    }
  }

  // The talk screen (Yozi 2026-12-15: like a story game): the person large
  // over the street, a name plate with their age and what they are like,
  // their line typed out below, and the answers as buttons under it.
  const box = document.createElement('div');
  box.className = 'people-talk';
  box.hidden = true;
  game.panelHost.appendChild(box);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const faceImg = el('img', 'people-face');
  faceImg.alt = '';
  let typing = 0, shownFor = null;
  function typeOut(node, text, then) {
    clearInterval(typing);
    const chars = [...text];
    const t0 = performance.now();
    const end = () => { clearInterval(typing); typing = 0; node.textContent = text; node.onclick = null; then(); };
    if (globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches || chars.length < 2) return end();
    node.textContent = '';
    node.onclick = end; // a tap shows the whole line
    // (by the clock, so a slow phone types as fast as a quick one)
    typing = setInterval(() => { const k = Math.floor((performance.now() - t0) / 26) + 1; if (k >= chars.length) end(); else node.textContent = chars.slice(0, k).join(''); }, 26);
  }
  function hideTalk() { clearInterval(typing); typing = 0; box.hidden = true; }
  function show(p, line, buttons, note) {
    const n = npcs.get(p.i);
    if (shownFor !== p.i || !faceImg.src) {
      shownFor = p.i;
      faceImg.removeAttribute('src');
      faceImg.hidden = true;
      if (n) portrait(n).then((url) => { if (url && shownFor === p.i) { faceImg.src = url; faceImg.hidden = false; } });
    }
    faceImg.classList.toggle('kid', p.age < 13);
    const x = el('button', 'sheet-x', '✕');
    x.setAttribute('aria-label', t('people.close'));
    x.onclick = hideTalk;
    const plate = el('div', 'people-plate');
    plate.append(el('strong', 'people-who', label(p)), el('span', 'people-trait', `${t('people.age', { n: p.age })} · ${t(`people.${p.base || p.story}.trait`)}`));
    const say = el('p', 'people-line');
    const card = el('div', 'people-body');
    card.append(say);
    const noteEl = note ? el('p', 'people-note', note) : null;
    const row = el('div', 'people-answers');
    buttons.forEach(([text, run, cls], k) => {
      const b = el('button', cls || 'people-pick');
      if (!cls) b.append(el('span', 'people-num', String(k + 1)));
      b.append(el('span', 'people-say', text));
      if (!cls) { b.classList.add('pk' + (k % 3)); b.style.setProperty('--k', k); b.append(el('span', 'people-arrow', '›')); }
      b.onclick = run;
      row.append(b);
    });
    row.classList.add('wait');
    if (noteEl) { noteEl.classList.add('wait'); card.append(noteEl); }
    card.append(row);
    const frame = el('div', 'people-card');
    frame.append(x, plate, card);
    box.replaceChildren(faceImg, frame);
    box.hidden = false;
    typeOut(say, line, () => { row.classList.remove('wait'); noteEl?.classList.remove('wait'); });
    if (n) n.ch.wave();
  }
  const close = [() => t('people.close'), hideTalk];
  // Watching for a person you can't finish (Yozi 2026-12-19: four ways to be
  // stuck reached players in two days, each found by a player first). What
  // the game sees goes to the operator's error list (game.problem: no
  // account id, a few a visit), so it shows before anyone has to say it.
  const problems = []; // (what was reported this visit: tests)
  const report = (m) => { if (problems.length < 50) problems.push(m); game.problem?.('people: ' + m); };
  const asks = new Map(); // story -> { n: times told "not yet", at: first time, count: their count then }
  function notYet(p, task) {
    const st = quest.state(p.i), me = game.me();
    // Standing where they asked, when they asked, and still not counted: count it now, and say so.
    if (task.t === 'did' && task.e === 'at' && me) {
      const pl = placeFor(task), r = task.r || 20;
      const info = { night: !!game.night?.(), by: game.riding?.() || 0, wet: !!game.wet?.() };
      if (pl && !(task.to?.mark && game.landmark?.(task.to.mark)?.inside) && Math.hypot(me.x - pl.x, me.z - pl.z) < r && (!task.if || fitsIf(task.if, info))) {
        report(`here but not counted ${p.story}`);
        quest.record('at:' + p.story, null, null, info);
      }
    }
    const a = asks.get(p.story);
    if (!a || a.count !== st.n) { asks.set(p.story, { n: 1, at: Date.now(), count: st.n }); return; }
    a.n++;
    if (a.n >= 4 && Date.now() - a.at > 20 * 60e3) report(`no progress ${p.story} ${task.key || task.e || task.w || task.t}`);
  }
  function talk(p) {
    const id = 'people.' + p.story, st = quest.state(p.i);
    const A = p.first ? '' : st.a; // (a first step's second half is the same whatever you answered first)
    const me = game.me();
    const n = npcs.get(p.i);
    if (n && me) n.ch.root.rotation.y = Math.atan2(me.x - n.ch.root.position.x, me.z - n.ch.root.position.z);
    if (p.plain) return talkPlain(p, n);
    if (st.st === 0) {
      show(p, t(id + '.q'), [0, 1, 2].map((a) => [t(`${id}.a${a}`), () => {
        const task = quest.answer(p.i, a);
        if (!task) return;
        show(p, t(`${id}.r${a}`), [[t('people.ok'), close[1], 'primary']], `${iconOf(task)} ${taskText(task, p)}${costHint(task)}`);
      }]));
    } else if (st.st === 1) {
      const task = quest.task(p.i);
      if (quest.ready(p.i, heldKind()) && quest.step(p.i) === 1) {
        // Back with the first favour: a second question that goes by your
        // first answer (Yozi 2026-12-15), and each answer
        // asks one more favour. The pay shows now (it goes by both favours).
        show(p, t(`${id}.q2${A}`), [0, 1, 2].map((b) => [t(`${id}.b${A}${b}`), () => {
          handOver(p, task);
          const next = quest.answer2(p.i, b, heldKind());
          if (!next) return;
          handIn(task); // they take the snack or the drink
          if (quest.back) game.toast(t('people.cost', { n: quest.back.toLocaleString() }));
          show(p, t(`${id}.s${A}${b}`), [[t('people.ok'), close[1], 'primary']], `${iconOf(next)} ${taskText(next, p)}${costHint(next)} · +${quest.pay(p.i).toLocaleString()} 🪙`);
          game.refresh();
        }]));
      } else if (quest.ready(p.i, heldKind())) {
        show(p, t(id + '.done'), [0, 1, 2].map((f) => [t(`${id}.f${A}${f}`), () => {
          const held = heldKind();
          handOver(p, task);
          const guide = quest.atGuide(p.i); // (today's people leave their pay with the square guide)
          const before = quest.people.length;
          const coins = quest.finish(p.i, f, held);
          if (!coins) return;
          if (quest.people.length > before) setTimeout(() => game.toast(t('people.first.next')), 2600); // (the next first step came in)
          handIn(task); // they take the snack or the drink
          show(p, t(`${id}.e${A}${f}`), [[close[0](), close[1], 'primary']], guide ? `🎁 ${t('people.atGuide', { n: coins.toLocaleString() })}${backNote()}` : `+${coins.toLocaleString()} 🪙${backNote()}`);
          game.toast(guide ? t('people.atGuide', { n: coins.toLocaleString() }) : t('people.thanks', { name: label(p), n: coins.toLocaleString() }));
          game.wave();
          refreshTags();
          game.onDone(quest.allDone());
        }]));
      } else {
        // (Not done yet: keep going, or give up on them for today.)
        const quit = () => show(p, t('people.quit.ask'), [[t('people.quit.no'), close[1], 'primary'], [t('people.quit.yes'), () => {
          if (!quest.giveUp(p.i)) return;
          stopEating(false);
          show(p, t('people.quit.bye'), [[close[0](), close[1], 'primary']]);
          refreshTags();
          game.refresh();
        }, 'people-quit']]);
        notYet(p, task);
        show(p, t(task.t === 'bring' ? 'people.empty' : task.t === 'with' ? 'people.with.follow' : 'people.notYet'), [[close[0](), close[1], 'primary'], [t('people.quit'), quit, 'people-quit']], `${iconOf(task)} ${taskText(task, p)}${taskNeed(task) > 1 ? ` (${quest.got(p.i)}/${taskNeed(task)})` : ''}`);
      }
    } else if (st.st === 3) {
      show(p, t('people.quit.again'), [[close[0](), close[1], 'primary']]);
    } else {
      show(p, t('people.again'), [[close[0](), close[1], 'primary']]);
    }
  }

  // The story line (core/first-steps.js, Yozi 2026-12-17: no answers to
  // pick): they ask, you say yes; back with it done they ask the second
  // thing or say goodbye and pay.
  function talkPlain(p) {
    const id = 'people.' + p.story, st = quest.state(p.i), ok = (f = close[1]) => [[t('people.ok'), f, 'primary']];
    const asked = (task, pay = '') => `${iconOf(task)} ${taskText(task, p)}${costHint(task)}${pay}`;
    if (quest.locked(p.i)) return show(p, t('people.lv.wait', { n: p.lv }), ok(), `🔒 ${t('people.lv.from', { n: p.lv })}`);
    if (st.st === 0) {
      const task = quest.answer(p.i, 0);
      if (!task) return;
      show(p, t(id + '.q'), ok(), asked(task, quest.single(p.i) ? ` · +${quest.pay(p.i).toLocaleString()} 🪙` : ''));
      refreshTags(); game.refresh();
    } else if (st.st === 1) {
      if (quest.task(p.i).e === 'checkin' && st.n === 0 && game.checkedIn?.()) quest.record('checkin'); // (checked in before they asked: today's counts)
      const task = quest.task(p.i), held = heldKind();
      if (!quest.ready(p.i, held)) {
        const quit = () => show(p, t('people.quit.ask'), [[t('people.quit.no'), close[1], 'primary'], [t('people.quit.yes'), () => {
          if (!quest.giveUp(p.i)) return;
          stopEating(false);
          show(p, t('people.quit.bye'), [[close[0](), close[1], 'primary']]);
          refreshTags(); game.refresh();
        }, 'people-quit']]);
        notYet(p, task);
        if (quest.ready(p.i, held)) return talkPlain(p); // (counted just now: on with the story)
        return show(p, t(task.t === 'bring' ? 'people.empty' : task.t === 'with' ? 'people.with.follow' : 'people.notYet'), [[close[0](), close[1], 'primary'], [t('people.quit'), quit, 'people-quit']], `${asked(task)}${taskNeed(task) > 1 ? ` (${quest.got(p.i)}/${taskNeed(task)})` : ''}`);
      }
      handOver(p, task);
      if (quest.step(p.i) === 1 && !quest.single(p.i)) {
        const next = quest.answer2(p.i, 0, held);
        if (!next) return;
        handIn(task);
        if (quest.back) game.toast(t('people.cost', { n: quest.back.toLocaleString() }));
        show(p, t(id + '.q2'), ok(), asked(next, ` · +${quest.pay(p.i).toLocaleString()} 🪙`));
        refreshTags(); game.refresh();
        return;
      }
      if (quest.more(p.i)) { // (a chain: paid for this one on the spot, and the next is asked)
        const k = quest.step(p.i) + 1, r = quest.next(p.i, held);
        if (!r) return;
        handIn(task);
        show(p, t(`${id}.q${k}`), ok(), `+${r.coins.toLocaleString()} 🪙 · ${asked(r.task)}`);
        game.toast(t('people.thanks', { name: label(p), n: r.coins.toLocaleString() }));
        refreshTags(); game.refresh();
        return;
      }
      const before = quest.people.length, coins = quest.finish(p.i, 0, held);
      if (!coins) return;
      if (quest.people.length > before) setTimeout(() => game.toast(t('people.first.next')), 2600);
      handIn(task);
      show(p, t(id + '.done'), [[close[0](), close[1], 'primary']], `+${coins.toLocaleString()} 🪙${backNote()}`);
      game.toast(t('people.thanks', { name: label(p), n: coins.toLocaleString() }));
      game.wave();
      refreshTags();
      game.onDone(quest.allDone());
    } else if (st.st === 3) show(p, t('people.quit.again'), [[close[0](), close[1], 'primary']]);
    else {
      // (done: a hello; it counts for the last one's "say hello again to three")
      const hit = quest.greet(p.story);
      show(p, t('people.hello.again'), [[close[0](), close[1], 'primary']]);
      if (hit) { game.refresh(); if (quest.people.some((q) => quest.task(q.i)?.e === 'greet' && quest.ready(q.i))) game.toast('✓ ' + t('people.back', { name: label(quest.people.find((q) => quest.task(q.i)?.e === 'greet')) })); }
    }
  }

  // Favours done together (task 'with', Yozi 2026-12-15: "go to the hair
  // salon together and pick their cut", "wait in the restaurant while they
  // eat"). While one is asked, the person walks after you on the street.
  // Walk into a hair salon: they ask which of its three cuts suits them,
  // and wear the one you pick. Walk into a restaurant: they eat for a while;
  // stay inside until they are done (leaving early, they stop and you come
  // back in to start again).
  const FOLLOW = 2.4, FAR = 45, EAT_S = 40;
  const storeOf = (id) => game.storefronts.items.find((i) => i.store.id === id)?.store;
  function follow(n, me, dt, gap = FOLLOW) {
    const pos = n.ch.root.position, dx = me.x - pos.x, dz = me.z - pos.z, d = Math.hypot(dx, dz);
    if (d > FAR) { // (a taxi, the subway, a new day's start: they catch up)
      const [x, z] = n.room ? [me.x + 0.9, me.z + 0.6] : game.findFreeSpot(me.x + 1.6, me.z + 1.6);
      pos.set(x, 0, z);
      return 0;
    }
    if (d < gap) return 0;
    const speed = Math.min(6.5, 1.5 + (d - gap) * 1.6), step = Math.min(speed * dt, d - gap);
    pos.x += (dx / d) * step;
    pos.z += (dz / d) * step;
    n.ch.root.rotation.y = Math.atan2(dx, dz);
    return speed;
  }
  function redraw(p) { // (a new cut: the same person, drawn again where they stand)
    const old = npcs.get(p.i);
    if (!old) return;
    const at = old.ch.root.position.clone(), ry = old.ch.root.rotation.y, on = old.ch.root.visible, parent = old.ch.root.parent;
    old.ch.root.parent?.remove(old.ch.root); old.tag.remove(); old.bubble?.remove();
    npcs.delete(p.i);
    const n = build(p);
    if (parent && parent !== game.scene) { parent.add(n.ch.root); n.room = old.room; }
    n.ch.root.position.copy(at);
    n.ch.root.rotation.y = ry;
    n.ch.root.visible = on;
    if (!on) n.tag.style.display = 'none';
    shownFor = null; // (their picture too)
  }
  let eating = null; // { i, store, left } while someone eats and you wait
  const chip = el('div', 'people-wait');
  chip.hidden = true;
  game.panelHost.appendChild(chip);
  function stopEating(done) {
    if (!eating) return;
    const p = quest.people[eating.i];
    clearInterval(eating.timer);
    eating = null;
    const who = npcs.get(p?.i);
    if (who) who.seat = null; // (up from the table)
    chip.hidden = true;
    if (!p) return;
    if (done && quest.went(p.i)) { show(p, t('people.with.eat.r'), [[t('people.ok'), close[1], 'primary']]); game.refresh(); } else if (!done) game.toast(t('people.with.eat.left', { name: label(p) }));
  }
  function takeSeat(p) { // (the nearest free chair, if the place has chairs)
    const n = npcs.get(p.i), me = game.me();
    if (!n?.room) return;
    const at = n.ch.root.position;
    let best = null, bd = 12;
    for (const s of game.seats() || []) {
      if (s.lie || Math.hypot(s.x - me.x, s.z - me.z) < 0.3) continue;
      const d = Math.hypot(s.x - at.x, s.z - at.z);
      if (d < bd) { bd = d; best = s; }
    }
    if (best) { n.seat = best; at.set(best.x, best.y || 0, best.z); n.ch.root.rotation.y = best.ry || 0; }
  }
  const standUp = (p) => { const n = npcs.get(p.i); if (n) n.seat = null; };
  function startEating(p, storeId) {
    stopEating(false);
    eating = { i: p.i, store: storeId, left: EAT_S, timer: 0 };
    takeSeat(p);
    const paint = () => { chip.textContent = '🍚 ' + t('people.with.eat.wait', { name: label(p), s: eating.left }); chip.hidden = false; };
    paint();
    eating.timer = setInterval(() => {
      if (!eating) return;
      if (game.mode() !== 'store' || game.storeId() !== eating.store || !quest.going(p.i)) return stopEating(false);
      eating.left -= 1;
      if (eating.left <= 0) stopEating(true); else paint();
    }, 1000);
  }
  // They come in with you: out of the street's scene, into the room's, a
  // step behind you at the door.
  function comeIn(p, storeId) {
    const room = game.roomScene(), me = game.me();
    if (!room) return;
    const n = npcs.get(p.i) || build(p);
    n.room = storeId;
    n.seat = null;
    room.add(n.ch.root);
    n.ch.root.position.set(me.x + 0.9, 0, me.z + 0.7);
    n.ch.root.rotation.y = Math.PI;
  }
  // You walked into a shop: is someone with you for it?
  function arrived(storeId) {
    const store = storeOf(storeId);
    if (!store) return;
    for (const p of quest.people) {
      const task = quest.going(p.i);
      if (!task) continue;
      if (!fits(task, store)) continue;
      comeIn(p, storeId);
      const later = (f) => setTimeout(() => { if (quest.going(p.i) && game.storeId() === storeId) f(); }, 900);
      if (task.w === 'shop') { // three outfits: they wear the one you pick, out on the street too
        later(() => show(p, t('people.with.shop.q'), outfitsFor(p).map((m) => [outfitName(m), () => {
          if (!quest.went(p.i, { o: m })) return;
          redraw(p);
          show(p, t('people.with.shop.r', { item: outfitName(m) }), [[t('people.ok'), close[1], 'primary']]);
          game.refresh();
        }])));
        return;
      }
      if (task.w === 'cafe') { // they sit down; one of three small talks, any answer is fine
        const k = dayPick(p, 3);
        later(() => {
          takeSeat(p);
          show(p, t('people.with.cafe.q' + k), [0, 1, 2].map((j) => [t(`people.with.cafe.a${k}${j}`), () => {
            if (!quest.went(p.i)) return;
            show(p, t(`people.with.cafe.r${k}${j}`), [[t('people.ok'), () => { standUp(p); close[1](); }, 'primary']]);
            game.refresh();
          }]));
        });
        return;
      }
      if (task.w === 'salon' && store.workshop === 'salon' && store.hairStyles?.length) {
        const cuts = store.hairStyles.slice(0, 3);
        setTimeout(() => {
          if (!quest.going(p.i) || game.storeId() !== storeId) return;
          show(p, t('people.with.salon.q'), cuts.map((h) => [t('hair.' + h), () => {
            if (!quest.went(p.i, { h })) return;
            redraw(p);
            show(p, t('people.with.salon.r', { cut: t('hair.' + h) }), [[t('people.ok'), close[1], 'primary']]);
            game.refresh();
          }]));
        }, 900);
        return;
      }
      if (task.w === 'eat' && store.category === 'restaurant') {
        setTimeout(() => {
          if (!quest.going(p.i) || game.storeId() !== storeId) return;
          show(p, t('people.with.eat.q'), [[t('people.ok'), () => { hideTalk(); startEating(p, storeId); }, 'primary']]);
        }, 900);
        return;
      }
    }
  }

  // One row of the 📅 panel's list for each person.
  function renderList(ul, sub, count) {
    // (the first steps first; those finished today only count in the bar)
    const everyone = quest.people, people = [...everyone.filter((p) => p.first && !quest.done(p.i)), ...everyone.filter((p) => !p.first)];
    const head = (text, cls = '') => el('li', 'people-head ' + cls, text);
    const rows = [];
    // Pay waiting at the square guide: one row, with the way there.
    if (quest.due.length) {
      const li = el('li', 'people-row people-due');
      li.append(el('span', 'tick', '🎁'));
      const text = el('span', 'm-text');
      text.append(el('b', '', t('people.due', { n: quest.due.length, coins: quest.dueCoins().toLocaleString() })), el('small', '', t('people.due.how')));
      const go = el('button', 'm-go', '🧭 ' + t('people.go'));
      go.onclick = () => { game.closePanel(); if (game.mode() === 'store') game.leaveStore(); const g = game.guideSpot?.(); if (g) game.setGuide({ kind: 'people', id: -1, x: g.x, z: g.z, label: t('people.due.guide') }); };
      li.append(text, go);
      rows.push(li);
    }
    const firsts = people.filter((p) => p.first), firstN = quest.firstCount();
    if (firsts.length) { // (a ribbon with how far along the first steps are)
      const h = el('li', 'people-head first');
      const bar = el('span', 'people-bar'); bar.append(el('i')); bar.firstChild.style.width = `${Math.round((firstN[0] / firstN[1]) * 100)}%`;
      h.append(el('span', 'people-ribbon', `🌱 ${t('people.first.title')}`), bar, el('span', 'people-of', `${firstN[0]}/${firstN[1]}`));
      rows.push(h);
    } else if (firstN[0] >= firstN[1]) { // (everyone met: say the story goes on, not nothing)
      const h = el('li', 'people-head first');
      h.append(el('span', 'people-ribbon', `🌱 ${t('people.first.title')}`), el('span', 'people-of', t('people.first.soon')));
      rows.push(h);
    }
    people.forEach((p, k) => {
      if (!p.first && k > 0 && people[k - 1].first) { const h = head(''); h.append(el('span', 'people-ribbon', '🔎 ' + t('people.title'))); rows.push(h); }
      rows.push(row(p));
    });
    ul.replaceChildren(...rows);
    function row(p) {
      const st = quest.state(p.i), task = quest.task(p.i);
      const li = el('li', st.st >= 2 ? 'done people-row' : 'people-row');
      const ready = st.st === 1 && quest.ready(p.i, heldKind());
      // (the card's colour goes by their age, like the talk box's answers; its state by what is left to do)
      li.classList.add(p.age < 14 ? 'kid' : p.age < 30 ? 'young' : p.age < 55 ? 'mid' : 'old', st.st === 0 ? 'new' : st.st === 3 ? 'quit' : ready ? 'ready' : st.st === 1 ? 'going' : 'over');
      li.append(el('span', 'tick people-ava', st.st === 3 ? '✕' : st.st === 2 ? '✓' : st.st === 0 ? '🔎' : ready ? '💬' : iconOf(task)));
      const text = el('span', 'm-text');
      const name = el('b', 'people-name', label(p));
      name.append(el('span', 'people-age', t('people.age', { n: p.age })));
      if (st.st === 1) { const dots = el('span', 'people-steps'), at = quest.step(p.i), all = p.plain ? quest.steps(p.i) : 2; for (let k = 1; k <= all; k++) dots.append(el('i', k < at || (k === at && ready) ? 'on' : k === at ? 'now' : '')); name.append(dots); }
      text.append(name);
      const home = homeOf(p) && storeOf(homeOf(p)), by = byStore(p), z = zoneOf(whereOf(p).zone);
      const at0 = whereOf(p).place;
      const place = at0 ? t('people.place.' + at0) : home ? t('people.inside', { place: localName(home.name, getLanguage()) }) : by ? localName(by.name, getLanguage()) : z ? localName(z.zone.name, getLanguage()) : '';
      if (quest.locked(p.i)) name.append(el('span', 'people-lv', `🔒 Lv ${p.lv}`));
      const line = st.st === 0 ? t(`people.${p.base || p.story}.clue`, { place })
        : st.st === 3 ? t('people.quit.row') : st.st === 2 ? '' : ready ? '✓ ' + taskText(task, p) // (what they asked stays in view once it is done)
          : taskText(task, p) + (taskNeed(task) > 1 ? ` (${quest.got(p.i)}/${taskNeed(task)})` : '') + (task.t === 'bring' || task.t === 'give' ? ' → ' + t('people.back', { name: label(p) }) : '');
      if (line) text.append(el('small', st.st === 0 ? 'people-clue' : st.st === 1 ? 'people-task' : '', line));
      if (ready) text.append(el('small', 'people-near', '💬 ' + t('people.back', { name: label(p) })));
      li.append(text);
      if (st.st >= 2 || !z) return li;
      // 🧭: to the person (not met yet, or back with the favour done), or
      // to where the favour is done: the place you walk them to, the
      // nearest shop, water or station of its kind.
      const todo = st.st === 1 && !ready;
      const goal = todo && task.w === 'walk' ? walkGoal(p) : null, it = todo && !goal ? nearestFor(task, game.me()) : null;
      if (it?.name) text.append(el('small', 'people-near', `📍 ${localName(it.name, getLanguage())}`));
      if (todo && quest.isFar(p.i)) text.append(el('small', 'people-far', '🚇 ' + t('people.far', { n: FAR_PAY.toLocaleString() })));
      // 🗺️: where to go, shown on the map with its gu and how far, and from
      // there walk, taxi or subway (Yozi 2026-12-15: "최소한 어느 구에 있는지",
      // "택시나 지하철 타고 싶은 사람도").
      const at = npcs.get(p.i)?.ch.root.position;
      // (someone by a park's way in or a landmark is shown where they stand,
      // not at their meeting zone's middle: Ttukseom's people are not in
      // Seoul Forest, 2026-12-18)
      const spot = (st.st && game.storeId() && quest.spotIn(p.i, game.storeId())) || home || by || whereOf(p).near || whereOf(p).pt ? spotOf(p) : st.st === 0 ? [z.x, z.z] : at ? [at.x, at.z] : spotOf(p);
      const dest = goal ? { kind: 'people', id: p.i, x: goal.x, z: goal.z, label: placeName(goal) }
        : it ? { kind: it.store ? 'store' : 'people', id: it.store || p.i, x: it.x, z: it.z, label: it.name ? localName(it.name, getLanguage()) : taskText(task, p) }
          : { kind: 'people', id: p.i, x: spot[0], z: spot[1], label: st.st === 0 ? `${label(p)} · ${place}` : label(p) };
      const shown = st.st === 0 || ready || goal || it || task.t === 'pet' || task.t === 'bring';
      if (shown) { // (which gu, and how far: the place's own name is in the line above)
        const me = game.me(), far = Math.hypot(dest.x - me.x, dest.z - me.z), gu = game.guAt?.(dest.x, dest.z);
        text.append(el('small', 'people-where', `🗺️ ${[gu, it || goal || st.st === 0 ? '' : place, far < 1000 ? `${Math.round(far / 10) * 10} m` : `${(far / 1000).toFixed(1)} km`].filter(Boolean).join(' · ')}`));
      }
      const go = el('button', 'm-go', '🗺️ ' + t('people.go'));
      go.onclick = () => {
        game.closePanel();
        if (game.showOnMap) return game.showOnMap(dest, goal || it ? '📍' : '🔎');
        if (game.mode() === 'store') game.leaveStore();
        game.setGuide(dest);
      };
      if (shown) li.append(go);
      return li;
    }
    sub.textContent = quest.allDone() ? t('people.allDone') : `${t('people.sub')} ${t('people.pay', { n: `${PEOPLE_PAY_MIN.toLocaleString()}~${PEOPLE_PAY.toLocaleString()}` })}`;
    const daily = everyone.filter((p) => !p.first);
    count.textContent = `${daily.filter((p) => quest.done(p.i)).length}/${daily.length}`;
  }

  onLanguageChange(() => { loadWords(getLanguage()).then(() => { refreshTags(); game.refresh(); }); });

  // (an emote asked for at a place counts only there)
  const atPlace = (task) => { const me = game.me(); return game.mode() === 'street' && Math.hypot(me.x - task.to.pt[0], me.z - task.to.pt[1]) <= (task.r || 20); };
  quest.accept = (p, task, target) => (task.t === 'emote' && task.to?.pt ? atPlace(task) : task.t !== 'subway') || !subwayTrip(p, task) || subwayTrip(p, task).to.id === target;
  const api = {
    quest, roomGoal, nearestKind, zoneXZ: (id) => { const z = zoneOf(id); return [z.x, z.z]; }, standSpot, walkable, roadNear: (x, z) => nearestOnRoads(game.roads || [], x, z), wide: (x, z) => !!game.blocked?.(x, z, 0.6), spotOf, placeFor, inPark: (x, z) => !!game.inPark?.(x, z), guideSpot: () => game.guideSpot?.(), trip: (i) => subwayTrip(quest.people[i]), problems, // (tests)
    // A passer-by's line now and then (core/npcs.js hint): where they saw one
    // of today's people you haven't met yet, so the crowd helps the search
    // (Yozi 2026-12-15: street NPCs had nothing to say). [ko, rom, en].
    streetClue(o) {
      if (Math.random() > 0.35) return null;
      const open = quest.people.filter((p) => quest.state(p.i).st === 0 && !quest.locked(p.i) && !whereOf(p).pt && whereOf(p).zone !== o.zone);
      const p = open[Math.floor(Math.random() * open.length)];
      const w = p && whereOf(p), home = w && (homeOf(p) || w.by) && storeOf(homeOf(p) || w.by), z = w && zoneOf(w.zone);
      const name = home?.name || z?.zone.name;
      if (!name) return null;
      const ko = localName(name, 'ko'), en = localName(name, 'en');
      return [`${p.name} 씨요? 아까 ${ko} 쪽에서 봤어요.`, `${p.roman} ssiyo? akka ${en} jjogeseo bwasseoyo.`, `${p.roman}? I saw them near ${en} a little while ago.`];
    },
    // The square guide hands over the pay that waits there: { n, coins } (main.js talkToGuide).
    collect() { const got = quest.collect(); if (got.n) game.refresh(); return got; },
    // The guide's button while pay waits there (and today's six aren't used up): '' otherwise.
    dueLabel() { const n = Math.min(quest.due.length, quest.claimsLeft()); return n ? `🎁 ${t('people.due', { n, coins: quest.dueCoins(n).toLocaleString() })}` : ''; },
    collectText: (got) => t('people.collected', { n: got.n, coins: got.coins.toLocaleString() }) + (quest.due.length ? ' ' + t('people.due.left', { n: quest.due.length }) : ''),
    debug: (i) => { const n = npcs.get(i); return n && { on: n.ch.root.visible, room: n.room || null, here: n.ch.root.parent === (game.roomScene() || game.scene), at: [n.ch.root.position.x, n.ch.root.position.z], tag: n.tag.textContent, pet: n.pet && [n.pet.root.position.x, n.pet.root.position.z] }; }, // (tests)
    spot: (i) => spotOf(quest.people[i]), say: (task, i) => taskText(task, quest.people[i]), // (tests)
    title: () => t('people.title'),
    renderList,
    // Every frame on the street: p is where you are.
    update(p, dt, camera, w, h) {
      const people = quest.people;
      if (game.mode() === 'street') checkArrivals(p);
      if (performance.now() > tickAt) { tickAt = performance.now() + 10000; quest.tick(); }
      // (a first step finished lets the next one in at the end of the list: nobody else moves, and the goodbye stays up)
      if (builtDay !== people.day) { if (!builtDay || !people.day.startsWith(builtDay + ',')) { clearNpcs(); hideTalk(); } builtDay = people.day; }
      for (const person of people) {
        const spot = spotOf(person);
        if (!spot) continue;
        const d = Math.hypot(spot[0] - p.x, spot[1] - p.z);
        let n = npcs.get(person.i);
        if (n && n.spotKey !== person.spotKey && !quest.going(person.i)) { drop(person.i); n = null; } // (they moved: drawn anew where they are now)
        if (homeOf(person)) { if (n) hideNpc(n); continue; } // (inside their shop: drawn there, game inside())
        if (n?.room && n.home) { drop(person.i); n = null; }
        if (n?.room) { // (back out of the shop with you: they wait by its door)
          const [x, z] = game.findFreeSpot(p.x + 1.2, p.z + 1.2);
          game.scene.add(n.ch.root);
          n.ch.root.position.set(x, 0, z);
          n.room = null; n.seat = null;
        }
        const along = !!quest.going(person.i); // (walking with you to a salon or a restaurant)
        if (!n) { if (d > NEAR && !along) continue; n = build(person); }
        let speed = 0;
        if (along) speed = follow(n, p, dt);
        const going = along && quest.going(person.i);
        if (going?.w === 'walk') { // walked them there?
          const goal = walkGoal(person);
          if (goal && Math.hypot(goal.x - p.x, goal.z - p.z) < 20 && Math.hypot(n.ch.root.position.x - p.x, n.ch.root.position.z - p.z) < 8 && quest.went(person.i)) {
            n.ch.play?.('cheer');
            show(person, t('people.with.walk.r', { place: placeName(goal) }), [[t('people.ok'), close[1], 'primary']]);
            game.refresh();
          }
        }
        const here = n.ch.root.position, on = along || Math.hypot(here.x - p.x, here.z - p.z) < NEAR;
        if (n.ch.root.visible !== on) { n.ch.root.visible = on; if (!on) { n.tag.style.display = 'none'; if (n.bubble) n.bubble.style.display = 'none'; } }
        if (n.pet) n.pet.root.visible = on;
        if (!on) continue;
        if (whereOf(person).pt && !(n.t2 > performance.now())) { n.t2 = performance.now() + 1000; here.y = game.groundY?.(here.x, here.z) || 0; } // (the hill's drawn slope may have come after them)
        petBeside(n, dt);
        n.ch.animate(dt, speed);
        placeLabels(n, camera, w, h);
      }
      if (performance.now() > watchAt) { watchAt = performance.now() + 3000; watch(p); } // (after everyone near is drawn)
    },
    // Inside a shop: only someone who came in with you is drawn. They keep
    // a step behind you, or sit at a table while they eat.
    inside(storeId, p, dt, camera, w, h) {
      wasNear = new Set(); watchAt = performance.now() + 3000; // (back out on the street: look again once they are drawn)
      if (storeId === 'seoul-forest-park') checkArrivals(p, true);
      // (someone of the story line who stands in this shop: by the door, where you came in)
      for (const person of quest.people) {
        const own = quest.spotIn(person.i, storeId); // (their own place in there: Seoul Forest)
        if ((!own && homeOf(person) !== storeId) || quest.going(person.i)) continue;
        spotOf(person);
        let n = npcs.get(person.i);
        if (n && n.spotKey !== person.spotKey) { drop(person.i); n = null; }
        const room = game.roomScene();
        if (n?.home === storeId && (!room || n.ch.root.parent === room)) continue; // (a room made anew: into it)
        if (!room) continue;
        n ||= build(person);
        n.room = storeId; n.home = storeId; n.seat = null;
        room.add(n.ch.root);
        const [hx, hz] = own || game.roomSpot?.(p.x, p.z) || [p.x + 1.5, p.z - 1.2];
        n.ch.root.position.set(hx, game.roomFloor?.(hx, hz) || 0, hz);
        n.ch.root.rotation.y = Math.atan2(p.x - hx, p.z - hz);
      }
      for (const n of npcs.values()) {
        const on = n.room === storeId;
        if (n.ch.root.visible !== on) { n.ch.root.visible = on; if (!on) { n.tag.style.display = 'none'; if (n.bubble) n.bubble.style.display = 'none'; } }
        if (!on) continue;
        const sat = !!n.seat && eating?.i === n.person.i;
        n.ch.animate(dt, sat || n.home ? 0 : follow(n, p, dt, 1.5), sat);
        placeLabels(n, camera, w, h);
      }
    },
    // Off the street (the map up, a room nobody came into): nobody is drawn.
    hide() { wasNear = new Set(); watchAt = performance.now() + 3000; for (const n of npcs.values()) { n.ch.root.visible = false; if (n.pet) n.pet.root.visible = false; n.tag.style.display = 'none'; if (n.bubble) n.bubble.style.display = 'none'; } },
    nearest(x, z) {
      // (The animal beside them, until you have patted it.)
      for (const n of npcs.values()) {
        if (!n.pet?.root.visible || quest.ready(n.person.i)) continue;
        if (Math.hypot(n.pet.root.position.x - x, n.pet.root.position.z - z) < 1.7) return { act: () => ({ key: 'people-pet:' + n.person.i, label: '🐾 ' + t('people.pet.pat'), run: () => pat(n) }) };
      }
      let best = null, bd = TALK;
      for (const n of npcs.values()) {
        if (!n.ch.root.visible) continue;
        const d = Math.hypot(n.ch.root.position.x - x, n.ch.root.position.z - z);
        if (d < bd) { bd = d; best = n; }
      }
      return best;
    },
    // A game event (the missions' events); storeId for a visit.
    record(type, target, info = null) {
      const cat = type === 'visit' ? game.storefronts.items.find((i) => i.store.id === target)?.store.category || null : null;
      // (Fishing or emoting with someone at your side: they cheer each
      // catch, and copy your move a beat later.)
      if (type === 'fish' || type === 'emote') {
        for (const p of quest.people) {
          const task = quest.going(p.i), n = npcs.get(p.i);
          if (!n || task?.w !== type) continue;
          setTimeout(() => n.ch.play?.(type === 'emote' ? target || 'cheer' : 'cheer'), type === 'emote' ? 600 : 200);
        }
      }
      const finished = quest.record(type, cat, target, info);
      // (A fish with too few stars: say what they asked for, now and then. 예헤 2027-01-01
      // landed 27 on a night meant for one ★3 and thought the count was broken.)
      const few = type === 'catch' && performance.now() > starsNext && quest.tooFewStars(info);
      if (few) { starsNext = performance.now() + 5 * 60e3; game.toast(`🎣 ${label(few)}: ${taskText(quest.task(few.i), few)} (${quest.got(few.i)}/${taskNeed(quest.task(few.i))})`); }
      // (A meal they asked you to eat: its price, paid at the order, comes back with you.)
      if (type === 'eat' && lastSpend && Date.now() - lastSpend.at < 20 * 60e3 && lastSpend.op !== bought?.op) {
        for (const p of finished) if (quest.task(p.i)?.t === 'eat' && quest.spent(p.i, lastSpend.op, lastSpend.n)) { lastSpend = null; break; }
      }
      if (type === 'visit') arrived(target);
      for (const p of finished) game.toast('✓ ' + t('people.back', { name: label(p) }));
      return finished.length > 0;
    },
    talk,
    asksStamp: (id) => quest.asksStamp(id),
    goalOf: walkGoal, // (where "walk me to …" leads: the debug hooks)
    get open() { return !box.hidden; },
    close: hideTalk,
  };
  return api;
}
