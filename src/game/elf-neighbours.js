// The elves who live in Santa Claus Village (Yozi 12-25: "엘프주민도 더놓으면좋겟네"):
// by their homes, the bakery and the toy workshop (core/elf-homes.js), three of
// them out walking. They teach you a word of Finnish. game/arctic.js puts them there.
const N = (en, ko, ja, zh) => ({ en, ko, ja, zh });
const lowSpec = typeof matchMedia === 'function' && (matchMedia('(pointer: coarse)').matches || navigator.hardwareConcurrency <= 4); // (as main.js)
const SEEN = lowSpec ? 26 : 48; // metres: further off they are not drawn

const SAY = {
  baker: [
    N('Fresh gingerbread! We call it piparkakku.', '진저브레드가 막 나왔어요! 핀란드 말로는 피파르카쿠예요.', '焼きたてのジンジャーブレッド！フィンランド語ではピパルカック。', '刚出炉的姜饼！芬兰语叫 piparkakku。'),
    N('The bakery opens when the 1,225th cookie is iced. I am at 1,190.', '과자 1,225개에 아이싱을 다 올리면 문을 열어요. 지금 1,190개째예요.', 'クッキー1,225枚の飾りが終わったら開店。今1,190枚目！', '给1,225块饼干都裱好糖霜就开门，现在第1,190块。'),
  ],
  toys: [
    N('Lelupaja means toy workshop. No peeking, it is all for tonight!', '렐루파야는 장난감 공방이라는 뜻이에요. 몰래 보기 없기, 다 오늘 밤 선물이에요!', 'レルパヤはおもちゃ工房のこと。のぞき見は禁止！', 'Lelupaja 是玩具工坊的意思。不许偷看哦！'),
    N('The little train in the window has gone round 40,000 times. It still whistles.', '창가의 꼬마 기차는 4만 바퀴를 돌았어요. 아직도 기적을 울려요.', '窓の小さな汽車は4万周しました。まだ汽笛が鳴ります。', '橱窗里的小火车已经跑了四万圈，还会鸣笛呢。'),
  ],
  aino: [
    N('Welcome to Tonttukuja, Elf Lane! Tonttu is an elf.', '엘프 골목 톤투쿠야에 어서 와요! 톤투가 엘프라는 뜻이에요.', 'エルフ小路トンットゥクヤへようこそ！トンットゥはエルフのこと。', '欢迎来到精灵小巷 Tonttukuja！Tonttu 就是精灵。'),
    N('Hyvää joulua! That is Merry Christmas in Finnish.', '휘배 요울루아! 핀란드 말로 메리 크리스마스예요.', 'ヒュヴァー・ヨウルア！フィンランド語でメリークリスマス。', 'Hyvää joulua！芬兰语的圣诞快乐。'),
  ],
  toivo: [
    N('I shovel, it snows, I shovel. A good life.', '치우면 눈이 오고, 또 치우고. 좋은 인생이에요.', '雪かき、また雪、また雪かき。いい人生です。', '我铲雪，又下雪，再铲雪。美好的人生。'),
    N('Snow is lumi. We have a word for every kind of it.', '눈은 루미예요. 눈 종류마다 이름이 따로 있어요.', '雪はルミ。雪の種類ごとに言葉があるんだ。', '雪叫 lumi，每一种雪都有自己的名字。'),
  ],
  kerttu: [
    N('My house is full of sleeping grandchildren, so I am standing outside.', '집에 손주들이 자고 있어서 나와 있어요.', '家で孫たちが寝ているから、外に出ているの。', '孙子们都在屋里睡觉，我就到外面站会儿。'),
    N('Kiitos means thank you. Say it to everyone, it costs nothing.', '키토스는 고맙다는 말이에요. 아끼지 말고 말해 줘요.', 'キートスはありがとう。みんなに言ってあげてね。', 'Kiitos 是谢谢。对大家多说说吧。'),
  ],
  veikko: [
    N('I built this snowman. He is called Pekka.', '이 눈사람 내가 만들었어! 이름은 페카야.', 'この雪だるま、ぼくが作ったんだ！名前はペッカ。', '这个雪人是我堆的！他叫佩卡。'),
    N('If you warm up at the campfire, look up. Sometimes the whole sky turns green!', '모닥불에서 불 쬘 때 위를 봐! 가끔 하늘이 온통 초록이 돼!', 'たき火にあたるときは上を見て！たまに空が緑になるよ！', '烤篝火的时候抬头看！有时整片天都会变绿！'),
  ],
  siiri: [
    N('The huskies sing at dinner time. Every single day.', '허스키들은 밥때마다 노래해요. 하루도 안 빼고요.', 'ハスキーたちはご飯の時間に歌います。毎日ね。', '哈士奇每到饭点就唱歌，天天如此。'),
    N('Look at the record board by the start. My cousin was once on it!', '출발점 옆 기록판 봤어요? 우리 사촌도 한 번 올랐어요!', 'スタート横の記録ボード見た？いとこが載ったことあるの！', '看过起点旁的排行榜吗？我表哥上过榜！'),
  ],
  onni: [
    N('Parcels, parcels. One has been barking.', '선물, 또 선물. 하나는 아까부터 멍멍 짖어요.', 'プレゼント、またプレゼント。一つはさっきから吠えてる。', '礼物，还是礼物。有一个一直在汪汪叫。'),
    N('Mind the giant elk! And if it gets you, the hospital has cocoa.', '거대 엘크 조심해요! 혹시 치여도 병원에 코코아가 있어요.', '巨大エルクに注意！ぶつかっても病院にココアがあるよ。', '小心大驼鹿！万一被撞，医院有热可可。'),
  ],
  lumi: [
    N('I walk round the big tree for luck. Today: 212 times.', '큰 트리를 돌면 행운이 온대요. 오늘 212바퀴째예요.', '大きなツリーを回ると幸運が来るの。今日は212周目。', '绕着大圣诞树走会有好运，今天第212圈。'),
    N('Hei hei! That is hello twice, or goodbye. Finnish is easy!', '헤이 헤이! 인사 두 번이면 잘 가라는 말이에요. 핀란드 말 쉽죠?', 'ヘイヘイ！2回言うと「またね」。簡単でしょ？', 'Hei hei！说两遍就是再见，芬兰语很简单吧！'),
  ],
};
const ring = (x, z, r, n = 16) => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * Math.PI * 2) * r, z + Math.sin(i / n * Math.PI * 2) * r]);

