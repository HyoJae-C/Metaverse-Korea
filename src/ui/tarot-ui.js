// Tarot reading at the tarot cafés: pick a kind of reading (past/present/
// future, dating luck, friendship luck or money luck), pay, the reader shuffles the
// 78 cards, you pick three face-down cards, they flip over and the reader
// explains each. Dating and friendship readings can be done with a friend sitting at
// the same table: you pick the first card, they pick the second on their
// screen, and the third is chosen together: both tap the card they want, and
// when it is the same one it turns over. Not agreed in time: the one who
// invited picks. Just for fun; the deck is in
// data/tarot.js, the messages in core/tarot-queue.js.
import { TAROT_CARDS, TAROT_COST, TAROT_HALF, TOPICS, PAIR_POSITIONS, topicById, cardText, cardMark, shuffleDeck, seeded } from '../data/tarot.js';
import { readingSummary, readingVerdict } from '../data/tarot-summary.js';
import { L, fmt } from './pocha-ui.js';
import './panels.css'; // (its styles: they load with it, not with the start screen)

export const REVEAL_MS = 1500, REVEAL_LAST_MS = 2600; // face down this long before a picked card turns over
export const AGREE_MS = 30000; // time to agree on the third card, then the host picks
export const SPREAD = 22; // face-down cards fanned out to pick from (the top of the shuffled deck)

