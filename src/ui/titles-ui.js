// The weekly ranking board (🏆, with the notice boards) and the 🏅 titles
// window that opens when you tap your own name tag (game/weekly-titles.js loads this on first use).
import { TITLE_IDS, TITLE_ICON, MEDALS, weekEnd, FOREVER } from '../core/titles.js';
import { styleNameTag } from '../core/emblems.js';
import { L, fmt } from './pocha-ui.js';
import { t } from '../core/i18n.js';
import { won } from '../core/money.js';
import { markOf, titleOf } from '../core/player-level.js';
import './titles.css';

const KINGS = ['job', 'delivery', 'saver', 'rich', 'fund', 'bike']; // the week's top three: 🥇🥈🥉 (title_settings.king_n)
const GOALS = ['student', 'walk', 'errand', 'hobby', 'angler']; // anyone who reaches it
const T = {
  kings: { en: '🏆 Top three this week', ko: '🏆 이번 주 1~3등', ja: '🏆 今週の1〜3位', zh: '🏆 本周前三名' },
  goals: { en: '🎖️ Reached this week', ko: '🎖️ 이번 주 달성', ja: '🎖️ 今週の達成', zh: '🎖️ 本周达成' },
  levelHow: { en: 'The ten highest levels of all. This one adds up for good: it doesn’t reset on Wednesday and gives no weekly title.', ko: '레벨이 가장 높은 열 명이에요. 레벨은 계속 쌓여서 수요일에 초기화되지 않고, 주간 칭호도 없어요.', ja: 'レベルが最も高い10人です。レベルは積み重なるので水曜日にリセットされず、週間称号もありません。', zh: '等级最高的十个人。等级一直累积，周三不会重置，也没有每周称号。' },
  segKings: { en: '🏆 Top 3', ko: '🏆 1~3등', ja: '🏆 1〜3位', zh: '🏆 前三名' },
  segGoals: { en: '🎖️ Goals', ko: '🎖️ 달성', ja: '🎖️ 達成', zh: '🎖️ 达成' },
  segLevel: { en: '⭐ Level', ko: '⭐ 레벨', ja: '⭐ レベル', zh: '⭐ 等级' },
  levelKeeps: { en: '⭐ Adds up for good, no reset', ko: '⭐ 초기화 없이 계속 쌓여요', ja: '⭐ リセットなしで積み重なります', zh: '⭐ 一直累积，不重置' },
  howOpen: { en: 'How it counts and what you get', ko: '어떻게 세고, 무엇을 받나요?', ja: '数え方ともらえるもの', zh: '怎么计算、能得到什么？' },
  rankNo: { en: '#{n}', ko: '{n}위', ja: '{n}位', zh: '第{n}名' },
  noRecord: { en: 'No record yet', ko: '기록 없음', ja: '記録なし', zh: '还没有记录' },
  board: { en: 'Weekly Ranking', ko: '주간 랭킹', ja: '週間ランキング', zh: '每周排行' },
  reset: { en: 'Resets Wednesday 06:00 (Korea) · {left} left', ko: '수요일 06:00 초기화 · {left} 남음', ja: '水曜06:00（韓国）にリセット · 残り{left}', zh: '周三06:00（韩国）重置 · 剩{left}' },
  dh: { en: '{d}d {h}h', ko: '{d}일 {h}시간', ja: '{d}日{h}時間', zh: '{d}天{h}小时' },
  h: { en: '{h}h {m}m', ko: '{h}시간 {m}분', ja: '{h}時間{m}分', zh: '{h}小时{m}分' },
  kingHow: {
    en: 'The top three this week wear “{title}” over their name all next week, with 🥇 🥈 🥉 for their place.',
    ko: '이번 주 1~3등은 다음 주 일주일 동안 이름 위에 「{title}」을 달아요. 앞에 등수대로 🥇 🥈 🥉이 붙어요.',
    ja: '今週の1〜3位は来週1週間、名前の上に「{title}」を付けられます。順位に合わせて🥇🥈🥉が付きます。',
    zh: '本周前三名下周一整周都能在名字上方戴上「{title}」，前面按名次带🥇🥈🥉。',
  },
  how_job: { en: 'Counts paid part-time shifts (mart, restaurant). Deliveries count for the delivery board.', ko: '돈을 받은 알바(마트·식당) 횟수예요. 배달은 배달왕에 따로 쳐요.', ja: '給料が出たバイト（マート・食堂）の回数。配達は配達王で数えます。', zh: '统计领到工资的打工（超市、餐厅）次数。外卖另计在外卖王。' },
  how_delivery: { en: 'Counts paid delivery runs.', ko: '돈을 받은 배달 횟수예요.', ja: '給料が出た配達の回数です。', zh: '统计领到工资的外卖次数。' },
  how_saver: { en: 'Counts what stayed in the bank all week: the least in your savings account this week, plus term deposits open the whole week.', ko: '일주일 내내 은행에 둔 돈이에요. 이번 주 통장에서 가장 적었던 금액 + 한 주 내내 들어 있던 정기예금.', ja: '1週間ずっと銀行にあったお金。今週の通帳の最低額＋1週間ずっと続いた定期預金。', zh: '一整周都存在银行的钱：本周存折的最低余额＋整周未到期的定期存款。' },
  how_rich: { en: 'Counts the won made investing at Modu Securities this week: what your shares gained, sold or not.', ko: '이번 주 모두증권 투자로 번 돈이에요. 팔았든 안 팔았든 주식이 오른 만큼 쳐요.', ja: '今週モドゥ証券の投資で増えたお金。売っても売らなくても値上がり分を数えます。', zh: '本周在模都证券投资赚到的钱，卖没卖都按上涨部分计算。' },
  how_fund: { en: 'Counts this week’s return on investing. Only players with {min} or more at work take part.', ko: '이번 주 투자 수익률이에요. {min} 이상 투자한 사람만 순위에 들어요.', ja: '今週の投資の利回り。{min}以上投資した人だけが順位に入ります。', zh: '本周投资收益率。投资{min}以上的人才进入排名。' },
  how_bike: { en: 'Counts the distance ridden on a bike this week (the map is Seoul at a quarter, so it counts four times).', ko: '이번 주 자전거로 달린 거리예요. 지도가 실제의 4분의 1이라 4배로 쳐요.', ja: '今週自転車で走った距離。地図は実際の4分の1なので4倍で数えます。', zh: '本周骑自行车的距离。地图是真实首尔的四分之一，所以按4倍计算。' },
  how_walk: { en: 'Walk or run {need} steps on foot this week (rides and the subway don’t count) and you wear “{title}” all next week. Everyone who does gets it.', ko: '이번 주 걸어서 {need}보를 채우면(탈것·지하철 빼고) 다음 주 일주일 동안 「{title}」을 달아요. 채우면 누구나 받아요.', ja: '今週、歩いて{need}歩（乗り物・地下鉄は除く）達成すると来週1週間「{title}」を付けられます。達成すれば誰でも。', zh: '本周步行满{need}步（不含交通工具和地铁），下周一整周可戴「{title}」。达到的人都能得到。' },
  how_errand: { en: 'Do {need} daily missions this week and you wear “{title}” all next week. Everyone who does gets it.', ko: '이번 주 일일 미션을 {need}개 하면 다음 주 일주일 동안 「{title}」을 달아요. 채우면 누구나 받아요.', ja: '今週デイリーミッションを{need}個こなすと、来週1週間「{title}」を付けられます。達成すれば誰でも。', zh: '本周完成{need}个每日任务，下周一整周可戴「{title}」。达到的人都能得到。' },
  how_hobby: { en: 'Land {need} fish this week and you wear “{title}” all next week. Everyone who does gets it.', ko: '이번 주 물고기를 {need}마리 낚으면 다음 주 일주일 동안 「{title}」을 달아요. 채우면 누구나 받아요.', ja: '今週魚を{need}匹釣ると、来週1週間「{title}」を付けられます。達成すれば誰でも。', zh: '本周钓到{need}条鱼，下周一整周可戴「{title}」。达到的人都能得到。' },
  how_angler: { en: 'Land {need} ★3–★5 fish this week (by hand) and you wear “{title}” all next week. Everyone who does gets it.', ko: '이번 주 ★3~★5 물고기를 합쳐서 {need}마리 낚으면(손낚시) 다음 주 일주일 동안 「{title}」을 달아요. 채우면 누구나 받아요.', ja: '今週★3〜★5の魚を合わせて{need}匹（手釣り）釣ると、来週1週間「{title}」を付けられます。達成すれば誰でも。', zh: '本周（手动）钓到★3–★5的鱼共{need}条，下周一整周可戴「{title}」。达到的人都能得到。' },
  prog_walk: { en: 'Steps this week: {n}/{need}', ko: '이번 주 걸음: {n}/{need}보', ja: '今週の歩数: {n}/{need}', zh: '本周步数：{n}/{need}' },
  prog_hobby: { en: 'Fish this week: {n}/{need}', ko: '이번 주 낚은 물고기: {n}/{need}마리', ja: '今週の釣果: {n}/{need}匹', zh: '本周钓鱼：{n}/{need}条' },
  prog_angler: { en: '★3+ fish this week: {n}/{need}', ko: '이번 주 ★3 이상: {n}/{need}마리', ja: '今週の★3以上: {n}/{need}匹', zh: '本周★3以上：{n}/{need}条' },
  prog_errand: { en: 'Missions this week: {n}/{need}', ko: '이번 주 미션: {n}/{need}개', ja: '今週のミッション: {n}/{need}', zh: '本周任务：{n}/{need}' },
  studentHow: {
    en: 'Study words at the language school on {need} days of the week (10 questions make a day) and you wear “{title}” all next week. Everyone who does gets it.',
    ko: '어학당에서 한 주에 {need}일 단어 공부를 하면(하루 10문제) 다음 주 일주일 동안 「{title}」을 달아요. 채우면 누구나 받아요.',
    ja: '語学堂で週に{need}日単語を勉強すると（1日10問）、来週1週間「{title}」を付けられます。達成すれば誰でももらえます。',
    zh: '在语学堂一周学习单词{need}天（每天10题），下周一整周就能戴上「{title}」。达到的人都能得到。',
  },
  days: { en: 'Days studied this week: {n}/{need}', ko: '이번 주 공부한 날: {n}/{need}', ja: '今週勉強した日: {n}/{need}', zh: '本周学习天数：{n}/{need}' },
  done: { en: 'Done! You wear it from Wednesday.', ko: '달성! 수요일부터 달 수 있어요.', ja: '達成！水曜日から付けられます。', zh: '达成！周三起可以佩戴。' },
  wearingN: { en: 'Wearing it now: {n}', ko: '지금 달고 있는 사람: {n}명', ja: '今付けている人: {n}人', zh: '现在佩戴的人：{n}人' },
  students: { en: 'Wearing it now: {n}', ko: '지금 모범생: {n}명', ja: '今の模範生: {n}人', zh: '现在的模范生：{n}人' },
  times: { en: '{n}×', ko: '{n}번', ja: '{n}回', zh: '{n}次' },
  now: { en: 'Wearing it this week: {name}', ko: '지금 칭호: {name}', ja: '今週の称号: {name}', zh: '本周称号：{name}' },
  empty: { en: 'Nobody yet. It could be you!', ko: '아직 아무도 없어요. 1등 해 보세요!', ja: 'まだ誰もいません。1位を狙おう！', zh: '还没有人，来争第一吧！' },
  loading: { en: 'Loading…', ko: '불러오는 중…', ja: '読み込み中…', zh: '加载中…' },
  missing: { en: 'The ranking board is being set up. Please come back soon!', ko: '랭킹표를 준비하고 있어요. 조금만 기다려 주세요!', ja: 'ランキングを準備中です。もう少しお待ちください！', zh: '排行榜准备中，请稍后再来！' },
  error: { en: 'Couldn’t reach the server. Try again in a moment.', ko: '서버에 연결하지 못했어요. 잠시 후 다시 해 주세요.', ja: 'サーバーにつながりませんでした。少ししてからもう一度。', zh: '无法连接服务器，请稍后再试。' },
  signin: { en: 'The ranking needs the server. Try again in a moment.', ko: '랭킹은 서버 연결이 필요해요. 잠시 후 다시 해 주세요.', ja: 'ランキングにはサーバー接続が必要です。', zh: '排行榜需要连接服务器。' },
  // the titles window (tap your own name tag)
  tabHow: { en: 'Titles you earned last week go over your name tag for this week. One at a time.', ko: '지난주에 얻은 칭호를 이번 주 일주일 동안 이름표 위에 달 수 있어요. 한 번에 하나만.', ja: '先週もらった称号を今週1週間、名札の上に付けられます。一度に1つ。', zh: '上周获得的称号本周可以戴在名牌上方，一次一个。' },
  until: { en: 'Yours until Wednesday 06:00', ko: '수요일 06:00까지', ja: '水曜06:00まで', zh: '到周三06:00' },
  notYet: { en: 'Not this week', ko: '이번 주엔 없음', ja: '今週はなし', zh: '本周没有' },
  special: { en: '🎄 Christmas 2026', ko: '🎄 2026 크리스마스', ja: '🎄 2026年クリスマス', zh: '🎄 2026圣诞' },
  forever: { en: 'Yours for good: you found Santa', ko: '영구 · 산타를 찾았어요', ja: 'ずっと · サンタを見つけた', zh: '永久 · 找到了圣诞老人' },
  wear: { en: 'Wear', ko: '달기', ja: '付ける', zh: '佩戴' },
  off: { en: 'Take off', ko: '빼기', ja: '外す', zh: '取下' },
  wearing: { en: 'Wearing', ko: '착용 중', ja: '着用中', zh: '佩戴中' },
  hidden: { en: 'Titles don’t show during the drone show and the fireworks.', ko: '드론쇼·불꽃놀이 동안에는 칭호가 안 보여요.', ja: 'ドローンショーと花火の間は称号が表示されません。', zh: '无人机表演和烟花期间不显示称号。' },
  tagHint: { en: 'Tap your own name tag to put on a title you won.', ko: '받은 칭호는 내 이름표를 누르면 달 수 있어요.', ja: 'もらった称号は自分の名札を押すと付けられます。', zh: '获得的称号点自己的名牌就能戴上。' },
  where: { en: 'See the race at the 🏆 board by the notice boards.', ko: '순위는 게시판 옆 🏆 랭킹표에서 볼 수 있어요.', ja: '順位は掲示板の横の🏆ランキングで見られます。', zh: '排名可在留言板旁的🏆排行榜查看。' },
};
const tt = (k, v) => fmt(L(T[k]), v || {});
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

