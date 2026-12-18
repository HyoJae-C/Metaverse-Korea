// NPCs so the streets never feel empty: passers-by who stroll along real
// streets near their home spot, and a clerk in each shop. They live only on
// this device (not synced), and say short Korean phrases with romanization
// and a translation, which doubles as a tiny Korean lesson.
import * as THREE from 'three';
import { createCharacter } from './character.js';
import { randomLook } from '../data/appearance.js';
import { showBubble } from './players.js';
import { NAME_ROMAN, PER_ZONE, npcName } from '../data/npc-names.js';
import { FAR_PEOPLE } from './far-people.js';
const FAR2 = FAR_PEOPLE * FAR_PEOPLE;
export { NAME_ROMAN };

// Phrases: Korean, romanization (Revised Romanization), English.
export const PHRASES = {
  street: [
    ['안녕하세요!', 'annyeonghaseyo', 'Hello!'],
    ['반가워요!', 'bangawoyo', 'Nice to meet you!'],
    ['좋은 하루 보내세요!', 'joeun haru bonaeseyo', 'Have a nice day!'],
    ['날씨 좋네요!', 'nalssi jonneyo!', 'Nice weather, isn’t it?'],
  ],
  welcome: [['어서 오세요!', 'eoseo oseyo', 'Welcome!']],
  library: [
    ['도서관에서는 조용히 해 주세요.', 'doseogwaneseoneun joyonghi hae juseyo', 'Please keep quiet in the library.'],
    ['책은 자유롭게 읽으세요.', 'chaegeun jayuropge ilgeuseyo', 'Feel free to read any book.'],
    ['자리는 아무 데나 앉으셔도 돼요.', 'jarineun amu dena anjeusyeodo dwaeyo', 'You can sit anywhere.'],
  ],
  museum: [
    ['국립중앙미술관에 오신 걸 환영해요. 천천히 둘러보세요.', 'gungnipjungangmisulgwane osin geol hwanyeonghaeyo. cheoncheonhi dulleoboseyo', 'Welcome to the art museum. Take your time looking around.'],
    ['그림 앞에 서면 설명을 볼 수 있어요.', 'geurim ape seomyeon seolmyeong-eul bol su isseoyo', 'Stand in front of a painting to read about it.'],
    ['그림은 눈으로만 감상해 주세요.', 'geurimeun nuneuroman gamsanghae juseyo', 'Please enjoy the paintings with your eyes only.'],
  ],
  memorial: [
    ['전쟁역사박물관에 오신 걸 환영합니다. 조용히 둘러봐 주세요.', 'jeonjaengyeoksabangmulgwane osin geol hwanyeonghamnida. joyonghi dulleobwa juseyo', 'Welcome to the War History Museum. Please look around quietly.'],
    ['사진 앞에 서면 설명을 볼 수 있어요.', 'sajin ape seomyeon seolmyeong-eul bol su isseoyo', 'Stand in front of a photo to read about it.'],
    ['안쪽 추모실에서 헌화할 수 있어요.', 'anjjok chumosireseo heonhwahal su isseoyo', 'You can lay a flower in the memorial room at the back.'],
  ],
  culture: [
    ['어서 오세요. 천천히 둘러보세요.', 'eoseo oseyo. cheoncheonhi dulleoboseyo', 'Welcome! Take your time looking around.'],
    ['작품 앞에 서면 크게 볼 수 있어요.', 'jakpum ape seomyeon keuge bol su isseoyo', 'Stand in front of a work to see it up close.'],
    ['작품은 눈으로만 감상해 주세요.', 'jakpumeun nuneuroman gamsanghae juseyo', 'Please enjoy the works with your eyes only.'],
  ],
  photoshow: [
    ['사진전에 오신 걸 환영해요. 위층도 꼭 둘러보세요.', 'sajinjeone osin geol hwanyeonghaeyo. wicheungdo kkok dulleoboseyo', 'Welcome to the photo exhibition. Do look upstairs too.'],
    ['엘리베이터로 다른 층에 갈 수 있어요.', 'elribeiteoro dareun cheunge gal su isseoyo', 'Take the lift to the other floors.'],
    ['사진은 눈으로만 감상해 주세요.', 'sajineun nuneuroman gamsanghae juseyo', 'Please enjoy the photos with your eyes only.'],
  ],
  school: [
    ['여러분, 안녕하세요! 자리에 앉으세요.', 'yeoreobun, annyeonghaseyo! jarie anjeuseyo', 'Hello, everyone! Please take a seat.'],
    ['오늘도 열심히 공부해 봐요!', 'oneuldo yeolsimhi gongbuhae bwayo!', "Let's study hard today too!"],
    ['모르는 게 있으면 물어보세요.', 'moreuneun ge isseumyeon mureoboseyo', 'Ask me if there is anything you don’t know.'],
  ],
  bukchon: [
    ['안녕하세요! 여기는 주민들이 사는 동네라 조용히 다녀요.', 'annyeonghaseyo! yeogineun jumindeuri saneun dongnera joyonghi danyeoyo', 'Hello! People live here, so we walk quietly.'],
    ['한복이 참 잘 어울려요!', 'hanbogi cham jal eoullyeoyo!', 'Hanbok really suits you!'],
    ['북촌8경 몇 군데 찾았어요?', 'bukchon palgyeong myeot gunde chajasseoyo?', 'How many of the 8 Bukchon Views have you found?'],
    ['남의 집 대문은 함부로 열면 안 돼요.', 'namui jip daemuneun hamburo yeolmyeon an dwaeyo', 'Never open someone’s gate without asking.'],
  ],
  shop: [
    ['천천히 구경하세요!', 'cheoncheonhi gugyeonghaseyo', 'Take your time and look around!'],
    ['감사합니다!', 'gamsahamnida', 'Thank you!'],
    ['또 오세요!', 'tto oseyo', 'Please come again!'],
  ],
};
const pick = (a) => a[Math.floor(Math.random() * a.length)];
export const phraseText = ([ko, rom, en]) => `${ko}\n${rom} · ${en}`;