export const TAROT_UI_TEXT = {
  title: { en: 'Tarot reading', ko: '타로 보기', ja: 'タロット占い', zh: '塔罗占卜' },
  howTo: {
    en: 'Choose a reading, think of your question, then pick three cards from the 78-card deck.',
    ko: '보고 싶은 운세를 고르고, 질문을 떠올린 뒤 78장 덱에서 카드 세 장을 골라요.',
    ja: '占いの種類を選び、質問を思い浮かべて、78枚のデッキから3枚選んでください。',
    zh: '选择占卜类型，想好问题，然后从78张牌中选三张。',
  },
  fun: {
    en: 'Just for fun! These readings are not real fortune-telling and have no scientific basis at all. Your future is yours to make.',
    ko: '재미로만 봐 주세요! 실제 운세와는 다르며 과학적 근거가 전혀 없어요. 미래는 직접 만드는 거예요.',
    ja: 'お遊びとして楽しんでください！本当の占いとは違い、科学的根拠はまったくありません。未来は自分でつくるもの。',
    zh: '仅供娱乐！这些占卜不是真正的算命，完全没有科学依据。未来由你自己创造。',
  },
  hush: { en: 'The card is turning…', ko: '카드가 펼쳐지는 중…', ja: 'カードがめくられます…', zh: '牌正在翻开…' },
  pick: { en: 'Pick a card: {pos} ({i}/3)', ko: '카드를 골라 주세요: {pos} ({i}/3)', ja: 'カードを選んで：{pos}（{i}/3）', zh: '请选一张牌：{pos}（{i}/3）' },
  theirPick: { en: '{name} is picking: {pos} ({i}/3)', ko: '{name} 님이 고르는 중: {pos} ({i}/3)', ja: '{name}さんが選んでいます：{pos}（{i}/3）', zh: '{name}正在选：{pos}（{i}/3）' },
  done: { en: 'Your reading', ko: '타로 풀이', ja: 'あなたの占い結果', zh: '你的占卜结果' },
  noCoins: { en: 'You need 🪙 {n}.', ko: '🪙 {n}이 필요해요.', ja: '🪙 {n} 必要です。', zh: '需要 🪙 {n}。' },
  close: { en: 'Close', ko: '닫기', ja: '閉じる', zh: '关闭' },
  again: { en: 'Another reading', ko: '다른 운세 보기', ja: '別の占い', zh: '再占一次' },
  together: { en: '👫 Read together with {name}', ko: '👫 {name} 님과 같이 보기', ja: '👫 {name}さんと一緒に占う', zh: '👫 和{name}一起占' },
  togetherHint: {
    en: 'Dating and friendship luck can be read together with a friend sitting beside you.',
    ko: '연애운과 우정운은 옆자리에 앉은 친구와 같이 볼 수 있어요.',
    ja: '恋愛運と友情運は、隣に座った友達と一緒に占えます。',
    zh: '恋爱运和友情运可以和坐在旁边的朋友一起占。',
  },
  waiting: { en: 'Asking {name} to join…', ko: '{name} 님에게 같이 보자고 했어요…', ja: '{name}さんを誘っています…', zh: '正在邀请{name}…' },
  cancel: { en: 'Cancel', ko: '취소', ja: 'キャンセル', zh: '取消' },
  offer: { en: '{name} wants to read {topic} with you. Dutch pay: 🪙 {n} each.', ko: '{name} 님이 {topic}을 같이 보자고 해요. 더치페이로 한 사람당 🪙 {n}이에요.', ja: '{name}さんが{topic}を一緒に占おうと誘っています。割り勘で1人 🪙 {n} です。', zh: '{name}想和你一起占{topic}。AA制，每人 🪙 {n}。' },
  join: { en: 'Join', ko: '같이 보기', ja: '参加する', zh: '加入' },
  decline: { en: 'No thanks', ko: '괜찮아요', ja: '遠慮する', zh: '不了' },
  declined: { en: '{name} can\'t join right now.', ko: '{name} 님은 지금 같이 볼 수 없대요.', ja: '{name}さんは今は参加できません。', zh: '{name}现在不能加入。' },
  left: { en: '{name} left the reading. You can pick the rest.', ko: '{name} 님이 자리를 떠났어요. 남은 카드는 직접 골라요.', ja: '{name}さんが席を離れました。残りはあなたが選んで。', zh: '{name}离开了。剩下的牌由你来选。' },
  agree: {
    en: 'Choose the last card together: {pos}. Tap the same card and it turns over!', ko: '마지막 카드는 둘이 같이 골라요: {pos}. 같은 카드를 누르면 펼쳐져요!', ja: '最後の1枚はふたりで：{pos}。同じカードを選ぶとめくられます！', zh: '最后一张一起选：{pos}。点同一张牌就会翻开！',
    es: 'Elegid juntos la última carta: {pos}. ¡Tocad la misma y se dará la vuelta!', fr: 'Choisissez la dernière carte ensemble : {pos}. Touchez la même carte et elle se retourne !', pt: 'Escolham a última carta juntos: {pos}. Toquem na mesma carta e ela vira!', id: 'Pilih kartu terakhir bersama: {pos}. Ketuk kartu yang sama dan kartunya terbuka!',
    vi: 'Cùng chọn lá cuối: {pos}. Chạm cùng một lá là bài sẽ lật!', th: 'เลือกไพ่ใบสุดท้ายด้วยกัน: {pos} แตะใบเดียวกันแล้วไพ่จะเปิด!', ar: 'اختارا الورقة الأخيرة معًا: {pos}. المسا الورقة نفسها لتنقلب!',
  },
  agreeWho: {
    en: '💗 You · 💙 {name} · {s}s', ko: '💗 나 · 💙 {name} · {s}초', ja: '💗 あなた · 💙 {name} · {s}秒', zh: '💗 我 · 💙 {name} · {s}秒', es: '💗 Tú · 💙 {name} · {s} s', fr: '💗 Toi · 💙 {name} · {s} s', pt: '💗 Você · 💙 {name} · {s} s', id: '💗 Kamu · 💙 {name} · {s} dtk', vi: '💗 Bạn · 💙 {name} · {s} giây', th: '💗 คุณ · 💙 {name} · {s} วิ', ar: '💗 أنت · 💙 {name} · {s} ث',
  },
  agreeRule: {
    en: 'If you can\'t agree, {name} picks.', ko: '시간 안에 못 정하면 {name} 님이 골라요.', ja: '時間内に決まらなければ{name}さんが選びます。', zh: '时间内没选好，就由{name}来选。', es: 'Si no os ponéis de acuerdo, elige {name}.', fr: 'Sans accord, c\'est {name} qui choisit.', pt: 'Se não chegarem a um acordo, {name} escolhe.', id: 'Kalau tidak sepakat, {name} yang memilih.', vi: 'Nếu không thống nhất, {name} sẽ chọn.', th: 'ถ้าตกลงกันไม่ได้ {name} จะเป็นคนเลือก', ar: 'إذا لم تتفقا، يختار {name}.',
  },
  hostPick: {
    en: 'Time\'s up! You invited, so you pick the last card.', ko: '시간이 다 됐어요! 먼저 초대한 내가 마지막 카드를 골라요.', ja: '時間切れ！誘ったあなたが最後の1枚を選んでください。', zh: '时间到！你是发起人，最后一张由你选。', es: '¡Se acabó el tiempo! Como invitaste tú, eliges la última carta.', fr: 'Temps écoulé ! C\'est toi qui as invité, à toi de choisir la dernière carte.', pt: 'O tempo acabou! Foi você quem convidou, então escolha a última carta.', id: 'Waktu habis! Kamu yang mengajak, jadi kamu pilih kartu terakhir.', vi: 'Hết giờ! Bạn là người mời nên bạn chọn lá cuối.', th: 'หมดเวลา! คุณเป็นคนชวน เลือกไพ่ใบสุดท้ายได้เลย', ar: 'انتهى الوقت! أنت صاحب الدعوة، فاختر الورقة الأخيرة.',
  },
  hostPicking: {
    en: 'Time\'s up! {name} invited, so {name} picks the last card.', ko: '시간이 다 됐어요! 먼저 초대한 {name} 님이 마지막 카드를 골라요.', ja: '時間切れ！誘った{name}さんが最後の1枚を選びます。', zh: '时间到！最后一张由发起人{name}来选。', es: '¡Se acabó el tiempo! {name} invitó, así que elige la última carta.', fr: 'Temps écoulé ! {name} a invité et choisit donc la dernière carte.', pt: 'O tempo acabou! {name} convidou, então escolhe a última carta.', id: 'Waktu habis! {name} yang mengajak, jadi {name} pilih kartu terakhir.', vi: 'Hết giờ! {name} là người mời nên {name} chọn lá cuối.', th: 'หมดเวลา! {name} เป็นคนชวน จึงเลือกไพ่ใบสุดท้าย', ar: 'انتهى الوقت! {name} صاحب الدعوة ويختار الورقة الأخيرة.',
  },
  summary: { en: 'Putting it all together', ko: '종합 풀이', ja: 'まとめ', zh: '综合解读' },
  pairDone: { en: 'Your reading together', ko: '두 사람의 타로 풀이', ja: 'ふたりの占い結果', zh: '你们俩的占卜结果' },
};
const T = TAROT_UI_TEXT;
const tt = (k, v) => fmt(L(T[k]), v);
const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
};
const cardById = (n) => TAROT_CARDS[n];
const button = (cls, text, onclick) => { const b = el('button', cls, text); b.onclick = onclick; return b; };