function leftText(ms) {
  const m = Math.max(0, Math.floor(ms / 60000));
  const d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60);
  return d > 0 ? tt('dh', { d, h }) : tt('h', { h, m: m % 60 });
}

export class TitlesUI {
  // board() → Promise<the server's title_board() answer | null>; levels() →
  // Promise<the server's level_board() answer | null> (asked when its tab opens); mine() → Set
  // of titles I hold; worn() → the one I wear; name() → my name; wear(id|null);
  // titleText(id, place?, plain?) → '🥈 …' / '📚 …'; place(id) → my place in a king I hold (0: none)
  constructor(opts) {
    Object.assign(this, opts);
    this.root = el('div', 'sheet board-panel rank-panel');
    this.root.id = 'rank-panel';
    this.root.hidden = true;
    this.root.setAttribute('role', 'dialog');
    (document.getElementById('board-panel')?.parentNode || document.body).append(this.root);
    this.kind = 'level'; // the level ranking first (Yozi 2026-12-26)
    this.data = null;
    this.asking = 0;
  }
  get open() { return !this.root.hidden; }
  close() { this.root.hidden = true; }

  // 🏅 my titles: tapping my own name tag opens this.
  showTag() {
    this.view = 'tag';
    this.root.hidden = false;
    this.render();
  }

