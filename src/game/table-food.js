// Food set out on the tables at home (core/table-food.js): walk up to a table
// in my home to put drinks and food on it from my hand or bag, or take them
// back. In a home I'm visiting, walk up to a table with food on it and eat:
// my game asks the host's (game/home-visits.js 'hv:eat'), which takes a bite
// off what is there and sends the room again. Nothing goes into a visitor's
// bag and nothing is earned. Loaded with import() the first time a table is
// used or a home has food out (game/decor.js).
import * as THREE from 'three';
import { t } from '../core/i18n.js';
import { TOPS, furnitureById } from '../core/furniture.js';
import { TableFood, TABLE_MAX } from '../core/table-food.js';
import { fridgeable } from '../core/fridge.js';

const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const KIND = { c: 'coffee', g: 'glass', f: 'food' };
const CUP = { coffee: '#8a5a3a', glass: '#ff9f6a', food: '#e8d6b0' };

// game: the decor game object ($, shop, bag, held, setHeld, describeEntry, sfx, onTableEat, playEat);
// decor: game/decor.js's api.
export function createTableFood(game, decor) {
  const { shop } = game;
  const store = new TableFood(globalThis.localStorage, game.bag?.opts);
  const theirs = () => !!decor.decor?.guest;
  const tables = () => (decor.decor?.items || []).filter((i) => i.id in TOPS && !i.y);
  // A table's name in the store: its piece and which one of them it is.
  const keyOf = (it) => it.id + '#' + tables().filter((i) => i.id === it.id).indexOf(it);
  const dish = (e) => !CUP[e.kind];
  const rowOf = (e) => { const d = game.describeEntry?.(e) || {}; return [dish(e) ? 'd' : e.kind[0], String(d.emoji || '🍱').slice(0, 8), String(d.name || e.name || '').slice(0, 40)]; };
  // What stands on this table, as visitors get it: ['c' coffee | 'g' glass | 'f' food box | 'd' dish, emoji, name].
  const shelf = (it) => (theirs() ? it.food || [] : store.on(keyOf(it)).map(rowOf));

  const cupGeo = new THREE.CylinderGeometry(0.04, 0.032, 0.12, 10), boxGeo = new THREE.BoxGeometry(0.12, 0.07, 0.1), plateGeo = new THREE.CylinderGeometry(0.1, 0.07, 0.025, 14), foodGeo = new THREE.SphereGeometry(0.06, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2);
  const mats = {};
  const m = (c) => (mats[c] ||= new THREE.MeshLambertMaterial({ color: c }));
  function refill() {
    if (!decor.decor) return;
    if (!theirs()) store.settle(tables().map(keyOf));
    for (const it of tables()) {
      if (!it.mesh) continue;
      it.mesh.getObjectByName('table-food')?.removeFromParent();
      const rows = shelf(it);
      if (!rows.length) continue;
      const g = new THREE.Group();
      g.name = 'table-food';
      const [w, d] = furnitureById(it.id).size, y = TOPS[it.id];
      rows.slice(0, TABLE_MAX).forEach(([k], i) => {
        const x = (i % 2 ? 1 : -1) * w * 0.2, z = (i < 2 ? 1 : -1) * d * 0.17, kind = KIND[k];
        if (!kind) { // a dish: a plate with a mound of food on it
          const p = new THREE.Mesh(plateGeo, m('#f4efe6')); p.position.set(x, y + 0.0125, z);
          const f = new THREE.Mesh(foodGeo, m('#e0a45a')); f.position.set(x, y + 0.025, z);
          g.add(p, f);
        } else {
          const geo = kind === 'food' ? boxGeo : cupGeo;
          const o = new THREE.Mesh(geo, m(CUP[kind])); o.position.set(x, y + geo.parameters.height / 2, z);
          g.add(o);
        }
      });
      it.mesh.add(g);
    }
  }

  const box = el('div', 'sheet order-panel tank-panel fridge-panel');
  box.hidden = true;
  game.$('wallet-panel').parentElement.append(box);
  let at = null; // the table whose panel is open
  const why = (k) => t({ full: 'table.full', bagFull: 'fridge.bagFull' }[k] || 'table.cant');
  function row(emoji, name, sips, label, onClick) {
    const r = el('div', 'tank-row'), n = el('span', 'tank-name', `${emoji} ${name || ''} `);
    if (sips > 1) n.append(el('small', 'tank-size', t('fridge.sips', { n: sips })));
    r.append(n);
    if (label) { const b = el('button', 'chip', label); b.onclick = onClick; r.append(b); }
    return r;
  }
  const entryRow = (e, label, onClick) => { const [, emoji, name] = rowOf(e); return row(emoji, name, dish(e) ? 0 : e.sips, label, onClick); };
  function done(err) {
    if (err) { shop.toast(why(err)); return; }
    game.sfx?.pop?.();
    refill();
    render();
    game.onLayout?.(); // (visitors see the table change)
  }
  let lastEat = 0;
  function eat(i, name) {
    if (performance.now() - lastEat < 1500) return;
    lastEat = performance.now();
    game.onTableEat?.(at, i, name); // (the host's game takes it off the table and sends the room back)
    game.playEat?.();
    shop.toast(t('table.ate', { name }));
  }
  function render() {
    if (!at) return;
    const x = el('button', 'sheet-x', '✕');
    x.setAttribute('aria-label', t('order.close'));
    x.onclick = close;
    if (theirs()) { // a friend's table: eat what's on it, here
      const food = at.food || [];
      box.replaceChildren(x, el('h3', null, '🍽️ ' + t('table.title')), el('p', 'tank-space', t('table.guestHint')));
      if (!food.length) box.append(el('p', 'tank-empty', t('table.emptyGuest')));
      food.forEach(([, emoji, name], i) => box.append(row(emoji, name, 0, '😋 ' + t('table.eat'), () => eat(i, name))));
      return;
    }
    const key = keyOf(at), list = store.on(key);
    box.replaceChildren(x, el('h3', null, '🍽️ ' + t('table.title')), el('p', 'tank-space', t('table.count', { n: list.length, max: TABLE_MAX })));
    box.append(el('h4', null, t('table.on')));
    if (!list.length) box.append(el('p', 'tank-empty', t('table.empty')));
    list.forEach((e, i) => box.append(entryRow(e, '↩ ' + t('fridge.take'), () => done(store.take(key, game.bag, i)))));
    box.append(el('h4', null, t('fridge.fromBag')));
    const hand = game.held && fridgeable(game.held) ? game.held : null;
    if (hand) box.append(entryRow(hand, '✋➕ ' + t('table.put'), () => done(store.putFromHand(key, game))));
    const mine = (game.bag?.list() || []).map((e, i) => [e, i]).filter(([e]) => fridgeable(e));
    if (!mine.length && !hand) box.append(el('p', 'tank-empty', t('fridge.nothing')));
    for (const [e, i] of mine) box.append(entryRow(e, '➕ ' + t('table.put'), () => done(store.putFromBag(key, game.bag, i))));
  }
  function open(it) { at = it; box.hidden = false; render(); }
  function close() { at = null; box.hidden = true; }
  function away(p) { if (at && (!tables().includes(at) || Math.hypot(p.x - at.x, p.z - at.z) > Math.max(...furnitureById(at.id).size) / 2 + 1.6)) close(); }
  // The room was built again (a piece moved, or the host's layout came): the same table, if it is still there.
  function relook() {
    if (!at) return;
    at = tables().find((i) => i.id === at.id && Math.hypot(i.x - at.x, i.z - at.z) < 0.05) || null;
    if (at) render(); else close();
  }
  // A visitor ate from my table ([piece id, x, z, i, name]); who: their name. True if something was there.
  function eatBy([id, x, z, i, name], who) {
    if (theirs()) return false;
    const it = tables().find((o) => o.id === id && Math.hypot(o.x - x, o.z - z) < 0.05);
    if (!it) return false;
    const key = keyOf(it), rows = store.on(key).map(rowOf);
    const j = rows[i]?.[2] === name ? i : rows.findIndex((r) => r[2] === name); // (the table may have changed since they looked)
    if (j < 0 || !store.bite(key, j)) return false;
    shop.toast(t('table.guestAte', { who, name }));
    refill();
    if (at) render();
    game.onLayout?.();
    return true;
  }
  return { open, close, away, refill, relook, shelf, eatBy, has: (it) => shelf(it).length > 0, get empty() { return store.empty; } };
}