// The face of a card: numeral or rank, symbol and name (made here, not a scan of a deck).
export function cardFace(card) {
  const f = el('div', 'tarot-face' + (card.suit ? ' minor ' + card.suit : ''));
  f.append(el('span', 'tarot-num', cardMark(card)), el('span', 'tarot-icon', card.icon), el('span', 'tarot-name', L(card.name)));
  return f;
}

// Who picks the k-th card in a reading together: the host the 1st, the friend
// the 2nd; the 3rd is chosen together, and the host's screen has the last word.
export const pairTurnIsHost = (k) => k !== 1;

export class TarotUI {
  // wallet: { spend(n, note) }; onRead(cards, topic): after the third card
  // flips; partner(): { id, name } of a friend at the same table, or null;
  // send(verb, to, a, b): a message to them; myName(): our own name.
  constructor({ root, wallet, onRead, onPick, onTension, onReveal, partner = () => null, send = () => {}, myName = () => '', toast = () => {}, rand = Math.random }) {
    Object.assign(this, { root, wallet, onRead, onPick, onTension, onReveal, partner, send, myName, toast, rand });
    this.state = null; // { topic, deck, picked, taken, pair?: { host, other, a, b } }
    this.inviting = null; // { to, name, topic }: waiting for a friend to join
    this.offer = null; // { from, name, topic }: a friend asked us
  }
  get open() { return !this.root.hidden; }
  show() {
    this.root.hidden = false;
    if (this.state?.picked.length === 3) this.state = null;
    this.render();
  }
  close() {
    this.root.hidden = true;
    this.leave();
  }
  // Stop any reading together (we stood up, closed the panel, left the shop).
  leave() {
    const s = this.state;
    if (s?.pair && s.picked.length < 3) this.send('bye', s.pair.other);
    if (this.inviting) this.send('bye', this.inviting.to);
    if (this.offer) { this.send('no', this.offer.from); this.payBack(); }
    this.state = this.inviting = this.offer = null;
    clearInterval(this._agree);
  }

