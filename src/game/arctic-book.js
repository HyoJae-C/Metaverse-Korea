// The Rovaniemi Book: the last page of the fish book, an appendix (Yozi
// 2026-12-24 "낚시 도감 안에 부록처럼"). The five Finnish fish with their own
// stamps; the pages before it stay Seoul's. Open during the special, and for
// good to anyone who caught one. (ui/fishing-ui.js fishBook takes it.)
import { getLanguage, localName } from '../core/i18n.js';
import { ARCTIC_KINDS, ArcticBook, arcticOpen, PITY_CAP } from '../core/arctic.js';
import { laplandFishIcon } from '../core/lapland-fish-art.js';

const N = (en, ko, ja, zh) => ({ en, ko, ja, zh });
const L = (o, vars = {}) => localName(o, getLanguage()).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');
export const BOOK_TITLE = N('Rovaniemi Book', '로바니에미 도감', 'ロヴァニエミ図鑑', '罗瓦涅米图鉴');
const APPENDIX = N('Appendix', '부록', '付録', '附录');
const NOTE = N('Five Finnish ice-fishing fish, one of each rarity, in Rovaniemi until 31 December, 20:00 Korea time. Sell them only at the elf grandpa\'s stall there (1.25× a Seoul fish), or keep them in a fish tank at home.', '로바니에미에서 12월 31일 저녁 8시(한국 시간)까지 만나는 핀란드 얼음낚시 물고기 다섯 종, 등급마다 하나씩. 그곳 엘프 할아버지 가게에서만 팔리고(서울 물고기의 1.25배), 집 어항에도 넣을 수 있어요.', 'ロヴァニエミで12月31日20時（韓国時間）まで会えるフィンランドの氷上釣りの魚5種、各レア度に1種。そこのエルフのおじいさんの店でだけ売れ（ソウルの魚の1.25倍）、家の水槽にも入れられます。', '在罗瓦涅米到12月31日20:00（韩国时间）为止能钓到的五种芬兰冰钓鱼，每个稀有度各一种。只能在那里的精灵爷爷的鱼摊卖（首尔鱼的1.25倍），也能放进家里的鱼缸。');
const CAUGHT = N('×{n} · first {d}', '×{n} · 처음 {d}', '×{n}・初 {d}', '×{n}・首次 {d}');
const PITY = N('No Arctic char yet? Your first one comes within {n} catches.', '북극곤들매기가 아직이면, {n}마리 잡기 전에 첫 마리는 꼭 나와요.', 'ホッキョクイワナがまだなら、{n}匹釣るまでに最初の1匹は必ず来ます。', '还没有北极红点鲑？钓满{n}条之前一定会出现第一条。');
const FINNISH = { 'fi-perch': 'Ahven', 'fi-whitefish': 'Siika', 'fi-burbot': 'Made', 'fi-pike': 'Hauki', 'fi-char': 'Nieriä' };

// The five as the fishing panels want them: a Finnish name under the Korean one, their own picture.
export const ICE_KINDS = ARCTIC_KINDS.map((k) => ({ ...k, rom: FINNISH[k.id], place: 'ROVANIEMI', released: true, draw: (drawn) => laplandFishIcon(k.id, 96, 48, '', drawn) }));

const dayOf = (ms) => { const d = new Date(ms + 9 * 3600e3); return `${d.getUTCMonth() + 1}/${d.getUTCDate()}`; };

export function rovaniemiPages() {
  const dex = new ArcticBook();
  if (!arcticOpen() && !dex.found) return null;
  return {
    dex, kinds: ICE_KINDS, title: L(BOOK_TITLE), mark: L(APPENDIX),
    note: L(NOTE) + (dex.has('fi-char') ? '' : ` ${L(PITY, { n: PITY_CAP })} (${dex.dry} / ${PITY_CAP})`),
    about: (k) => (dex.has(k.id) ? `${L(CAUGHT, { n: dex.count(k.id), d: dayOf(dex.c[k.id].first) })} · ${L(k.fact)}` : null),
  };
}
