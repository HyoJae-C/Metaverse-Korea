// The profile card (Yozi 2026-12-17: no level on name tags; "프로필 카드 만드는
// 것도 하고", the simple draft): tap someone's name tag, body or chat name and
// the person menu shows a hopae with their name (its look follows their post,
// "호패마다 디자인 다르면"), their face, name tag, status message (friends only),
// level and post, this week's title, a high-five and the friend button, with
// block and report kept small at the bottom. The server answers what only it
// knows (supabase/150_player_level.sql, player_card): level, face, status.
// Loaded the first time a card opens (game/chat.js).
import { t, localName } from '../core/i18n.js';
import { styleNameTag } from '../core/emblems.js';
import { sanitizeLook } from '../data/appearance.js';
import { FACES, ME, faceOf } from '../core/friends.js';
import { bandOf, hopaeOf, hopaeFont, titleOf } from '../core/player-level.js';

const $ = (id) => document.getElementById(id);
let shown = 0; // which opening the answers belong to (a later tap wins)

// game: { others, wallet, shop, hi5(o), hi5Near(id) }; portrait(look) → Promise of a picture URL
export function fillPersonCard(id, name, game, portrait) {
  const n = ++shown;
  const p = id ? game.others?.players?.get(id) : null;
  styleNameTag($('person-name'), name, sanitizeLook(p?.look || {}));
  // The hopae: the plate of their post with the name on it. Until the server
  // says their level (or with no server) it is the first plate.
  const hopae = $('person-hopae');
  const plate = (lv) => {
    const h = hopaeOf(lv);
    const img = hopae.querySelector('img');
    hopae.className = 'pc-plate' + (h.dark ? ' dark' : '');
    $('person-hname').textContent = name;
    $('person-hname').style.fontSize = hopaeFont(name) + 'cqw';
    $('person-hname').style.inset = h.inset;
    img.onload = () => { if (n === shown) hopae.classList.add('on'); };
    if (img.getAttribute('src') === h.src && img.complete) hopae.classList.add('on');
    else img.src = h.src;
  };
  hopae.className = 'pc-plate';
  const face = $('person-face');
  face.replaceChildren(faceOf(null));
  const status = $('person-status');
  status.hidden = true;
  const lv = $('person-lv');
  lv.hidden = true;
  const note = $('person-note');
  note.hidden = true;
  // This week's title, as their name tag shows it (only once the server said they have it).
  const chips = $('person-chips');
  const ttl = p?.tag?.querySelector('.tag-title')?.textContent;
  chips.replaceChildren();
  if (ttl) { const s = document.createElement('span'); s.textContent = ttl; chips.append(s); }
  chips.hidden = !ttl;
  // High five: both press it next to each other (core/together.js).
  const hi = $('person-hi5');
  hi.hidden = !(id && p && game.hi5);
  hi.textContent = '🙌 ' + t('pc.hi5');
  hi.onclick = () => {
    if (!game.hi5Near?.(id)) { game.shop?.toast(t('pc.closer', { name })); return; }
    $('person-menu').hidden = true;
    game.hi5({ id, name });
  };
  const client = game.wallet?.server ? game.wallet.client : null;
  if (!client) { plate(1); return; }
  Promise.resolve(client.rpc('player_card', { p_name: name })).then((res) => {
    const d = res?.error ? null : res?.data;
    if (n !== shown) return;
    if (!d || typeof d !== 'object') { plate(1); return; }
    if (Object.hasOwn(FACES, d.face)) face.replaceChildren(FACES[d.face]);
    else if (d.face === ME && d.look && portrait) {
      portrait(d.look).then((url) => {
        if (n !== shown || !url) return;
        const img = document.createElement('img');
        img.src = url;
        img.alt = '';
        face.replaceChildren(img);
      }).catch(() => {});
    }
    if (typeof d.status === 'string' && d.status.trim()) { status.textContent = '“' + d.status.trim().slice(0, 20) + '”'; status.hidden = false; }
    const l = Math.floor(Number(d.lv));
    if (l >= 1 && l <= 1000) {
      plate(l);
      const b = bandOf(l);
      const big = lv.querySelector('b');
      big.textContent = 'Lv ' + l;
      big.style.background = b.c;
      big.style.color = b.ink;
      lv.querySelector('span').textContent = t('level.rank.' + titleOf(l).id);
      lv.hidden = false;
      // What that post was, in a line (data/rank-notes.js).
      import('../data/rank-notes.js').then((m) => {
        const words = m.RANK_NOTES[titleOf(l).id];
        if (n !== shown || !words) return;
        note.textContent = localName(words);
        note.hidden = false;
      }).catch(() => {});
    } else plate(1);
  }).catch(() => { if (n === shown) plate(1); });
}