const v = new THREE.Vector3();
// Puts a name tag and speech bubble over a character on screen.
export function placeLabels(o, camera, width, height) {
  const r = o.ch.root;
  v.set(r.position.x, o.labelY ?? 1.55, r.position.z).project(camera);
  const dist = camera.position.distanceTo(r.position);
  const show = r.visible && v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1 && dist < 30;
  const sx = (v.x * 0.5 + 0.5) * width, sy = (-v.y * 0.5 + 0.5) * height;
  for (const el of [o.tag, o.bubble]) {
    if (!el) continue;
    el.style.display = show ? '' : 'none';
    // Keep a long bubble on screen when its speaker is near the edge.
    const half = el === o.bubble && show ? Math.min(el.offsetWidth / 2, width / 2 - 8) : 0;
    const x = half ? Math.max(half + 8, Math.min(width - half - 8, sx)) : sx;
    el.style.transform = `translate(-50%, -100%) translate(${x}px, ${sy - (el === o.bubble ? 24 : 0)}px)`;
  }
}

export function makeNpc(layer, name, look = randomLook()) {
  const ch = createCharacter(look);
  const tag = document.createElement('div');
  tag.className = 'nametag npc';
  tag.textContent = name;
  layer.appendChild(tag);
  return { ch, tag, bubble: null, name, talkT: 0 };
}

export function say(o, layer, phrase) {
  showBubble(o, layer, phraseText(phrase), 5000, 'chat npc-say');
}

const NPC_R = 0.25; // (their body, against walls)

