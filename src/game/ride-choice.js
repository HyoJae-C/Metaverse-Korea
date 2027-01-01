// The ride button gets you straight on the ride you chose, with no window in
// between (Yozi 2026-12-28). It is chosen beforehand in the bag's Rides tab,
// which lists everything you own to ride: bikes, boards and scooters
// (core/bike-garage.js), and the car, limousine and motorbike.
import { BIKE_MODELS, RIDE_ICON as VEHICLE_ICON } from '../core/bike-garage.js';
import { kmhRange } from '../core/bike-gear.js';
import { BIKE_LABELS as BIKE_TEXT, TIER_STARS } from '../ui/bike-labels.js';

const KEY = 'mk.ride';
// What is not in the garage: setRiding's kind (main.js), and the item that owns it.
export const BIG_RIDES = [
  { kind: 2, emoji: '🚲🚲', label: 'ride.tandem', item: 'tandem', color: '#f2a65a' },
  { kind: 4, emoji: '🏎️', label: 'ride.car', item: 'car', color: '#e0475b' },
  { kind: 6, emoji: '🚘', label: 'ride.limo', item: 'limo', color: '#3a3a44' },
  { kind: 5, emoji: '🏍️', label: 'ride.moto', item: 'moto', color: '#d64545' },
];

// garage: core/bike-garage.js; owns(item): the car and the like.
export function createRideChoice({ garage, owns, storage = globalThis.localStorage }) {
  let saved = null;
  try { saved = JSON.parse(storage?.getItem(KEY) || 'null'); } catch { /* broken save */ }
  return {
    big: () => BIG_RIDES.filter((r) => owns(r.item)),
    // What the button gets on: 1 is the garage's. A bike picked in a ride shop
    // since (another one in use than when this was chosen) wins.
    get kind() {
      const big = BIG_RIDES.find((r) => r.kind === saved?.kind);
      return big && saved.bike === garage.s.use && owns(big.item) ? big.kind : 1;
    },
    choose(kind) {
      saved = { kind, bike: garage.s.use };
      try { storage?.setItem(KEY, JSON.stringify(saved)); } catch { /* storage blocked */ }
    },
  };
}

// The Rides tab's list. game: { garage, choice, L, t, fmt, riding(), ride(kind):
// change to it while riding, toast(text), pop(), redraw() }
export function rideList(game) {
  const { garage, choice, L, t, fmt } = game;
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const list = el('div', 'bag-rides');
  const now = game.riding();
  const add = ({ kind, on, color, name, title, more, pick }) => {
    const row = el('div', 'lp-row bike-row' + (on ? ' on' : ''));
    const sw = el('span', 'bike-swatch');
    sw.style.background = color;
    const text = el('span', 'lp-text');
    text.append(title);
    if (more) text.append(el('small', null, more));
    const btns = el('span', 'bike-btns');
    if (on) btns.append(el('small', 'bike-using', '✓ ' + L(now === kind ? BIKE_TEXT.using : BIKE_TEXT.picked)));
    else {
      const b = el('button', 'chip', L(BIKE_TEXT.use));
      b.onclick = () => {
        pick();
        game.pop();
        const switching = [1, ...BIG_RIDES.map((r) => r.kind)].includes(game.riding()); // (not from a seat in a friend's)
        if (switching) game.ride(kind);
        game.toast(fmt(L(switching ? BIKE_TEXT.switched : BIKE_TEXT.pickedNote), { name }));
        game.redraw();
      };
      btns.append(b);
    }
    row.append(sw, text, btns);
    list.append(row);
  };
  for (const m of BIKE_MODELS.filter((b) => garage.has(b.id))) {
    const name = `${VEHICLE_ICON[m.type]} ${L(m.name)}`;
    const title = el('strong', null, name + ' ');
    title.append(el('span', 'tier-stars t' + m.tier, TIER_STARS[m.tier]));
    add({
      kind: 1, on: choice.kind === 1 && garage.s.use === m.id, color: m.color, name, title,
      more: `${L(BIKE_TEXT.speed)} ${kmhRange(garage.speedOf(m.id))} · ${fmt(L(BIKE_TEXT.dur), { n: Math.floor(garage.durability(m.id)) })}`,
      pick: () => { garage.use(m.id); choice.choose(1); },
    });
  }
  for (const r of choice.big()) {
    const name = `${r.emoji} ${t(r.label)}`;
    add({ kind: r.kind, on: choice.kind === r.kind, color: r.color, name, title: el('strong', null, name), pick: () => choice.choose(r.kind) });
  }
  return list;
}
