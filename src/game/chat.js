// Text chat: a speech bubble over your head and a log of the last lines.
// Each line fades off the screen a minute after it arrives so it does not
// cover the view; opening the chat shows them all again (scroll back while
// typing). On phones the log can also be folded away (the small tab by it);
// while folded, a new line makes the 💬 button blink. Opens with 💬, or T or / on a keyboard. Text only, never HTML.
// The picker in the chat bar chooses who hears it: everyone nearby (public;
// the server keeps it 90 days for reports, supabase/024_chat_log.sql), all friends, or one friend. Friend chat is kept like
// a phone messenger (core/friends.js, the 👥 panel).
// In Myeongdong Cathedral's confession room (game.confession) nothing is
// sent at all: the line goes only to the priest on this device
// (core/confession-room.js), never into the chat log or any save.
import { ALL as FRIENDS_ALL, ME as FACE_ME, PHOTO as FACE_PHOTO, MAX_BODY as FRIEND_MAX_BODY, Inbox, LocalFriends, SupabaseFriends, cleanBody as cleanFriendText, convKey, isRoom, photoBody, photoOf, whereIs } from '../core/friends.js';
import { FRIEND_TEXT, FriendsUI } from '../ui/friends-ui.js';
import { FriendAskCard } from '../ui/friend-ask-ui.js';
import { NOTICE_LABEL, NoticeFeed, PinnedNotices, parseNoticeCommand, sendNotice, watchNotices } from '../core/announce.js';
import { ITEMS, coinCode, eventCode, isEventCode, isMasterCode, redeemCode } from '../core/inventory.js';
import { L, fmt } from '../ui/pocha-ui.js';
import { config } from '../config.js';
import { filterText } from '../core/safety.js';
import { looksForeign } from '../core/chat-lang.js';
import { AWAY_KEY } from '../net/where.js';
import { fishCode, forceNextCatch, toggleTour, TOUR } from '../core/fish-luck.js';
import { getLanguage, localName, onLanguageChange, t } from '../core/i18n.js';
import { saveLook } from '../core/look-editor.js';
import { showBubble } from '../core/players.js';
import { opIdFor } from '../core/wallet.js';
import { skyCode } from './sky-codes.js';
import { heliCode } from '../core/heli-msg.js';
import { tunnelCode } from '../core/tunnel.js';
import { CUTE_TEXT, cuteCode, toggleCute } from '../core/cute-switch.js';
import { SHOW_NOW, startShowNow } from '../core/show-now.js';
import { nextShow, showNoticeText, nextSunset, sunsetNoticeText } from '../core/show-notice.js';

// Operator-only toasts for "/드론쇼" and "/불꽃놀이" (core/show-now.js).
const SHOW_NOW_TEXT = {
  drone: { en: 'Drone show: the drones are rising now. The show starts in 3 minutes.', ko: '드론쇼: 드론이 지금 떠올라. 3분 뒤 쇼 시작.' },
  fireworks: { en: 'Fireworks: Yeouido\'s sky is darkening now. The first shells go up in 3 minutes.', ko: '불꽃놀이: 여의도 하늘이 지금 어두워져. 3분 뒤 첫 발.' },
  off: { en: 'Show called off.', ko: '쇼 취소했어.' },
  operator: { en: 'Operators only.', ko: '운영자만 쓸 수 있어.' },
  setup: { en: 'Run supabase/061b_fireworks_now.sql first.', ko: '061b_fireworks_now.sql 먼저 실행해 줘.' },
  failed: { en: 'Could not start the show.', ko: '쇼를 시작하지 못했어.' },
};
const NOTICE_TEXT = {
  empty: { en: 'Type the notice after /공지', ko: '/공지 뒤에 공지 내용을 적어 주세요', ja: '/공지 の後にお知らせを書いてください', zh: '请在 /공지 后输入公告内容' },
  operator: { en: 'Only operators can send notices', ko: '공지는 운영자만 보낼 수 있어요', ja: 'お知らせは運営者だけが送れます', zh: '只有运营者可以发送公告' },
  setup: { en: 'Notices are not set up yet', ko: '공지 기능이 아직 준비되지 않았어요', ja: 'お知らせはまだ準備中です', zh: '公告功能尚未开启' },
  busy: { en: 'Too many notices, wait a minute', ko: '공지가 너무 잦아요. 1분 뒤에 다시', ja: 'お知らせが多すぎます。1分後に', zh: '公告太频繁，请一分钟后再试' },
  failed: { en: 'Could not send the notice', ko: '공지를 보내지 못했어요', ja: 'お知らせを送れませんでした', zh: '公告发送失败' },
};

// The silent dharma halls' only word.
export const SILENT = '🙏';
const SILENT_TEXT = {
  placeholder: { en: 'A silent hall: only 🙏 is sent', ko: '침묵의 법당: 🙏만 보낼 수 있어요', ja: '沈黙のお堂：🙏だけ送れます', zh: '静默的法堂：只能发送🙏', es: 'Sala en silencio: solo se envía 🙏', id: 'Aula hening: hanya 🙏 yang terkirim', vi: 'Điện tĩnh lặng: chỉ gửi được 🙏', fr: 'Salle du silence : seul 🙏 est envoyé', pt: "Um salão silencioso: só 🙏 é enviado", th: 'ห้องแห่งความเงียบ: ส่งได้แค่ 🙏', ar: 'قاعة صامتة: يُرسل 🙏 فقط' },
};