  start(topic) {
    if (!this.wallet.spend(TAROT_COST, { name: T.title })) { if (!this.wallet.justDeclined) this.render(tt('noCoins', { n: TAROT_COST })); return; }
    this.state = { topic, deck: shuffleDeck(this.rand), picked: [], taken: [] };
    this.render();
  }

  // Reading together: ask the friend beside us.
  invite(topic) {
    const p = this.partner();
    if (!p) return;
    this.inviting = { to: p.id, name: p.name, topic };
    this.send('invite', p.id, topic);
    this.render();
  }

  // A message from another player (already checked to be addressed to us).
  heard(from, name, { verb, a, b }) {
    if (verb === 'invite' && topicById(a).pairable && a === topicById(a).id) {
      if (this.state && this.state.picked.length < 3) { this.send('no', from); return false; }
      this.offer = { from, name, topic: a };
      if (this.open) this.render();
      return true; // (main shows a toast and the action button)
    }
    if ((verb === 'no' || verb === 'bye') && this.offer?.from === from && this.offer.accepted) {
      this.payBack(); // the reading didn't start: the friend's half comes back
    }
    if (verb === 'no' && this.inviting?.to === from) {
      this.inviting = null;
      this.render(tt('declined', { name }));
    } else if (verb === 'join' && this.inviting?.to === from) {
      const topic = this.inviting.topic;
      this.inviting = null;
      // Dutch pay: each pays half (the friend paid when joining).
      if (!this.wallet.spend(TAROT_HALF, { name: T.title })) { this.send('no', from); if (!this.wallet.justDeclined) this.render(tt('noCoins', { n: TAROT_HALF })); return false; }
      const seed = Math.floor(this.rand() * 1e9);
      this.state = { topic, deck: shuffleDeck(seeded(seed)), picked: [], taken: [], pair: { host: true, other: from, a: this.myName(), b: name } };
      this.send('deal', from, topic, seed);
      this.render();
    } else if (verb === 'deal' && this.offer?.from === from && this.offer.accepted) {
      this.offer = null;
      this.state = { topic: topicById(a).id, deck: shuffleDeck(seeded(b || 0)), picked: [], taken: [], pair: { host: false, other: from, a: name, b: this.myName() } };
      this.root.hidden = false;
      this.render();
    } else if (verb === 'pick' && this.state?.pair?.other === from) {
      const k = this.state.picked.length;
      if (k < 3 && pairTurnIsHost(k) !== this.state.pair.host) this.pick(Number(a), true);
    } else if (verb === 'want' && this.state?.pair?.other === from) {
      const s = this.state, i = Number(a);
      if (s.picked.length !== 2 || !(i >= 0 && i < SPREAD) || s.taken.includes(i)) return false;
      s.pair.theirs = i;
      if (!this.agreed()) this.render();
    } else if (verb === 'bye') {
      if (this.offer?.from === from) { this.offer = null; if (this.open) this.render(); }
      if (this.inviting?.to === from) { this.inviting = null; this.render(tt('declined', { name })); }
      const s = this.state;
      if (s?.pair?.other === from && s.picked.length < 3) { s.pair.gone = true; this.render(tt('left', { name })); }
    }
    return false;
  }

