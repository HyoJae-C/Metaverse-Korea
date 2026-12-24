// Entering Finland, kept short and a little silly (Yozi 12-24 "간단 입국수속도
// 하면 좋겠네"): the border elf takes your passport, asks why you came and one
// more thing, and stamps it. No answer is wrong; every one gets its own reply.
import { L, fmt } from '../ui/pocha-ui.js';

const N = (en, ko, ja, zh) => ({ en, ko, ja, zh });
const A = (icon, text, reply) => ({ icon, text, reply });
export const ENTRY = {
  desk: N('Border elf', '입국 심사 엘프', '入国審査のエルフ', '边检精灵'),
  hello: N('Hyvää päivää! Your passport, please.', '휘배 배이배! 여권 보여 주세요.', 'ヒュヴァー・パイヴァー！パスポートをお願いします。', 'Hyvää päivää！请出示护照。'),
  give: N('Hand it over', '여권 내밀기', 'パスポートを渡す', '递上护照'),
  look: N('{name}… The photo is better than mine. ', '{name}님… 제 여권 사진보다 잘 나왔네요. ', '{name}さん…私の写真より写りがいいですね。', '{name}……照片拍得比我的好。'),
  stamp: N('Get the stamp', '도장 받기', 'スタンプをもらう', '盖章'),
  bang: N('All in order. Hold still, I love this part.', '문제없어요. 잠깐만요, 저 이 순간이 제일 좋거든요.', '問題なし。動かないで、ここが一番好きなんです。', '没有问题。别动，这是我最喜欢的环节。'),
  why: N('What brings you to Rovaniemi?', '로바니에미에는 무슨 일로 왔어요?', 'ロヴァニエミへのご用件は？', '来罗瓦涅米做什么？'),
};
export const WHY = [
  A('🎅', N('To meet Santa', '산타 만나러요', 'サンタに会いに', '来见圣诞老人'), N('He asked about you this morning. Really!', '오늘 아침에 산타가 당신 얘기를 하던데요. 진짜로!', '今朝サンタがあなたの話をしていましたよ。本当に！', '今早圣诞老人还问起你呢，真的！')),
  A('🌌', N('To see the aurora', '오로라 보러요', 'オーロラを見に', '来看极光'), N('Look up now and then. It never waits for anyone.', '가끔 하늘을 봐요. 오로라는 아무도 안 기다려 주거든요.', 'ときどき空を見て。オーロラは誰も待ってくれません。', '记得常抬头，极光可不等人。')),
  A('🐕', N('To race huskies', '허스키 썰매 타러요', 'ハスキーのそりに乗りに', '来坐哈士奇雪橇'), N('Brave. They only know the word "run".', '용감하네요. 걔네는 "달려"밖에 몰라요.', '勇敢ですね。あの子たちは「走れ」しか知りません。', '勇敢！它们只听得懂"跑"。')),
];
export const MORE = [
  { ask: N('Anything to declare?', '신고할 물건 있어요?', '申告するものは？', '有要申报的物品吗？'), pick: [
    A('🥬', N('Kimchi', '김치요', 'キムチです', '泡菜'), N('Mm. I will have to inspect it. With rice.', '음. 검사해 봐야겠네요. 밥이랑 같이.', 'ふむ。検査が必要ですね。ご飯と一緒に。', '嗯，得检查一下，配着米饭。')),
    A('❤️', N('Only love', '사랑뿐이에요', '愛だけです', '只有爱'), N('No duty on that. Bring as much as you like.', '그건 세금이 없어요. 얼마든지 가져오세요.', 'それは免税です。いくらでもどうぞ。', '这个免税，带多少都行。')),
    A('🤐', N('Nothing at all', '아무것도 없어요', '何もありません', '什么都没有'), N('Your ears went red. Never mind, it is Christmas.', '귀가 빨개졌는데요? 크리스마스니까 넘어갈게요.', '耳が赤いですよ？クリスマスなので見逃します。', '你耳朵红了哦？圣诞节，算啦。')),
  ] },
  { ask: N('Were you good this year?', '올해 착하게 지냈어요?', '今年はいい子でしたか？', '今年乖不乖？'), pick: [
    A('😇', N('Of course', '당연하죠', 'もちろん', '当然'), N('The list says "mostly". Good enough!', '명단에는 "대체로"라고 돼 있네요. 충분해요!', 'リストには「だいたい」とあります。十分！', '名单上写着"基本上"。够了！')),
    A('😬', N('Mostly…', '대체로요…', 'だいたい…', '基本上吧……'), N('An honest one! That goes on the good list.', '솔직하네요! 착한 아이 명단에 적을게요.', '正直ですね！いい子リストに書いておきます。', '真诚实！给你记进乖孩子名单。')),
    A('🙊', N('Next question', '다음 질문이요', '次の質問を', '下一个问题'), N('Santa warned me about you.', '산타가 당신을 조심하라고 했어요.', 'サンタに気をつけろと言われた人ですね。', '圣诞老人提醒过我要小心你。')),
  ] },
  { ask: N('It is 20 below outside. Are you dressed for it?', '밖이 영하 20도예요. 옷은 따뜻하게 입었어요?', '外は氷点下20度。暖かい服は着ていますか？', '外面零下20度，穿暖了吗？'), pick: [
    A('🧥', N('Five layers', '다섯 겹 입었어요', '5枚重ねです', '穿了五层'), N('Good. If you fall over, just roll.', '좋아요. 넘어지면 그냥 굴러가세요.', 'よし。転んだらそのまま転がって。', '很好，摔倒就直接滚着走。')),
    A('🩳', N('I brought a towel', '수건 챙겨 왔어요', 'タオルを持ってきました', '我带了毛巾'), N('A sauna person! Welcome home.', '사우나 좀 아는 분이네! 어서 와요.', 'サウナ通ですね！おかえりなさい。', '懂桑拿的人！欢迎回家。')),
    A('🥶', N('B-b-below what?', '여, 영하 몇 도요?', 'ひょ、氷点下何度？', '零、零下多少？'), N('The campfire is to the left. Hurry.', '모닥불은 왼쪽이에요. 얼른 가요.', 'たき火は左です。急いで。', '篝火在左边，快去。')),
  ] },
];

// ui: { el, panel(title, ...nodes), btn(text, run), row(...), name, sfx }.
export function entryTalk({ el, panel, btn, row, name, sfx }, done) {
  const more = MORE[Math.floor(Math.random() * MORE.length)], title = '🛂 ' + L(ENTRY.desk);
  const say = (words, ...buttons) => {
    const p = panel(title, ...words.map((w, i) => { const e = el('p', null, w); if (i === words.length - 1) e.style.cssText = 'font-size:18px;font-weight:900'; return e; }), row(...buttons));
    p.classList.add('entry');
    Object.assign(p.style, { top: 'auto', bottom: 'max(12px, 5vh)', transform: 'translateX(-50%)' }); // low, so that you see the elf
  };
  const pick = (q, next) => q.map((a) => btn(`${a.icon} ${L(a.text)}`, () => { sfx?.pop?.(); next(L(a.reply)); }));
  say([L(ENTRY.hello)], btn('🛂 ' + L(ENTRY.give), () => { sfx?.tock?.(0.6, 300);
    say([fmt(L(ENTRY.look), { name }), L(ENTRY.why)], ...pick(WHY, (r) =>
      say([r, L(more.ask)], ...pick(more.pick, (q) =>
        say([q, L(ENTRY.bang)], btn('💮 ' + L(ENTRY.stamp), done))))));
  }));
}
