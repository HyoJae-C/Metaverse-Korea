// Ice fishing in Rovaniemi, played just like the Han River (Yozi 12-23 "얼음낚시도
// 기존 낚시랑 동일 방식으로"): the same panel, bite, two reel buttons, gauge, slips
// off the hook, auto fishing and rod skins (ui/fishing-panels.js). Its own here: five
// Finnish fish, the Lapland book and bucket, the elf grandpa's bait. No old boots.
import { getLanguage, localName, t } from '../core/i18n.js';
import { escapeChance, TIER_NAMES } from '../core/fishing.js';
import { ARCTIC_KINDS, BAIT_BOOST, chanceOf, rollBite } from '../core/arctic.js';
import { laplandFishIcon } from '../core/lapland-fish-art.js';
import { FishingUI } from '../ui/fishing-panels.js';
import { el, fishName, fishStampIcon, pct, pctOf } from '../ui/fishing-ui.js';

const N = (en, ko, ja, zh) => ({ en, ko, ja, zh });
const L = (o) => localName(o, getLanguage());
const WORDS = {
  'fish.title': N('Rovaniemi ice fishing', '로바니에미 얼음낚시', 'ロヴァニエミの氷上釣り', '罗瓦涅米冰钓'),
  'fish.bag': N('Rovaniemi bucket {n}/{max} · worth 🪙 {coins}', '로바니에미 양동이 {n}/{max} · 🪙 {coins}어치', 'ロヴァニエミのバケツ {n}/{max} · 🪙 {coins}相当', '罗瓦涅米桶 {n}/{max} · 值 🪙 {coins}'),
  'fish.full': N("Your bucket is full. Sell it at the elf grandpa's fish shop.", '양동이가 가득 찼어요. 엘프 할아버지 생선 가게에서 팔아요.', 'バケツがいっぱい。エルフのおじいさんの魚屋で売ってね。', '桶满了，去精灵爷爷的鱼店卖掉吧。'),
  'fish.book': N('Rovaniemi Book', '로바니에미 도감', 'ロヴァニエミ図鑑', '罗瓦涅米图鉴'),
  'fish.bookNew': N('📖 New in your Rovaniemi Book! {k} / {all}', '📖 로바니에미 도감에 새로 등록! {k} / {all}', '📖 ロヴァニエミ図鑑に新登録！{k} / {all}', '📖 罗瓦涅米图鉴新收录！{k} / {all}'),
  'bait.plain': N("🪱 Plain bait. The elf grandpa's fish shop sells better bait.", '🪱 일반 미끼. 더 좋은 미끼는 엘프 할아버지 생선 가게에서 팔아요.', '🪱 普通のエサ。いいエサはエルフのおじいさんの魚屋で。', '🪱 普通鱼饵。精灵爷爷的鱼店有更好的。'),
};
const say = (key, vars = {}) => (WORDS[key] ? L(WORDS[key]).replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '') : t(key, vars));
const BAIT_NAME = N('Rovaniemi bait', '로바니에미 미끼', 'ロヴァニエミのエサ', '罗瓦涅米鱼饵');
const HAND = N('Hand', '직접', '手釣り', '手钓'), AUTO = N('Auto', '자동', '自動', '自动');
const FINNISH = { 'fi-perch': 'Ahven', 'fi-whitefish': 'Siika', 'fi-burbot': 'Made', 'fi-pike': 'Hauki', 'fi-char': 'Nieriä' };

// The five as the panel wants them: a Finnish name under the Korean one, their own picture.
const KINDS = ARCTIC_KINDS.map((k) => ({ ...k, rom: FINNISH[k.id], place: 'ROVANIEMI', draw: (drawn) => laplandFishIcon(k.id, 96, 48, '', drawn) }));
export const iceFish = (id) => KINDS.find((k) => k.id === id) || null;
const COMMON = KINDS.filter((k) => k.rarity < 3), COMMON_W = COMMON.reduce((a, k) => a + k.w, 0);
const RARE = KINDS.filter((k) => k.rarity >= 3).reduce((a, k) => a + chanceOf(k), 0);
const baited = (k) => chanceOf(k) * (k.rarity >= 3 ? BAIT_BOOST : 1) / (1 + RARE * (BAIT_BOOST - 1));

// bait: { left(), use() }; show: main.js fishShow (rod, motion, noise); openBook().
export class IceFishingUI extends FishingUI {
  constructor({ bucket, book, bait, rod, show, onCatch, onClose, openBook }) {
    const root = el('div', 'sheet order-panel fish-panel');
    root.hidden = true;
    document.getElementById('fish-panel').after(root);
    super({
      ...show, root, bag: bucket, rod, onCatch, onClose,
      dex: { all: KINDS.length, say, get title() { return L(WORDS['fish.book']); }, get kinds() { return book.found; }, get total() { return KINDS.reduce((a, k) => a + book.count(k.id), 0); }, get availableComplete() { return book.found === KINDS.length; }, add: (id) => book.add(id), count: (id) => book.count(id) },
      bait: { name: () => L(BAIT_NAME), get left() { return bait.left(); }, get bait() { return bait.left() > 0 ? { id: 'lapland', rare: Math.round(KINDS.reduce((a, k) => a + (k.rarity >= 3 ? baited(k) : 0), 0) * 1000) / 10 } : null; }, use() { const b = this.bait; if (b) bait.use(); return b; } },
    });
    this.book = book;
    this.openBook = openBook;
  }

  get kinds() { return KINDS.length; }
  _say(key, vars) { return say(key, vars); }
  _roll(lucky, park, bait) { return iceFish(rollBite(Math.random, !!bait, this.book.dry).id); }
  _rollAuto() { let r = Math.random() * COMMON_W; return COMMON.find((k) => (r -= k.w) < 0) || COMMON[0]; }
  _share(k) { return chanceOf(k) * 100; }
  _about(k) { return el('small', null, L(k.fact)); }
  renderBook() { this.openBook(); }

  renderOdds() {
    this.state = 'odds';
    this._frame();
    const wrap = el('div', 'fish-odds'), bait = this.bait.bait;
    if (bait) wrap.append(el('p', 'fish-odds-note', t('bait.on', { name: L(BAIT_NAME), n: this.bait.left, p: bait.rare })));
    const line = (cls, ...cells) => { const r = el('div', 'fish-odds-row' + cls); r.append(...cells); wrap.append(r); };
    line(' head', el('span'), el('span'), el('span', null, L(HAND)), el('span', null, L(AUTO)), el('span', null, '🪙'));
    for (const k of KINDS) {
      const tier = el('div', 'fish-odds-tier tier-' + k.rarity), name = el('span', 'fish-name', fishName(k));
      tier.append(el('b', null, '★'.repeat(k.rarity)), el('span', null, L(TIER_NAMES[k.rarity])));
      wrap.append(tier);
      name.append(el('small', null, `💨 ${pctOf(escapeChance(k, 0, this.hold))}`));
      line('', fishStampIcon(k, 'fish-emoji ice-odds'), name, el('b', null, pct((bait ? baited(k) : chanceOf(k)) * 100)), el('span', null, k.rarity < 3 ? pct(k.w / COMMON_W * 100) : '—'), el('span', null, String(k.price)));
    }
    const back = el('button', 'primary', '🎣 ' + t('fish.back')), actions = el('div', 'order-actions');
    back.onclick = () => this.renderIdle();
    actions.append(back);
    this.root.append(wrap, actions);
  }
}