  accept() {
    if (!this.offer || this.offer.accepted) return;
    // (asked here, not by playing the tap again: sitting down has changed what
    // the action button does)
    const offer = this.offer;
    this.wallet.confirm(TAROT_HALF, { name: T.title }, () => { if (this.offer === offer && !offer.accepted) this.joinPaid(); });
  }
  joinPaid() {
    if (!this.wallet.spend(TAROT_HALF, { name: T.title }, { ask: false })) { this.render(tt('noCoins', { n: TAROT_HALF })); return; }
    this.offer.paid = this.wallet.lastOp;
    this.offer.accepted = true;
    this.send('join', this.offer.from);
    this.render();
  }
  // Give back my half when a reading I paid into never started.
  payBack() {
    const o = this.offer;
    if (!o?.accepted || o.refunded) return;
    o.refunded = true;
    this.wallet.refund(TAROT_HALF, o.paid, { name: T.title });
  }
  decline() {
    if (this.offer) this.send('no', this.offer.from);
    this.offer = null;
    this.render();
  }

  // The last card of a reading together, while both may still say which one.
  choosing() {
    const s = this.state;
    return !!s?.pair && !s.pair.gone && s.picked.length === 2 && !s.pair.late;
  }
  // The card I would like (both see it); the same one on both sides turns over.
  want(i) {
    const s = this.state;
    if (!this.choosing() || s.revealing != null || !(i >= 0 && i < SPREAD) || s.taken.includes(i)) return;
    s.pair.mine = i;
    this.send('want', s.pair.other, String(i));
    if (!this.agreed()) this.render();
  }
  // Only the host turns the card, so the two screens can never differ.
  agreed() {
    const p = this.state.pair;
    if (!p.host || p.mine == null || p.mine !== p.theirs || this.state.revealing != null) return false;
    this.pick(p.mine);
    return true;
  }
  // The clock for agreeing: only its line changes, so no tap gets lost.
  startAgree() {
    const s = this.state;
    s.pair.until = Date.now() + AGREE_MS;
    clearInterval(this._agree);
    this._agree = setInterval(() => {
      if (this.state !== s || !this.choosing()) { clearInterval(this._agree); return; }
      if (Date.now() >= s.pair.until) { clearInterval(this._agree); s.pair.late = true; this.render(); return; }
      const line = this.root.querySelector('.tarot-agree');
      if (line) line.textContent = this.agreeLine();
    }, 500);
  }
  agreeLine() {
    const p = this.state.pair;
    return tt('agreeWho', { name: p.host ? p.b : p.a, s: Math.max(0, Math.ceil(((p.until || Date.now() + AGREE_MS) - Date.now()) / 1000)) });
  }

  myTurn() {
    const s = this.state;
    if (!s || s.picked.length >= 3) return false;
    return !s.pair || s.pair.gone || pairTurnIsHost(s.picked.length) === s.pair.host;
  }

