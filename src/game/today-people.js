// 「오늘의 사람 찾기」 on the street (core/today-people.js has the rules):
// the day's people (three a day) stand near their meeting zones, each with a name
// tag. Talking opens a small window: their question and three answers, the
// favour that answer leads to, and, back with the favour done, three
// goodbyes. The list in the 📅 panel shows each person's clue or favour.
// Downloaded after the game has started (not in the first download), with
// the words of the language in use (i18n/people/<lang>.js).
//
// game: { scene, labels, panelHost, zones, storefronts, wallet, randomLook(),
// findFreeSpot(x, z), toast(msg), setGuide(g), leaveStore(), closePanel(),
// held(), takeHeld(), today(), mode(), storeId(), me(), wave(), refresh(), onDone() }
import * as THREE from 'three';
import { createCharacter } from '../core/character.js';
import { addStrings, getLanguage, localName, onLanguageChange, t } from '../core/i18n.js';
import { makeNpc, placeLabels } from '../core/npcs.js';
import { PEOPLE_PAY, PEOPLE_PAY_MIN, TodayPeople, outfitsFor, taskNeed } from '../core/today-people.js';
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
const TASK_ICON = { bring: '🎁', emote: '😊', talk: '👋', sit: '🪑', bike: '🚲', eat: '🍚', pet: '🐾', fish: '🎣', cook: '🍳', job: '🧑‍🍳', subway: '🚇', visit: '🛍️', with: '🤝' };

const WITH_ICON = { salon: '💇', eat: '🍚', shop: '👕', cafe: '☕', walk: '🚶', fish: '🎣', emote: '🕺' };
const iconOf = (task) => (task.t === 'with' ? WITH_ICON[task.w] : TASK_ICON[task.t]) || '⭐';

