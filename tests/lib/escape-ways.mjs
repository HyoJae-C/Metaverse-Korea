// Each escape room's way through, for tests/lib/escape-windows.mjs: for every
// step the moves it takes, in turn, with the thing each is made at. A move a
// step needs but another step gives is listed under both: a hint for the one
// must then lead to the other.

const has = (d, k) => (d & (1 << k)) !== 0;
const load = async (id, NAME) => {
  const [R, U, C] = await Promise.all([import(`../../src/core/escape-${id}-rules.js`), import(`../../src/game/escape-${id}-ui.js`), import(`../../src/core/escape-${id}.js`)]);
  return { R, rules: R.rules, createUi: U.createUi, layout: C[NAME], props: C[NAME].props.map((q) => q.id) };
};

export const ROOMS = {
  async double() {
    const m = await load('double', 'DOUBLE_LAYOUT'), HIDE = ['bed2', 'bar2', 'plant2', 'bath2'];
    const NEXT = ['waydoor2', 'photos', 'rack', 'wig', 'door2', ...HIDE];
    const dark = (k) => [[k, 'curtain', 'curtain', { on: true }], [k, 'light', 'switch', { on: false }]];
    // (the photo, the memory and the recorder are the hand's and the bar's: 'bag')
    return { ...m, shut: (id, d, ex) => (/^g\d$/.test(id) ? !has(d, 6) : id === 'waydoor' ? !ex.at?.wardrobe : NEXT.includes(id) && !ex.door), way: (p) => [
      ...dark(0), [0, 'find', p.spot, { id: p.spot }],
      ...['chair', 'lamp', 'wardrobe'].map((piece) => [1, 'push', piece, { piece, to: p.was[piece] }]),
      [2, 'towel', 'towels', { i: p.ans[2] }],
      [3, 'door', 'waydoor', { hand: 'card' }], [3, 'take', 'photos', {}], [3, 'match', 'bag', { hand: 'photo', i: p.view }],
      [4, 'load', 'bag', {}], [5, 'load', 'bag', {}], [4, 'shot', 'bag', { t: p.slip * 4 + 2 }], [5, 'search', HIDE[p.hide], { i: p.hide }],
      [6, 'record', 'mydoor', { pts: Array.from({ length: 40 }, () => [-2.5, 1]) }], ...dark(6), [6, 'hide', 'waydoor2', { room: 'other' }],
      [7, 'accuse', 'g' + p.thief, { i: p.thief }],
    ] };
  },
  async masque() {
    const m = await load('masque', 'MASQUE_LAYOUT');
    const RACK = ['coats', 'coats2', 'coats3'];
    const UP = ['glasses', 'fans', 'glitter', 'planter', 'vipsofa'];
    return { ...m, shut: (id, d, ex) => (UP.includes(id) && !(ex.items || []).includes('gold')), way: (p, ex, done) => [
      [0, 'pocket', RACK[Math.floor(p.ans[0] / 3)], { i: p.ans[0] }],
      ...(done & 2 ? [] : [[1, 'wear', ['floor', 'waltz'], { kind: 'silver' }], [2, 'wear', 'tray', { kind: 'silver' }], [7, 'wear', ['floor', 'waltz'], { kind: 'silver' }]]), ...p.waltz.slice(ex.st || 0).map((cell) => [1, 'step', ['floor', 'waltz'], { cell }]),
      [2, 'take', 'tray', { what: 'tray' }], [2, 'serve', 'tower', { hand: 'tray', n: p.served }],
      [3, 'take', 'cake', { what: 'knife' }], [3, 'cut', 'cake', { hand: 'knife', tier: p.fans[0], slice: p.fans[1] }],
      [4, 'unlock', 'kdoor', { hand: 'key' }],
      [5, 'take', 'drawer', { what: 'g0' }], [5, 'take', 'planter', { what: 'g1' }], [5, 'take', 'stand', { what: 'g2' }],
      ...p.axles.map((g, at) => [5, 'place', 'gears', { hand: 'g' + g, at }]), [5, 'crank', 'gears', {}],
      [6, 'wind', 'cleat', { n: p.wraps }],
      ...p.waltz.slice(ex.st || 0).map((cell) => [7, 'step', ['floor', 'waltz'], { cell }]), [7, 'trace', 'glitter', {}],
      [8, 'search', 'table' + (p.table + 1), { i: p.table }],
      [9, 'fake', 'bag', { attr: p.fake }], [10, 'name', 'bag', { i: p.c }], ...[5, 7].filter(() => done & 2).map((k) => [k, 'wear', k === 5 ? 'planter' : 'glitter', { kind: 'gold' }]), [5, 'take', 'planter', { what: 'g1' }], [7, 'trace', 'glitter', {}], [11, 'accuse', 'guard', { hand: 'card', d: p.c }],
    ] };
  },
  async prison() {
    const m = await load('prison', 'PRISON_LAYOUT');
    const HALL = ['clock', 'guarddoor', 'keys', 'desk', 'manhole', 'monitors'];
    return { ...m, shut: (id, d, ex) => HALL.includes(id) && !ex.door, way: (p, ex) => [
      [0, 'grind', 'grind', { hand: 'spoon' }], [1, 'tile', 'tile', { hand: 'flat', at: p.ans[1] }], [2, 'dummy', 'bunk', { ...p.dummy }],
      ...[...Array(9)].map(() => [3, 'dig', 'dig', { hand: 'flat' }]), [4, 'way', 'pipes', { i: p.ans[4] }], [5, 'wear', 'uniforms', { i: p.ans[5] }], [6, 'cap', 'washer', {}],
      [7, 'carve', 'vise', { cuts: p.cuts }],
      [8, 'door', 'shopdoor', { hand: 'wkey' }], ...(ex.dressed ? [] : [[8, 'wear', 'uniforms', { i: p.ans[5] }]]), [8, 'sneak', 'guarddoor', {}],
      [9, 'hookkey', 'keys', { i: p.ans[9] }], [10, 'channel', 'sewer', { i: p.out }],
      [11, 'cap', 'washer', {}], [11, 'grapple', 'hooks', {}], [11, 'tie', 'bag', {}], [11, 'climb', 'wall', { hand: 'rope', i: p.dark }],
    ] };
  },
  async train() {
    const m = await load('train', 'TRAIN_LAYOUT');
    const IN1 = ['relay', 'power', 'lighttable', 'filmsafe', 'door2'], IN2 = ['repairlog', 'coupler', 'gatelog', 'roster', 'dispatch', 'mic'];
    return { ...m, shut: (id, d, ex) => (IN1.includes(id) && !ex.d1) || (IN2.includes(id) && !ex.d2), way: (p) => [
      [0, 'lock', 'terminal'], [1, 'lock', 'steelbox'], [2, 'tapes', 'recorder', { order: p.tapes }],
      ...[3, 4, 5].map((k) => [k, 'door1', 'door1', {}]), [3, 'tracks', 'relay', { path: p.path }], [4, 'power', 'power', { v: p.power }], [5, 'lock', 'filmsafe'],
      ...[6, 7].map((k) => [k, 'door2', 'door2', {}]), [6, 'cars', 'coupler', { order: p.order }], [7, 'roster', 'roster', { in: p.inside }],
      [8, 'dispatch', 'dispatch', { line: p.line, no: p.ans[5], car: p.order[0] }], [9, 'send', 'mic', { train: p.ans[1], people: p.people, purpose: 'rescue' }],
    ] };
  },
  async gangnam() {
    const m = await load('gangnam', 'GANGNAM_LAYOUT');
    return { ...m, way: (p, ex) => [
      [0, 'lock', 'desk'], ...['dial-temp', 'dial-hum'].map((id, spot) => [1, 'dial', id, { spot, value: Number(p.ans[1].slice(spot * 2, spot * 2 + 2)) }]).filter(([, , , a]) => !(ex.p1 || {})[a.spot]),
      [2, 'strips', 'trash', { order: p.ans[2].split('') }],
      ...p.board.mirrors.map((q, i) => [q, i]).filter(([q, i]) => !q.fixed && (ex.turns || p.board.start)[i] !== p.board.solution[i]).map(([, i]) => [3, 'turn', 'grid', { i }]),
      [4, 'lock', 'cabinet'], [5, 'lock', 'terminal'], ...(ex.rackOpen ? [] : [0, 1].filter((spot) => !(ex.p6 || {})[spot]).map((spot) => [6, 'handle', 'racks', { spot }])), [6, 'pick', 'racks', { shape: p.ans[6] }],
      [7, 'use', 'uv', { item: 'painting', target: 'uv' }], [8, 'cards', 'lotboard', { order: p.ans[8].split('') }], [9, 'lock', 'safe'],
      [10, 'pack', 'crate', {}], ...(ex.onStage ? [] : [0, 1].filter((spot) => !(ex.p10 || {})[spot]).map((spot) => [10, 'lift', 'crate', { spot }])), ...[0, 1, 2].map(() => [10, 'strike', 'lectern', {}]),
    ] };
  },
  async hongdae() {
    const m = await load('hongdae', 'HONGDAE_LAYOUT');
    const AT = ['keys', 'drums', 'guitar', 'mic'];
    return { ...m, way: (p, ex) => [
      [0, 'lock', 'lockers'], [1, 'keys', 'warmkeys', { notes: p.ans[1] }], [2, 'amp', 'amp', { v: p.ans[2] }], [3, 'faders', 'mixer', { up: p.ans[3] }], [4, 'cues', 'console', { order: p.ans[4] }],
      [5, 'lock', 'stagedoor'], [6, 'drums', 'drums', { hits: p.ans[6] }], [7, 'lights', 'lightboard', { rgb: p.ans[7] }], [8, 'mute', 'mon' + p.ans[8], { i: p.ans[8] }],
      ...((ex.enc || 0) < p.encore.length ? [[9, 'hit', AT, { part: p.encore[ex.enc || 0] }]] : AT.map((id, part) => [9, 'chord', id, { part }]).filter(([, , , a]) => !(ex.chord || {})[a.part])),
    ] };
  },
  async seongsu() {
    const m = await load('seongsu', 'SEONGSU_LAYOUT');
    return { ...m, level: 2, way: (p) => [
      [0, 'shelf', 'shelf', { order: p.shelf }], [1, 'register', 'register', {}], [1, 'lock', 'door1'], [2, 'pack', 'packing', { shapes: p.packShapes }], [3, 'photo', 'booth', {}],
      ...p.coins.map((prop) => [4, 'find', prop, { prop }]), [4, 'gacha', 'gacha', {}], [5, 'lock', 'door2'], [6, 'truck', 'truck', {}], [6, 'box', 'stock', { i: p.box }],
      [7, 'wire', 'panel', { plugs: p.plugs }], [7, 'lever', 'panel', { i: 0 }], [8, 'place', 'case', {}], [8, 'shutter', 'shutter', {}],
    ] };
  },
  async shaman() {
    const m = await load('shaman', 'SHAMAN_LAYOUT');
    const { BOARDS, BOK } = m.R;
    return { ...m, way: (p, ex) => [
      [0, 'lock', 'fortuneTable'], [1, 'sticks', 'sticks', { pull: p.ans[1] }],
      ...p.charmHide.map((prop) => [2, 'search', prop, { prop }]), [2, 'use', 'wardrobe', { what: 'wardrobe' }], [2, 'lock', 'shrineDoor'],
      ...p.ans[3].map((slot, i) => [i, slot]).filter(([i]) => (ex.flags || {})[i] == null).map(([i, slot]) => [3, 'flag', 'flags', { i, slot }]),
      ...[4, 5].flatMap((k) => p.moved.filter((x) => !(ex.found || []).includes(x)).map((prop) => [k, 'search', prop, { prop }])), [5, 'lock', 'chest'],
      [6, 'board', 'altar', { board: 'gil', cards: BOARDS.gil.ans }], [6, 'bell', 'bell', { counts: p.ans[6] }],
      [7, 'board', 'bag', { board: 'hyung', cards: BOARDS.hyung.ans }], [7, 'search', p.shoe, { prop: p.shoe }],
      [8, 'board', ['tablet', 'jagae'], { board: 'hwa', cards: BOARDS.hwa.ans }], [8, 'name', 'tablet', { blocks: [...p.name].map(m.R.jamo) }],
      ...(ex.lit ? [] : [[9, 'candles', 'altar', { order: p.ans[9] }]]), [9, 'bok', 'circle', { cards: BOK.ans }], [9, 'stand', 'circle', {}],
    ] };
  },
  async jewel() {
    const m = await load('jewel', 'JEWEL_LAYOUT');
    const { WEIGHTS, START, GOAL, GRID, TOP, crossed } = m.R;
    const STEP = { l: [-1, 0, 0], r: [1, 0, 0], u: [0, -1, 0], d: [0, 1, 0], down: [0, 0, -1], up: [0, 0, 1] };
    const next = (p, from) => { // (the first step of the shortest way over the case)
      const low = p.beams.filter((b) => b.h !== TOP), seen = new Set(), queue = [[from, null]];
      for (const [w, first] of queue) for (const [d, [x, z, h]] of Object.entries(STEP)) {
        const v = { x: w.x + x, z: w.z + z, h: w.h + h }, id = Object.values(v).join();
        if (seen.has(id) || v.x < 0 || v.x >= GRID || v.z < 0 || v.z >= GRID || v.h < 0 || v.h > TOP || crossed(low, v.x, v.z, v.h)) continue;
        if (v.x === GOAL.x && v.z === GOAL.z && v.h === GOAL.h) return first || d;
        seen.add(id); queue.push([v, first || d]);
      }
      return 'up';
    };
    const parts = (sum) => [...Array(64)].map((_, b) => WEIGHTS.filter((__, i) => (b >> i) & 1)).find((s) => s.reduce((a, x) => a + x, 0) === sum);
    const away = (now) => Math.ceil(now / 20000) * 20000 + 1000; // (alone, the guard looks away the first ten seconds of every twenty)
    return { ...m, way: (p, ex) => [
      [0, 'lock', 'locker'], [1, 'sneak', 'pillar', {}], [2, 'wire', 'wirebox', { order: p.wires }], [3, 'card', 'lift', {}], [4, 'lock', 'curdoor'], [5, 'weigh', 'scale', { set: parts(p.cat[p.no - 1]) }],
      ...(ex.smoke ? [] : [[6, 'find', 'cart', { what: 'spray' }], [6, 'smoke', 'rail', {}]]), [6, 'laser', 'breakers', { set: p.high }],
      ...(ex.w ? [] : [[7, 'find', 'closet', { what: 'rope' }], [7, 'hook', 'hook', {}]]), [7, 'winch', 'winch', { d: next(p, ex.w || START) }], [8, 'cut', 'case', { score: 90 }],
      ...(ex.swapped ? [] : [ex.grab ? [9, 'pouch', 'case', {}, (now) => now + 500] : [9, 'grab', 'case', {}, away]]), [9, 'scroll', 'case', {}],
      [10, 'term', 'shutter', { cmd: 'shutter open ' + p.shut }], [10, 'crank', 'shutter', {}], [11, 'board', 'shutter', {}],
    ] };
  },
};