/** Who lives here: { name, look, at: { x, z, ry }, lines, path? (walked there and back, or round when `loop`) }. */
export function neighbours(A) {
  const [yellow, red, green] = A.homes, row = A.homes[7], T = A.toys, B = A.bakery;
  return [
    { name: 'Helmi', look: { shirt: 'cream', pants: 'cocoa', hair: 'chestnut' }, at: { x: B.x - 1.6, z: B.z - B.d / 2 - 2.5, ry: Math.PI }, lines: SAY.baker },
    { name: 'Väinö', look: { shirt: 'coral', pants: 'olive', hair: 'espresso' }, at: { x: T.x + 1.7, z: T.z + T.d / 2 + 2.4, ry: 0.2 }, lines: SAY.toys },
    { name: 'Aino', look: { shirt: 'coral', hair: 'caramel' }, at: { x: yellow.x + 0.9, z: yellow.z + yellow.d / 2 + 2.3, ry: 0.5 }, lines: SAY.aino },
    { name: 'Toivo', look: { shirt: 'navy', hair: 'ash' }, at: { x: red.x + 0.2, z: red.z + red.d / 2 + 2.6, ry: 0.3 }, lines: SAY.toivo },
    { name: 'Kerttu', look: { shirt: 'sky', pants: 'olive', hair: 'ash' }, at: { x: green.x + 0.4, z: green.z - green.d / 2 - 2.6, ry: Math.PI + 0.3 }, lines: SAY.kerttu },
    { name: 'Veikko', look: { shirt: 'sky', hair: 'chestnut' }, at: { x: -40, z: 22.6, ry: 1.9 }, lines: SAY.veikko },
    { name: 'Siiri', look: { shirt: 'navy', hair: 'caramel' }, at: { x: row.x + 0.6, z: row.z - row.d / 2 - 2.8, ry: Math.PI + 0.2 }, lines: SAY.siiri },
    { name: 'Onni', look: { shirt: 'coral', pants: 'olive' }, at: { x: -7.4, z: 29.2, ry: -1.5 }, lines: SAY.onni, path: { p: [[-7.4, 29.2], [-14, 29.8], [-21.6, 29.2]] } },
    { name: 'Lumi', look: { shirt: 'cream', hair: 'chestnut' }, at: { x: 6, z: 1, ry: 0 }, lines: SAY.lumi, path: { p: ring(0, 1, 6), loop: true } },
  ];
}

const PACE = 1.05; // m/s
function step(o, dt, p) {
  const P = o.path, r = o.n.ch.root;
  P.i ??= 1; P.dir ??= 1;
  if (Math.hypot(p.x - r.position.x, p.z - r.position.z) < 2.3) { turn(r, Math.atan2(p.x - r.position.x, p.z - r.position.z), dt); return 0; } // stops for you
  const [x, z] = P.p[P.i], dx = x - r.position.x, dz = z - r.position.z, d = Math.hypot(dx, dz);
  if (d < 0.12) {
    if (P.loop) P.i = (P.i + 1) % P.p.length;
    else { if (P.i + P.dir < 0 || P.i + P.dir >= P.p.length) P.dir = -P.dir; P.i += P.dir; }
    return 1;
  }
  const m = Math.min(d, PACE * dt); r.position.x += dx / d * m; r.position.z += dz / d * m;
  turn(r, Math.atan2(dx, dz), dt);
  return 1;
}
const turn = (r, want, dt) => { r.rotation.y += Math.atan2(Math.sin(want - r.rotation.y), Math.cos(want - r.rotation.y)) * Math.min(1, dt * 6); };

/** Every frame: all the village's people breathe, the walkers walk, whoever is far off is not drawn. */
export function tickNeighbours(list, dt, p, labels) {
  for (const o of list) {
    const r = o.n.ch.root, pace = o.path ? step(o, dt, p) : 0;
    r.visible = Math.hypot(p.x - r.position.x, p.z - r.position.z) < SEEN;
    if (r.visible) { o.n.ch.animate(dt, pace * 0.32); labels(o.n); }
    else { o.n.tag.style.display = 'none'; if (o.n.bubble) o.n.bubble.style.display = 'none'; }
  }
}
