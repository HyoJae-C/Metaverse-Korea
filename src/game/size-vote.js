// The vote on Seongsu Square (Yozi 2026-12-26): which is better, the city's
// size until now or the new one? A board stands on the square while the vote
// is open (the server says so: core/size-vote.js); beside it the button opens
// the panel: the same places in both sizes, a way to walk the new size, and
// one vote for each account. After voting it shows the counts.
//
// Someone who went to walk the new size from here has a small button on the
// screen to vote or go back, wherever they are.
//
// Wherever you are, a card tells you about it once (Yozi 2026-12-26: "you'd
// never know if you don't know the board is there"): walk the new size, vote,
// or close. It uses the hint card's place (#info-hint), so it is never on top
// of another hint, and waits its turn: new players finish their first steps
// first. Answered or voted, it doesn't come again.
//
// game: { scene, hud, hint (#info-hint), fresh: just started playing,
// quiet(): nothing else is going on, at: [x, z, ry], clear(x, z): nothing stands there and
// it is off the roads, cloud, toast(msg), cull (core/far-cull.js), base }.
import * as THREE from 'three';
import { localName } from '../core/i18n.js';
import { makeNoticeBoard } from '../core/notice-board-model.js';
import { PEOPLE_K, QUARTER } from '../core/world-scale.js';
import { CHOICES, LocalSizeVote, SupabaseSizeVote, goTrial, markAsked, markTried, onTrial, wasAsked } from '../core/size-vote.js';
import { VOTE_TEXT } from '../ui/size-vote-text.js';
import '../ui/size-vote.css';

const ASK_NEAR = 120; // m: asks the server if the vote is open from this far
const REFRESH = 120; // s between looks while near
const CARD_AFTER = 4, CARD_AFTER_FRESH = 90; // s of quiet before the card (a new player: after the first steps)
const VIEWS = 2; // photos of each size (scripts/vote-photos.mjs)

const T = (key, vars = {}) => localName(VOTE_TEXT[key]).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
const el = (tag, cls = '', text = '') => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
const button = (cls, text, run) => { const b = el('button', cls, text); b.type = 'button'; b.onclick = run; return b; };

// The nearest place to [x, z] where the whole board and its reader fit.
export function boardPlace([x, z, ry], clear, k = 1) {
  const fits = (cx, cz) => [-1.5, -0.75, 0, 0.75, 1.5].every((s) => clear(cx + Math.cos(ry) * s * k, cz - Math.sin(ry) * s * k)) && clear(cx + Math.sin(ry) * 1.2 * k, cz + Math.cos(ry) * 1.2 * k);
  if (fits(x, z)) return [x, z];
  for (let r = 1; r <= 12; r++) for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2, cx = x + Math.sin(a) * r, cz = z + Math.cos(a) * r;
    if (fits(cx, cz)) return [cx, cz];
  }
  return [x, z];
}