export async function createTodayPeople(game) {
  await loadWords(getLanguage());
  const zoneOf = (id) => game.zones.items.find((z) => z.zone.id === id);
  const quest = new TodayPeople(game.wallet, game.zones.items.map((z) => z.zone.id), game.today);
  const npcs = new Map(); // person index -> npc (built when you come near)
  let builtDay = null;

  const label = (p) => (getLanguage() === 'ko' ? p.name : `${p.name} ${p.roman}`);
  const full = (p) => `${label(p)} · ${t('people.age', { n: p.age })}`;
  const heldKind = () => game.held()?.kind || null;
  function taskText(task, p = null) {
    const key = task.t === 'bring' ? 'people.task.bring.' + task.k : task.t === 'visit' ? 'people.task.visit.' + task.c : task.t === 'with' ? 'people.task.with.' + task.w : 'people.task.' + task.t;
    return t(key, { n: taskNeed(task), place: task.w === 'walk' ? placeName(walkGoal(p)) : '' });
  }
  const placeName = (g) => g?.label || '';
  // "Walk me to …": a meeting place a good walk from where they stand (100
  // to 500 m), or where none is that near (Itaewon, Conext) a shop 150 to
  // 350 m away; the same all day. { x, z, label }
  const goals = new Map();
  function walkGoal(p) {
    if (!p) return null;
    const key = p.i + p.zone + getLanguage();
    if (goals.has(key)) return goals.get(key);
    const from = zoneOf(p.zone);
    if (!from) return null;
    const far = (x, z) => Math.hypot(x - from.x, z - from.z);
    const fair = game.zones.items.filter((z) => z.zone.id !== p.zone && far(z.x, z.z) >= 100 && far(z.x, z.z) <= 500).sort((a, b) => (a.zone.id < b.zone.id ? -1 : 1));
    let goal = null;
    if (fair.length) { const z = fair[(p.age + p.i) % fair.length]; goal = { x: z.x, z: z.z, label: localName(z.zone.name, getLanguage()) }; } else {
      const shops = game.storefronts.items.filter((it) => it.door && far(it.door.x, it.door.z) >= 150 && far(it.door.x, it.door.z) <= 350).sort((a, b) => (a.store.id < b.store.id ? -1 : 1));
      const it = shops[(p.age + p.i) % (shops.length || 1)];
      if (it) goal = { x: it.door.x, z: it.door.z, label: localName(it.store.name, getLanguage()) };
    }
    goals.set(key, goal);
    return goal;
  }
  const outfitName = (m) => localName(WEARABLES['outfit-' + m]?.name || { en: m }, getLanguage());
  const dayPick = (p, n) => ([...quest.people.day || ''].reduce((s, c) => s + c.charCodeAt(0), 0) + p.i * 7 + p.age) % n;
  // Where they stand: a few steps off their zone's middle, on free ground.
  function spotOf(p) {
    const z = zoneOf(p.zone);
    if (!z) return null;
    if (!p.spot) p.spot = game.findFreeSpot(z.x + p.off[0], z.z + p.off[1]);
    return p.spot;
  }
  function clearNpcs() {
    for (const n of npcs.values()) { n.ch.root.parent?.remove(n.ch.root); n.tag.remove(); n.bubble?.remove(); }
    npcs.clear();
  }
  function tagText(p) { return (quest.done(p.i) ? '✓ ' : '💬 ') + label(p); }
  function build(p) {
    const [x, z] = spotOf(p);
    const cut = quest.state(p.i).h; // (the cut you picked for them at the salon)
    const worn = quest.state(p.i).o; // (and the outfit, at the clothes shop)
    const look = { ...game.randomLook(), ...p.look, ...(cut ? { hairStyle: cut } : {}), ...(worn ? { model: worn } : {}) };
    const n = makeNpc(game.labels, tagText(p), look);
    n.look = look;
    n.tag.classList.add('people-tag');
    n.person = p;
    if (p.age < 13) { n.ch.root.scale.setScalar(0.74); n.labelY = 1.2; }
    n.ch.root.position.set(x, 0, z);
    n.ch.root.rotation.y = (p.i * 1.7) % (Math.PI * 2);
    n.act = () => ({ key: 'people:' + p.i + ':' + quest.state(p.i).st, label: '💬 ' + t('people.talk', { name: label(p) }), run: () => talk(p) });
    game.scene.add(n.ch.root);
    npcs.set(p.i, n);
    return n;
  }
  function refreshTags() { for (const n of npcs.values()) n.tag.textContent = tagText(n.person); }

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
    plate.append(el('strong', 'people-who', label(p)), el('span', 'people-trait', `${t('people.age', { n: p.age })} · ${t(`people.${p.story}.trait`)}`));
    const say = el('p', 'people-line');
    const card = el('div', 'people-body');
    card.append(say);
    const noteEl = note ? el('p', 'people-note', note) : null;
    const row = el('div', 'people-answers');
    buttons.forEach(([text, run, cls], k) => {
      const b = el('button', cls || 'people-pick');
      if (!cls) b.append(el('span', 'people-num', String(k + 1)));
      b.append(el('span', '', text));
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
  function talk(p) {
    const id = 'people.' + p.story, st = quest.state(p.i);
    const me = game.me();
    const n = npcs.get(p.i);
    if (n && me) n.ch.root.rotation.y = Math.atan2(me.x - n.ch.root.position.x, me.z - n.ch.root.position.z);
    if (st.st === 0) {
      show(p, t(id + '.q'), [0, 1, 2].map((a) => [t(`${id}.a${a}`), () => {
        const task = quest.answer(p.i, a);
        if (!task) return;
        show(p, t(`${id}.r${a}`), [[t('people.ok'), close[1], 'primary']], `${iconOf(task)} ${taskText(task, p)}`);
      }]));
    } else if (st.st === 1) {
      const task = quest.task(p.i);
      if (quest.ready(p.i, heldKind()) && quest.step(p.i) === 1) {
        // Back with the first favour: a second question that goes by your
        // first answer (Yozi 2026-12-15), and each answer
        // asks one more favour. The pay shows now (it goes by both favours).
        show(p, t(`${id}.q2${st.a}`), [0, 1, 2].map((b) => [t(`${id}.b${st.a}${b}`), () => {
          const next = quest.answer2(p.i, b, heldKind());
          if (!next) return;
          if (task.t === 'bring') game.takeHeld(); // they take the snack or the drink
          show(p, t(`${id}.s${st.a}${b}`), [[t('people.ok'), close[1], 'primary']], `${iconOf(next)} ${taskText(next, p)} · +${quest.pay(p.i).toLocaleString()} 🪙`);
          game.refresh();
        }]));
      } else if (quest.ready(p.i, heldKind())) {
        show(p, t(id + '.done'), [0, 1, 2].map((f) => [t(`${id}.f${st.a}${f}`), () => {
          const held = heldKind();
          const coins = quest.finish(p.i, f, held);
          if (!coins) return;
          if (task.t === 'bring') game.takeHeld(); // they take the snack or the drink
          show(p, t(`${id}.e${st.a}${f}`), [[close[0](), close[1], 'primary']], `+${coins.toLocaleString()} 🪙`);
          game.toast(t('people.thanks', { name: label(p), n: coins.toLocaleString() }));
          game.wave();
          refreshTags();
          game.onDone(quest.allDone());
        }]));
      } else {
        show(p, t(task.t === 'bring' ? 'people.empty' : task.t === 'with' ? 'people.with.follow' : 'people.notYet'), [[close[0](), close[1], 'primary']], `${iconOf(task)} ${taskText(task, p)}${taskNeed(task) > 1 ? ` (${st.n}/${taskNeed(task)})` : ''}`);
      }
    } else {
      show(p, t('people.again'), [[close[0](), close[1], 'primary']]);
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
  const fits = (task, store) => (task.w === 'salon' ? store.workshop === 'salon' && store.hairStyles?.length > 0 : task.w === 'eat' ? store.category === 'restaurant' : task.w === 'shop' ? store.category === 'fashion' : task.w === 'cafe' ? store.category === 'cafe' : false);
  // The nearest place that fits a together favour (the list's 🧭).
  function nearestFor(task, me) {
    let best = null, bd = Infinity;
    for (const it of game.storefronts.items) {
      if (!fits(task, it.store) || !it.door) continue;
      const d = Math.hypot(it.door.x - me.x, it.door.z - me.z);
      if (d < bd) { bd = d; best = it; }
    }
    return best;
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
    const people = quest.people;
    ul.replaceChildren(...people.map((p) => {
      const st = quest.state(p.i), task = quest.task(p.i);
      const li = el('li', st.st === 2 ? 'done people-row' : 'people-row');
      const ready = st.st === 1 && quest.ready(p.i, heldKind());
      li.append(el('span', 'tick', st.st === 2 ? '✓' : st.st === 0 ? '🔎' : ready ? '💬' : iconOf(task)));
      const text = el('span', 'm-text');
      text.append(el('b', '', full(p)));
      const z = zoneOf(p.zone);
      const place = z ? localName(z.zone.name, getLanguage()) : '';
      const line = st.st === 0 ? t(`people.${p.story}.clue`, { place })
        : st.st === 2 ? '' : ready ? t('people.back', { name: label(p) })
          : taskText(task, p) + (taskNeed(task) > 1 ? ` (${st.n}/${taskNeed(task)})` : '') + (task.t === 'bring' ? ' → ' + t('people.back', { name: label(p) }) : '');
      if (line) text.append(el('small', '', line));
      li.append(text);
      const together = st.st === 1 && !ready && task.t === 'with' && (task.w === 'walk' || nearestFor(task, game.me()));
      if (together) {
        const go = el('button', 'm-go', '🧭 ' + t('people.go'));
        go.onclick = () => {
          game.closePanel();
          if (game.mode() === 'store') game.leaveStore();
          const goal = task.w === 'walk' ? walkGoal(p) : null, it = goal ? null : nearestFor(task, game.me());
          if (goal) game.setGuide({ kind: 'people', id: p.i, x: goal.x, z: goal.z, label: placeName(goal) });
          else if (it) game.setGuide({ kind: 'store', id: it.store.id, x: (it.go || it.door).x, z: (it.go || it.door).z, label: localName(it.store.name, getLanguage()) });
        };
        li.append(go);
        return li;
      }
      if (st.st !== 2 && z && (st.st === 0 || ready || task.t === 'bring')) {
        const go = el('button', 'm-go', '🧭 ' + t('people.go'));
        go.onclick = () => {
          game.closePanel();
          if (game.mode() === 'store') game.leaveStore();
          const at = npcs.get(p.i)?.ch.root.position;
          const spot = st.st === 0 ? [z.x, z.z] : at ? [at.x, at.z] : spotOf(p);
          game.setGuide({ kind: 'people', id: p.i, x: spot[0], z: spot[1], label: st.st === 0 ? place : label(p) });
        };
        li.append(go);
      }
      return li;
    }));
    sub.textContent = quest.allDone() ? t('people.allDone') : `${t('people.sub')} ${t('people.pay', { n: `${PEOPLE_PAY_MIN.toLocaleString()}~${PEOPLE_PAY.toLocaleString()}` })}`;
    count.textContent = `${quest.doneCount()}/${people.length}`;
  }

  onLanguageChange(() => { loadWords(getLanguage()).then(() => { refreshTags(); game.refresh(); }); });

  return {
    quest,
    title: () => t('people.title'),
    renderList,
    // Every frame on the street: p is where you are.
    update(p, dt, camera, w, h) {
      const people = quest.people;
      if (builtDay !== people.day) { clearNpcs(); builtDay = people.day; hideTalk(); }
      for (const person of people) {
        const spot = spotOf(person);
        if (!spot) continue;
        const d = Math.hypot(spot[0] - p.x, spot[1] - p.z);
        let n = npcs.get(person.i);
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
        if (!on) continue;
        n.ch.animate(dt, speed);
        placeLabels(n, camera, w, h);
      }
    },
    // Inside a shop: only someone who came in with you is drawn. They keep
    // a step behind you, or sit at a table while they eat.
    inside(storeId, p, dt, camera, w, h) {
      for (const n of npcs.values()) {
        const on = n.room === storeId;
        if (n.ch.root.visible !== on) { n.ch.root.visible = on; if (!on) { n.tag.style.display = 'none'; if (n.bubble) n.bubble.style.display = 'none'; } }
        if (!on) continue;
        const sat = !!n.seat && eating?.i === n.person.i;
        n.ch.animate(dt, sat ? 0 : follow(n, p, dt, 1.5), sat);
        placeLabels(n, camera, w, h);
      }
    },
    // Off the street (the map up, a room nobody came into): nobody is drawn.
    hide() { for (const n of npcs.values()) { n.ch.root.visible = false; n.tag.style.display = 'none'; if (n.bubble) n.bubble.style.display = 'none'; } },
    nearest(x, z) {
      let best = null, bd = TALK;
      for (const n of npcs.values()) {
        if (!n.ch.root.visible) continue;
        const d = Math.hypot(n.ch.root.position.x - x, n.ch.root.position.z - z);
        if (d < bd) { bd = d; best = n; }
      }
      return best;
    },
    // A game event (the missions' events); storeId for a visit.
    record(type, target) {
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
      const finished = quest.record(type, cat);
      if (type === 'visit') arrived(target);
      for (const p of finished) game.toast('✓ ' + t('people.back', { name: label(p) }));
      return finished.length > 0;
    },
    talk,
    goalOf: walkGoal, // (where "walk me to …" leads: the debug hooks)
    get open() { return !box.hidden; },
    close: hideTalk,
  };
}
