// The plushie book (no DOM): which plushies share a shelf, what each page
// says, and the record of what you won. A win stays in the book even when the
// plushie is given away. Shown by ui/plush-book-ui.js.
import { CLAW_KINDS } from './claw-kinds.js';
import { PLUSHIES, giantOf, midOf } from './plushies.js';

// shop: whose machines have them; gold: who comes in gold when the shelf is full.
export const SHELVES = [
  { id: 'family', shop: 'lucky-claw', color: '#8a3ffc', gold: 'plush-bori', name: { en: 'Modu Seoul family', ko: '모두서울 식구' }, kinds: ['plush-simurugi', 'plush-mongle', 'plush-tiger', 'plush-tteokkochi', 'plush-bori'] },
  { id: 'cuddly', shop: 'lucky-claw', color: '#ff5fa8', gold: 'plush-bear', name: { en: 'Cuddly friends', ko: '포근 동물' }, kinds: ['plush-bear', 'plush-rabbit', 'plush-hamster', 'plush-penguin', 'plush-panda'] },
  { id: 'snacks', shop: 'lucky-claw', color: '#ff9a1f', gold: 'plush-bungeo', name: { en: 'Street snacks', ko: '서울 간식' }, kinds: ['plush-mandu', 'plush-bungeo', 'plush-samgak', 'plush-tteok', 'plush-tanghulu'] },
  { id: 'neighbours', shop: 'gotcha-claw', color: '#22b573', gold: 'plush-kkachi', name: { en: 'Street neighbours', ko: '동네 이웃' }, kinds: ['plush-kkachi', 'plush-bidulgi', 'plush-nyang', 'plush-daram', 'plush-neoguri'] },
  { id: 'legends', shop: 'gotcha-claw', color: '#3f6bff', gold: 'plush-haechi', name: { en: 'Seoul legends', ko: '서울 전설' }, kinds: ['plush-dukkeobi', 'plush-dokkaebi', 'plush-yong', 'plush-gumiho', 'plush-haechi'] },
];
export const BOOK_KINDS = SHELVES.flatMap((s) => s.kinds);
export const shelfOf = (kind) => SHELVES.find((s) => s.kinds.includes(kind));
export const rarity = (kind) => (CLAW_KINDS[kind].level ? 'level' : CLAW_KINDS[kind].rare ? 'rare' : CLAW_KINDS[kind].weight < 2 ? 'few' : 'common');

// Its sizes, small first: [size, item id]. Not every kind comes in all three.
export const sizesOf = (kind) => [['small', kind], ['mid', midOf(kind)], ['big', giantOf(kind)]].filter(([, id]) => PLUSHIES[id]);
export const SCALE = { small: 0.5, mid: 0.72, big: 1 };