export function createSizeVote(game) {
  const query = new URLSearchParams(globalThis.location?.search || ''), preview = query.get('sizevote') === '1';
  let cardOff = QUARTER || (query.has('debug') && !preview), calm = 0, known = false; // (test runs don't depend on whether the vote is open today)
  const [x, z] = boardPlace(game.at, game.clear, PEOPLE_K), ry = game.at[2];
  const read = { x: x + Math.sin(ry) * 1.2 * PEOPLE_K, z: z + Math.cos(ry) * 1.2 * PEOPLE_K };
  const photo = (choice, i) => `${game.base}assets/vote/${CHOICES[choice]}-${i + 1}.webp`;
  if (QUARTER) markTried();

  let backend = null;
  const store = () => {
    if (backend) return backend;
    if (preview) backend = new LocalSizeVote();
    else if (game.cloud?.status === 'cloud' && game.cloud.client && game.cloud.user) backend = new SupabaseSizeVote(game.cloud);
    return backend;
  };

  let st = { open: false, mine: null, counts: null }, board = null, wait = 0, busy = false, pick = null, sheet = null, chip = null;

  function build() {
    board = makeNoticeBoard('🗳️ 크기 투표', '#7a5ad6'); // (signs in Korean, like the other boards)
    // The two sizes side by side, over the pinned notes.
    const loader = new THREE.TextureLoader();
    CHOICES.forEach((_, i) => {
      const map = loader.load(photo(i, 0));
      map.colorSpace = THREE.SRGBColorSpace;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1.08, 1.08), new THREE.MeshLambertMaterial({ map }));
      m.position.set(i ? 0.57 : -0.57, 1.55, 0.06);
      board.add(m);
    });
    board.position.set(x, 0, z);
    board.rotation.y = ry;
    board.scale.setScalar(PEOPLE_K);
    game.scene.add(board);
    game.cull?.add(board);
  }

  async function refresh() {
    const r = await store().state();
    if (r.error) return;
    st = r;
    known = true;
    if (st.open && !board) build();
    if (QUARTER && st.open && !chip) addChip(); // (came by a link)
    if (!st.open && board) { // it has ended: the board goes
      game.scene.remove(board);
      board = null;
    }
  }

  function close() { if (sheet) sheet.hidden = true; }
  function open() {
    if (!sheet) {
      sheet = el('div', 'sheet board-panel size-vote');
      sheet.setAttribute('role', 'dialog');
      game.hud.append(sheet);
    }
    pick = null;
    sheet.hidden = false;
    render();
    if (store()) refresh().then(() => { if (!sheet.hidden && !busy) render(); }).catch(() => {}); // (fresh counts)
  }

  function card(i, total) {
    const voted = st.mine != null;
    const c = voted ? el('div', 'size-vote-card') : button('size-vote-card', '', () => { pick = i; render(); });
    if (!voted) c.setAttribute('aria-pressed', String(pick === i));
    c.classList.toggle('on', (voted ? st.mine : pick) === i);
    c.append(el('b', '', T(CHOICES[i])));
    for (let v = 0; v < VIEWS; v++) {
      const img = el('img');
      img.src = photo(i, v);
      img.alt = '';
      c.append(img);
    }
    if (st.counts) {
      const share = total ? Math.round((st.counts[i] / total) * 100) : 0;
      const bar = el('div', 'size-vote-bar'), fill = el('i');
      fill.style.width = share + '%';
      bar.append(fill);
      c.append(bar, el('b', '', `${share}%`));
    }
    c.append(el('small', '', T(CHOICES[i] + 'About')));
    if (voted && st.mine === i) c.append(el('span', 'size-vote-mine', '✓ ' + T('mine')));
    return c;
  }

  function render() {
    const x = button('sheet-x', '✕', close);
    x.setAttribute('aria-label', 'Close');
    const voted = st.mine != null, total = (st.counts || []).reduce((a, b) => a + b, 0);
    const cards = el('div', 'size-vote-cards');
    cards.append(...CHOICES.map((_, i) => card(i, total)));
    const parts = [x, el('strong', 'wallet-title', '🗳️ ' + T(voted ? 'thanks' : 'title'))];
    if (st.open || voted) {
      if (!voted) parts.push(el('p', 'fine', T('how')));
      parts.push(cards);
    } else parts.push(el('p', 'board-empty', T('closed')));
    if (st.counts) parts.push(el('small', 'fine mid', T('total', { n: total })));
    if (st.open && !voted && pick != null) {
      const go = button('primary', busy ? '…' : T('go', { name: T(CHOICES[pick]) }), vote);
      go.disabled = busy;
      parts.push(go, el('small', 'fine mid', T('once')));
    }
    // Walk the new size, or go back.
    if (QUARTER) parts.push(button('chip', '↩️ ' + T('back'), () => goTrial(false)));
    else if (st.open) parts.push(button('chip', '🚶 ' + T('try'), () => goTrial(true)));
    if (QUARTER || st.open) parts.push(el('small', 'fine mid', T('reload')));
    sheet.replaceChildren(...parts);
  }

  async function vote() {
    if (busy || pick == null || !store()) return;
    busy = true;
    render();
    const r = await store().vote(pick).catch(() => ({ error: 'network' }));
    busy = false;
    if (r.error) game.toast(T(r.error === 'closed' ? 'closed' : 'failed'));
    else st = r;
    render();
    sheet.scrollTop = 0;
  }

  // Came to the new size from the vote: a way back, always on the screen.
  function addChip() {
    chip = button('chip size-vote-chip', '🗳️ ' + T('chip'), open);
    game.hud.append(chip);
  }
  if (onTrial()) addChip();

  // The card. The info centre's hint (ℹ️) gives way to it, other hints don't;
  // a new player reads that one first.
  const hintFree = () => game.hint.hidden || (!game.fresh && !!game.hint.firstChild?.textContent.startsWith('ℹ️'));
  function showCard() {
    cardOff = true; // (once a visit, answered or not)
    const answer = (run) => () => { markAsked(); game.hint.hidden = true; run?.(); };
    const actions = el('div', 'order-actions');
    actions.append(button('primary', '🚶 ' + T('try'), answer(() => goTrial(true))), button('chip', '🗳️ ' + T('vote'), answer(open)), button('chip', T('close'), answer()));
    game.hint.replaceChildren(el('p', '', '🗳️ ' + T('ask')), actions, el('p', 'fine', T('where')));
    game.hint.hidden = false;
  }
  function cardTurn(dt) {
    if (cardOff || !known) return;
    if (!st.open || st.mine != null || wasAsked()) { cardOff = true; return; }
    calm = game.quiet() && hintFree() ? calm + dt : game.fresh ? calm : 0;
    if (calm >= (game.fresh ? CARD_AFTER_FRESH : CARD_AFTER) && game.quiet() && hintFree()) showCard();
  }

  const near = (p, r) => Math.hypot(p.x - read.x, p.z - read.z) < r;
  return {
    get open() { return !!sheet && !sheet.hidden; },
    close,
    act(p) {
      if (!board || !near(p, 1.8)) return null;
      return { key: 'size-vote:' + (st.mine ?? ''), label: '🗳️ ' + T(st.mine == null ? 'act' : 'result'), run: open };
    },
    // Each frame on the street (on: not in a room).
    update(dt, p, on) {
      if (on) cardTurn(dt);
      if ((wait -= dt) > 0 || !on || busy || !(chip || near(p, ASK_NEAR) || (!known && (QUARTER || !cardOff))) || !store()) return;
      wait = REFRESH;
      refresh().catch(() => {});
    },
    state: () => ({ ...st, at: [read.x, read.z, ry], shown: !!board, trial: !!chip }),
  };
}
