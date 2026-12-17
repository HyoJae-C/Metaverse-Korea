// 「서울 나들이」 (Seoul Outing, Yozi 2026-12-17), the story line that took
// over from Seoul's first steps: people met in the same order by everyone,
// each with their own name, who ask for one or two things with no answers
// to pick ("스토리 = 선택지 없음, 레벨별 미션"; the answers stay with today's
// people, core/today-people.js). This file is levels 1 to 20: 30 people.
//   lv: the traveller level they ask from (game/…: my_level(); while the
//     game has no levels, nobody is held back and they come in order).
//   at: the meeting zone they stand in; in: the shop they stand inside
//     (the list and the map lead to its door); near: a map landmark type.
//   at2: where they wait once the first favour is done (they went ahead).
//   do: [first favour, second favour?] (tasks as in today-people.js;
//     { t: 'did', e, n } counts the game's event e, see EVENTS there).
// Their words are people.<id>.q (the first ask), .q2 (the second), .done.
const band = (age) => (age < 13 ? 'kid' : age < 33 ? 'young' : age < 60 ? 'mid' : 'old');
// a: the favour; b: a second one; more: a chain's third and fourth (each
// of those pays on its own, core/today-people.js next()).
const step = (id, ko, roman, age, g, lv, where, wear, a, b = null, ...more) => ({
  id, name: [ko, roman], age, who: [band(age), g], lv, ...where, wear, first: true, plain: true,
  tasks: [a, a, a], tasks2: b ? [[b, b, b], [b, b, b], [b, b, b]] : null, more: more.length ? more : null,
});
const did = (e, n = 1) => ({ t: 'did', e, n });
// Catch n fish with a condition ({ park, star (at least), night }); key: its
// own wording (people.task.catch.<key>), else by what the condition names.
const caught = (n, cond, key) => ({ t: 'did', e: 'catch', n, if: cond, key: 'catch.' + (key || (cond.park ? 'park' : cond.star ? 'star' : 'anynight')) });
// Go there ({ store | zone | mark }), maybe on a condition ({ night, by: 0 = on foot }).
const go = (to, cond = null, key = null) => ({ t: 'did', e: 'at', n: 1, to, ...(cond ? { if: cond } : {}), key: 'at.' + (key || (to.mark || 'place')) });
export const FIRST = [
  // 1. The first day in Seongsu
  step('n-coffee', '한소미', 'Han Somi', 31, 'f', 1, { at: 'A-2' }, { model: 'cardigan-brown' }, { t: 'bring', k: 'coffee' }),
  step('n-meal', '오준서', 'Oh Junseo', 21, 'm', 1, { at: 'A-1' }, { model: 'hoodie-orange' }, { t: 'eat' }),
  step('n-hair', '문혜린', 'Moon Hyerin', 26, 'f', 1, { at: 'A-3' }, { model: 'knit-cream' }, { t: 'with', w: 'salon' }),
  step('n-style', '배도윤', 'Bae Doyun', 24, 'm', 1, { at: 'A-4' }, { model: 'shirt-denim' }, { t: 'with', w: 'shop' }),
  step('n-job', '석민기', 'Seok Mingi', 27, 'm', 5, { at: 'A-4' }, { model: 'jacket-black', head: 'cap-black' }, did('delivery'), did('job')),
  step('n-fish', '곽만수', 'Kwak Mansu', 58, 'm', 6, { at: 'A-5' }, { model: 'vest-fishing' }, { t: 'with', w: 'fish', n: 5 }, did('sell')),
  step('n-guide', '윤가람', 'Yun Garam', 27, 'f', 7, { at: 'A-1' }, { model: 'jacket-cocoa' }, did('checkin'), did('meet')),
  // 2. Getting around
  step('n-subway', '변순례', 'Byeon Sunrye', 74, 'f', 8, { at: 'A-6', at2: 'E-1' }, { model: 'vest-padded' }, { t: 'subway', to: 'E-1' }, { t: 'with', w: 'walk' }),
  step('n-taxi', '도상길', 'Do Sanggil', 55, 'm', 9, { at: 'A-1', at2: 'G-2' }, { model: 'jacket-olive' }, { t: 'taxi' }, { t: 'visit', s: 'namsan-deck' }),
  step('n-boat', '제갈태복', 'Jegal Taebok', 71, 'm', 10, { at: 'A-7' }, { model: 'coat-charcoal', face: 'glasses' }, { t: 'ride' }, { t: 'bike' }),
  // 3. Earning
  step('n-serve', '엄정숙', 'Eom Jeongsuk', 49, 'f', 11, { at: 'A-1', in: 'deumppuk-yukhoe' }, { model: 'knit-grey' }, did('job'), { t: 'cook' }),
  step('n-bank', '선우진', 'Seon Ujin', 33, 'm', 11, { at: 'A-6', in: 'seoul-bank-seongsu' }, { model: 'suit-navy' }, did('deposit'), { t: 'visit', s: 'modu-securities' }),
  step('n-farm', '육영자', 'Yuk Yeongja', 62, 'f', 12, { at: 'C-1', near: 'farm' }, { model: 'vest-padded' }, did('plant'), did('seedshop')),
  // 4. Home
  step('n-home', '설병국', 'Seol Byeongguk', 60, 'm', 12, { at: 'A-7' }, { model: 'jacket-indigo', head: 'cap-black' }, did('tv'), did('furnish')),
  step('n-used', '방춘식', 'Bang Chunsik', 76, 'm', 13, { at: 'B-5' }, { model: 'vest-padded', face: 'glasses' }, { t: 'visit', s: 'hwanghak-used-furniture' }, { t: 'visit', s: 'cheonggye-parrot-shop' }),
  step('n-appliance', '금나래', 'Geum Narae', 25, 'f', 13, { at: 'J-1' }, { model: 'shirt-white' }, { t: 'visit', s: 'teheran-appliances' }, { t: 'visit', s: 'sallang-curtains' }),
  // 5. Play
  step('n-bowl', '탁현우', 'Tak Hyeonu', 34, 'm', 14, { at: 'D-1', in: 'strike-lane-bowling' }, { model: 'hoodie-black' }, did('bowl'), did('sing')),
  step('n-movie', '편경호', 'Pyeon Gyeongho', 45, 'm', 14, { at: 'D-1' }, { model: 'knit-navy' }, { t: 'visit', s: 'byeolbit-cinema' }, { t: 'sit' }),
  step('n-board', '소유나', 'So Yuna', 23, 'f', 15, { at: 'E-1', in: 'dice-and-tea' }, { model: 'hoodie-wine', face: 'glasses' }, did('board'), did('tarot')),
  step('n-photo', '맹인호', 'Maeng Inho', 52, 'm', 15, { at: 'E-2', in: 'film-day-photo', at2: 'E-2' }, { model: 'cardigan-brown' }, did('photo'), { t: 'with', w: 'walk' }),
  step('n-land', '기하람', 'Gi Haram', 9, 'm', 16, { at: 'F-2' }, null, did('parkride'), { t: 'pet' }),
  step('n-ball', '길성태', 'Gil Seongtae', 38, 'm', 16, { at: 'J-1' }, { model: 'jacket-indigo', head: 'cap-black' }, { t: 'visit', s: 'seoul-another-dome' }, { t: 'visit', s: 'olympic-park-pool' }),
  step('n-rink', '진서영', 'Jin Seoyeong', 35, 'f', 17, { at: 'K-1', in: 'mokdong-ice-rink' }, { model: 'track-blue' }, did('skate', 3), did('golf')),
  // 6. Learning
  step('n-word', '옥지현', 'Ok Jihyeon', 41, 'f', 17, { at: 'D-1', in: 'hyojae-academy' }, { model: 'jacket-cocoa', face: 'glasses' }, did('word', 5), { t: 'visit', s: 'chaekmaru-library' }),
  step('n-dance', '빈태오', 'Bin Taeo', 29, 'm', 17, { at: 'E-1', in: 'modu-dance-academy' }, { model: 'hoodie-orange' }, { t: 'with', w: 'emote', n: 5 }, did('workout')),
  // 7. Sights
  step('n-hanbok', '예말순', 'Ye Malsun', 66, 'f', 18, { at: 'B-1' }, { model: 'coat-camel' }, { t: 'visit', s: 'dano-hanbok' }, { t: 'with', w: 'walk' }),
  step('n-museum', '은석주', 'Eun Seokju', 57, 'm', 18, { at: 'C-1' }, { model: 'cardigan-brown', face: 'glasses-gold' }, { t: 'visit', s: 'national-museum' }, { t: 'visit', s: 'ddp-hall' }),
  step('n-63', '추옥분', 'Chu Okbun', 78, 'f', 18, { at: 'K-1' }, { model: 'vest-padded' }, { t: 'visit', s: 'sky63-deck' }, { t: 'with', w: 'fish', n: 3 }),
  // 8. People
  step('n-friend', '여다은', 'Yeo Daeun', 20, 'f', 19, { at: 'E-2' }, { model: 'hoodie-orange' }, { t: 'talk', n: 3 }, { t: 'with', w: 'emote', n: 3 }),
  step('n-again', '윤가람', 'Yun Garam', 27, 'f', 19, { at: 'A-1' }, { model: 'jacket-cocoa' }, did('greet', 3)),

  // ── Levels 21 to 40: 50 people in five rounds of ten (Yozi 2026-12-17:
  // "한사람이 연속으로 할때도", "어쩔때는 1번만"): some ask once, some twice,
  // some three or four in a row (each of those pays), and a few come back
  // at a higher level (AGAIN below).
  // 9. The Han River (Lv 21~24)
  step('n-angler', '황보철', 'Hwangbo Cheol', 54, 'm', 21, { at: 'A-7', by: 'ttukseom-hangang' }, { model: 'vest-fishing' }, caught(10, { park: 'ttukseom-hangang' }), caught(1, { star: 2 }), did('sell')),
  step('n-sunset', '모지유', 'Mo Jiyu', 22, 'f', 21, { at: 'E-3', by: 'mangwon-hangang' }, { model: 'hoodie-wine' }, caught(5, { park: 'mangwon-hangang', night: true }, 'night')),
  step('n-fountain', '남궁순덕', 'Namgung Sundeok', 63, 'f', 22, { at: 'J-1', by: 'banpo-hangang' }, { model: 'coat-camel' }, did('picnic'), go({ store: 'banpo-hangang' }, { night: true }, 'night')),
  step('n-duck', '어태준', 'Eo Taejun', 29, 'm', 22, { at: 'J-1', by: 'jamwon-hangang' }, { model: 'jacket-indigo', head: 'cap-black' }, did('duck'), caught(5, { park: 'jamwon-hangang' })),
  step('n-bait', '피영숙', 'Pi Yeongsuk', 59, 'f', 22, { at: 'A-7', by: 'ttukseom-hangang' }, { model: 'vest-padded' }, { t: 'with', w: 'fish', n: 15 }, did('sell', 2)),
  step('n-tandem', '국민재', 'Guk Minjae', 25, 'm', 23, { at: 'A-7', near: 'tandemrental' }, { model: 'track-blue' }, did('tandem'), go({ mark: 'deerpen' }), go({ mark: 'hill' })),
  step('n-moon', '사공복례', 'Sagong Bongnye', 77, 'f', 23, { at: 'A-7', by: 'info-oksu' }, { model: 'vest-padded' }, go({ store: 'info-oksu' }, { night: true }, 'night')),
  step('n-lawn', '제하늘', 'Je Haneul', 23, 'm', 23, { at: 'K-1' }, { model: 'hoodie-orange' }, did('dal'), { t: 'talk', n: 5 }),
  step('n-captain', '봉덕수', 'Bong Deoksu', 61, 'm', 24, { at: 'A-7', by: 'ttukseom-hangang' }, { model: 'jacket-olive', head: 'cap-black' }, did('boattaxi', 2)),
  step('n-night', '차만식', 'Cha Mansik', 66, 'm', 24, { at: 'J-1', by: 'banpo-hangang' }, { model: 'vest-fishing', head: 'cap-black' }, caught(10, { night: true }), caught(3, { star: 2 }), did('sell'), { t: 'eat' }),
  // 10. Food (Lv 25~28)
  step('n-ramen', '경민호', 'Gyeong Minho', 36, 'm', 25, { at: 'K-1', by: 'yeouido-hangang' }, { model: 'hoodie-black' }, { t: 'eat', n: 2 }, did('picnic')),
  step('n-tteok', '함옥순', 'Ham Oksun', 72, 'f', 25, { at: 'B-3', in: 'tteok-class' }, { model: 'vest-padded' }, { t: 'cook', n: 2 }, { t: 'visit', s: 'bomnal-tteokjip' }),
  step('n-bibim', '현미정', 'Hyeon Mijeong', 47, 'f', 25, { at: 'B-3', in: 'bibimbap-class' }, { model: 'knit-cream' }, { t: 'cook', n: 3 }),
  step('n-pocha', '염말자', 'Yeom Malja', 58, 'f', 26, { at: 'A-6', in: 'sinjeon-pocha' }, { model: 'knit-grey' }, did('job', 2), { t: 'eat' }, { t: 'visit', s: 'myeongdong-night-carts' }),
  step('n-barista', '위서준', 'Wi Seojun', 30, 'm', 26, { at: 'A-2' }, { model: 'shirt-white' }, { t: 'bring', k: 'coffee' }, { t: 'with', w: 'cafe' }),
  step('n-bbq', '마동철', 'Ma Dongcheol', 51, 'm', 26, { at: 'A-3', in: 'dwaejimaru-bbq' }, { model: 'shirt-denim' }, { t: 'cook', n: 2 }, { t: 'with', w: 'eat' }),
  step('n-market', '구순자', 'Gu Sunja', 64, 'f', 27, { at: 'E-3' }, { model: 'cardigan-brown' }, { t: 'visit', s: 'kkoma-kimbap' }, { t: 'eat', n: 2 }, did('delivery', 3)),
  step('n-family', '반지호', 'Ban Jiho', 8, 'm', 27, { at: 'A-7', by: 'ttukseom-hangang' }, null, did('picnic')),
  step('n-rider', '석태양', 'Seok Taeyang', 28, 'm', 27, { at: 'A-6' }, { model: 'jacket-black', head: 'cap-black' }, did('delivery', 10)),
  step('n-chef', '도경수', 'Do Gyeongsu', 44, 'm', 28, { at: 'J-1' }, { model: 'shirt-white' }, did('job', 3), { t: 'cook', n: 3 }, { t: 'eat' }, did('delivery', 5)),
  // 11. Play (Lv 29~32)
  step('n-bat', '강산', 'Kang San', 14, 'm', 29, { at: 'A-6', by: 'homerun-batting' }, { model: 'hoodie-orange' }, did('bat', 10)),
  step('n-pc', '채은우', 'Chae Eunu', 19, 'm', 29, { at: 'D-1', in: 'level-up-pc' }, { model: 'hoodie-black', face: 'glasses' }, did('aim'), did('board')),
  step('n-hoop', '원준영', 'Won Junyeong', 17, 'm', 29, { at: 'F-1' }, { model: 'track-blue' }, did('hoop', 2), did('workout', 3)),
  step('n-darts', '공지훈', 'Gong Jihun', 33, 'm', 30, { at: 'C-1' }, { model: 'suit-navy' }, did('sing', 2), did('bowl')),
  step('n-landstaff', '류하은', 'Ryu Haeun', 24, 'f', 30, { at: 'F-2' }, { model: 'jacket-cocoa' }, did('parkride', 3), did('bumper'), { t: 'sit' }),
  step('n-scared', '탁아린', 'Tak Arin', 10, 'f', 30, { at: 'F-2' }, null, did('parkride', 5)),
  step('n-skater', '임건우', 'Im Geonu', 26, 'm', 31, { at: 'K-1', by: 'mokdong-ice-rink' }, { model: 'hoodie-black' }, did('skate', 10), did('workout', 2)),
  step('n-figure', '나예서', 'Na Yeseo', 11, 'f', 31, { at: 'K-1', by: 'mokdong-ice-rink' }, null, did('skate', 6)),
  step('n-busker', '천유진', 'Cheon Yujin', 27, 'f', 32, { at: 'E-1' }, { model: 'jacket-black' }, did('busk'), did('sing', 2), { t: 'with', w: 'emote', n: 5 }),
  step('n-dj', '옥승현', 'Ok Seunghyeon', 35, 'm', 32, { at: 'C-1', in: 'club-orbit' }, { model: 'hoodie-black', head: 'cap-black' }, { t: 'dance' }, did('sing', 3), did('bowl', 2), did('board', 2)),
  // 12. Old Seoul (Lv 33~36)
  step('n-bukchon', '서문희', 'Seomun Hui', 68, 'f', 33, { at: 'B-3' }, { model: 'coat-camel' }, did('hanbok'), did('photo')),
  step('n-folk', '지만복', 'Ji Manbok', 79, 'm', 33, { at: 'G-2' }, { model: 'vest-padded', face: 'glasses' }, did('folk', 2)),
  step('n-pungmul', '소재원', 'So Jaewon', 31, 'm', 33, { at: 'B-1' }, { model: 'knit-navy' }, { t: 'with', w: 'emote', n: 5 }, { t: 'visit', s: 'jogyesa-daeungjeon' }),
  step('n-stream', '안병철', 'An Byeongcheol', 57, 'm', 34, { at: 'B-2' }, { model: 'jacket-olive' }, go({ zone: 'G-1' }, { by: 0 }, 'walk')),
  step('n-baduk', '노학수', 'No Haksu', 81, 'm', 34, { at: 'B-4' }, { model: 'cardigan-brown', face: 'glasses-gold' }, did('board', 2), { t: 'bring', k: 'coffee' }),
  step('n-wall', '표정민', 'Pyo Jeongmin', 42, 'f', 34, { at: 'G-1' }, { model: 'track-blue' }, { t: 'visit', s: 'namsan-sky-cable' }, { t: 'visit', s: 'namsan-deck' }, go({ zone: 'G-1' }, { night: true }, 'night')),
  step('n-parade', '에밀리', 'Emily', 29, 'f', 35, { at: 'B-1' }, { model: 'knit-cream' }, did('photo', 2), { t: 'talk', n: 5 }),
  step('n-myeongdong', '주영희', 'Ju Yeonghui', 55, 'f', 35, { at: 'G-2' }, { model: 'knit-grey' }, { t: 'eat', n: 2 }, { t: 'visit', s: 'myeongdong-cathedral' }),
  step('n-memorial', '하정우', 'Ha Jeongu', 70, 'm', 35, { at: 'C-1' }, { model: 'coat-charcoal' }, { t: 'visit', s: 'war-memorial' }),
  step('n-bell', '명한수', 'Myeong Hansu', 83, 'm', 36, { at: 'B-2' }, { model: 'coat-charcoal', face: 'glasses' }, go({ zone: 'B-4' }), go({ zone: 'B-3' }), go({ zone: 'B-1' }), go({ zone: 'B-2' }, { night: true }, 'night')),
  // 13. Home and living (Lv 37~40)
  step('n-farmhead', '복영철', 'Bok Yeongcheol', 67, 'm', 37, { at: 'C-1', near: 'farm' }, { model: 'vest-padded', head: 'cap-black' }, did('plant', 5), did('water', 10), did('harvest', 10)),
  step('n-parrot', '전소라', 'Jeon Sora', 39, 'f', 37, { at: 'B-2', in: 'cheonggye-parrot-shop' }, { model: 'cardigan-brown' }, { t: 'pet', n: 10 }),
  step('n-potato', '태민아', 'Tae Mina', 22, 'f', 37, { at: 'B-5' }, { model: 'hoodie-wine' }, did('potato'), did('furnish', 3)),
  step('n-fixer', '유한결', 'Yu Hangyeol', 28, 'm', 38, { at: 'B-5' }, { model: 'shirt-denim' }, did('furnish', 5), did('tv')),
  step('n-designer', '민서연', 'Min Seoyeon', 37, 'f', 38, { at: 'J-1' }, { model: 'jacket-cocoa', face: 'glasses' }, { t: 'visit', s: 'white-mood-interior' }, did('furnish', 5), { t: 'visit', s: 'chandelier-house' }),
  step('n-tutor', '백다인', 'Baek Dain', 24, 'f', 38, { at: 'D-1' }, { model: 'knit-cream', face: 'glasses' }, did('word', 10), { t: 'talk', n: 5 }),
  step('n-teller', '성지환', 'Seong Jihwan', 34, 'm', 39, { at: 'G-2', in: 'seoul-bank' }, { model: 'suit-navy', face: 'glasses-black' }, did('deposit'), did('invest')),
  step('n-popup', '양하린', 'Yang Harin', 23, 'f', 39, { at: 'A-5' }, { model: 'hoodie-orange' }, { t: 'with', w: 'shop' }),
  step('n-nurse', '손미래', 'Son Mirae', 32, 'f', 39, { at: 'J-1' }, { model: 'shirt-white' }, did('workout', 3), { t: 'visit', s: 'onsaem-jjimjil' }),
  step('n-greeter', '금보라', 'Geum Bora', 26, 'f', 40, { at: 'A-1' }, { model: 'jacket-indigo' }, did('checkin'), { t: 'highfive', n: 3 }, { t: 'with', w: 'emote', n: 5 }, { t: 'talk', n: 5 }),
];