  pick(i, remote = false) {
    const s = this.state;
    if (!s || s.picked.length >= 3 || !(i >= 0 && i < SPREAD) || s.taken.includes(i)) return;
    const together = this.choosing() && s.pair.host && s.pair.mine === i && s.pair.theirs === i;
    if (!remote && !together && (this.choosing() || !this.myTurn())) return;
    if (s.revealing != null) return; // wait for the card being turned over
    s.picked.push(s.deck[i]);
    s.taken.push(i);
    if (!remote && s.pair && !s.pair.gone) this.send('pick', s.pair.other, String(i));
    this.onPick?.(s.picked.length);
    // Suspense: the room darkens, the card waits face down while the heart
    // beats, then turns over slowly. The last card takes longest.
    const k = s.picked.length - 1, last = k === 2;
    s.revealing = k;
    this.onTension?.(last);
    this.render();
    clearTimeout(this._reveal);
    this._reveal = setTimeout(() => {
      if (this.state !== s) return;
      s.revealing = null;
      s.flipped = k;
      if (this.choosing()) this.startAgree();
      this.onReveal?.(last);
      this.render();
      // Let the turn-over play, then carry on (or show the reading).
      setTimeout(() => {
        if (this.state !== s || s.flipped !== k) return;
        s.flipped = null;
        this.render();
        if (s.picked.length === 3) this.onRead?.(s.picked.map(cardById), s.topic, !!s.pair);
      }, 900);
    }, last ? REVEAL_LAST_MS : REVEAL_MS);
  }

  positions() {
    const s = this.state;
    if (s?.pair) return PAIR_POSITIONS.map((p) => ({ id: p.id, label: fmt(L(p.name), { a: s.pair.a, b: s.pair.b }) }));
    return topicById(s?.topic).positions.map((p) => ({ id: p.id, label: L(p.name) }));
  }

  menu(parts) {
    parts.push(el('p', 'order-hint', tt('howTo')));
    if (this.offer) {
      const t = topicById(this.offer.topic);
      const box = el('div', 'tarot-offer');
      box.append(el('p', null, tt('offer', { name: this.offer.name, topic: L(t.name), n: TAROT_HALF })));
      if (!this.offer.accepted) {
        const row = el('div', 'order-actions');
        row.append(button('primary', '💞 ' + tt('join'), () => this.accept()), button('', tt('decline'), () => this.decline()));
        box.append(row);
      } else box.append(el('p', 'fine', '…'));
      parts.push(box);
      return;
    }
    if (this.inviting) {
      const box = el('div', 'tarot-offer');
      box.append(el('p', null, tt('waiting', { name: this.inviting.name })), button('', tt('cancel'), () => { this.send('bye', this.inviting.to); this.inviting = null; this.render(); }));
      parts.push(box);
      return;
    }
    const friend = this.partner();
    const list = el('div', 'tarot-topics');
    for (const t of TOPICS) {
      const row = el('div', 'tarot-topic');
      row.append(button('primary', `${t.icon} ${L(t.name)} · 🪙 ${TAROT_COST}`, () => this.start(t.id)));
      if (t.pairable && friend) row.append(button('tarot-together', tt('together', { name: friend.name }), () => this.invite(t.id)));
      list.append(row);
    }
    parts.push(list);
    if (!friend) parts.push(el('p', 'fine', tt('togetherHint')));
  }

