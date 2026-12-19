// 「웃음이 남은 자리」, chapter 2's play: the moving seats, the painted
// peonies, the mushroom's two sides (rules: core/escape-cheshire-garden.js;
// places: core/escape-cheshire-scene.js). Part of
// escape-cheshire-ui.js, which gives its own tools (x).
import { DOOR_SEAT, seatsAtFirst, ring, free } from '../core/escape-cheshire-garden.js';

// The seats before the cat came: its one visit brings them to seatsAtFirst.
const BEFORE = { at: [1, 0, 4], cups: [true, true, true, true, true], leaf: 0 };

export function gardenPlay(x) {
  const { api, T, B, D, has, done, clue, sfx, say, caption, look, turn, dist, button, row, hint, el } = x;
  const L = () => api.layout();
  const view = (d, p) => x.view(d, p);

  // --- the seats ------------------------------------------------------------------------------
  let busy = false;
  const tea = () => clue().tea || seatsAtFirst();
  function toYard() { const q = L().yardIn; turn(false, q.x, q.z, Math.PI, { before: () => { const b = B(); if (!D().catYard && !has(done(), 3)) b.seats(BEFORE, { now: true }); else b.seats(tea(), { now: true }); }, then: () => say('ui.inside') }); }
  function catComes(b) {
    const d = D();
    d.catYard = busy = true;
    const gone = { ...BEFORE, cups: BEFORE.cups.map((c, i) => c && i !== DOOR_SEAT) };
    const end = () => { if (!busy) return; busy = false; d.yardSeen = true; b.broken(false); d.tea = JSON.stringify(tea()); b.seats(tea()); b.smile(3, !has(done(), 3)); };
    b.catYard({ tell: (ev) => {
      if (ev === 'seen') { look(-4, -79.5); view(7, 0.4); sfx('ghostly'); caption('ui.yard1'); }
      if (ev === 'cup') { look(0, -81); b.broken(true); b.knock(); b.seats(gone); sfx('tock', true); caption('ui.yard2'); }
      if (ev === 'gong') { b.seats(ring(gone), { stroke: true }); sfx('bigBell', 0.45); caption('ui.yard3', 4600); }
      if (ev === 'in') { b.smile(3, true); sfx('reveal'); caption('ui.yard4', 3600); }
    }, done: () => setTimeout(() => { // (a new cup there, and the next stroke has somebody in that place again)
      if (B() !== b || !api.playing()) { busy = false; return; }
      b.seats({ ...ring(gone), cups: BEFORE.cups }); sfx('tock'); caption('ui.yard5', 4200);
      setTimeout(() => { if (B() === b) { b.seats(tea(), { stroke: true }); sfx('bigBell', 0.45); } end(); }, 3000);
    }, 1400) });
    setTimeout(end, 32000); // (however the cat fared, the table is mine again)
  }
  async function strike(b) {
    if (busy) return;
    busy = true;
    const was = tea();
    const r = await api.act('ring');
    busy = false;
    if (r.error) return;
    const now = r.right ? ring(was) : tea();
    D().tea = JSON.stringify(now);
    b.seats(now, { stroke: true }); sfx('bigBell', 0.45);
    if (!r.right) setTimeout(() => { if (B() === b) caption(now.leaf ? 'ui.leaf' + now.leaf : was.leaf ? 'ui.leafShut' : 'ui.moved', 3600, true); }, 1100);
  }
  async function cup(b, what, seat) {
    const r = await api.act(what, { seat });
    if (r.error) return;
    D().tea = JSON.stringify(tea());
    b.seats(tea()); sfx('tock', true);
    caption(what === 'cup' ? 'ui.cupTaken' : 'ui.cupBack', 3000, true);
  }
  const TALK = ['yhat1', 'yhare1', 'yhat2', 'yhare2', 'yhat3', 'ymouse1'];
  function yardAction(p, b, l) {
    if (has(done(), 3) && dist(p, l.screen) < 3.6 && p.z < -79.5) return { key: 'ch-fold', label: '🌿 ' + T('ui.pass'), run: () => { const q = l.gardenIn; D().passed = true; api.game.warp(q.x, q.z, Math.PI); look(0, -100); sfx('reveal'); } };
    if (b.catOn || busy) return null;
    if (dist(p, l.gong) < 1.7) return has(done(), 3) ? null : { key: 'ch-gong', label: '🔔 ' + T('ui.strike'), run: () => strike(b) };
    const s = tea();
    let best = -1, bd = 1.25;
    l.seats.forEach((q, i) => { const e = dist(p, q); if (e < bd) { bd = e; best = i; } });
    if (best >= 0 && !has(done(), 3)) {
      if (!free(s, best)) return { key: 'ch-sit' + best, label: '💬 ' + T('ui.talk'), run: () => { const g = s.at.indexOf(best); sfx('pop'); if (g === 2) b.wakeMouse(); caption('ui.' + (g === 2 ? 'ymouse1' : (g ? 'yhare' : 'yhat') + ((D().yt = (D().yt || 0) + 1) % 2 + 1)), 5200, true); } };
      if (!s.cups[best]) return { key: 'ch-put' + best, label: '🍵 ' + T('ui.cupPut'), run: () => cup(b, 'putcup', best) };
      if (!s.cups.includes(false)) return { key: 'ch-take' + best, label: '🍵 ' + T('ui.cupTake'), run: () => cup(b, 'cup', best) };
      return { key: 'ch-full', label: '🍵 ' + T('ui.cupTake'), run: () => say('ui.sideFull') };
    }
    const seen = api.inspect(p, (q) => q.id === 'sundial' || (q.id === 'smile3' && D().yardSeen && !has(done(), 3)));
    if (seen) return seen;
    return dist(p, { x: 0, z: -80.2 }) < 3.6 ? { key: 'ch-ytalk', label: '🎩 ' + T('ui.talk'), run: () => { sfx('pop'); caption('ui.' + TALK[D().ytalk = ((D().ytalk ?? -1) + 1) % TALK.length], 5200, true); } } : null;
  }

  // --- the peonies ------------------------------------------------------------------------------------
  const GARDENERS = ['card1', 'card2', 'card3'];
  function rowAction(p, b, l) {
    const S = b.S2;
    if (dist(p, l.well) < 1.9) {
      if (S.dip !== 'full') return { key: 'ch-dip', label: '💧 ' + T('ui.scoop'), run: () => { S.dip = 'full'; sfx('splash'); } };
      return { key: 'ch-undip', label: '💧 ' + T('ui.dipBack'), run: () => { S.dip = null; sfx('tock'); } };
    }
    let i = -1, bd = 1.5;
    l.trees.forEach((q, k) => { const e = Math.hypot(p.x - q.x, (p.z - q.z) * 0.6); if (e < bd) { bd = e; i = k; } });
    if (i >= 0 && p.z > l.rowZ && !has(done(), 4)) {
      if (S.dip === 'full') return { key: 'ch-wash' + i, label: '💧 ' + T('ui.wash'), run: async () => {
        S.dip = 'empty'; sfx('splash');
        const r = await api.act('wash', { tree: i });
        if (r.error) return;
        D().wet = JSON.stringify(clue().wet); b.know(clue().white, false); b.wash(i);
        caption(clue().white === i ? 'ui.runs' : 'ui.stays', 4200, true);
      } };
      if (S.dip) return { key: 'ch-nohands', label: '🌺 ' + T('ui.shove'), run: () => say('ui.handFull') };
      return { key: 'ch-shove' + i, label: '🌺 ' + T('ui.shove'), run: async () => {
        D().shoved = true;
        const r = await api.act('shove', { tree: i });
        if (r.error || r.right) return;
        b.shake(i); sfx('bump'); caption('ui.rooted', 4200, true);
      } };
    }
    if (S.dip === 'empty') return { key: 'ch-drop', label: '💧 ' + T('ui.dipDown'), run: () => { S.dip = null; sfx('tock'); } };
    if (S.dip) return { key: 'ch-pour', label: '💧 ' + T('ui.wash'), run: () => { S.dip = 'empty'; sfx('splash'); say('ui.wetGround'); } }; // (poured wherever I stand)
    return api.inspect(p, (q) => ['prints', 'sign'].includes(q.id)) || (Math.abs(p.z - (l.rowZ + 1.25)) < 2.6 && Math.abs(p.x) < 4.4 ? { key: 'ch-card', label: '🖌️ ' + T('ui.talkCard'), run: () => { sfx('pop'); caption('ui.' + GARDENERS[D().card = ((D().card ?? -1) + 1) % 3], 5200, true); } } : null);
  }

  // --- the mushroom ---------------------------------------------------------------------------------------
  function breakOff(side) { D()[side] = true; sfx('pop'); api.toast('🍄 ' + T('item.' + side)); }
  function eat(side) {
    const b = B(), d = D(), l = L();
    api.close();
    if (!['garden', 'grass', 'wall'].includes(b.zone) || (b.zone === 'garden' && api.atMe().z > l.rowZ - 1)) { say('ui.keepIt'); return; }
    if ((side === 'left') === !!d.small) { sfx('pop'); say(d.small ? 'ui.smallEnough' : 'ui.largeEnough'); return; }
    sfx('pop');
    if (side === 'left') {
      const q = b.S2.onWall ? l.wallIn : l.grassIn;
      d.tasted = true;
      turn(true, q.x, q.z, Math.PI, { before: () => { d.onWall = b.S2.onWall; b.S2.onWall = false; }, then: () => say(d.onWall ? 'ui.smallWall' : 'ui.smallGrass') });
    } else if (b.zone === 'wall') turn(false, l.wallEnd, l.wallTop.z, Math.PI / 2, { before: () => { b.S2.onWall = true; } });
    else turn(false, l.mushroom.x + 1.8, l.mushroom.z + 1.4, Math.PI);
  }
  function climbWall(b, l) { b.S2.onWall = true; api.game.warp(l.wallTop.x, l.wallTop.z, Math.PI / 2); sfx('tock', true); look(6, l.wallTop.z); }
  function backAction(p, b, l) {
    const d = D();
    if (b.S2.onWall) {
      if (p.x > l.wallEnd - 1.2) return { key: 'ch-hole', label: '🔍 ' + T('ui.hole'), run: () => { sfx('bump'); say('ui.holeSmall'); } };
      return { key: 'ch-down', label: '🧱 ' + T('ui.down'), run: () => { b.S2.onWall = false; api.game.warp(l.jars.x + 1.6, l.jars.z + 1.3, 0); sfx('tock', true); } };
    }
    if (b.catOn) return null;
    if (dist(p, l.mushroom) < 2) {
      const side = d.left && d.right ? null : d.left ? 'right' : d.right ? 'left' : p.x <= l.mushroom.x ? 'left' : 'right';
      if (side) return { key: 'ch-' + side, label: '🍄 ' + T(side === 'left' ? 'ui.breakLeft' : 'ui.breakRight'), run: () => breakOff(side) };
    }
    if (dist(p, l.jars) < 1.9) return { key: 'ch-jars', label: '🧱 ' + T('ui.up'), run: () => climbWall(b, l) };
    return api.inspect(p, (q) => ['mushroom', 'lattice'].includes(q.id));
  }
  function grassAction(p, b, l) {
    const d = D();
    if (dist(p, l.worm) < 3) return { key: 'ch-worm', label: '🐛 ' + T('ui.talkWorm'), run: () => { sfx('pop'); d.worm = ((d.worm ?? -1) + 1) % 3; caption('ui.worm' + (d.worm + 1), 5600, true); } };
    if (!d.right && dist(p, l.stem) < 3.2) return { key: 'ch-right', label: '🍄 ' + T('ui.breakRight'), run: () => breakOff('right') };
    return null;
  }
  function wallAction(p, b, l) { return p.z < l.gate.z + 3 && !b.catOn ? { key: 'ch-gate', label: '✨ ' + T('ui.gate'), run: () => api.act('gate', { small: true, wall: true }) } : null; }

  return {
    toYard,
    actions: { yard: yardAction, garden: (p, b, l) => (p.z > l.rowZ - 0.4 ? rowAction : backAction)(p, b, l), grass: grassAction, wall: wallAction },
    holds: {
      smile3: () => [row(button('primary', '🐾 ' + T('ui.again'), () => { api.close(); if (!busy) { const b = B(); b.seats(BEFORE); b.smile(3, false); setTimeout(() => catComes(b), 1500); } }))],
      smile4: () => [row(button('primary', '🐾 ' + T('ui.again'), () => { api.close(); look(0, -113); B().catWall({ ghost: true }); }))],
    },
    bag(item) {
      const d = D();
      for (const side of ['left', 'right']) if (d[side]) item('🍄', side, hint(T('item.piece.text')), row(button('primary', '😋 ' + T('ui.bite'), () => eat(side))));
      return !!(d.left || d.right);
    },
    // What the team has done, seen here too; and the cat's two visits.
    dress(b, c, d) {
      if (b.zone === 'yard' && !x.turning()) {
        if (!d.catYard && !has(done(), 3)) catComes(b);
        else if (!busy && c.tea && d.tea !== JSON.stringify(c.tea)) { const first = d.tea == null; d.tea = JSON.stringify(c.tea); b.seats(c.tea, { now: first, stroke: !first }); if (!first) sfx('tock'); }
      }
      if (c.wet) {
        const key = JSON.stringify(c.wet);
        b.know(c.white, has(done(), 4));
        if ((d.wet || '[]') !== key) { const had = JSON.parse(d.wet || '[]'); d.wet = key; for (const i of c.wet) if (!had.includes(i)) b.wash(i); }
      }
      if (b.zone === 'garden' && !x.turning()) {
        const p = api.atMe();
        if (!d.gardenSeen) { d.gardenSeen = true; caption('ui.garden1', 4600); }
        if (p.z < L().rowZ - 2.2 && !d.catWall && !b.S2.onWall) {
          d.catWall = true;
          b.S2.dip = null;
          b.catWall({ tell: (ev) => { if (ev === 'seen') { look(-5, -110); sfx('ghostly'); } if (ev === 'along') { look(1, -113); caption('ui.wall1'); } if (ev === 'in') { sfx('reveal'); caption('ui.wall2', 4600); b.smile(4, true); } } });
        }
      }
    },
    solved(k, mate) {
      const b = B();
      if (k === 3) { b.smile(3, false); if (b.zone === 'yard') { busy = false; b.seats({ ...tea(), leaf: 3 }); caption(mate ? 'ui.mateFold' : 'ui.foldOpen', 4200, true); } }
      if (k === 4) { b.know(clue().white, true); if (b.zone === 'garden') caption(mate && !D().shoved ? 'ui.matePeony' : 'ui.slides', 4600, true); }
    },
    finale(b, go) {
      b.smile(4, false); b.S2.onWall = false;
      const start = () => {
        look(0, -168); sfx('reveal', true);
        b.catLast({ tell: (ev) => { if (ev === 'says') { sfx('ghostly'); caption('ui.cat8', 5000); } } });
        const built = api.built();
        setTimeout(() => { if (api.built() === built) b.rabbitLast({ tell: (ev) => { if (ev === 'late') { sfx('tock'); caption('ui.rabbit3', 3200); } } }); }, 8600);
        go(14000);
      };
      const q = L().gate;
      if (b.zone === 'wall') { api.game.warp(0, q.z + 10, Math.PI); setTimeout(start, 150); } else { api.game.warp(0, q.z + 10, Math.PI); setTimeout(start, 500); }
    },
    hintProps(k) {
      const z = B()?.zone;
      if (k === 3) return z === 'yard' ? ['gong'] : [];
      if (k === 4) return z === 'garden' ? ['well'] : [];
      return z === 'garden' ? (D().left ? ['jars'] : ['mushroom']) : [];
    },
    el,
  };
}