export function createChat(game) {
  const { $, OPERATOR_TEXT, cloud, input, myId, myLabel, recentLines, refreshItems, refreshWallet,
    safety, setLook } = game;
  const chatLog = $('chat-log'), chatBar = $('chat-bar'), chatInput = $('chat-input');
  let lastChatAt = 0, chatNoticeShown = false;
  const cleanChat = (s) => String(s ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, config.chatMaxLength);
  const CHAT_LOG_LINES = 40;
  const CHAT_LINE_MS = 60000; // how long a line stays on screen when the chat is closed
  const chatFoldBtn = $('chat-fold');
  let chatFolded = false;
  try { chatFolded = localStorage.getItem('mk.chatFolded') === '1'; } catch { /* ignore */ }
  function setChatFolded(on) {
    chatFolded = on;
    $('hud').classList.toggle('chat-folded', on);
    chatFoldBtn.textContent = on ? '💬 ▸' : '◂';
    chatFoldBtn.setAttribute('aria-label', on ? 'Show chat' : 'Hide chat');
    if (!on) $('chat-btn').classList.remove('chat-blink');
    try { localStorage.setItem('mk.chatFolded', on ? '1' : '0'); } catch { /* ignore */ }
  }
  chatFoldBtn.onclick = () => setChatFolded(!chatFolded);
  setChatFolded(chatFolded);
  // A line goes "stale" after a minute: it fades out, then takes no room.
  function ageChatLine(line) {
    setTimeout(() => {
      if (line.dataset.stay === '1') { delete line.dataset.stay; ageChatLine(line); return; } // notices: a second minute
      line.classList.add('stale');
      setTimeout(() => line.classList.add('gone'), 1000);
    }, CHAT_LINE_MS);
  }
  function nudgeChatBtn() {
    if (!chatFolded || !chatBar.hidden) return;
    const btn = $('chat-btn');
    btn.classList.remove('chat-blink');
    void btn.offsetWidth; // restart the animation
    btn.classList.add('chat-blink');
  }
  // opts.onName: what tapping the name does (default: the block/report menu
  // for someone else's id). opts.tag: a small label before the name (friend chat).
  function addChatLine(name, text, kind = '', id = null, opts = {}) {
    const line = document.createElement('div');
    line.className = 'chat-line ' + kind;
    if (opts.tag) line.append(Object.assign(document.createElement('span'), { className: 'chat-tag', textContent: opts.tag }));
    // Someone else's name is a button: tap it to block or report them.
    const tap = opts.onName || (id ? () => openPersonMenu(id, name) : null);
    const b = document.createElement(tap ? 'button' : 'b');
    b.textContent = name;
    if (tap) { b.className = 'chat-name'; b.onclick = tap; }
    line.append(b, document.createTextNode(' ' + text));
    if (id) line.dataset.who = name;
    // Someone else's line in another language: 🌐 translates it when tapped
    // (game/chat-translate.js). Quick-chat lines already come in ours.
    if ((id || /\bfriend\b/.test(kind)) && !/\b(mine|note|notice|quick)\b/.test(kind) && config.netProvider === 'supabase' && looksForeign(text, getLanguage())) {
      const tr = Object.assign(document.createElement('button'), { className: 'chat-tr', textContent: '🌐', title: t('chat.translate') });
      tr.setAttribute('aria-label', t('chat.translate'));
      tr.onclick = (e) => { e.stopPropagation(); import('./chat-translate.js').then((m) => m.translateLine(game, line, tr, text)).catch(() => {}); };
      line.append(tr);
    }
    const atEnd = chatLog.scrollHeight - chatLog.scrollTop - chatLog.clientHeight < 24;
    chatLog.append(line);
    while (chatLog.children.length > CHAT_LOG_LINES) chatLog.firstChild.remove();
    if (atEnd || !chatBar || chatBar.hidden) chatLog.scrollTop = chatLog.scrollHeight;
    ageChatLine(line);
    if (!/\bmine\b/.test(kind)) nudgeChatBtn();
    return line;
  }
  let personFor = null;
  function openPersonMenu(id, name) {
    personFor = { id, name };
    $('person-name').textContent = name;
    refreshPersonFriend();
    $('person-menu').hidden = false;
    // The profile card's face, level, status and high five (game/person-card.js).
    import('./person-card.js').then((m) => { if (personFor?.name === name) m.fillPersonCard(id, name, game, (look) => portraits().then(({ kit }) => kit.get(look))); }).catch(() => {});
    if (friendBackend) refreshFriends(); // (the Add / Accept button follows the newest list)
  }
  function blockPerson(report) {
    if (!personFor) return;
    const { id, name } = personFor;
    if (report) safety.report(id, name, recentLines.get(id) || []);
    else safety.block(id, name);
    game.others.hide(id);
    for (const el of chatLog.querySelectorAll('.chat-line')) {
      if (el.dataset.who === name || el.querySelector('.chat-name')?.textContent === name) el.remove();
    }
    // Blocking a friend also ends the friendship.
    const f = friendList.friends.concat(friendList.incoming, friendList.outgoing).find((x) => x.name === name);
    if (f) friendStore()?.remove(f.uid).then(refreshFriends);
    $('person-menu').hidden = true;
    game.shop.toast(t(report ? 'safety.reported' : 'safety.blocked', { name }));
    refreshUnblock();
  }
  $('person-block').onclick = () => blockPerson(false);
  $('person-report').onclick = () => blockPerson(true);
  $('person-close').onclick = () => { $('person-menu').hidden = true; };
  function refreshUnblock() {
    $('unblock-label').textContent = t('safety.unblockAll', { n: safety.blockedCount });
    $('unblock-btn').disabled = safety.blockedCount === 0;
  }
  $('unblock-btn').onclick = () => { safety.unblockAll(); refreshUnblock(); game.shop.toast(t('safety.unblocked')); };
  onLanguageChange(refreshUnblock);
  refreshUnblock();
  function openChat() {
    // Close any open panel first (daily missions, wallet, cart…) so the chat bar is not hidden behind it.
    for (const x of document.querySelectorAll('#hud .sheet:not([hidden]) .sheet-x')) x.click();
    chatBar.hidden = false;
    $('hud').style.setProperty('--chat-bar-h', chatBar.offsetHeight + 'px'); // the log sits under it on phones
    $('hud').classList.add('chat-open');
    $('chat-btn').classList.remove('chat-blink');
    chatLog.scrollTop = chatLog.scrollHeight;
    input.keys.clear();
    chatInput.focus();
    if (game.confession) { chatInput.placeholder = game.confession.placeholder; $('chat-to').hidden = true; return; } // (no public-chat notice in there)
    if (game.silent) { chatInput.placeholder = L(SILENT_TEXT.placeholder); $('chat-to').hidden = true; return; } // the silent dharma hall: 🙏 only
    renderChatTo(); // (back from the confession room: the picker and its words)
    askOnline(); // green dots by friends who are online
    if (!chatNoticeShown) { chatNoticeShown = true; if (mustSignInToChat()) chatSignInPrompt(); else addChatLine('ℹ️', t('chat.notice'), 'note'); }
  }
  function closeChat() { chatBar.hidden = true; chatInput.blur(); $('hud').classList.remove('chat-open'); chatLog.scrollTop = chatLog.scrollHeight; }
  const mustSignInToChat = () => config.chatGoogleOnly && config.netProvider === 'supabase' && !(cloud.user && !cloud.guest);
  // A note in the chat log with a Google sign-in button (links this guest, so
  // the save stays).
  function chatSignInPrompt() {
    const line = document.createElement('div');
    line.className = 'chat-line note';
    const btn = document.createElement('button');
    btn.className = 'chat-signin';
    btn.textContent = 'G  ' + t('chat.signInBtn');
    btn.onclick = async () => game.googleFail(await cloud.linkGoogle());
    line.append(document.createTextNode('🔒 ' + t('chat.signIn') + ' '), btn);
    chatLog.append(line);
    while (chatLog.children.length > CHAT_LOG_LINES) chatLog.firstChild.remove();
    chatLog.scrollTop = chatLog.scrollHeight;
    // Only this notice goes away by itself; chat lines stay.
    setTimeout(() => line.classList.add('old'), 15000);
    setTimeout(() => line.remove(), 16000);
  }
  $('chat-btn').hidden = !config.chatEnabled;
  chatFoldBtn.hidden = !config.chatEnabled;
  $('chat-btn').onclick = () => (chatBar.hidden ? openChat() : closeChat());
  chatBar.addEventListener('submit', async (e) => {
    e.preventDefault();
    // The confession room: to the priest only, and kept nowhere (not even
    // in the chat log): just a bubble over your head.
    const booth = game.confession;
    if (booth) {
      const text = cleanChat(chatInput.value);
      chatInput.value = '';
      if (text) { showBubble(myLabel, $('labels'), text, 6000, 'chat'); booth.hear(text); }
      if (input.isTouch) closeChat();
      return;
    }
    // The temples' silent dharma halls (Yozi 2026-11-15): nothing but 🙏,
    // whatever you type, to the people in the room.
    if (game.silent) {
      chatInput.value = '';
      const now = performance.now() / 1000;
      if (now - lastChatAt < config.chatCooldown) return;
      lastChatAt = now;
      showBubble(myLabel, $('labels'), SILENT, 4000, 'chat');
      addChatLine(game.nickname, SILENT, 'mine');
      game.net.sendChat?.(SILENT);
      if (input.isTouch) closeChat();
      return;
    }
    // Commands start with "/" and are never sent to other people.
    const raw = cleanChat(chatInput.value);
    // Operators: "/공지 message" sends a notice to everyone (the server checks).
    const notice = parseNoticeCommand(chatInput.value);
    if (notice !== null) {
      chatInput.value = '';
      const r = notice ? await sendNotice(cloud.client, notice) : { error: 'empty' };
      if (!r.ok) game.shop.toast(L(NOTICE_TEXT[r.error] || NOTICE_TEXT.failed));
      return;
    }
    // Event codes for everyone: "./EVENTSTART1" — coins, once per device.
    if (isEventCode(raw)) {
      chatInput.value = '';
      const ev = await eventCode(raw);
      if (!ev) { game.shop.toast(L(game.CODE_TEXT.wrong)); return; }
      let used = [];
      try { used = JSON.parse(localStorage.getItem('mk.eventCodes') || '[]'); } catch { /* broken save */ }
      if (used.includes(ev.id)) { game.shop.toast(L(game.CODE_TEXT.used)); return; }
      used.push(ev.id);
      try { localStorage.setItem('mk.eventCodes', JSON.stringify(used)); } catch { /* storage blocked */ }
      // A fixed op id: the server wallet also takes it once per account.
      game.wallet.add(ev.coins, { k: 'ledger.gift' }, { r: 'event', id: await opIdFor(`event:${ev.id}`) });
      refreshWallet();
      game.shop.toast(fmt(L(game.CODE_TEXT.coins), { n: ev.coins }));
      return;
    }
    if (raw.startsWith('/')) {
      chatInput.value = '';
      // Developer codes: "/<code>". A wrong one reads like any unknown command.
      const code = raw.slice(1).trim();
      // The master code also switches the 🛡️ operator badge on or off.
      if (await isMasterCode(code)) {
        game.myLook = { ...game.myLook, op: !game.myLook.op || undefined };
        if (!game.myLook.op) delete game.myLook.op;
        saveLook(game.myLook);
        setLook(game.myLook);
        game.shop.toast(L(game.myLook.op ? OPERATOR_TEXT.on : OPERATOR_TEXT.off));
      }
      // Operators: "/드론쇼" or "/불꽃놀이" starts that show now for everyone; "…취소" calls it off.
      if (code in SHOW_NOW) {
        const cmd = SHOW_NOW[code], r = await startShowNow(cloud.client, cmd);
        game.shop.toast(L(r.ok ? (r.start ? SHOW_NOW_TEXT[cmd.kind] : SHOW_NOW_TEXT.off) : SHOW_NOW_TEXT[r.error] || SHOW_NOW_TEXT.failed));
        return;
      }
      // Sky view (operators only, game/sky-flight.js): /서울맨, /스카이슈트, /날개, /신천옹, /독수리,
      // /양탄자, /손오공, /착지.
      if (skyCode(code) && await game.sky?.command(skyCode(code))) return;
      // The operators' helicopter (game/helicopter.js): /헬기 calls it, /헬기보내기 sends it off.
      if (heliCode(code) && await game.heli?.command(heliCode(code))) return;
      // The operators' tunnel (game/tunnel.js): "/땅굴 경복궁" digs down here and up there.
      if (tunnelCode(code) && await game.tunnel?.command(code)) return;
      // Operators: "/귀여운건물" tries the cute buildings on this device (core/cute-switch.js).
      if (cuteCode(code)) {
        const on = await toggleCute(cloud.client);
        if (on !== null) { game.shop.toast(L(on ? CUTE_TEXT.on : CUTE_TEXT.off)); setTimeout(() => location.reload(), 1500); return; }
      }
      // Operators: "/렉" shows why the game breaks up on this computer (game/lag-check.js).
      if (/^(렉|lag)$/i.test(code) && await import('./lag-check.js').then((m) => m.toggleLagCheck({ client: cloud.client, renderer: game.renderer, holes: game.soundBreaks, ko: getLanguage() === 'ko' })).catch(() => null) !== null) return;
      // Operators: "/흐름 반도체 상승" sets a theme's market trend (game/invest.js).
      if (/^(흐름|trend)\s/i.test(code) && await game.invest?.command(code)) return;
      // Fishing code: the next bite (fishing by hand) is that fish, once.
      const fishFromCode = await fishCode(code);
      if (fishFromCode === TOUR) {
        game.shop.toast(L(toggleTour() ? game.CODE_TEXT.tourOn : game.CODE_TEXT.tourOff));
        return;
      }
      if (fishFromCode) {
        forceNextCatch(fishFromCode);
        game.shop.toast(L(game.CODE_TEXT.fish));
        return;
      }
      const coinsFromCode = await coinCode(code);
      if (coinsFromCode) {
        // Operators only, on the server: say so when it pays nothing.
        const op = game.wallet.add(coinsFromCode, { k: 'ledger.gift' }, { r: 'code' });
        refreshWallet();
        const said = await game.wallet.verdict(op);
        refreshWallet();
        game.shop.toast(said === 'ok' ? fmt(L(game.CODE_TEXT.coins), { n: coinsFromCode }) : L(game.CODE_TEXT[said === 'offline' ? 'offline' : 'opOnly']));
        return;
      }
      const unlocked = await redeemCode(code);
      if (unlocked) {
        const added = game.inventory.add(...unlocked);
        game.shop.toast(added.length ? t('items.added', { list: added.map((id) => ITEMS[id].emoji + ' ' + localName(ITEMS[id].name, getLanguage())).join(', ') }) : t('items.already'));
        refreshItems();
      } else if (!await (await import('./random-outfit.js')).runOutfitCode(game, code)) game.shop.toast(t('chat.unknownCommand')); // /랜덤복장…, loaded on first use
      return;
    }
    // Google-only chat (config.chatGoogleOnly): guests get a sign-in prompt
    // instead. Event and developer codes above still work for them.
    if (mustSignInToChat()) { chatSignInPrompt(); return; }
    if (chatTo !== PUBLIC) {
      const body = filterText(cleanFriendBody(chatInput.value));
      if (!body) return;
      chatInput.value = '';
      sendFriend(chatTo, body);
      if (input.isTouch) closeChat();
      return;
    }
    const text = filterText(cleanChat(chatInput.value));
    const now = performance.now() / 1000;
    if (!text || now - lastChatAt < config.chatCooldown) return;
    lastChatAt = now;
    chatInput.value = '';
    const quiet = game.whisper; // the library: grey, like a whisper
    showBubble(myLabel, $('labels'), text, 6000, quiet ? 'chat whisper' : 'chat');
    addChatLine(game.nickname, text, quiet ? 'mine whisper' : 'mine');
    game.net.sendChat?.(text);
    game.onChatSent?.();
    if (input.isTouch) closeChat(); // hide the keyboard, give the joystick back
  });
  chatInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.isComposing) e.preventDefault(); // Korean/Japanese IME: finish the word first
    if (e.key === 'Escape') closeChat();
  });
  addEventListener('keydown', (e) => {
    if (!config.chatEnabled || e.target instanceof HTMLInputElement) return;
    if (e.code === 'KeyT' || e.code === 'Slash') { e.preventDefault(); openChat(); }
  });


  // ---------- Friends and friend chat ----------
  // Friends are accounts (found by player name), so friend chat works across
  // rooms and areas, and its messages are kept. On Supabase it needs the
  // online save (a guest account is enough to add friends; sending follows the
  // same chat rules as public chat). Local play: other tabs of this browser.
  const PUBLIC = 'public';
  let chatTo = PUBLIC; // who the chat bar sends to: PUBLIC, a friend's uid or a group room's key
  let friendList = { friends: [], incoming: [], outgoing: [] };
  // My group rooms (supabase/113_group_rooms.sql): [{ key, name, members }],
  // null = the server can't keep them yet (no ＋ in the Chats tab).
  let friendRooms = null;
  const roomAsked = new Set(); // rooms whose newest lines we've asked for
  // My profile face (supabase/110_profile_faces.sql): a FACES key, null =
  // not picked, undefined = not known yet or the server can't keep one.
  let myFace;
  let myStatus; // my status message (112 SQL): text, null, or undefined = not known / can't keep one
  const CLEARED_KEY = 'mk.friendCleared'; // chats deleted from my screen: { key: last message id } (in the save)
  function clearedChats() {
    try { const c = JSON.parse(localStorage.getItem(CLEARED_KEY) || '{}'); return c && typeof c === 'object' ? c : {}; } catch { return {}; }
  }
  function clearChat(key) {
    const last = friendInbox?.last(key);
    if (!last) return;
    try { localStorage.setItem(CLEARED_KEY, JSON.stringify({ ...clearedChats(), [key]: last.id })); } catch { /* storage blocked */ }
    saveMarks(friendInbox.markRead(key));
    refreshFriendBadge();
  }
  let friendBackend = null, friendInbox = null, stopFriendWatch = null;
  // (a sent photo's line reads 📷 wherever words are shown; nobody types one)
  const cleanFriendBody = (s) => cleanFriendText(photoOf(s) ? '📷' : s);
  const READ_KEY = 'mk.friendRead'; // last read message per chat (in the save, so it follows the account)
  function readMarks() {
    try { const r = JSON.parse(localStorage.getItem(READ_KEY) || '{}'); return r && typeof r === 'object' ? r : {}; } catch { return {}; }
  }
  function saveMarks(m) { try { localStorage.setItem(READ_KEY, JSON.stringify(m)); } catch { /* storage blocked */ } }
  function friendStore() {
    const live = cloud.status === 'cloud' && cloud.client && cloud.user;
    let want = null;
    if (live) want = friendBackend instanceof SupabaseFriends && friendBackend.uid === cloud.user.id ? friendBackend : new SupabaseFriends(cloud.client, cloud.user.id);
    else if (config.netProvider !== 'supabase') want = friendBackend instanceof LocalFriends ? friendBackend : new LocalFriends(myId, game.nickname);
    if (want !== friendBackend) {
      stopFriendWatch?.();
      friendBackend = want;
      friendInbox = want ? new Inbox(want.uid, readMarks()) : null;
      friendList = { friends: [], incoming: [], outgoing: [] };
      friendRooms = null;
      roomAsked.clear();
      myFace = undefined;
      myStatus = undefined;
      friendsUi.loaded.clear();
      refreshFriends.primed = false;
      stopFriendWatch = want ? want.watch(onFriendMessage, () => refreshFriends()) : null;
      if (want) setTimeout(refreshFriends, 0);
    }
    return friendBackend;
  }
  // Several pushes close together (requests from several people) start
  // several list() calls; only the newest answer counts, so an older one
  // landing last can't put back a list that misses a request.
  let refreshSeq = 0;
  async function refreshFriends() {
    const st = friendStore();
    if (!st) return;
    const seq = ++refreshSeq;
    if (myFace === undefined) loadMyFace(st);
    else if (myFace === FACE_ME) syncMyLook(st);
    const [r, rooms] = await Promise.all([st.list(), st.rooms ? st.rooms() : { error: 'missing' }]);
    if (seq !== refreshSeq) return;
    if (st === friendBackend) {
      if (Array.isArray(rooms)) { friendRooms = rooms; friendInbox?.quiet.add(FRIENDS_ALL); } // ("All friends" is read only now: never unread)
      else if (rooms.error === 'missing') friendRooms = null;
    }
    if (r.error || st !== friendBackend) { friendsUi.update(); return; }
    // Hide people I've blocked.
    const ok = (f) => !safety.isBlocked(null, f.name);
    friendList = { friends: r.friends.filter(ok), incoming: r.incoming.filter(ok), outgoing: r.outgoing };
    game.net?.refilter?.(); // on the street only friends are shown (net/area.js)
    // A request stays on screen as a card with Accept on it (ui/friend-ask-ui.js).
    friendAsk.update(friendList.incoming);
    if (chatTo !== PUBLIC && !friendList.friends.some((f) => f.uid === chatTo) && !friendRooms?.some((g) => g.key === chatTo)) chatTo = PUBLIC;
    // Fetch the newest lines of each chat once, for unread counts and previews.
    if (!refreshFriends.primed) {
      refreshFriends.primed = true;
      for (const k of friendList.friends.map((f) => f.uid)) { // ("All friends" is gone, Yozi 12-08)
        st.history(k).then((h) => { if (Array.isArray(h) && st === friendBackend) { friendInbox.add(h); friendsUi.loaded.add(k); refreshFriendBadge(); friendsUi.update(); } });
      }
    }
    // A room I've just been put in (or haven't looked at yet): its newest lines too.
    for (const g of friendRooms || []) {
      if (roomAsked.has(g.key)) continue;
      roomAsked.add(g.key);
      st.history(g.key).then((h) => { if (Array.isArray(h) && st === friendBackend) { friendInbox.add(h); friendsUi.loaded.add(g.key); refreshFriendBadge(); friendsUi.update(); } });
    }
    renderChatTo();
    refreshFriendBadge();
    refreshPersonFriend();
    friendsUi.update();
  }
  // Which friends are in the game now, as dots in the picker and the 👥
  // panel (supabase/068_friends_online.sql): 🟢 online, 🟡 away (no input for
  // 30 min, net/where.js), ⚪ offline. No realtime: one small request,
  // only while the chat bar or the panel is open, at most once a minute (and
  // straight away on opening, unless asked in the last 15 s).
  const ONLINE_ASK_MS = 60000, ONLINE_AGAIN_MS = 15000;
  let friendsOnline = new Set(), friendsAway = new Set(), onlineShown = null, onlineAskedAt = 0;
  async function askOnline({ timer = false } = {}) {
    if (chatBar.hidden && !friendsUi.open) return;
    if (typeof document !== 'undefined' && document.hidden) return;
    const st = friendStore();
    if (!st?.online) return;
    const now = Date.now();
    if (now - onlineAskedAt < (timer ? ONLINE_ASK_MS - 2000 : ONLINE_AGAIN_MS)) return;
    onlineAskedAt = now;
    const r = await st.online();
    if (st !== friendBackend) return;
    if (r.error) {
      if (r.error !== 'missing') return; // network: keep what we had
      r.online = new Set(); r.away = new Set(); r.shown = null; // SQL not run yet: no dots, no switch
    }
    r.away ||= new Set();
    const eq = (a, b) => a.size === b.size && [...a].every((u) => b.has(u));
    const same = r.shown === onlineShown && eq(r.online, friendsOnline) && eq(r.away, friendsAway);
    friendsOnline = r.online; friendsAway = r.away; onlineShown = r.shown;
    if (!same) { renderChatTo(); friendsUi.update(); }
  }
  setInterval(() => askOnline({ timer: true }), ONLINE_ASK_MS);
  // Online / away / not shown, picked by me (Yozi 12-08). Away is kept on
  // this account's save and sent with the map reports (net/where.js), so
  // friends see 🟡 even while I play.
  function awayChosen() { try { return localStorage.getItem(AWAY_KEY) === '1'; } catch { return false; } }
  async function setOnlineState(v) {
    try { localStorage.setItem(AWAY_KEY, v === 'away' ? '1' : '0'); } catch { /* storage blocked */ }
    friendBackend?.touch?.(); // (local play: other tabs see it now)
    if ((v !== 'off') !== onlineShown) await setOnlineShown(v !== 'off');
    else friendsUi.update();
  }
  async function setOnlineShown(show) {
    const st = friendStore();
    if (!st?.setShown) return;
    const was = onlineShown;
    onlineShown = !!show;
    friendsUi.update();
    const r = await st.setShown(!!show);
    if (r.error) { onlineShown = was; friendsUi.update(); game.shop.toast(friendsUi.errorText(r.error)); }
  }
  // Someone in this area by name, and where they are from me as the screen
  // sees it: { id, m, dir }, or null.
  function locatePlayer(name) {
    const others = game.others, me = game.me, cam = game.camera;
    const id = others?.idByName(name);
    const pos = id != null ? others.positionOf(id) : null;
    if (!pos || !me || !cam) return null;
    const f = cam.getWorldDirection(cam.position.clone());
    return { id, ...whereIs(game.streetPos?.() || me.root.position, pos, { x: f.x, z: f.z }) }; // (streetPos: on an open-air park's lawn too)
  }
  function friendName(uid) { return friendList.friends.find((f) => f.uid === uid)?.name; }
  const roomOf = (key) => friendRooms?.find((g) => g.key === key);
  // The name of a chat: a friend's, a room's or "All friends".
  function chatName(key) {
    if (key === FRIENDS_ALL) return L(FRIEND_TEXT.allFriends);
    if (isRoom(key)) return roomOf(key)?.name || '?';
    return friendName(key) || '?';
  }
  const chatTag = (key) => (key === FRIENDS_ALL ? '👥' : isRoom(key) ? '💬' : '💌');
  function onFriendMessage(m) {
    if (!friendInbox || m.from === friendBackend?.uid) return;
    const name = friendName(m.from) || m.name || '?';
    if (safety.isBlocked(null, name)) return;
    if (!friendInbox.add({ ...m, name }).length) return;
    const key = convKey(m, friendBackend.uid);
    if (m.sys) { friendsUi.update(); return; } // (a grey notice: someone joined, left, renamed)
    if (!isRoom(key)) game.onFriendLetter?.(name, m.body); // a wrapped gift's letter opens on screen (game/wrap-gifts.js)
    const reading = friendsUi.open && friendsUi.view === key;
    if (!reading) {
      addChatLine(isRoom(key) ? name + ' · ' + chatName(key) : name, filterText(cleanFriendBody(m.body)), 'friend', null, {
        tag: chatTag(key),
        onName: () => { closeChat(); friendsUi.show(key); },
      });
    }
    try { game.sfx.msgGet?.(); } catch { /* sound not set up yet */ }
    refreshFriendBadge();
    friendsUi.update();
  }
  async function sendFriend(key, body) {
    const st = friendStore();
    if (!st) { game.shop.toast(L(FRIEND_TEXT.noAccount)); return false; }
    const r = await st.send(key, body);
    if (r.error) {
      if (r.error === 'chat' && mustSignInToChat()) chatSignInPrompt();
      else game.shop.toast(friendsUi.errorText(r.error));
      return false;
    }
    try { game.sfx.msgSend?.(); } catch { /* sound not set up yet */ }
    friendInbox?.add({ ...r.message, name: game.nickname });
    friendInbox && saveMarks(friendInbox.markRead(key));
    if (!(friendsUi.open && friendsUi.view === key)) {
      addChatLine(game.nickname + ' → ' + chatName(key), body, 'mine friend', null, { tag: chatTag(key), onName: () => { closeChat(); friendsUi.show(key); } });
    }
    friendsUi.update();
    return true;
  }
  // After making a room or changing one: load the list again; a new room
  // opens. r: what the server said ('ok', { key } or an error code).
  async function roomResult(r, key) {
    const err = typeof r === 'string' ? (r === 'ok' ? null : r) : r?.error;
    if (err) { game.shop.toast(friendsUi.errorText(err)); return false; }
    roomAsked.delete(key);
    friendsUi.loaded.delete(key);
    await refreshFriends();
    return true;
  }
  async function loadMyFace(st) {
    st.myStatus?.().then((s) => { if (st === friendBackend && s !== undefined && !s?.error) { myStatus = s; friendsUi.update(); } });
    const f = await st.myFace?.();
    if (st !== friendBackend || f === undefined || f?.error) return;
    myFace = f;
    friendsUi.update();
    if (f === FACE_ME) syncMyLook(st);
    if (f === FACE_PHOTO) { const p = await st.myPhoto?.(); if (st === friendBackend && p) { myPhoto = p; friendsUi.update(); } }
  }
  // A photo went to a friend (game/camera.js): the line it left in our
  // talk shows on my side too. msg: that line from the server; without it
  // (this browser's tabs) it is sent as a line here.
  let myPhoto = null; // the print that is my face: '<owner>/<file>'
  async function photoGiven(uid, { key, msg }) {
    const st = friendStore();
    if (!st || !friendInbox) return;
    if (msg) friendInbox.add({ id: msg.id, from: st.uid, to: uid, name: game.nickname, body: msg.body, at: msg.at });
    else if (st instanceof LocalFriends) { const r = await st.send(uid, photoBody(key)); if (r.message) friendInbox.add({ ...r.message, name: game.nickname }); }
    else { const h = await st.history(uid); if (Array.isArray(h)) friendInbox.add(h); } // (before 233 SQL: the plain line)
    saveMarks(friendInbox.markRead(uid));
    friendsUi.update();
  }
  // My face from the album: pick a print (game/camera.js).
  async function pickFacePhoto() {
    const p = await game.cameraKit?.pick().catch(() => null);
    if (p) setMyFace(FACE_PHOTO, { p: p.owner + '/' + p.file });
  }
  // "My character" faces are drawn here from a look (game/face-portrait.js,
  // loaded the first time one is needed).
  let portraitKit = null;
  const portraits = () => (portraitKit ||= import('./face-portrait.js').then((m) => ({ m, kit: m.createFacePortraits(game.renderer) })));
  // With "my character" picked, the server keeps my look; send it again
  // when I've changed clothes (checked as the friend list loads).
  let sentLook = null;
  async function syncMyLook(st) {
    const { m } = await portraits();
    const look = m.faceLook(game.myLook);
    const k = JSON.stringify(look);
    if (myFace !== FACE_ME || k === sentLook || st !== friendBackend) return;
    sentLook = k;
    if ((await st.setFace(FACE_ME, look)) !== 'ok') sentLook = null;
  }
  async function setMyStatus(text) {
    const st = friendStore();
    if (!st?.setStatus) return;
    const was = myStatus;
    myStatus = String(text || '').trim() || null;
    friendsUi.update();
    const r = await st.setStatus(text);
    if (r !== 'ok') {
      myStatus = was;
      friendsUi.update();
      if (r === 'chat' && mustSignInToChat()) chatSignInPrompt();
      else game.shop.toast(friendsUi.errorText(r === 'long' ? 'network' : r));
    }
  }
  async function setMyFace(key, photo = null) {
    const st = friendStore();
    if (!st?.setFace) return;
    const was = myFace, wasPhoto = myPhoto;
    myFace = key;
    if (photo) myPhoto = photo.p;
    friendsUi.update();
    let look = photo;
    if (key === FACE_ME) {
      look = (await portraits()).m.faceLook(game.myLook);
      sentLook = JSON.stringify(look);
    }
    const r = await st.setFace(key, look);
    if (r !== 'ok') { myFace = was; myPhoto = wasPhoto; sentLook = null; friendsUi.update(); game.shop.toast(friendsUi.errorText(r)); }
  }
  const friendsUi = new FriendsUI($('friends-panel'), {
    store: () => friendStore(),
    inbox: () => friendInbox,
    me: () => friendBackend?.uid,
    friends: () => friendList,
    rooms: () => friendRooms,
    roomResult: (r, key) => roomResult(r, key),
    refresh: () => refreshFriends(),
    online: () => friendsOnline,
    away: () => friendsAway,
    onlineShown: () => onlineShown,
    setOnlineShown: (show) => setOnlineShown(show),
    awayChosen: () => awayChosen(),
    setOnlineState: (v) => setOnlineState(v),
    askOnline: () => askOnline(),
    myFace: () => myFace,
    setFace: (key) => setMyFace(key),
    myLook: () => (game.renderer ? game.myLook : null), // (no renderer: no character faces)
    // Album photos (game/camera.js): my face from one, one into a talk, the album itself.
    myPhoto: () => myPhoto,
    pickFacePhoto: () => pickFacePhoto(),
    photoSrc: (key) => game.cameraKit?.srcOf(key),
    sendPhoto: (key) => game.cameraKit?.sendTo({ uid: key, name: friendName(key) || '?' }),
    openAlbum: () => { friendsUi.close(); game.cameraKit?.album(); },
    viewPhoto: (key) => game.cameraKit?.view(key),
    myStatus: () => myStatus,
    setStatus: (text) => setMyStatus(text),
    cleared: () => clearedChats(),
    clearChat: (key) => clearChat(key),
    portrait: (look) => portraits().then(({ kit }) => kit.get(look)),
    myName: () => game.nickname,
    toast: (m) => game.shop.toast(m),
    clean: (s) => filterText(cleanFriendBody(s)),
    isBlocked: (uid, name) => safety.isBlocked(null, name),
    locate: (name) => locatePlayer(name),
    ping: (id) => game.others.ping(id),
    onRead: (key) => { if (friendInbox) { saveMarks(friendInbox.markRead(key)); refreshFriendBadge(); } },
    send: (key, text) => {
      if (mustSignInToChat()) { game.shop.toast(friendsUi.errorText('chat')); return false; }
      const body = filterText(cleanFriendBody(text));
      return body ? sendFriend(key, body) : false;
    },
  });
  const friendAsk = new FriendAskCard($('hud'), {
    accept: async (uid, name) => {
      const st = friendStore();
      if (!st) return 'none';
      const r = await st.accept(uid);
      friendsUi._result(r, name);
      return r;
    },
    open: () => { closeChat(); friendsUi.show(null); },
    locate: (name) => locatePlayer(name),
    ping: (id) => game.others.ping(id),
    sound: () => { try { game.sfx.pop?.(); } catch { /* sound not set up yet */ } },
  });
  function refreshFriendBadge() {
    const n = (friendInbox?.totalUnread() || 0) + friendList.incoming.length; // (a request waits here too)
    $('chat-unread').hidden = !n;
    $('chat-unread').textContent = n > 99 ? '99+' : String(n);
    $('friends-dot').hidden = !(n || friendList.incoming.length);
  }
  // The chat bar's "send to" picker.
  function renderChatTo() {
    const sel = $('chat-to');
    const opts = [[PUBLIC, '🌐 ' + L(FRIEND_TEXT.everyone)]];
    if (friendBackend) {
      // ("All friends" takes no new messages: group rooms instead, 113 SQL.)
      for (const g of friendRooms || []) opts.push([g.key, '💬 ' + g.name + ' (' + g.members.length + ')']);
      // Online friends first (🟢), then away (🟡), then offline (⚪; 💌
      // before the server can tell, supabase/068_friends_online.sql).
      const fr = friendList.friends;
      for (const f of fr) if (friendsOnline.has(f.uid)) opts.push([f.uid, '🟢 ' + f.name + ' · ' + t('friends.online')]);
      for (const f of fr) if (friendsAway.has(f.uid)) opts.push([f.uid, '🟡 ' + f.name + ' · ' + t('friends.away')]);
      const off = onlineShown == null ? '💌 ' : '⚪ ';
      for (const f of fr) if (!friendsOnline.has(f.uid) && !friendsAway.has(f.uid)) opts.push([f.uid, off + f.name]);
    }
    sel.replaceChildren(...opts.map(([v, label]) => Object.assign(document.createElement('option'), { value: v, textContent: label })));
    sel.value = opts.some(([v]) => v === chatTo) ? chatTo : PUBLIC;
    chatTo = sel.value;
    sel.hidden = opts.length < 2;
    applyChatTo();
  }
  function applyChatTo() {
    const friend = chatTo !== PUBLIC;
    chatBar.classList.toggle('to-friend', friend);
    chatInput.maxLength = friend ? FRIEND_MAX_BODY : config.chatMaxLength;
    chatInput.placeholder = friend
      ? '💬 ' + chatName(chatTo) + ' · ' + L(FRIEND_TEXT.ph)
      : t('chat.placeholder');
  }
  $('chat-to').onchange = (e) => { chatTo = e.target.value; applyChatTo(); chatInput.focus(); };
  $('friends-btn').onclick = () => { closeChat(); friendsUi.show(null); };
  // Person menu: add as a friend, or open the chat with a friend.
  function refreshPersonFriend() {
    const btn = $('person-friend');
    if (!personFor || !friendBackend) { btn.hidden = true; return; }
    const f = friendList.friends.find((x) => x.name === personFor.name);
    const out = friendList.outgoing.some((x) => x.name === personFor.name);
    btn.hidden = false;
    btn.disabled = out;
    const asked = friendList.incoming.some((x) => x.name === personFor.name); // they sent me one
    btn.textContent = f ? '💌 ' + L(FRIEND_TEXT.isFriend) : out ? '⏳ ' + fmt(L(FRIEND_TEXT.waiting), { name: personFor.name }) : asked ? '✅ ' + L(FRIEND_TEXT.acceptReq) : '➕ ' + L(FRIEND_TEXT.addFriend);
  }
  // Gifts go to friends only (game/gifts.js): what someone is to me, by name
  // like the person menu: 'friend', 'out' (I asked), 'in' (they asked) or null.
  let testFriends = null; // e2e only (__mk.giftFriends): names taken as friends
  function friendStatus(name) {
    if (testFriends?.has(name)) return 'friend';
    if (!friendBackend) return null;
    if (friendList.friends.some((x) => x.name === name)) return 'friend';
    if (friendList.outgoing.some((x) => x.name === name)) return 'out';
    if (friendList.incoming.some((x) => x.name === name)) return 'in';
    return null;
  }
  async function addFriend(name) {
    const st = friendStore();
    if (!st) { game.shop.toast(L(FRIEND_TEXT.noAccount)); return; }
    friendsUi._result(await st.add(name), name);
  }
  $('person-friend').onclick = async () => {
    if (!personFor) return;
    const st = friendStore();
    if (!st) { game.shop.toast(L(FRIEND_TEXT.noAccount)); return; }
    const f = friendList.friends.find((x) => x.name === personFor.name);
    $('person-menu').hidden = true;
    if (f) { friendsUi.show(f.uid); return; }
    friendsUi._result(await st.add(personFor.name), personFor.name);
  };
  // ---------- Notices (공지) from operators ----------
  // Every area, every player; a gold line that stays a while, plus a toast.
  const noticeLines = new Map(); // notice id → its chat line (to take it back out when deleted)
  // Operator notices are also pinned at the top of the screen until deleted
  // (030_pinned_notices.sql). The ▴ folds them to a small 📢 chip; a new one
  // opens them again.
  // Under them, always one more: the next fireworks or drone show
  // (core/show-notice.js), in the player's own time, and the next sunset
  // (Yozi 2026-11-11: like the shows). Folded or not is
  // remembered on this device.
  const pinBox = $('notice-pin');
  const FOLD_KEY = 'noticePinFolded';
  // A first visit starts folded: the first minute already has the welcome,
  // the guide and the first mission on screen (UI check 2026-11-19).
  let pinFolded = !!game.firstVisit;
  try { const v = localStorage.getItem(FOLD_KEY); if (v != null) pinFolded = v === '1'; } catch { /* no storage */ }
  const setFolded = (v) => { pinFolded = v; try { localStorage.setItem(FOLD_KEY, v ? '1' : '0'); } catch { /* no storage */ } };
  // A pinned notice opens them again, but only one this device hasn't seen
  // (the ones still up come again on every start).
  const SEEN_KEY = 'noticePinSeen';
  const isNewPin = (id) => {
    let seen = 0;
    try { seen = Number(localStorage.getItem(SEEN_KEY)) || 0; } catch { /* no storage */ }
    if (id <= seen) return false;
    try { localStorage.setItem(SEEN_KEY, String(id)); } catch { /* no storage */ }
    return true;
  };
  const pinned = new PinnedNotices(renderPinned);
  const clock = (ms) => {
    const lang = getLanguage(), d = new Date(ms), o = { hour: 'numeric', minute: '2-digit' };
    try { return d.toLocaleTimeString(lang === 'zht' ? 'zh-TW' : lang, o); } catch { return d.toLocaleTimeString([], o); }
  };
  const SOON_MS = 30 * 60e3;
  const upright = typeof matchMedia === 'function' ? matchMedia('(max-width: 700px) and (orientation: portrait)') : { matches: false };
  upright.addEventListener?.('change', () => renderPinned());
  // Phones held upright: behind the 📢 of the tab row, closed until tapped or
  // until a new notice comes (Yozi 2026-12-28).
  const newsBtn = $('notices-btn'), newsCount = $('notices-count');
  let newsOpen = false;
  if (newsBtn) newsBtn.onclick = () => { newsOpen = !newsOpen; renderPinned(); };
  let showLine = '';
  function renderPinned(list = pinned.list()) {
    const now = Date.now(), show = showNoticeText(nextShow(now), now, t, clock), sun = sunsetNoticeText(nextSunset(now), now, t, clock);
    showLine = show.label + show.text + sun.label + sun.text;
    const count = list.length + 2;
    pinBox.hidden = false;
    const shut = upright.matches ? !newsOpen : pinFolded;
    pinBox.classList.toggle('folded', shut);
    const fold = document.createElement('button');
    fold.type = 'button';
    fold.className = 'notice-pin-fold';
    fold.textContent = shut ? '📢 ' + count : '▴';
    fold.setAttribute('aria-label', shut ? 'Show notices' : 'Hide notices');
    fold.onclick = () => { if (upright.matches) newsOpen = false; else setFolded(!pinFolded); renderPinned(); };
    const row = (label, body) => {
      const r = document.createElement('div');
      r.className = 'notice-pin-row';
      const b = document.createElement('b');
      b.textContent = label;
      r.append(b, document.createTextNode(' ' + body));
      return r;
    };
    // The shows always sit in the 📅 "to do today" window too. The number on
    // the 📢 of phones held upright counts one only from 30 minutes before.
    $('daily-today')?.replaceChildren(row(show.label, show.text), row(sun.label, sun.text));
    const soon = (s) => s.on || s.start - now < SOON_MS;
    if (newsBtn) {
      const n = list.length + soon(nextShow(now)) + soon(nextSunset(now));
      newsCount.textContent = n;
      newsCount.hidden = !n;
      newsBtn.querySelector('small').textContent = L(NOTICE_LABEL);
      newsBtn.setAttribute('aria-pressed', String(newsOpen));
    }
    const rows = shut ? [] : [...list.map((n) => row('📢 ' + L(NOTICE_LABEL), n.body)), row(show.label, show.text), row(sun.label, sun.text)];
    pinBox.replaceChildren(...rows, fold);
  }
  // The countdown: checked every 15 s, drawn again only when its words change.
  setInterval(() => {
    const now = Date.now(), show = showNoticeText(nextShow(now), now, t, clock), sun = sunsetNoticeText(nextSunset(now), now, t, clock);
    if (show.label + show.text + sun.label + sun.text !== showLine) renderPinned();
  }, 15000);
  renderPinned();
  const noticeFeed = new NoticeFeed(({ id, body, at, pinned: pin }) => {
    // A pinned one stays at the top until deleted, so it does not go into the
    // chat log as well (it showed twice there while typing).
    if (pin) { if (isNewPin(id)) { setFolded(false); newsOpen = true; } pinned.add({ id, body, at, pinned: true }); try { game.sfx.pop?.(); } catch { /* not set up yet */ } return; }
    const line = addChatLine('📢 ' + L(NOTICE_LABEL), body, 'notice');
    line.dataset.stay = '1';
    noticeLines.set(id, line);
    if (noticeLines.size > 20) noticeLines.delete(noticeLines.keys().next().value);
    game.shop.toast('📢 ' + body);
    try { game.sfx.pop?.(); } catch { /* sound not set up yet */ }
  }, (id) => { noticeLines.get(id)?.remove(); noticeLines.delete(id); pinned.remove(id); });
  let noticeClient = null, stopNotices = null;
  function watchForNotices() {
    if (!config.chatEnabled || !cloud.client || cloud.client === noticeClient) return;
    stopNotices?.();
    noticeClient = cloud.client;
    stopNotices = watchNotices(noticeClient, noticeFeed);
  }
  // Start a little after the world is up, so this join never competes with
  // the multiplayer room joins; pinned notices still come.
  setTimeout(() => { cloud.onChange(watchForNotices); watchForNotices(); }, 8000);

  onLanguageChange(() => { renderChatTo(); friendsUi.update(); renderPinned(); });
  cloud.onChange(() => friendStore());
  friendStore();
  renderChatTo();
  // A wrapped gift's letter (game/wrap-gifts.js) goes as a friend message, so
  // the server keeps it like any chat (admins can read it, a chat ban stops it).
  const friendUid = (name) => friendList.friends.find((f) => f.name === name)?.uid || null;
  const sendLetter = (uid, text) => {
    const body = filterText(cleanFriendBody(text));
    return body && !mustSignInToChat() ? sendFriend(uid, body) : false;
  };
  return { photoGiven, cleanChat, addChatLine, openPersonMenu, friendStatus, addFriend, friendUid, sendLetter, testFriends: (names) => { testFriends = new Set(names); game.net?.refilter?.(); }, debugNotice: (n) => noticeFeed.add(n), get friendBackend() { return friendBackend; } };
}
