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
// held(), takeHeld(), today(), mode(), me(), wave(), refresh(), onDone() }
import { addStrings, getLanguage, localName, onLanguageChange, t } from '../core/i18n.js';
import { makeNpc, placeLabels } from '../core/npcs.js';
import { PEOPLE_PAY, TodayPeople, taskNeed } from '../core/today-people.js';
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
const TASK_ICON = { bring: '🎁', emote: '😊', talk: '👋', sit: '🪑', bike: '🚲', eat: '🍚', pet: '🐾', fish: '🎣', cook: '🍳', job: '🧑‍🍳', subway: '🚇', visit: '🛍️' };

export async function createTodayPeople(game) {
  await loadWords(getLanguage());
  const zoneOf = (id) => game.zones.items.find((z) => z.zone.id === id);
  const quest = new TodayPeople(game.wallet, game.zones.items.map((z) => z.zone.id), game.today);
  const npcs = new Map(); // person index -> npc (built when you come near)
  let builtDay = null;

  const label = (p) => (getLanguage() === 'ko' ? p.name : `${p.name} ${p.roman}`);
  const full = (p) => `${label(p)} · ${t('people.age', { n: p.age })}`;
  const heldKind = () => game.held()?.kind || null;
  function taskText(task) {
    const key = task.t === 'bring' ? 'people.task.bring.' + task.k : task.t === 'visit' ? 'people.task.visit.' + task.c : 'people.task.' + task.t;
    return t(key, { n: taskNeed(task) });
  }
  // Where they stand: a few steps off their zone's middle, on free ground.
  function spotOf(p) {
    const z = zoneOf(p.zone);
    if (!z) return null;
    if (!p.spot) p.spot = game.findFreeSpot(z.x + p.off[0], z.z + p.off[1]);
    return p.spot;
  }
  function clearNpcs() {
    for (const n of npcs.values()) { game.scene.remove(n.ch.root); n.tag.remove(); n.bubble?.remove(); }
    npcs.clear();
  }
  function tagText(p) { return (quest.done(p.i) ? '✓ ' : '💬 ') + label(p); }
  function build(p) {
    const [x, z] = spotOf(p);
    const n = makeNpc(game.labels, tagText(p), { ...game.randomLook(), hair: p.hair, hairStyle: p.hairStyle });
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

  // The talk window.
  const box = document.createElement('div');
  box.className = 'sheet people-talk';
  box.hidden = true;
  game.panelHost.appendChild(box);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  function show(p, line, buttons, note) {
    const x = el('button', 'sheet-x', '✕');
    x.setAttribute('aria-label', t('people.close'));
    x.onclick = () => { box.hidden = true; };
    const who = el('strong', 'people-who', full(p));
    const say = el('p', 'people-line', line);
    box.replaceChildren(x, who, say);
    if (note) box.append(el('p', 'people-note', note));
    const row = el('div', 'people-answers');
    for (const [text, run, cls] of buttons) {
      const b = el('button', cls || 'chip', text);
      b.onclick = run;
      row.append(b);
    }
    box.append(row);
    box.hidden = false;
    const n = npcs.get(p.i);
    if (n) n.ch.wave();
  }
  const close = [() => t('people.close'), () => { box.hidden = true; }];
  function talk(p) {
    const id = 'people.' + p.story, st = quest.state(p.i);
    const me = game.me();
    const n = npcs.get(p.i);
    if (n && me) n.ch.root.rotation.y = Math.atan2(me.x - n.ch.root.position.x, me.z - n.ch.root.position.z);
    if (st.st === 0) {
      show(p, t(id + '.q'), [0, 1, 2].map((a) => [t(`${id}.a${a}`), () => {
        const task = quest.answer(p.i, a);
        if (!task) return;
        show(p, t(`${id}.r${a}`), [[t('people.ok'), close[1], 'primary']], `${TASK_ICON[task.t] || '⭐'} ${taskText(task)}`);
      }]));
    } else if (st.st === 1) {
      const task = quest.task(p.i);
      if (quest.ready(p.i, heldKind())) {
        show(p, t(id + '.done'), [0, 1, 2].map((f) => [t(`${id}.f${f}`), () => {
          const held = heldKind();
          const coins = quest.finish(p.i, f, held);
          if (!coins) return;
          if (task.t === 'bring') game.takeHeld(); // they take the snack or the drink
          show(p, t(`${id}.e${f}`), [[close[0](), close[1], 'primary']], `+${coins.toLocaleString()} 🪙`);
          game.toast(t('people.thanks', { name: label(p), n: coins.toLocaleString() }));
          game.wave();
          refreshTags();
          game.onDone(quest.allDone());
        }]));
      } else {
        show(p, t(task.t === 'bring' ? 'people.empty' : 'people.notYet'), [[close[0](), close[1], 'primary']], `${TASK_ICON[task.t] || '⭐'} ${taskText(task)}${taskNeed(task) > 1 ? ` (${st.n}/${taskNeed(task)})` : ''}`);
      }
    } else {
      show(p, t('people.again'), [[close[0](), close[1], 'primary']]);
    }
  }

  // One row of the 📅 panel's list for each person.
  function renderList(ul, sub, count) {
    const people = quest.people;
    ul.replaceChildren(...people.map((p) => {
      const st = quest.state(p.i), task = quest.task(p.i);
      const li = el('li', st.st === 2 ? 'done people-row' : 'people-row');
      const ready = st.st === 1 && quest.ready(p.i, heldKind());
      li.append(el('span', 'tick', st.st === 2 ? '✓' : st.st === 0 ? '🔎' : ready ? '💬' : TASK_ICON[task.t] || '⭐'));
      const text = el('span', 'm-text');
      text.append(el('b', '', full(p)));
      const z = zoneOf(p.zone);
      const place = z ? localName(z.zone.name, getLanguage()) : '';
      const line = st.st === 0 ? t(`people.${p.story}.clue`, { place })
        : st.st === 2 ? '' : ready ? t('people.back', { name: label(p) })
          : taskText(task) + (taskNeed(task) > 1 ? ` (${st.n}/${taskNeed(task)})` : '') + (task.t === 'bring' ? ' → ' + t('people.back', { name: label(p) }) : '');
      if (line) text.append(el('small', '', line));
      li.append(text);
      if (st.st !== 2 && z && (st.st === 0 || ready || task.t === 'bring')) {
        const go = el('button', 'm-go', '🧭 ' + t('people.go'));
        go.onclick = () => {
          game.closePanel();
          if (game.mode() === 'store') game.leaveStore();
          const spot = st.st === 0 ? [z.x, z.z] : spotOf(p);
          game.setGuide({ kind: 'people', id: p.i, x: spot[0], z: spot[1], label: st.st === 0 ? place : label(p) });
        };
        li.append(go);
      }
      return li;
    }));
    sub.textContent = quest.allDone() ? t('people.allDone') : `${t('people.sub')} ${t('people.pay', { n: PEOPLE_PAY.toLocaleString() })}`;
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
      if (builtDay !== people.day) { clearNpcs(); builtDay = people.day; box.hidden = true; }
      for (const person of people) {
        const spot = spotOf(person);
        if (!spot) continue;
        const d = Math.hypot(spot[0] - p.x, spot[1] - p.z);
        let n = npcs.get(person.i);
        if (!n) { if (d > NEAR) continue; n = build(person); }
        const on = d < NEAR;
        if (n.ch.root.visible !== on) { n.ch.root.visible = on; if (!on) { n.tag.style.display = 'none'; if (n.bubble) n.bubble.style.display = 'none'; } }
        if (!on) continue;
        n.ch.animate(dt, 0);
        placeLabels(n, camera, w, h);
      }
    },
    // Off the street (inside a shop, the map up): nobody is drawn.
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
      const finished = quest.record(type, cat);
      for (const p of finished) game.toast('✓ ' + t('people.back', { name: label(p) }));
      return finished.length > 0;
    },
    talk,
    get open() { return !box.hidden; },
    close() { box.hidden = true; },
  };
}
