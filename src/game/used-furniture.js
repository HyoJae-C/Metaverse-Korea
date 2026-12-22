// Hwanghak Used Furniture (황학 중고가구, stores.json "usedFurniture") by
// Dongmyo, Yozi 2026-12-03: sell home pieces you don't use, buy the ones
// others sold. Rules in core/used-furniture.js; the panel is the vintage
// shops' (ui/resale-ui.js) with its own words. Loaded when first opened.
//
// game: { root, wallet, inventory, receipts, items, stores, shop, sfx,
// refreshWallet, refreshItems, labelDecor, newOpId, say, ask } plus
// `interior` and `clerk` as getters.
import { ResaleUI } from '../ui/resale-ui.js';
import { L } from '../ui/pocha-ui.js';
import { t } from '../core/i18n.js';
import { UsedRack, USED_PCT } from '../core/resale.js';
import { opIdFor } from '../core/wallet.js';
import { canHaveMany } from '../core/inventory.js';
import { furnitureById } from '../core/furniture.js';
import { restock } from './used-furniture-room.js';
import { placedCounts, sellableFurniture, spareReceipt, furniturePrices, furnitureRackRows } from '../core/used-furniture.js';

export function createUsedFurnitureUi(game) {
  const { wallet, inventory, receipts, items } = game;
  const rack = new UsedRack(wallet);
  const prices = furniturePrices(game.stores());
  let busy = false;
  const thanks = () => game.clerk && game.say(game.clerk, ['감사합니다!', 'gamsahamnida!', t('usedf.thanks')]);

  async function sell(r) {
    if (busy) return;
    busy = true;
    try {
      const it = items[r.id];
      // Count again: the home or the closet may have changed since the list was drawn.
      const row = sellableFurniture({ inventory, items, receipts, placed: placedCounts(globalThis.localStorage, furnitureById), canHaveMany, pct: wallet.resellPct }).find((x) => x.id === r.id);
      const rc = spareReceipt(receipts, r.id);
      if (!it || !row?.spare || !rc) return t('usedf.atHome');
      const note = { name: it.name, at: game.interior?.store.name };
      // A fixed id per purchase: asking again (a retry, a second tap) never pays twice.
      const op = await opIdFor('resell:' + r.id + ':' + (rc.op || (rc.bn || '') + ':' + rc.i) + ':' + rc.paid).catch(() => game.newOpId());
      const res = await wallet.resell({ id: op, n: row.coins, ref: rc.op, bn: rc.bn, paid: rc.paid, note });
      if (!res.ok) {
        if (res.why === 'noref') { receipts.forgetCopy(r.id, rc.i); return t('usedf.noref', { name: L(it.name) }); }
        return t(res.why === 'closed' ? 'usedf.closed' : 'used.offline');
      }
      // Paid (or sold before): only now does it leave.
      inventory.remove(r.id);
      receipts.forgetCopy(r.id, rc.i);
      if (res.n > 0) rack.add(op, r.id).then(() => restock()).catch(() => {}); // on the stock for others (and the shop floor)
      game.refreshWallet();
      game.labelDecor?.();
      game.refreshItems?.();
      game.sfx.pop?.();
      const msg = t('usedf.sold', { n: res.n });
      game.shop.toast(msg);
      thanks();
      return msg;
    } finally { busy = false; }
  }

  async function buy(row) {
    const it = items[row.item];
    if (!it || busy || !inventory.canAdd(row.item)) return null;
    busy = true;
    try {
      const op = game.newOpId();
      const note = { name: it.name, at: game.interior?.store.name };
      const res = await rack.buy(row, op, note);
      if (!res.ok) {
        if (res.why === 'gone') { await rack.browse(); return t('used.gone'); }
        if (res.why === 'poor') return t('pet.noCoins', { n: Math.max(0, row.price - wallet.coins) });
        return t(res.why === 'closed' ? 'used.closed' : 'used.offline');
      }
      inventory.addCopy(row.item);
      // Its receipt: it can come back here (a share of what I paid) like any piece.
      receipts[inventory.count(row.item) > 1 ? 'recordCopy' : 'record'](row.item, res.n, op, note);
      game.refreshWallet();
      game.labelDecor?.();
      game.refreshItems?.();
      game.sfx.pop?.();
      const msg = t('usedf.bought');
      game.shop.toast(msg + ' ' + (it.emoji || '🪑') + ' ' + L(it.name));
      await rack.browse();
      restock().catch(() => {}); // (one fewer on the floor)
      return msg;
    } finally { busy = false; }
  }

  return new ResaleUI({
    root: game.root,
    pct: () => wallet.resellPct,
    list: () => sellableFurniture({ inventory, items, receipts, placed: placedCounts(globalThis.localStorage, furnitureById), canHaveMany, pct: wallet.resellPct }),
    wearing: () => false,
    onSell: sell,
    rack: () => (wallet.server && rack.rows ? { pct: USED_PCT, rows: furnitureRackRows(rack.rows, items, prices, canHaveMany, (id) => inventory.canAdd(id)) } : null),
    onOpen: () => rack.browse(),
    onBuy: buy,
    ask: game.ask,
    words: {
      title: () => '🪑 ' + t('usedf.title'),
      rule: (p) => t('usedf.rule', { p }),
      empty: () => t('usedf.empty'),
      closed: () => t('usedf.closed'),
      note: (r) => ' · ' + t('usedf.paid', { n: r.paid }) + (r.home ? ' · ' + t('usedf.home', { n: r.home }) : ''),
      sell: (r) => (r.spare ? t('usedf.sell', { n: r.coins }) : t('usedf.inUse')),
      can: (r) => r.spare > 0,
      emoji: '🪑',
      rackTitle: () => '🛋️ ' + t('usedf.rack'),
      rackRule: (p) => t('usedf.rackRule', { p }),
      rackEmpty: () => t('usedf.rackEmpty'),
      have: () => t('usedf.full'),
    },
  });
}