export class StreetNpcs {
  // homes: [{ id, names, x, z }, ...] spots the NPCs stroll around (the
  // meeting zones). Names come from the zone's fixed name letter (`names`,
  // zones.json "npc"; else its id, data/npc-names.js), so each name is one
  // person and stays in the same part of town.
  // opts.who(i): { name, look } for the i-th NPC (default: the zone's name);
  // opts.keepIn(x, z): streets they may walk (e.g. Bukchon's hill village);
  // opts.phrases: what they say when greeted; opts.groundY(x, z): the street's
  // height where it is not flat (Bukchon's hill). A home's `n` overrides
  // perHome (Seongsu's seven zones are close together: one each, 12-15).
  // opts.zoneLines: greet with a line about their own zone (data/npc-lines.js,
  // loaded on the first greeting). hint(o): a line someone else may set
  // (e.g. a clue), said instead now and then; null when there is none.
  // opts.blocked(x, z, r): the street's walls (core/collision.js): they only
  // walk lines clear of them.
  constructor(scene, layer, graph, homes, perHome = PER_ZONE, opts = {}) {
    this.layer = layer;
    this.blocked = opts.blocked || null;
    this.graph = graph;
    this.list = [];
    this.keepIn = opts.keepIn || null;
    this.phrases = opts.phrases || PHRASES.street;
    this.groundY = opts.groundY || null; // (x, z) => height of the street (a hill)
    this.zoneLines = opts.zoneLines ? null : false; // null: not loaded yet
    this.hint = null;
    if (!graph.nodes.length) return;
    let i = 0;
    for (const { id, names = id, x: hx, z: hz, n = perHome } of homes) {
      for (let k = 0; k < n; k++) {
        const who = opts.who ? opts.who(i++) : { name: npcName(names, k) };
        const o = makeNpc(layer, who.name, who.look);
        o.owner = this;
        o.zone = id;
        o.home = [hx, hz];
        o.node = graph.nearest(hx + (Math.random() - 0.5) * 30, hz + (Math.random() - 0.5) * 30);
        if (this.blocked?.(...graph.nodes[o.node], NPC_R)) o.node = this._nearestClear(...graph.nodes[o.node]) ?? o.node; // (not born inside a building)
        o.prev = -1;
        o.side = Math.random() < 0.5 ? -1.8 : 1.8; // keep to one side of the street
        o.speed = 1.5 + Math.random() * 0.8;
        o.pause = Math.random() * 3;
        const [x, z] = graph.nodes[o.node];
        o.ch.root.position.set(x, this.groundY ? this.groundY(x, z) : 0, z);
        this._next(o);
        scene.add(o.ch.root);
        this.list.push(o);
      }
    }
  }

  // Pick the next street node: a random neighbour, heading home when far away.
  _next(o) {
    const g = this.graph;
    const ok = (n) => !this.keepIn || this.keepIn(g.nodes[n][0], g.nodes[n][1]);
    const nbs = g.adj[o.node].map(([n]) => n).filter((n) => n !== o.prev && ok(n));
    const options = nbs.length ? nbs : g.adj[o.node].map(([n]) => n).filter(ok);
    // Only streets they can walk without going through a building (Yozi
    // 2026-12-18: "an NPC walked through a building in front of Modu Foret"):
    // 2.8% of the lines they walked, 4.3 km, were inside a footprint.
    const sideOf = new Map();
    let clear = options;
    if (this.blocked) {
      for (const n of options) { const sd = this._clearSide(o, n); if (sd !== null) sideOf.set(n, sd); }
      clear = options.filter((n) => sideOf.has(n));
      if (!clear.length) { // (a dead end with only blocked ways: back the way they came, if that is clear)
        const back = g.adj[o.node].map(([n]) => n).filter((n) => ok(n) && !options.includes(n));
        for (const n of back) { const sd = this._clearSide(o, n); if (sd !== null) sideOf.set(n, sd); }
        clear = back.filter((n) => sideOf.has(n));
      }
      if (!clear.length) { o.target = null; o.pause = 2 + Math.random() * 3; return; } // (wait, then look again)
    }
    const far = Math.hypot(g.nodes[o.node][0] - o.home[0], g.nodes[o.node][1] - o.home[1]) > 120;
    let n = pick(clear);
    if (far) n = clear.reduce((a, b) => (Math.hypot(g.nodes[a][0] - o.home[0], g.nodes[a][1] - o.home[1]) <
      Math.hypot(g.nodes[b][0] - o.home[0], g.nodes[b][1] - o.home[1]) ? a : b));
    o.prev = o.node;
    o.target = n;
    o.walkSide = sideOf.has(n) ? sideOf.get(n) : o.side;
  }

  // The nearest street node not inside a wall (a zone in land not built yet).
  _nearestClear(x, z) {
    let best = null, bd = Infinity;
    this.graph.nodes.forEach(([nx, nz], i) => { const d = (nx - x) ** 2 + (nz - z) ** 2; if (d < bd && !this.blocked(nx, nz, NPC_R)) { bd = d; best = i; } });
    return best;
  }

  // Their side of the street to node n (their own side first, then the
  // other, then the middle) such that the line from where they stand clears
  // every wall; null if none does.
  _clearSide(o, n) {
    const g = this.graph, [ax, az] = g.nodes[o.node], [bx, bz] = g.nodes[n];
    const len = Math.hypot(bx - ax, bz - az) || 1;
    const p = o.ch.root.position;
    for (const side of [o.side, -o.side, 0]) {
      const tx = bx + (-(bz - az) / len) * side, tz = bz + ((bx - ax) / len) * side;
      const d = Math.hypot(tx - p.x, tz - p.z), steps = Math.max(1, Math.ceil(d / 0.5));
      let hit = false;
      for (let k = 1; k <= steps && !hit; k++) hit = this.blocked(p.x + (tx - p.x) * k / steps, p.z + (tz - p.z) * k / steps, NPC_R);
      if (!hit) return side;
    }
    return null;
  }

