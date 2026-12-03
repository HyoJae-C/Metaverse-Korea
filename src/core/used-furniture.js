// Hwanghak Used Furniture (황학 중고가구) by Dongmyo: sell home pieces you
// don't use, buy the ones others sold. No DOM, so it can be unit-tested.
//
// The same server rules as the vintage shops' clothes (core/resale.js,
// supabase/017_resale.sql and 034_player_market.sql): the shop pays
// wallet_settings.resell_pct of what that copy cost, from the server's own
// ledger, and what it buys goes on the shared second-hand stock for anyone
// to buy at used_buy_pct of the new price. Nothing new on the server.
//
// Only pieces that can be owned more than once (inventory.canHaveMany): not
// fish tanks, the fridge, washer, microwave or big TVs, whose fish, food and
// mounting are kept per kind. Only spare copies: a piece standing in the
// home must be put away first (Decorate), so selling never changes a room.
import { resaleCoins } from './resale.js';

// How many of each item stand in my homes: { item id: n }. byId(piece id) →
// its furniture definition ({ item }), as core/furniture.js furnitureById.
export function placedCounts(storage, byId) {
  const out = {};
  let keys = [];
  try { keys = Array.from({ length: storage?.length || 0 }, (_, i) => storage.key(i)).filter((k) => k?.startsWith('mk.home.')); } catch { return out; }
  for (const k of keys) {
    let list;
    try { list = JSON.parse(storage.getItem(k) || '[]'); } catch { continue; }
    if (!Array.isArray(list)) continue;
    for (const p of list) {
      const item = byId(Array.isArray(p) ? p[0] : p?.id)?.item;
      if (item) out[item] = (out[item] || 0) + 1;
    }
  }
  return out;
}

// The receipt of one spare copy (the newest): { paid, op, bn, i } with i its
// place among the item's receipts (0: the first). Null when it has none.
export function spareReceipt(receipts, id) {
  const r = receipts.get(id);
  if (!r) return null;
  const more = r.more || [];
  if (more.length) { const m = more[more.length - 1]; return { paid: m.paid, op: m.op, bn: m.bn, i: more.length }; }
  return { paid: r.paid, op: r.op, bn: r.bn, i: 0 };
}

// What I could sell here: owned pieces with a receipt, as [{ id, paid,
// coins, spare, home }] (spare: copies not standing at home, the ones that
// can go; home: copies standing at home). Pieces whose copies are all at
// home are listed too (spare 0), so the player sees why.
export function sellableFurniture({ inventory, items, receipts, placed = {}, canHaveMany, pct }) {
  const out = [];
  for (const id of inventory.list()) {
    if (!(items[id]?.furniture || items[id]?.lamp) || !canHaveMany(id)) continue;
    const rc = spareReceipt(receipts, id);
    if (!rc || !(rc.paid > 0)) continue;
    // Copies that have a receipt; copies without one (a prize, a code) stay.
    const owned = Math.min(inventory.count(id), receipts.copies(id));
    const home = placed[id] || 0;
    const spare = Math.max(0, Math.min(owned, inventory.count(id) - home));
    const coins = resaleCoins(rc.paid, pct);
    if (coins > 0) out.push({ id, paid: rc.paid, coins, spare, home });
  }
  return out.sort((a, b) => (b.spare > 0) - (a.spare > 0) || b.coins - a.coins);
}

// The new price of each home piece from the shops (stores.json products):
// { item id: won }. The second-hand stock only shows a piece at this price,
// so a sale can't pass off one piece as another.
export function furniturePrices(stores) {
  const out = {};
  for (const s of stores || []) for (const p of s.products || []) if (p.furniture && p.price > 0 && !(p.furniture in out)) out[p.furniture] = p.price;
  return out;
}

// Rows of the shared second-hand stock this shop shows: home pieces at
// their real new price. canAdd(id): may I have one more?
export const furnitureRackRows = (rows, items, prices, canHaveMany, canAdd = () => true) => (rows || [])
  .filter((r) => (items[r?.item]?.furniture || items[r?.item]?.lamp) && canHaveMany(r.item) && prices[r.item] > 0 && r.list === prices[r.item] && r.n > 0 && r.price > 0)
  .map((r) => ({ item: r.item, list: r.list, price: r.price, n: r.n, have: !canAdd(r.item) }));

// Home pieces that can go on a Potato Market mat: a spare copy each, priced
// from its new price, as [{ id, paid, list, rc }] (core/market.js listable).
export function matPieces({ inventory, items, receipts, placed = {}, canHaveMany, prices }) {
  return sellableFurniture({ inventory, items, receipts, placed, canHaveMany, pct: 100 })
    .filter((r) => r.spare > 0 && prices[r.id] > 0)
    .map((r) => ({ id: r.id, paid: r.paid, list: prices[r.id], rc: spareReceipt(receipts, r.id) }));
}