  async showBoard() {
    this.view = 'board';
    this.root.hidden = false;
    this.data = null;
    this.lv = null;
    this.render();
    if (this.kind === 'level') this.askLevels();
    const my = ++this.asking;
    const d = await this.board().catch(() => null);
    if (my !== this.asking) return;
    this.data = d || { status: 'error' };
    this.render();
  }

  // The level tab's own question (supabase/154_level_board.sql).
  async askLevels() {
    if (this.lv || !this.levels) return;
    const my = this.asking;
    const d = await this.levels().catch(() => null);
    if (my !== this.asking && this.lv) return;
    this.lv = d || { status: 'error' };
    if (this.open && this.view === 'board') this.render();
  }

  render() {
    const x = el('button', 'sheet-x', '✕');
    x.setAttribute('aria-label', 'Close');
    x.onclick = () => this.close();
    this.root.classList.toggle('rk', this.view !== 'tag');
    if (this.view === 'tag') { this.root.replaceChildren(x, el('strong', 'wallet-title', '🏅 ' + t('title.tab')), ...this.tagBody()); return; }
    // The board (Yozi 2026-12-25 "랭킹표 가시성좋게"): a coloured head with the
    // reset clock, three tabs, the board's icons, a podium for the top three,
    // the rest below, the how-to folded away and my own place pinned at the bottom.
    const d = this.data;
    const group = this.kind === 'level' ? 'level' : GOALS.includes(this.kind) ? 'goals' : 'kings';
    const head = el('div', 'rk-head');
    head.append(el('div', 'rk-title', '🏆 ' + tt('board')),
      el('div', 'rk-reset', group === 'level' ? tt('levelKeeps') : '⏳ ' + tt('reset', { left: leftText((d?.until || weekEnd(Date.now())) - Date.now()) })));
    const seg = el('div', 'rk-seg');
    for (const [id, label] of [['level', 'segLevel'], ['kings', 'segKings'], ['goals', 'segGoals']]) {
      const b = el('button', group === id ? 'on' : '', tt(label));
      b.onclick = () => {
        if (group === id) return;
        this.kind = id === 'level' ? 'level' : id === 'goals' ? GOALS[0] : KINGS[0];
        this.render();
        if (id === 'level') this.askLevels();
      };
      seg.append(b);
    }
    const body = el('div', 'rk-body');
    if (group !== 'level') {
      const cats = el('div', 'rk-cats');
      for (const id of group === 'goals' ? GOALS : KINGS) {
        const b = el('button', 'rk-cat' + (this.kind === id ? ' on' : ''));
        b.append(el('span', 'ic', TITLE_ICON[id]), el('span', 'nm', t('title.' + id)));
        b.onclick = () => { this.kind = id; this.render(); };
        cats.append(b);
      }
      body.append(cats);
    }
    let foot = null;
    if (group === 'level') [foot] = this.levelBody(body);
    else if (!d) body.append(el('p', 'fine', tt('loading')));
    else if (d.status !== 'ok') body.append(el('p', 'board-empty', tt(d.status === 'missing' ? 'missing' : d.status === 'signin' ? 'signin' : 'error')));
    else if (this.kind === 'student') body.append(...this.studentBody(d));
    else if (GOALS.includes(this.kind)) body.append(...this.goalBody(d, this.kind));
    else [foot] = this.kingBody(d, this.kind, body);
    this.root.replaceChildren(...[x, head, seg, body, foot].filter(Boolean));
  }