export const STORY = {
  'plush-bear': { en: 'Tied its own bow tie for the first day in the machine. It is still a little crooked.', ko: '기계에 들어오는 첫날, 나비넥타이를 직접 맸다. 아직도 살짝 삐뚤다.' },
  'plush-rabbit': { en: 'Hears coins dropping three machines away. Pretends to be asleep.', ko: '세 칸 옆 기계에 동전 떨어지는 소리도 듣는다. 듣고도 자는 척한다.' },
  'plush-mongle': { en: 'Counts people instead of sheep to fall asleep. Never gets past seven.', ko: '잠이 안 오면 사람을 센다. 일곱 명을 넘겨 본 적이 없다.' },
  'plush-penguin': { en: 'Moved to Seoul for the winter and bought a hat on the first day. Seoul was colder.', ko: '따뜻하게 지내려고 서울에 왔다가 첫날 모자부터 샀다. 서울이 더 추웠다.' },
  'plush-panda': { en: 'Ordered bamboo salad, no dressing. The café is still talking about it.', ko: '카페에서 대나무 샐러드를 소스 없이 시켰다. 직원들이 아직도 그 얘기를 한다.' },
  'plush-hamster': { en: 'Keeps one seed for now and eleven for later, all in its cheeks.', ko: '지금 먹을 씨앗 하나, 나중에 먹을 씨앗 열한 개. 전부 볼에 있다.' },
  'plush-tteokkochi': { en: 'Three rice cakes on one skewer. The middle one has the least room.', ko: '한 꼬치에 떡 셋. 가운데 떡이 제일 좁다.' },
  'plush-bori': { en: 'The star of the Seongsu pop-up. It vanished the morning before opening and turned up in a claw machine.', ko: '성수 팝업의 주인공. 오픈 날 아침마다 사라지더니 인형뽑기 기계에서 발견됐다.' },
  'plush-dukkeobi': { en: 'Grandmothers say a toad coming in brings luck to the house. This one brought its own coin.', ko: '두꺼비가 들어오면 집에 복이 온다고 했다. 얘는 엽전까지 챙겨 왔다.' },
  'plush-dokkaebi': { en: 'Loves wrestling and buckwheat jelly. Bangs its club and forgets what it wished for.', ko: '씨름과 메밀묵을 좋아한다. 방망이를 두드려 놓고 뭘 빌었는지 까먹는다.' },
  'plush-mandu': { en: 'Nine pleats, folded by hand. Get it before it cools.', ko: '손으로 접은 주름이 아홉 개. 식기 전에 데려가야 한다.' },
  'plush-bungeo': { en: 'Shaped like a fish, filled with red bean. People fight over starting at the head or the tail.', ko: '생긴 건 붕어, 속은 팥. 머리부터냐 꼬리부터냐로 늘 다투게 만든다.' },
  'plush-samgak': { en: 'You open it 1, 2, 3 in order. Everybody tears the seaweed the first time.', ko: '1번, 2번, 3번 순서대로 뜯어야 한다. 처음엔 다들 김을 찢는다.' },
  'plush-tteok': { en: 'After-school favourite, by the cup. The last rice cake always goes to a friend.', ko: '학교 끝나고 먹던 그 컵. 마지막 떡 하나는 늘 친구 몫이다.' },
  'plush-tanghulu': { en: 'A crackling coat of sugar. Watch your sleeves.', ko: '겉은 바삭한 설탕 옷. 소매에 붙지 않게 조심.' },
  'plush-kkachi': { en: 'A magpie calling in the morning means good news is coming. This one sleeps in, so the news comes at lunch.', ko: '아침에 까치가 울면 반가운 소식이 온다고 했다. 얘는 늦잠꾸러기라 소식이 점심에 온다.' },
  'plush-bidulgi': { en: 'Walks, though it can fly. Saw you open that bag of crackers.', ko: '날 수 있지만 걷는다. 방금 과자 봉지 뜯는 소리를 들었다.' },
  'plush-nyang': { en: 'Runs three alleys. Has a different name in each one.', ko: '골목 세 개를 다스린다. 골목마다 불리는 이름이 다르다.' },
  'plush-daram': { en: 'Hid an acorn on Namsan and forgot where. There is an oak there now.', ko: '남산에 도토리를 묻고 자리를 잊었다. 그 자리에 참나무가 자랐다.' },
  'plush-neoguri': { en: 'Comes out by the stream at night. The leaf on its head is for a disguise it has not mastered.', ko: '밤에 하천가로 나온다. 머리 위 나뭇잎은 변신용인데 아직 성공한 적이 없다.' },
  'plush-tiger': { en: 'Old stories start "when tigers smoked pipes". It has quit.', ko: '호랑이 담배 피우던 시절 이야기의 그 호랑이. 지금은 끊었다.' },
  'plush-simurugi': { en: 'Not sad. Its face is just like that.', ko: '슬픈 거 아니다. 원래 얼굴이 그렇다.' },
  'plush-gumiho': { en: 'A nine-tailed fox from the old tales. Nine tails take all morning to brush.', ko: '옛이야기 속 꼬리 아홉 여우. 꼬리 빗다가 오전이 다 간다.' },
  'plush-yong': { en: 'Practising to fly with its magic pearl. So far it has reached the second floor.', ko: '여의주를 안고 승천 연습 중. 지금까지 2층까지 올라가 봤다.' },
  'plush-haechi': { en: 'The guardian that keeps fire away from Seoul. Also checks the gas before bed.', ko: '화재를 막아 준다는 서울의 수호 동물. 자기 전에 가스 밸브도 확인한다.' },
};

// Its centre of mass in the model's own units: where the claw has to take it (as core/claw3d.js weighs it).
export function balance(kind) {
  const { balls, stuffing } = CLAW_KINDS[kind], w = balls.map((b, i) => b[3] ** 2 * (stuffing?.[i] ?? 1)), sum = w.reduce((a, b) => a + b, 0);
  return [0, 1, 2].map((d) => balls.reduce((a, b, i) => a + b[d] * w[i], 0) / sum);
}

const KEY = 'mk.plushbook';
// { id: [how many you won, day of the first win (ms) or 0] }; giants under their own id.
export class PlushBook {
  constructor(storage = globalThis.localStorage) {
    this.storage = storage; this.c = {};
    try { const d = JSON.parse(storage?.getItem(KEY) || '{}'); for (const id of Object.keys(PLUSHIES)) if (Array.isArray(d?.[id]) && d[id][0] > 0) this.c[id] = [Math.floor(d[id][0]), Number(d[id][1]) || 0]; } catch { /* a broken save starts empty */ }
  }
  save() { try { this.storage?.setItem(KEY, JSON.stringify(this.c)); } catch { /* this visit only */ } }
  // True when it is the first of its kind.
  add(id, now = Date.now()) {
    const e = this.c[id], first = !e;
    this.c[id] = e ? [e[0] + 1, e[1]] : [1, now];
    this.save();
    return first;
  }
  // Won before the book was there: count(id) is how many you own.
  catchUp(count) {
    let more = false;
    for (const id of Object.keys(PLUSHIES)) { const n = count(id); if (n > (this.c[id]?.[0] || 0)) { this.c[id] = [n, this.c[id]?.[1] || 0]; more = true; } }
    if (more) this.save();
  }
  count(id) { return this.c[id]?.[0] || 0; }
  first(id) { return this.c[id]?.[1] || 0; }
  any(kind) { return sizesOf(kind).reduce((n, [, id]) => n + this.count(id), 0); }
  found(kinds = BOOK_KINDS) { return kinds.filter((k) => this.any(k)).length; }
  sizes(kinds = BOOK_KINDS) { return kinds.reduce((n, k) => n + sizesOf(k).filter(([, id]) => this.count(id)).length, 0); }
  full(shelf) { return this.found(shelf.kinds) === shelf.kinds.length; }
}
