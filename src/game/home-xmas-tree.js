// Decorate the mini Christmas tree at home (core/xmas-decor.js): a small
// sheet with the ornaments and light strings I have. Tap one to hang it or
// take it off: up to MAX_ORNAMENTS kinds of ornament and one light string.
// Loaded the first time the tree's button is tapped (game/decor.js treeAct).
import { ORNAMENTS, TREE_LIGHTS, MAX_ORNAMENTS, readDress, writeDress } from '../core/xmas-decor.js';
import { t, localName, getLanguage } from '../core/i18n.js';
import '../ui/panels.css';

export function createHomeXmasTree(game) {
  const { $, inventory, shop } = game;
  let sheet = null, tree = null, done = null;
  function build() {
    sheet = document.createElement('div');
    sheet.className = 'sheet xtree-panel';
    sheet.innerHTML = '<button class="sheet-x" aria-label="Close">✕</button><strong></strong><p class="fine"></p><div class="xtree-row" data-k="orn"></div><p class="fine xtree-sub"></p><div class="xtree-row" data-k="light"></div>';
    sheet.querySelector('.sheet-x').onclick = close;
    $('hud').append(sheet);
  }
  function close() { if (sheet) sheet.hidden = true; tree = null; }
  function set(next) {
    tree.dr = writeDress(next) || undefined;
    if (!tree.dr) delete tree.dr;
    done?.();
    paint();
  }
  function tap(id, light) {
    const d = readDress(tree.dr, (x) => inventory.has(x));
    if (light) d.light = d.light === id ? null : id;
    else if (d.orn.includes(id)) d.orn = d.orn.filter((x) => x !== id);
    else if (d.orn.length >= MAX_ORNAMENTS) return shop.toast(t('xmas.max', { n: MAX_ORNAMENTS }));
    else d.orn = [...d.orn, id];
    game.sfx?.pop?.();
    set(d);
  }
  function row(k, list, on, light) {
    const box = sheet.querySelector(`[data-k="${k}"]`);
    const have = list.filter(([id]) => inventory.has(id));
    box.replaceChildren(...have.map(([id, emoji, name]) => {
      const b = document.createElement('button');
      b.className = 'xtree-item' + (on(id) ? ' on' : '');
      b.textContent = emoji + ' ' + localName(name, getLanguage());
      b.onclick = () => tap(id, light);
      return b;
    }));
    if (!have.length) { const p = document.createElement('small'); p.textContent = t('xmas.none'); box.append(p); }
  }
  function paint() {
    if (!sheet || !tree) return;
    const d = readDress(tree.dr, (x) => inventory.has(x));
    sheet.querySelector('strong').textContent = '🎄 ' + t('xmas.dress');
    sheet.querySelector('p').textContent = t('xmas.ornaments', { n: MAX_ORNAMENTS });
    sheet.querySelector('.xtree-sub').textContent = t('xmas.lights');
    row('orn', ORNAMENTS, (id) => d.orn.includes(id), false);
    row('light', TREE_LIGHTS, (id) => d.light === id, true);
  }
  return {
    // it: the tree in the room ({ id, x, z, ry, dr }); onChange: rebuild and save the room.
    open(it, onChange) {
      if (!sheet) build();
      tree = it;
      done = onChange;
      sheet.hidden = false;
      paint();
    },
    close,
  };
}
