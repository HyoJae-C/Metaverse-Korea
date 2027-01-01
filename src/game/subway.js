// Subway: station halls, ticket gates and riding the train between stations.
//
// Moved out of main.js. The game's live state (the player, the shop you're
// in, the wallet…) comes in through `game`, whose getters are read only when
// needed.
import { localName, getLanguage, t } from '../core/i18n.js';
import {
  GATE_X, TRACKS as METRO_TRACKS, DOOR_Z, STOP_SECONDS, FARE, HEADWAY, lineAhead, stopsBetween,
  streetStairs, hallStairsAt, outsideOf, ENTER_AT, HALL_EXIT_AT, stationAt, createReentry, stationName as withStationSuffix,
  drawRouteMap, routeLayout, routeStationAt, villainFor, seatLookFor,
} from '../core/subway.js';
import { stationMatches } from '../core/station-search.js';
import { L, fmt } from '../ui/pocha-ui.js';
import { SUBWAY_THEMES, STATION_THEMES } from '../data/subway-themes.js';

const $ = (id) => document.getElementById(id);

/**
 * stations: the region's subway stations that have exits.
 * game: { interior, scene, cam, me, mode, riding, seated, wallet, shop, sfx }
 * (optional) game.onNoBikeStairs(): riding into the stairs stopped you (say why)
 * (optional) game.streetY(p, px0, pz0): the ground height on the street
 * as getters, plus enterStore, leaveStore, moveMeTo, findFreeSpot, goSolo and
 * clearAction(). (optional) game.onArrive(k): after riding to station k.
 */