  nearest(x, z, max = 2.4) {
    let best = null, bd = max;
    for (const o of this.list) {
      const d = Math.hypot(o.ch.root.position.x - x, o.ch.root.position.z - z);
      if (d < bd) { bd = d; best = o; }
    }
    return best;
  }

  greet(o, x, z) {
    o.talkT = 5;
    o.faceX = x; o.faceZ = z;
    o.ch.wave();
    const clue = this.hint?.(o);
    if (clue) { say(o, this.layer, clue); return; }
    if (this.zoneLines === null) {
      this.zoneLines = import('../data/npc-lines.js').then((m) => { this.zoneLines = m.ZONE_LINES; }, () => { this.zoneLines = false; });
    }
    if (this.zoneLines instanceof Promise) { this.zoneLines.then(() => { if (o.talkT > 0) say(o, this.layer, this._line(o)); }); return; }
    say(o, this.layer, this._line(o));
  }

  // Mostly a line about their part of town, sometimes just a hello.
  _line(o) {
    const own = this.zoneLines?.[o.zone];
    return own && Math.random() < 0.75 ? pick(own) : pick(this.phrases);
  }

  setVisible(on) {
    for (const o of this.list) {
      o.ch.root.visible = on;
      if (!on) { o.tag.style.display = 'none'; if (o.bubble) o.bubble.style.display = 'none'; }
    }
  }

  update(dt, camera, width, height) {
    const g = this.graph;
    for (const o of this.list) {
      const r = o.ch.root;
      if (!r.visible) { // hidden (e.g. behind a wall you are outside of): no name tag either
        if (o.tag.style.display !== 'none') { o.tag.style.display = 'none'; if (o.bubble) o.bubble.style.display = 'none'; }
        continue;
      }
      // Past FAR_PEOPLE nobody draws them (core/far-people.js): they keep
      // walking, but their pose, height on the ground and name tag wait
      // till they're near (every street NPC in the city was posed every
      // frame, from kilometres away: far-draw-audit, 2026-11-25).
      const cx = r.position.x - camera.position.x, cz = r.position.z - camera.position.z;
      const far = cx * cx + cz * cz > FAR2;
      if (far !== !!o.far) {
        o.far = far;
        if (far) { o.tag.style.display = 'none'; if (o.bubble) o.bubble.style.display = 'none'; }
        else if (this.groundY) r.position.y = this.groundY(r.position.x, r.position.z);
      }
      let moving = false;
      if (o.talkT > 0) {
        o.talkT -= dt;
        turnTo(r, Math.atan2(o.faceX - r.position.x, o.faceZ - r.position.z), dt);
      } else if (o.pause > 0) {
        o.pause -= dt;
      } else if (o.target == null && this.blocked) {
        this._next(o); // (they waited at a dead end: look again)
      } else if (o.target != null) {
        const [ax, az] = g.nodes[o.node], [bx, bz] = g.nodes[o.target];
        const len = Math.hypot(bx - ax, bz - az) || 1;
        // Aim for the target node, shifted to our side of the street.
        const side = o.walkSide ?? o.side;
        const tx = bx + (-(bz - az) / len) * side, tz = bz + ((bx - ax) / len) * side;
        const dx = tx - r.position.x, dz = tz - r.position.z;
        const d = Math.hypot(dx, dz);
        if (d < 0.4) {
          o.node = o.target;
          this._next(o);
          if (Math.random() < 0.15) o.pause = 1 + Math.random() * 3;
        } else {
          const step = Math.min(d, o.speed * dt);
          r.position.x += (dx / d) * step;
          r.position.z += (dz / d) * step;
          if (this.groundY && !far) r.position.y = this.groundY(r.position.x, r.position.z);
          turnTo(r, Math.atan2(dx, dz), dt);
          moving = true;
        }
      }
      if (far) continue;
      o.ch.animate(dt, moving ? o.speed / 12 : 0);
      placeLabels(o, camera, width, height);
    }
  }
}

function turnTo(r, ry, dt) {
  let d = ry - r.rotation.y;
  d = Math.atan2(Math.sin(d), Math.cos(d));
  r.rotation.y += d * Math.min(1, dt * 8);
}