  // A mark in front of a name: from the level when known, else asked of the server (game/name-levels.js).
  markEl(name, lv) {
    const m = el('span', 'tag-mark');
    const put = (k) => { if (Number.isInteger(k) && k >= 0 && k <= 6) m.className = 'tag-mark m' + k; else m.remove(); };
    if (lv) put(markOf(lv));
    else if (name === this.name() && this.myMark?.() != null) put(this.myMark());
    else if (this.markOf) this.markOf(name).then(put, () => m.remove());
    else m.remove();
    return m;
  }
  nameEl(cls, name, lv) {
    const b = el('b', cls);
    b.append(this.markEl(name, lv), el('span', 'rk-nm', name));
    return b;
  }

  // rows: [{ name, value, sub?, lv? }] best first. The top three stand on a podium (2 · 1 · 3).
  podium(rows) {
    const pod = el('div', 'rk-podium');
    for (const i of [1, 0, 2]) {
      const r = rows[i];
      const c = el('div', 'rk-pod p' + (i + 1) + (r ? (r.name === this.name() ? ' me' : '') : ' empty'));
      c.append(el('div', 'rk-medal', MEDALS[i]));
      if (r) {
        c.append(this.nameEl('rk-pname', r.name, r.lv), el('div', 'rk-pval', r.value));
        if (r.sub) c.append(el('div', 'rk-psub', r.sub));
      } else c.append(el('div', 'rk-pname', '—'));
      c.append(el('div', 'rk-step', String(i + 1)));
      pod.append(c);
    }
    return pod;
  }
  rest(rows) {
    if (rows.length <= 3) return null;
    const ol = el('ol', 'rk-list');
    rows.slice(3).forEach((r, k) => {
      const li = el('li', 'rk-row' + (r.name === this.name() ? ' me' : ''));
      li.append(el('span', 'rk-no', String(k + 4)), this.nameEl('rk-name', r.name, r.lv));
      if (r.sub) li.append(el('span', 'rk-sub', r.sub));
      li.append(el('span', 'rk-val', r.value));
      ol.append(li);
    });
    return ol;
  }
  meBar(rank, value, lv, sub) {
    const bar = el('div', 'rk-me');
    bar.append(el('span', 'rk-no', rank > 0 ? tt('rankNo', { n: rank }) : '—'), this.nameEl('rk-name', this.name(), lv));
    if (sub) bar.append(el('span', 'rk-sub', sub));
    bar.append(el('span', 'rk-val', value));
    return bar;
  }
  how(...lines) {
    const det = el('details', 'rk-how');
    det.append(el('summary', '', 'ⓘ ' + tt('howOpen')), ...lines.map((l) => el('p', '', l)));
    det.addEventListener('toggle', () => { if (det.open) det.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); });
    return det;
  }

  // ⭐ Level: the ten highest levels, each with its rank word, and my own place.
  levelBody(body) {
    const d = this.lv;
    if (!d) { body.append(el('p', 'fine', tt('loading'))); return []; }
    if (d.status !== 'ok') { body.append(el('p', 'board-empty', tt(d.status === 'missing' ? 'missing' : d.status === 'signin' ? 'signin' : 'error'))); return []; }
    const rows = (Array.isArray(d.top) ? d.top : []).map((r) => {
      const lv = Math.max(1, Math.floor(Number(r.lv)) || 1);
      return { name: r.name, lv, value: 'Lv ' + lv, sub: t('level.rank.' + titleOf(lv).id) };
    });
    if (!rows.length) body.append(el('p', 'board-empty', tt('empty')));
    else body.append(...[this.podium(rows), this.rest(rows)].filter(Boolean));
    body.append(this.how(tt('levelHow')));
    const me = d.me || {}, myLv = Math.max(1, Math.floor(Number(me.lv)) || 1);
    return [this.meBar(me.rank, 'Lv ' + myLv, myLv, t('level.rank.' + titleOf(myLv).id))];
  }

  kingBody(d, id, body) {
    const amount = (n) => (id === 'saver' || id === 'rich' ? won(n)
      : id === 'fund' ? '+' + (n / 100).toFixed(2) + '%'
        : id === 'bike' ? (n * 4 / 1000).toFixed(1) + ' km'
          : tt('times', { n }));
    const rows = (d[id]?.top || []).map((r) => ({ name: r.name, value: amount(r.n) }));
    if (!rows.length) body.append(el('p', 'board-empty', tt('empty')));
    else body.append(...[this.podium(rows), this.rest(rows)].filter(Boolean));
    const wearers = d.wearers?.[id] || [];
    const placeOf = d.wearers?.place?.[id] || {};
    if (wearers.length) body.append(el('p', 'rank-now', tt('now', { name: wearers.map((n) => (MEDALS[(placeOf[n] || 1) - 1] || '') + ' ' + n).join(', ') })));
    body.append(this.how(tt('how_' + id, { min: won(d.fund_min || 1000000) }), tt('kingHow', { title: this.titleText(id, 1, true) }), tt('tagHint')));
    const me = d[id]?.me;
    return [this.meBar(me?.n > 0 ? me.rank : 0, me?.n > 0 ? amount(me.n) : tt('noRecord'))];
  }

  studentBody(d) {
    const need = d.need || 5, n = d.study?.days || 0;
    const dots = el('div', 'rank-dots');
    for (let i = 0; i < 7; i++) dots.append(el('span', i < n ? 'on' : (i < need ? 'need' : ''), i < n ? '📚' : '·'));
    const out = [el('p', 'fine', tt('studentHow', { need, title: this.titleText('student') })), el('p', 'rank-me', tt('days', { n, need })), dots];
    if (n >= need) out.push(el('p', 'rank-now', tt('done')));
    out.push(el('p', 'fine', tt('students', { n: (d.wearers?.student || []).length })));
    return out;
  }

  goalBody(d, id) {
    const g = d.goals?.[id] || { n: 0, need: { walk: 100000, errand: 75, hobby: 300, angler: 10 }[id] || 1 };
    const num = (v) => Number(v).toLocaleString();
    const bar = el('div', 'rank-bar');
    const fill = el('span');
    fill.style.width = Math.min(100, (g.n / g.need) * 100) + '%';
    bar.append(fill);
    const out = [el('p', 'fine', tt('how_' + id, { need: num(g.need), title: this.titleText(id) })), el('p', 'rank-me', tt('prog_' + id, { n: num(g.n), need: num(g.need) })), bar];
    if (g.n >= g.need) out.push(el('p', 'rank-now', tt('done')));
    out.push(el('p', 'fine', tt('wearingN', { n: (d.wearers?.[id] || []).length })));
    return out;
  }

  // The 🏅 window: my tag as others see it, then each title (wear the ones I hold).
  tagBody() {
    const mine = this.mine(), worn = this.worn();
    const prev = el('div', 'title-preview');
    const tag = el('div', 'nametag me');
    styleNameTag(tag, this.name(), {}, { title: worn && mine.has(worn) ? { text: this.titleText(worn), place: this.place?.(worn) || 1 } : null });
    prev.append(tag);
    const nodes = [el('p', 'fine', tt('tabHow')), prev];
    for (const id of TITLE_IDS) {
      const forever = FOREVER.includes(id);
      if (forever && !mine.has(id)) continue; // (a special one shows only to those who have it)
      if (id === KINGS[0]) nodes.push(el('b', 'rank-group', tt('kings')));
      if (id === GOALS[0]) nodes.push(el('b', 'rank-group', tt('goals')));
      if (forever) nodes.push(el('b', 'rank-group', tt('special')));
      const row = el('div', 'title-row' + (mine.has(id) ? ' have' : ''));
      const info = el('div', 'title-info');
      info.append(el('b', '', this.titleText(id, undefined, !mine.has(id))), el('small', 'fine', forever ? tt('forever') : mine.has(id) ? tt('until') : tt('notYet')));
      row.append(info);
      if (mine.has(id)) {
        const on = worn === id;
        const b = el('button', 'chip' + (on ? ' on' : ''), on ? tt('off') : tt('wear'));
        b.onclick = () => { this.wear(on ? null : id); this.render(); };
        row.append(b);
      }
      nodes.push(row);
    }
    nodes.push(el('p', 'fine', tt('where')), el('p', 'fine', tt('hidden')));
    return nodes;
  }
}