export function createSubway(stations, game) {
  // Walk down an exit's stairs to arrive in the station hall (a room like a
  // shop); walk up any exit's stairs there to come out at that exit.
  const stationStores = stations.map((sub) => ({
    id: 'subway-' + (sub.id || sub.name?.en || 'station'), category: 'station', size: 'station', subway: sub, products: [],
    name: withStationSuffix(sub.name),
    tagline: sub.line?.name || {},
    colors: { sign: sub.line?.color || '#f5a200', accent: '#e6e8ec', awning: sub.line?.color || '#f5a200' },
  }));
  // The trains run round all the stations in list order: up = forward, down = back.
  for (const [i, st] of stationStores.entries()) {
    const n = stationStores.length, nm = (k) => ({ ko: stations[k].name?.ko || '', en: stations[k].name?.en || '' });
    st.towards = n > 1 ? { up: nm((i + 1) % n), down: nm((i - 1 + n) % n) } : null;
    // The route map on the pillar inside the gates: every station on the loop.
    st.loop = { stops: stations.map((x) => ({ name: x.name || {}, at: stationAt(x) })), index: i };
  }
  const TRAIN_STORE = {
    id: 'subway-train', category: 'train', size: 'train', products: [], line: '#5d6470', stops: stations.map((x) => ({ name: x.name || {} })),
    name: { en: 'Subway train', ko: '지하철', ja: '地下鉄', zh: '地铁' },
    tagline: { en: 'Choose where to get off', ko: '내릴 역을 고르세요', ja: '降りる駅を選んでください', zh: '请选择下车站' },
    colors: { sign: '#5d6470', accent: '#d6dae0', awning: '#5d6470' },
  };
  // A shop-like "front" for each exit: leaving the hall puts you just outside its mouth.
  function exitFront(s, i) {
    const out = outsideOf(stations[s].exits[i], 0.4); // leaveStore steps another 1.2 m out
    return { store: stationStores[s], door: { x: out.x, z: out.z }, group: { rotation: { y: out.ry } }, subwayExit: [s, i] };
  }
  // The front of a station by its room's id, at the exit nearest to (x, z); null: not a station.
  function frontOf(id, x, z) {
    const s = stationStores.findIndex((st) => st.id === id);
    if (s < 0) return null;
    return stations[s].exits.map((_, i) => exitFront(s, i)).sort((a, b) => Math.hypot(a.door.x - x, a.door.z - z) - Math.hypot(b.door.x - x, b.door.z - z))[0];
  }
  let subwayCool = 0; // a moment after arriving, so you don't bounce straight back
  let stationLoading = false; // the rooms' code is still coming (the first room of the visit)
  function enterStation(s, i) {
    if (stationLoading) return;
    // When the station is the first room walked into, enterStore downloads
    // the rooms first and returns a promise: wait for it, or the hall isn't
    // there yet (you'd land by its far wall, past the gates, and walk
    // straight onto a train).
    const r = game.enterStore(exitFront(s, i));
    const arrive = () => {
      if (!game.interior?.subway) return;
      const st = game.interior.subway.stairs[i];
      game.moveMeTo(game.interior.scene, st.arrive.x, st.arrive.z, st.arrive.ry);
      flashFade();
      subwayCool = 0.6;
    };
    if (!r?.then) { arrive(); return; }
    stationLoading = true;
    r.then(arrive).finally(() => { stationLoading = false; });
  }
  function leaveStation(i) {
    const s = stationStores.indexOf(game.interior.store);
    game.interior.front = exitFront(s, i);
    game.leaveStore();
    // Face away from the stairs (the camera keeps its angle to you).
    const out = outsideOf(stations[s].exits[i]);
    const [x, z] = game.findFreeSpot(out.x, out.z);
    game.moveMeTo(game.scene, x, z, out.ry);
    flashFade();
    subwayCool = 0.6;
  }
  function flashFade() {
    const el = $('fade');
    if (!el) return;
    el.classList.remove('go');
    void el.offsetWidth; // restart the animation
    el.classList.add('go');
  }
  // Ticket gates: pay the fare to go through to the platform; going out is free.
  const GATE_TEXT = {
    in: { en: 'Pay and go in', ko: '내고 들어가기', ja: '払って入る', zh: '付费进站' },
    out: { en: 'Go out', ko: '나가기', ja: '出る', zh: '出站' },
    poor: { en: 'Not enough money for the fare (🪙 {n})', ko: '요금 🪙 {n}이 부족해요', ja: '運賃 🪙 {n} が足りません', zh: '车费 🪙 {n} 不够' },
    paid: { en: 'Fare paid', ko: '요금을 냈어요', ja: '運賃を払いました', zh: '已付车费' },
  };
  // Out by mistake? Back in at the same station within 5 minutes is free (once per fare).
  const reentry = createReentry();
  /** Seconds left to come back in here for free (0: pay the fare). */
  const gateFree = () => Math.ceil(reentry.left(stationIndex(), Date.now()) / 1000);
  function passGate(g, paying) {
    const here = stationIndex(), now = Date.now();
    if (paying && reentry.in(here, now, true)) {
      game.shop.toast('🎫 ' + t('gate.freeIn'));
    } else if (paying) {
      if (!game.wallet.spend(FARE, { name: { en: 'Subway fare', ko: '지하철 요금', ja: '地下鉄運賃', zh: '地铁车费' }, at: game.interior.store.name })) { game.shop.toast(fmt(L(GATE_TEXT.poor), { n: FARE })); return; }
      reentry.in(here, now);
      game.shop.toast(`🎫 ${L(GATE_TEXT.paid)} · -🪙 ${FARE}`);
    } else if (reentry.out(here, now)) {
      game.shop.toast('🎫 ' + t('gate.outPass'));
    }
    game.sfx.pop?.();
    game.moveMeTo(game.interior.scene, GATE_X + (paying ? 1.3 : -1.3), g.lane, paying ? Math.PI / 2 : -Math.PI / 2, game.cam.yaw);
    game.clearAction();
  }

  // Riding the train
  // A train comes every 10 s on each platform side and keeps its doors open for
  // 5 s: walk in (or tap Board) while they're open. Inside, pick a station; the
  // train runs one stop per STOP_SECONDS and you step out on that station's platform.
  const METRO_TEXT = {
    board: { en: 'Board', ko: '타기', ja: '乗る', zh: '上车' },
    up: { en: 'Up', ko: '상행', ja: '上り', zh: '上行' },
    down: { en: 'Down', ko: '하행', ja: '下り', zh: '下行' },
    pick: { en: 'Where do you get off?', ko: '어디서 내릴까요?', ja: 'どこで降りますか？', zh: '在哪里下车？' },
    stops: { en: '{n} stop(s)', ko: '{n}정거장', ja: '{n}駅', zh: '{n}站' },
    leaving: { en: 'Doors close in {n}s', ko: '{n}초 뒤 문이 닫혀요', ja: 'あと{n}秒でドアが閉まります', zh: '{n}秒后关门' },
    moving: { en: 'Next: {name}', ko: '다음 역: {name}', ja: '次は {name}', zh: '下一站：{name}' },
    getOff: { en: 'Get off here', ko: '여기서 내리기', ja: 'ここで降りる', zh: '在这里下车' },
    arriving: { en: 'Arriving at {name}', ko: '곧 {name}에 도착해요', ja: 'まもなく {name}', zh: '即将到达 {name}' },
    choose: { en: 'Pick a station first', ko: '먼저 내릴 역을 골라 주세요', ja: '先に降りる駅を選んでください', zh: '请先选择下车站' },
  };
  let metro = null; // { from, t, dir, leaveAt, dest, arriveAt, chimed }
  const CHIME_LEAD = 2; // seconds before arrival
  // Now and then a train has one more stop, in no timetable: its sign blinks
  // 00:17 and "？？？" is last in the list. It is the way into Seoul Station's
  // escape room (game/last-train-entry.js). The same train for everyone in
  // the car (by the timetable's cycle, as the noisy passenger is).
  const GHOST = -1, GHOST_EVERY = 10, GHOST_STOPS = 3;
  let forcedGhost; // (?debug tests: true or false; undefined: the timetable's)
  const ghostTrain = (from, t, cycle) => !!game.ghostStopOk?.() && (forcedGhost ?? ((cycle * 31 + from * 7 + t) % GHOST_EVERY === 0));
  const stationIndex = () => stationStores.indexOf(game.interior?.store);
  const stationName = (k) => (k === GHOST ? '00:17' : localName(stationStores[k].name, getLanguage()));
  function boardTrain(t, left) {
    const from = stationIndex();
    if (from < 0 || stationStores.length < 2) return;
    const dir = METRO_TRACKS[t].dir;
    metroTab = 'all';
    metroQuery = '';
    $('train-search').value = '';
    metro = { from, t, dir, leaveAt: Date.now() + left * 1000, dest: null, arriveAt: 0 };
    const front = exitFront(from, 0);
    // Everyone who boards this train (same station, same track, same stop
    // with the doors open) rides in the same car and sees each other
    // (Yozi 2026-12-01: "see my friend in the train"). The timetable runs on
    // the clock, so the train's number is the same on every device. Nobody
    // else in the hall: nobody can be on this train, so stay off the server.
    const company = (game.others?.players?.size || 0) > 0;
    const cycle = trainCycle(t, Date.now());
    metro.ghost = ghostTrain(from, t, cycle);
    const store = company ? { ...TRAIN_STORE, netRoom: `subway-train-${from}-${t}-${cycle}` } : TRAIN_STORE;
    game.enterStore({ ...front, store });
    game.interior.train?.setLine?.(stations[from].line?.color); // (the screens and the map over the doors)
    game.interior.train?.setDir?.(dir);
    game.interior.train?.setSeats?.(seatLookFor(from, t, cycle));
    game.interior.front = front; // the map shows you at the station you left
    if (!company) game.goSolo(game.interior.scene); // just you in the car
    // Step in somewhere along the aisle, so two riders don't stand inside each other.
    game.moveMeTo(game.interior.scene, (Math.random() - 0.5) * 12, (Math.random() - 0.5) * 0.8, dir > 0 ? Math.PI / 2 : -Math.PI / 2);
    flashFade();
    game.sfx.pop?.();
    fold(false);
    renderMetro();
    showProgress(Date.now());
    $('train-panel').hidden = false;
    // Now and then a noisy passenger rides this train (game/subway-villain.js).
    const kind = forcedVillain !== undefined ? forcedVillain : villainFor(from, t, cycle);
    if (kind) bringVillain(kind, metro);
  }
  // The noisy passenger on this ride, or null.
  let villain = null, forcedVillain; // (forcedVillain: ?debug tests pick one, or null for none)
  function bringVillain(kind, ride) {
    import('./subway-villain.js').then(({ createSubwayVillain }) => {
      if (metro !== ride || !game.interior?.train) return; // off already
      villain = createSubwayVillain({ kind, built: game.interior, me: game.me, passengers: () => game.interior?.patronNpcs || [] });
      game.shop.toast('😬 ' + t('villain.aboard'));
    }, (e) => console.warn('villain', e));
  }
  function dropVillain() { villain?.dispose(); villain = null; }
  /** The 🤫 button when you're next to a noisy passenger. */
  function villainAction(p) {
    if (!villain?.near(p)) return null;
    return { key: 'villain-shush', label: '🤫 ' + t('villain.shush'), run: () => { if (villain.shush()) { game.me.play?.('shrug'); setTimeout(() => game.shop.toast(t('villain.quiet')), 900); } } };
  }
  // The "where do you get off?" picker: a search box, recent stations, theme
  // tabs (and the route map to tap a station on), then the stations ahead in
  // two columns (name, and how many stops).
  // The car's room: station, track and which train of the timetable (the
  // doors are open mid-cycle, so a second or two of clock difference between
  // devices still gives the same number).
  const trainCycle = (t, now) => Math.floor((now / 1000 + METRO_TRACKS[t].offset) / HEADWAY);
  const trainRoom = (from, t, now) => `subway-train-${from}-${t}-${trainCycle(t, now)}`;
  let metroTab = 'all', metroQuery = '';
  let mapCanvas = null; // made the first time the map tab opens
  function routeMapCanvas() {
    if (mapCanvas) return mapCanvas;
    mapCanvas = document.createElement('canvas');
    mapCanvas.className = 'train-map';
    mapCanvas.onclick = (e) => {
      const r = mapCanvas.getBoundingClientRect();
      const k = routeStationAt(stations.length, (e.clientX - r.left) * mapCanvas.width / r.width, (e.clientY - r.top) * mapCanvas.height / r.height);
      if (metro && k >= 0 && k !== metro.from) pickStop(k);
    };
    return mapCanvas;
  }
  const search = $('train-search');
  search.oninput = () => {
    metroQuery = search.value;
    if (metroQuery.trim() && metroTab === 'map') metroTab = 'all';
    renderMetro();
    $('train-options').scrollTop = 0;
  };
  // The route map button: tap a station on the map; tap again for the list.
  $('train-map-btn').onclick = () => {
    if (!metro) return;
    metroTab = metroTab === 'map' ? 'all' : 'map';
    if (metroQuery) { metroQuery = ''; search.value = ''; }
    renderMetro();
    $('train-options').scrollTop = 0;
    if (metroTab === 'map') scrollMapTo(metro.dest ?? metro.from);
  };
  search.onkeydown = (e) => {
    e.stopPropagation(); // don't walk or honk while typing
    if (e.key !== 'Enter' || e.isComposing) return;
    const only = [...$('train-options').querySelectorAll('.train-stop')];
    if (only.length === 1) { only[0].click(); search.blur(); }
  };
  const RECENT_KEY = 'modu.metroRecent';
  const stationId = (k) => stations[k].id || stations[k].name?.en || String(k);
  function recentIds() {
    try { const a = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch { return []; }
  }
  function rememberRecent(k) {
    const id = stationId(k);
    try { localStorage.setItem(RECENT_KEY, JSON.stringify([id, ...recentIds().filter((x) => x !== id)].slice(0, 3))); } catch { /* private window */ }
  }
  function stopChip(k) {
    const b = document.createElement('button');
    b.className = 'train-stop ' + (metro.dest === k ? 'primary' : 'chip');
    const name = document.createElement('b'), stops = document.createElement('small');
    name.textContent = stationName(k);
    stops.textContent = fmt(L(METRO_TEXT.stops), { n: stopsBetween(metro.from, k, metro.dir, stationStores.length) });
    b.append(name, stops);
    b.onclick = () => pickStop(k);
    return b;
  }
  function ghostChip() {
    const b = document.createElement('button');
    b.className = 'train-stop ' + (metro.dest === GHOST ? 'primary' : 'chip');
    b.id = 'train-ghost-stop';
    const name = document.createElement('b'), stops = document.createElement('small');
    name.textContent = '？？？';
    stops.textContent = '00:17';
    b.append(name, stops);
    b.onclick = () => pickStop(GHOST);
    return b;
  }
  // The picker covered the 🪑 button, and the joystick on a phone (Yozi
  // 2026-12-30). Once a station is picked it folds to a small card at the
  // top; tap the card to change your mind. While it is open the action
  // button stands on top of it (style.css, by --train-h).
  const panel = $('train-panel');
  function fold(on) {
    panel.classList.toggle('folded', on);
    $('train-fold').textContent = on ? '▾' : '▴';
    $('train-fold').setAttribute('aria-expanded', !on);
  }
  panel.onclick = (e) => {
    const folded = panel.classList.contains('folded');
    if (folded ? !e.target.closest('#train-off') : e.target.closest('#train-fold')) fold(!folded);
  };
  new ResizeObserver(() => panel.parentElement.style.setProperty('--train-h', panel.offsetHeight + 'px')).observe(panel);
  function renderMetro() {
    if (!metro) return;
    $('train-fold').setAttribute('aria-label', L(METRO_TEXT.pick));
    const n = stationStores.length;
    $('train-title').textContent = `🚇 ${L(metro.dir > 0 ? METRO_TEXT.up : METRO_TEXT.down)} · ${L(METRO_TEXT.pick)}`;
    const ahead = lineAhead(metro.from, metro.dir, n);
    const recent = recentIds().map((id) => ahead.find((k) => stationId(k) === id)).filter((k) => k != null);
    search.placeholder = '🔍 ' + t('metro.search');
    const searching = !!metroQuery.trim();
    $('train-recent').hidden = !recent.length || searching;
    $('train-recent-label').textContent = t('metro.recent');
    $('train-recent-list').replaceChildren(...recent.map((k) => {
      const b = document.createElement('button');
      b.className = 'train-recent-stop ' + (metro.dest === k ? 'primary' : 'chip');
      b.textContent = stationName(k);
      b.onclick = () => pickStop(k);
      return b;
    }));
    const tabs = [{ id: 'all', icon: '', key: 'metro.tab.all' }, ...SUBWAY_THEMES]
      .filter((th) => th.id === 'all' || ahead.some((k) => STATION_THEMES[stationId(k)]?.includes(th.id)));
    if (metroTab !== 'map' && !tabs.some((th) => th.id === metroTab)) metroTab = 'all';
    $('train-tabs').hidden = tabs.length < 2 || metroTab === 'map';
    $('train-panel').classList.toggle('on-map', metroTab === 'map');
    $('train-tabs').replaceChildren(...tabs.map((th) => {
      const b = document.createElement('button');
      const on = th.id === metroTab && !searching;
      b.className = 'train-tab' + (on ? ' on' : '');
      b.setAttribute('aria-pressed', on);
      b.textContent = (th.icon ? th.icon + ' ' : '') + t(th.key);
      b.onclick = () => {
        metroTab = th.id;
        if (metroQuery) { metroQuery = ''; search.value = ''; }
        renderMetro();
        $('train-options').scrollTop = 0;
      };
      return b;
    }));
    const mapBtn = $('train-map-btn'), onMap = metroTab === 'map';
    mapBtn.textContent = onMap ? '📋 ' + t('metro.tab.all') : '🗺️ ' + t('metro.tab.map');
    mapBtn.classList.toggle('on', onMap);
    mapBtn.setAttribute('aria-pressed', onMap);
    const opts = $('train-options');
    opts.classList.toggle('map', metroTab === 'map');
    if (metroTab === 'map') {
      drawRouteMap(routeMapCanvas(), { stops: stations.map((x) => ({ name: x.name || {} })), index: metro.from, dest: metro.dest, lang: getLanguage() });
      if (mapCanvas.parentNode !== opts) { // redrawn in place after a tap: keep the scroll
        const hint = document.createElement('small');
        hint.className = 'train-map-hint';
        hint.textContent = '👆 ' + t('metro.mapTap');
        opts.replaceChildren(hint, mapCanvas);
      }
    } else {
      const shown = searching ? ahead.filter((k) => stationMatches(stations[k].name, metroQuery))
        : metroTab === 'all' ? ahead : ahead.filter((k) => STATION_THEMES[stationId(k)]?.includes(metroTab));
      if (shown.length) opts.replaceChildren(...shown.map(stopChip), ...(metro.ghost && !searching && metroTab === 'all' ? [ghostChip()] : []));
      else {
        const none = document.createElement('p');
        none.className = 'fine train-none';
        none.textContent = t('metro.none');
        opts.replaceChildren(none);
      }
    }
    $('train-off').hidden = Date.now() >= metro.leaveAt;
    $('train-off').textContent = '🚪 ' + L(METRO_TEXT.getOff);
  }
  // Open the map with the picked (or your) station in the middle.
  function scrollMapTo(k) {
    const opts = $('train-options'), p = routeLayout(stations)[k];
    if (!p) return;
    requestAnimationFrame(() => { opts.scrollTop = Math.max(0, mapCanvas.offsetTop + p[1] / mapCanvas.height * mapCanvas.clientHeight - opts.clientHeight / 2); });
  }
  $('train-off').onclick = () => metroGetOff();
  function pickStop(k) {
    if (!metro || metro.arriveAt && Date.now() > metro.arriveAt - 500) return;
    metro.dest = k;
    metro.chimed = false;
    if (k === GHOST && !metro.ghost) return;
    const stops = k === GHOST ? GHOST_STOPS : stopsBetween(metro.from, k, metro.dir, stationStores.length);
    metro.rideFrom = Math.max(Date.now(), metro.leaveAt);
    metro.arriveAt = metro.rideFrom + stops * STOP_SECONDS * 1000;
    metro.shown = null;
    search.blur();
    fold(true);
    renderMetro();
    showProgress(Date.now());
  }
  // Off before the doors close: back onto the platform you boarded from.
  function metroGetOff() {
    if (!metro) return;
    if (Date.now() >= metro.leaveAt) { game.shop.toast(L(METRO_TEXT.choose)); return; }
    const { from, t } = metro;
    endMetro();
    arriveOnPlatform(from, t);
  }
  function endMetro() {
    metro = null;
    dropVillain();
    $('train-panel').hidden = true;
    $('train-progress').hidden = true;
  }
  // How far along the ride is (Yozi 2026-11-24: a long ride past many
  // stations felt like the game had frozen): a bar and "{pct}% · {s} s to go".
  function showProgress(now) {
    const box = $('train-progress');
    if (metro?.dest == null) { box.hidden = true; return; }
    const span = metro.arriveAt - metro.rideFrom;
    const pct = Math.round(100 * Math.min(1, Math.max(0, span > 0 ? (now - metro.rideFrom) / span : 1)));
    const left = Math.max(0, Math.ceil((metro.arriveAt - now) / 1000));
    const key = `${metro.dest}|${pct}|${left}|${getLanguage()}`;
    if (metro.shown === key) return;
    metro.shown = key;
    box.hidden = false;
    $('train-progress-fill').style.width = pct + '%';
    box.firstElementChild.setAttribute('aria-valuenow', pct);
    $('train-progress-text').textContent = t('metro.progress', { name: stationName(metro.dest), pct, s: left });
  }
  function arriveOnPlatform(k, t) {
    game.enterStore(exitFront(k, 0));
    const tr = METRO_TRACKS[t], s = Math.sign(tr.doorZ);
    game.moveMeTo(game.interior.scene, 8.5 + (Math.random() - 0.5) * 6, tr.doorZ - s * 1.4, s > 0 ? Math.PI : 0);
    flashFade();
    game.sfx.doorOpen();
    subwayCool = 0.8;
  }
  // Platform sounds: the arrival chime anywhere in the hall; doors and the
  // departure signal only on the platform side of the gates.
  function onPlatformSound(kind) {
    if (kind !== 'arrive' && game.me.root.position.x < GATE_X) return;
    ({ arrive: () => game.sfx.arrivalChime(), open: () => game.sfx.doorOpen(), closing: () => game.sfx.doorClose(), depart: () => game.sfx.depart() })[kind]?.();
  }
  function updateMetro(p) {
    if (!metro || !game.interior?.train) return;
    const now = Date.now();
    const moving = now >= metro.leaveAt;
    game.interior.train.setMoving(moving);
    showProgress(now);
    if (!metro.warned && now >= metro.leaveAt - 1600) { metro.warned = true; game.sfx.doorClose(); }
    if (!metro.departed && moving) { metro.departed = true; game.sfx.depart(); }
    let led, arriving = false;
    if (!moving) led = `${L(metro.dir > 0 ? METRO_TEXT.up : METRO_TEXT.down)} · ${fmt(L(METRO_TEXT.leaving), { n: Math.ceil((metro.leaveAt - now) / 1000) })}`;
    else if (metro.dest != null) {
      // Chime and "arriving" a couple of seconds before the doors open there.
      const soon = arriving = now >= metro.arriveAt - CHIME_LEAD * 1000;
      if (soon && !metro.chimed) { metro.chimed = true; game.sfx.arrivalChime(); }
      led = fmt(L(soon ? METRO_TEXT.arriving : METRO_TEXT.moving), { name: stationName(metro.dest) });
    }
    else led = L(METRO_TEXT.pick);
    if (led !== metro.led) {
      metro.led = led;
      game.interior.train.setLed(led, arriving);
      $('train-status').textContent = led;
      renderMetro();
    }
    // (that train's sign: 00:17 for a blink, now and then)
    const flick = !!metro.ghost && metro.dest !== GHOST && Math.floor(now / 600) % 7 === 0;
    if (flick !== !!metro.flick) { metro.flick = flick; game.interior.train.setLed(flick ? '00:17' : metro.led); }
    if (metro.dest != null && now >= metro.arriveAt) {
      const { dest, t, from } = metro;
      endMetro();
      if (dest === GHOST) { game.onGhostStop?.(exitFront(from, 0)); return; } // (its way back is the station I left)
      rememberRecent(dest);
      arriveOnPlatform(dest, t);
      game.onArrive?.(dest); // rode to another station
    }
    void p;
  }

  // Called every frame after moving: follow the steps up or down.
  function updateSubway(dt, p, px0, pz0) {
    // On the street the ground can be lower than 0 (down by a stream).
    const baseY = game.mode === 'street' ? (game.streetY?.(p, px0, pz0) ?? 0) : 0;
    if (!stations.length) { if (game.mode === 'street') p.y = baseY; return; }
    subwayCool = Math.max(0, subwayCool - dt);
    if (game.mode === 'street') {
      let s = null, si = -1;
      for (let k = 0; k < stations.length && !s; k++) { s = streetStairs(stations[k], p.x, p.z); si = k; }
      if (s && game.riding) { p.x = px0; p.z = pz0; p.y = 0; game.onNoBikeStairs?.(); return; } // no bikes or cars down the stairs (and say so)
      p.y = s ? s.y : baseY;
      if (s && s.frac >= ENTER_AT && !subwayCool && !game.seated) enterStation(si, s.i);
    } else if (game.interior?.subway) {
      game.interior.subway.onSound = onPlatformSound;
      const s = hallStairsAt(game.interior.subway.stairs, p.x, p.z);
      p.y = s ? s.y : 0;
      if (s && s.frac >= HALL_EXIT_AT && !subwayCool) leaveStation(s.i);
      // Walk into an open train door to board.
      if (p.x > GATE_X + 0.5 && Math.abs(p.z) >= DOOR_Z - 0.6 && !subwayCool) {
        const t = p.z >= 0 ? 0 : 1, left = game.interior.subway.doorsOpen(t);
        if (left) boardTrain(t, left);
      }
    } else if (game.interior?.train) updateMetro(p);
  }

  return {
    stationStores, GATE_TEXT, METRO_TEXT, frontOf,
    get metro() { return metro; },
    get villain() { return villain; }, villainAction,
    set forceVillain(k) { forcedVillain = k; },
    set forceGhost(v) { forcedGhost = v; },
    stationIndex, boardTrain, trainRoom, pickStop, metroGetOff, endMetro, passGate, gateFree, updateSubway,
  };
}