// Back with one more ask (「다시 만나면」): someone of the line above, once you
// have finished with them and your level is `lv`. One favour, their own
// pay ('<base>-2'), the same person and place.
const again = (base, lv, task) => {
  const f = FIRST.find((x) => x.id === base);
  return { ...f, id: base + '-2', base, lv, again: true, at2: null, tasks: [task, task, task], tasks2: null, more: null };
};
export const AGAIN = [
  again('n-angler', 45, caught(1, { star: 3 })),
  again('n-fountain', 48, caught(5, { park: 'banpo-hangang', night: true }, 'night')),
  again('n-duck', 46, caught(3, { star: 2 })),
  again('n-lawn', 49, go({ zone: 'K-2' }, { night: true }, 'night')),
  again('n-night', 55, caught(1, { star: 3, night: true }, 'starnight')),
  again('n-bibim', 47, { t: 'cook', n: 6 }),
  again('n-bbq', 52, did('job', 8)),
  again('n-rider', 50, did('delivery', 20)),
  again('n-chef', 56, { t: 'cook', n: 10 }),
  again('n-skater', 50, did('skate', 30)),
  again('n-dj', 58, did('bowl', 5)),
  again('n-bell', 57, go({ zone: 'B-1' }, { night: true }, 'night')),
  again('n-farmhead', 48, did('harvest', 30)),
  again('n-tutor', 46, did('word', 40)),
  again('n-teller', 52, did('invest', 3)),
];