  render(note) {
    const x = el('button', 'sheet-x', '✕');
    x.setAttribute('aria-label', tt('close'));
    x.onclick = () => this.close();
    const s = this.state;
    const topic = topicById(s?.topic);
    const parts = [x, el('h3', null, (s ? topic.icon + ' ' + L(topic.name) : '🔮 ' + tt('title')))];
    if (!s) {
      this.root.classList.remove('tarot-tension');
      this.menu(parts);
      parts.push(el('p', 'fine tarot-fun', tt('fun')));
      if (note) parts.push(el('p', 'order-hint claw-note', note));
      this.root.replaceChildren(...parts);
      return;
    }
    const pos = this.positions();
    // The three slots.
    const slots = el('div', 'tarot-slots');
    pos.forEach((p, k) => {
      const slot = el('div', 'tarot-slot');
      const n = s.picked[k];
      const waiting = s.revealing === k;
      const card = el('div', 'tarot-card' + (waiting ? ' pending' : n != null ? ' up' : '') + (s.flipped === k ? ' flip' : '') + (waiting && k === 2 ? ' last' : ''));
      if (n != null && !waiting) card.append(cardFace(cardById(n)));
      slot.append(el('b', null, p.label), card);
      slots.append(slot);
    });
    parts.push(slots);
    const done = s.picked.length === 3 && s.revealing == null && s.flipped == null;
    if (!done && (s.picked.length < 3 || s.revealing != null || s.flipped != null)) {
      const k = Math.min(s.picked.length, 2);
      const busy = s.revealing != null || s.picked.length >= 3;
      const both = this.choosing() && !busy;
      const mine = (both || this.myTurn()) && !busy;
      if (both) {
        parts.push(el('p', 'order-hint', tt('agree', { pos: pos[k].label })), el('p', 'order-hint tarot-agree', this.agreeLine()), el('p', 'fine', tt('agreeRule', { name: s.pair.a })));
      } else if (s.pair?.late && !s.pair.gone && !busy) parts.push(el('p', 'order-hint', mine ? tt('hostPick') : tt('hostPicking', { name: s.pair.a })));
      else if (busy) parts.push(el('p', 'order-hint tarot-hush', tt('hush')));
      else parts.push(el('p', 'order-hint', mine ? tt('pick', { pos: pos[k].label, i: k + 1 }) : tt('theirPick', { name: s.pair.host ? s.pair.b : s.pair.a, pos: pos[k].label, i: k + 1 })));
      const spread = el('div', 'tarot-spread' + (mine ? '' : ' wait'));
      for (let i = 0; i < SPREAD; i++) {
        const b = el('button', 'tarot-back');
        b.setAttribute('aria-label', String(i + 1));
        b.style.setProperty('--tilt', `${(i - (SPREAD - 1) / 2) * 1.6}deg`);
        if (s.taken.includes(i)) b.classList.add('taken');
        b.disabled = s.taken.includes(i) || !mine;
        b.onclick = () => (this.choosing() ? this.want(i) : this.pick(i));
        if (s.pair && !s.pair.gone && k === 2 && !busy) {
          const marks = (s.pair.mine === i ? '💗' : '') + (s.pair.theirs === i ? '💙' : '');
          if (marks) { b.classList.add('wanted'); b.append(el('span', null, marks)); }
        }
        spread.append(b);
      }
      parts.push(spread);
    } else {
      const list = el('div', 'tarot-reading');
      s.picked.forEach((n, k) => {
        const card = cardById(n);
        const row = el('p', null);
        row.append(el('b', null, `${pos[k].label} · ${card.icon} ${L(card.name)}`), el('span', null, L(cardText(card, s.topic))));
        list.append(row);
      });
      parts.push(el('h4', null, tt(s.pair ? 'pairDone' : 'done')), list);
      // Then about ten lines that put the three cards together, and a funny
      // one-word verdict to finish.
      const cards = s.picked.map(cardById);
      const names = s.pair ? { a: s.pair.a, b: s.pair.b } : null;
      const sum = el('div', 'tarot-summary');
      for (const line of readingSummary(cards, s.topic, names)) sum.append(el('p', null, L(line)));
      const v = readingVerdict(cards, s.topic, names);
      const verdict = el('div', 'tarot-verdict');
      verdict.append(el('span', null, L(v.label)), el('b', null, L(v.word)));
      parts.push(el('h4', null, tt('summary')), sum, verdict);
    }
    parts.push(el('p', 'fine tarot-fun', tt('fun')));
    if (note) parts.push(el('p', 'order-hint claw-note', note));
    if (done) {
      const actions = el('div', 'order-actions');
      actions.append(button('primary', '🃏 ' + tt('again'), () => { this.state = null; this.render(); }));
      parts.push(actions);
    }
    this.root.classList.toggle('tarot-tension', s.revealing != null);
    this.root.replaceChildren(...parts);
  }
}
