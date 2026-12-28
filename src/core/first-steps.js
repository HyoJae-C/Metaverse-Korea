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
const caught = (n, cond, key) => ({ t: 'did', e: 'catch', n, if: cond, key: 'catch.' + (key || (cond.park ? 'park' : cond.star ? 'star' : cond.wet ? 'wet' : 'anynight')) });
// Press the stamp at this very stand (data/stamps.js).
const stamp = (id) => ({ t: 'did', e: 'stamp', n: 1, id, key: 'stamp' });
// Go there ({ store | zone | mark }), maybe on a condition ({ night, by: 0 = on foot }).
const go = (to, cond = null, key = null) => ({ t: 'did', e: 'at', n: 1, to, ...(cond ? { if: cond } : {}), key: 'at.' + (key || (to.mark || 'place')) });
// Buy n of a market's produce (the stall s sells it; it goes in your bag)
// and hand them over (core/today-people.js 'give').
const give = (g, n, s) => ({ t: 'give', g, n, s });
// Do it well: one go of the game e scoring at least `score` (bowling pins,
// karaoke points, basketball points, archery hits of five), shown at its
// place ({ s: store } or { to: { mark } }).
const best = (e, score, where, n = 1) => ({ t: 'did', e, n, if: { score }, ...where, key: 'did.' + e + '.score' });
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
  // ── Levels 41 to 60: 50 people in six rounds. Easy things with a condition
  // (rain or snow, night), far places, and favours that take days (Yozi
  // 2026-12-17: "조건이 있지만 쉬운 건 중간 레벨", "양이 많아도 된다").
  // 14. Weather and hours (Lv 41~44)
  step('n-rainwalk', '우상진', 'U Sangjin', 38, 'm', 41, { at: 'B-1' }, { model: 'suit-navy' }, go({ zone: 'B-2' }, { wet: true }, 'wet')),
  step('n-snowfish', '갈태식', 'Gal Taesik', 62, 'm', 41, { at: 'J-1', by: 'banpo-hangang' }, { model: 'vest-fishing' }, caught(5, { wet: true }, 'wet'), did('sell')),
  step('n-nightrun', '여민정', 'Yeo Minjeong', 29, 'f', 42, { at: 'K-1' }, { model: 'track-blue' }, go({ zone: 'K-2' }, { night: true }, 'night'), go({ store: 'yeouido-hangang' }, { night: true }, 'night'), did('workout', 3)),
  step('n-dusk', '옥분이', 'Ok Buni', 80, 'f', 42, { at: 'A-7' }, { model: 'vest-padded' }, go({ store: 'ttukseom-hangang' }, { night: true }, 'night')),
  step('n-nightmarket', '강태윤', 'Kang Taeyun', 27, 'm', 42, { at: 'G-2' }, { model: 'hoodie-black' }, { t: 'eat', n: 3 }, go({ zone: 'G-2' }, { night: true }, 'night')),
  step('n-rainbusk', '한소리', 'Han Sori', 24, 'f', 43, { at: 'E-1' }, { model: 'jacket-black' }, did('busk'), go({ zone: 'E-2' }, { wet: true }, 'wet')),
  step('n-neon', '배진우', 'Bae Jinu', 33, 'm', 43, { at: 'G-1' }, { model: 'jacket-indigo', head: 'cap-black' }, go({ zone: 'G-1' }, { night: true }, 'night'), go({ zone: 'G-3' }, { night: true }, 'night'), go({ zone: 'B-2' }, { night: true }, 'night'), go({ zone: 'B-1' }, { night: true }, 'night')),
  step('n-tower', '신가은', 'Sin Gaeun', 31, 'f', 43, { at: 'K-1' }, { model: 'jacket-cocoa' }, { t: 'visit', s: 'sky63-deck' }, { t: 'visit', s: 'modu-sky' }, { t: 'visit', s: 'namsan-deck' }),
  step('n-wetcafe', '류다온', 'Ryu Daon', 26, 'f', 44, { at: 'A-2' }, { model: 'knit-cream' }, go({ zone: 'A-7' }, { wet: true }, 'wet'), { t: 'bring', k: 'coffee' }),
  step('n-clock', '곽정남', 'Kwak Jeongnam', 73, 'm', 44, { at: 'B-4' }, { model: 'cardigan-brown', face: 'glasses-gold' }, go({ zone: 'B-4' }, { night: true }, 'night'), did('dal'), did('boattaxi', 2), caught(3, { night: true })),
  // 15. Han River fishing (Lv 45~47)
  step('n-five', '어영수', 'Eo Yeongsu', 65, 'm', 45, { at: 'A-7', by: 'ttukseom-hangang' }, { model: 'vest-fishing', head: 'cap-black' }, caught(10, { park: 'mangwon-hangang' }), caught(10, { park: 'banpo-hangang' }), caught(10, { park: 'jamwon-hangang' })),
  step('n-star2', '방소희', 'Bang Sohui', 34, 'f', 45, { at: 'E-3', by: 'mangwon-hangang' }, { model: 'hoodie-wine' }, caught(5, { star: 2 })),
  step('n-bulk', '지동원', 'Ji Dongwon', 48, 'm', 45, { at: 'J-1', by: 'banpo-hangang' }, { model: 'jacket-olive' }, { t: 'fish', n: 30 }, did('sell', 3)),
  step('n-nightstar', '탁보름', 'Tak Boreum', 41, 'f', 46, { at: 'J-1', by: 'jamwon-hangang' }, { model: 'jacket-black' }, caught(20, { night: true }), caught(3, { star: 2, night: true }, 'starnight')),
  step('n-wetfish', '모상구', 'Mo Sanggu', 69, 'm', 46, { at: 'J-1', by: 'banpo-hangang' }, { model: 'vest-fishing' }, caught(10, { wet: true }, 'wet')),
  step('n-cookfish', '진미숙', 'Jin Misuk', 53, 'f', 46, { at: 'A-7', by: 'ttukseom-hangang' }, { model: 'knit-grey' }, { t: 'with', w: 'fish', n: 20 }, { t: 'cook', n: 3 }, { t: 'eat', n: 2 }),
  step('n-three', '황금복', 'Hwang Geumbok', 71, 'm', 47, { at: 'J-1', by: 'banpo-hangang' }, { model: 'vest-fishing', face: 'glasses' }, caught(1, { star: 3 })),
  step('n-club', '남다정', 'Nam Dajeong', 36, 'f', 47, { at: 'E-3', by: 'mangwon-hangang' }, { model: 'track-blue' }, caught(10, { star: 2 }), did('sell', 5)),
  // 16. Gates, hills and far places (Lv 48~51)
  step('n-gates', '성기택', 'Seong Gitaek', 59, 'm', 48, { at: 'G-1' }, { model: 'jacket-olive', head: 'cap-black' }, stamp('heunginjimun'), stamp('igansumun'), stamp('sungnyemun')),
  step('n-namsan', '차유리', 'Cha Yuri', 28, 'f', 48, { at: 'G-2' }, { model: 'hoodie-orange' }, { t: 'visit', s: 'namsan-sky-cable' }, stamp('namsan')),
  step('n-wallguide', '민병호', 'Min Byeongho', 64, 'm', 48, { at: 'G-1' }, { model: 'vest-padded', face: 'glasses' }, stamp('ddp'), go({ zone: 'B-4' }, { by: 0 }, 'walk')),
  step('n-palace', '예서린', 'Ye Seorin', 44, 'f', 49, { at: 'B-1' }, { model: 'coat-camel' }, stamp('gyeongbokgung'), stamp('bukchon'), stamp('jongmyo'), did('hanbok')),
  step('n-temple', '도현승', 'Do Hyeonseung', 52, 'm', 49, { at: 'J-1' }, { model: 'knit-navy' }, stamp('bongeunsa'), { t: 'visit', s: 'bongeunsa-daeungjeon' }),
  step('n-botanic', '마초록', 'Ma Chorok', 30, 'f', 50, { at: 'K-1', by: 'info-magok' }, { model: 'cardigan-brown' }, stamp('botanic'), { t: 'visit', s: 'seoul-botanic-greenhouse' }, { t: 'visit', s: 'botanic-cactus-house' }),
  step('n-zoo', '피준호', 'Pi Junho', 12, 'm', 50, { at: 'H-1' }, null, stamp('grand-park'), { t: 'pet', n: 10 }),
  step('n-hike', '봉순애', 'Bong Sunae', 67, 'f', 51, { at: 'B-1' }, { model: 'track-blue', head: 'cap-black' }, go({ store: 'info-bukhansan' })),
  // 17. Things that take days (Lv 52~54)
  step('n-wordmaster', '설하준', 'Seol Hajun', 45, 'm', 52, { at: 'D-1' }, { model: 'suit-navy', face: 'glasses-black' }, did('word', 60)),
  step('n-farmer', '육덕희', 'Yuk Deokhui', 70, 'f', 52, { at: 'C-1', near: 'farm' }, { model: 'vest-padded' }, did('plant', 10), did('water', 30), did('harvest', 20)),
  step('n-attend', '추민서', 'Chu Minseo', 21, 'f', 52, { at: 'A-1' }, { model: 'hoodie-orange' }, did('checkin', 3), did('meet', 5)),
  step('n-saver', '금동수', 'Geum Dongsu', 56, 'm', 53, { at: 'J-1' }, { model: 'suit-navy' }, did('deposit', 3), did('invest', 5)),
  step('n-shift', '석나윤', 'Seok Nayun', 23, 'f', 53, { at: 'A-6' }, { model: 'jacket-black' }, did('job', 15), did('delivery', 30)),
  step('n-daily', '편도훈', 'Pyeon Dohun', 39, 'm', 53, { at: 'E-2' }, { model: 'knit-navy' }, did('meet', 9)),
  step('n-regular', '엄지안', 'Eom Jian', 35, 'f', 54, { at: 'A-2' }, { model: 'cardigan-brown' }, { t: 'eat', n: 5 }, { t: 'bring', k: 'coffee' }, { t: 'cook', n: 5 }, did('job', 10)),
  step('n-hello', '길만석', 'Gil Manseok', 75, 'm', 54, { at: 'B-2' }, { model: 'coat-charcoal' }, { t: 'talk', n: 30 }),
  // 18. Collecting (Lv 55~57)
  step('n-foodie', '소은채', 'So Eunchae', 25, 'f', 55, { at: 'E-3' }, { model: 'hoodie-wine' }, { t: 'did', e: 'food', n: 10, if: { fresh: true }, key: 'food.fresh' }),
  step('n-stamper', '변규현', 'Byeon Gyuhyeon', 61, 'm', 55, { at: 'G-3' }, { model: 'coat-charcoal', face: 'glasses' }, stamp('museum'), stamp('war-memorial'), stamp('myeongdong-cathedral'), stamp('seoul-dal')),
  step('n-catcher', '제갈순', 'Jegal Sun', 58, 'f', 56, { at: 'A-7', by: 'ttukseom-hangang' }, { model: 'vest-padded' }, { t: 'fish', n: 50 }, did('sell', 10)),
  step('n-furn', '원태리', 'Won Taeri', 32, 'f', 56, { at: 'B-5' }, { model: 'shirt-denim' }, did('furnish', 15), did('potato', 3)),
  step('n-snap', '맹서후', 'Maeng Seohu', 20, 'm', 56, { at: 'E-1' }, { model: 'hoodie-black' }, did('photo', 5), did('sing', 5)),
  step('n-markets', '구판례', 'Gu Pallye', 77, 'f', 57, { at: 'E-3' }, { model: 'vest-padded' }, stamp('mangwon-market'), stamp('dongmyo-market'), did('potato')),
  step('n-river', '하윤슬', 'Ha Yunseul', 27, 'f', 57, { at: 'K-1' }, { model: 'track-blue' }, stamp('hangang'), stamp('banpo-jamwon'), stamp('yeouido'), stamp('mangwon-pier')),
  step('n-west', '탁현민', 'Tak Hyeonmin', 43, 'm', 57, { at: 'J-1' }, { model: 'jacket-indigo' }, stamp('konext'), stamp('another-dome')),
  // 19. Body and stage (Lv 58~60)
  step('n-trainer', '공다솜', 'Gong Dasom', 30, 'f', 58, { at: 'J-1' }, { model: 'track-blue' }, did('workout', 15)),
  step('n-coach', '위성훈', 'Wi Seonghun', 50, 'm', 58, { at: 'F-1' }, { model: 'jacket-olive', head: 'cap-black' }, did('hoop', 5), did('bat', 30), did('bowl', 3)),
  step('n-ice', '현아름', 'Hyeon Areum', 22, 'f', 58, { at: 'K-1', by: 'mokdong-ice-rink' }, { model: 'knit-cream' }, did('skate', 50)),
  step('n-stage', '채도현', 'Chae Dohyeon', 28, 'm', 59, { at: 'E-1' }, { model: 'jacket-black' }, did('busk'), did('sing', 5), { t: 'dance' }, { t: 'emote', n: 10 }),
  step('n-folkmaster', '함영달', 'Ham Yeongdal', 74, 'm', 59, { at: 'G-2' }, { model: 'coat-camel' }, did('folk', 6), did('hanbok')),
  step('n-swim', '나수빈', 'Na Subin', 19, 'f', 59, { at: 'F-1' }, { model: 'hoodie-orange' }, { t: 'visit', s: 'olympic-park-pool' }, did('workout', 5)),
  step('n-skynight', '옥하늘', 'Ok Haneul', 37, 'm', 60, { at: 'K-1' }, { model: 'jacket-cocoa' }, go({ zone: 'K-1' }, { night: true }, 'night'), did('dal')),
  step('n-finale', '윤가람', 'Yun Garam', 27, 'f', 60, { at: 'A-1' }, { model: 'jacket-cocoa' }, did('checkin'), { t: 'highfive', n: 5 }, { t: 'talk', n: 20 }, go({ zone: 'A-1' }, { night: true }, 'night')),
  // ── Levels 61 to 72: harder (Yozi 2026-12-19: "너무 쉬운 미션 말고 좀
  // 어려운 것도"): two conditions at once, amounts that take days, and long
  // ways on foot. Only the game's own signals; the market shopping and
  // scores come after these (new people go at the end: a save counts
  // people by their place in this list).
  // 20. Two at once (Lv 61~64)
  step('n-rainnight', '용춘자', 'Yong Chunja', 67, 'f', 61, { at: 'J-1', by: 'banpo-hangang' }, { model: 'vest-fishing' }, caught(3, { park: 'banpo-hangang', star: 2, night: true, wet: true }, 'wetnight')),
  step('n-snowhill', '남궁혁', 'Namgung Hyeok', 46, 'm', 61, { at: 'G-2' }, { model: 'track-blue', head: 'cap-black' }, go({ store: 'namsan-deck' }, { wet: true, by: 0 }, 'wetwalk'), go({ zone: 'G-2' }, { night: true }, 'night')),
  step('n-mangwonstar', '유채원', 'Yu Chaewon', 31, 'f', 62, { at: 'E-3', by: 'mangwon-hangang' }, { model: 'jacket-black' }, caught(10, { park: 'mangwon-hangang', star: 2, night: true }, 'parknightstar')),
  step('n-nightwalk', '도한별', 'Do Hanbyeol', 35, 'm', 63, { at: 'A-1' }, { model: 'jacket-indigo' }, go({ store: 'ttukseom-hangang' }, { night: true, by: 0 }, 'nightwalk'), go({ store: 'info-oksu' }, { night: true, by: 0 }, 'nightwalk'), go({ zone: 'A-7' }, { night: true, by: 0 }, 'nightwalk')),
  step('n-rainsong', '하보미', 'Ha Bomi', 22, 'f', 64, { at: 'E-1' }, { model: 'hoodie-wine' }, go({ zone: 'E-2' }, { wet: true, by: 0 }, 'wetwalk'), did('sing', 3)),
  // 21. Days of it (Lv 65~68)
  step('n-courier', '석두만', 'Seok Duman', 52, 'm', 65, { at: 'A-6' }, { model: 'jacket-black', head: 'cap-black' }, did('delivery', 50)),
  step('n-rinkpro', '권세라', 'Gwon Sera', 24, 'f', 66, { at: 'K-1', by: 'mokdong-ice-rink' }, { model: 'knit-cream' }, did('skate', 100)),
  step('n-bigfarm', '육만석', 'Yuk Manseok', 72, 'm', 66, { at: 'C-1', near: 'farm' }, { model: 'vest-padded', head: 'cap-black' }, did('plant', 20), did('water', 60), did('harvest', 60)),
  step('n-wordlord', '연지수', 'Yeon Jisu', 50, 'f', 67, { at: 'D-1' }, { model: 'cardigan-brown', face: 'glasses-gold' }, did('word', 150)),
  step('n-hundred', '어상팔', 'Eo Sangpal', 69, 'm', 68, { at: 'A-7', by: 'ttukseom-hangang' }, { model: 'vest-fishing', face: 'glasses' }, { t: 'fish', n: 80 }, did('sell', 20)),
  // 22. End to end (Lv 69~72)
  step('n-airport', '공한결', 'Gong Hangyeol', 41, 'm', 69, { at: 'K-1' }, { model: 'suit-navy' }, { ...go({ mark: 'gimpoairport' }, { by: 0 }, 'gimpo'), r: 40 }),
  step('n-bukhan', '봉우리', 'Bong Uri', 58, 'f', 70, { at: 'B-1' }, { model: 'track-blue', head: 'cap-black' }, go({ store: 'info-bukhansan' }, { by: 0 }, 'walk'), go({ store: 'info-bukhansan' }, { night: true }, 'night')),
  step('n-fourgates', '문재기', 'Mun Jaegi', 63, 'm', 71, { at: 'G-3' }, { model: 'coat-charcoal', face: 'glasses' }, stamp('heunginjimun'), stamp('sungnyemun'), stamp('gyeongbokgung'), stamp('war-memorial')),
  step('n-stampline', '길나래', 'Gil Narae', 28, 'f', 72, { at: 'J-1' }, { model: 'hoodie-orange' }, stamp('seokchon'), stamp('grand-park'), stamp('seoul-forest'), stamp('hongdae')),
  step('n-riverstar', '한강수', 'Han Gangsu', 55, 'm', 72, { at: 'J-1', by: 'banpo-hangang' }, { model: 'vest-fishing', head: 'cap-black' }, caught(1, { park: 'ttukseom-hangang', star: 2 }, 'parkstar'), caught(1, { park: 'mangwon-hangang', star: 2 }, 'parkstar'), caught(1, { park: 'banpo-hangang', star: 2 }, 'parkstar'), caught(1, { park: 'jamwon-hangang', star: 2 }, 'parkstar')),
  // 23. Market errands at Yongmaru Market, Itaewon (Lv 73~76; Yozi 2026-12-19:
  // "시장에 식재료를 넣어놓고 당근 몇 개 사 오라고", the real Yongmun Market later)
  step('n-carrot', '추영자', 'Chu Yeongja', 64, 'f', 73, { at: 'C-1', by: 'saebit-fruit' }, { model: 'vest-padded' }, give('carrot', 5, 'saebit-fruit'), give('greenonion', 3, 'saebit-fruit')),
  step('n-radish', '마순례', 'Ma Sunrye', 70, 'f', 73, { at: 'B-3', by: 'sonmat-kimchi' }, { model: 'cardigan-brown', face: 'glasses' }, give('radish', 2, 'saebit-fruit'), { t: 'cook', n: 2 }),
  step('n-kimjang', '맹복순', 'Maeng Boksun', 68, 'f', 74, { at: 'C-1', by: 'jangdok-banchan' }, { model: 'vest-padded', face: 'glasses-gold' }, give('cabbage', 3, 'saebit-fruit'), give('gochugaru', 1, 'gosohan-mill'), { t: 'cook', n: 2 }),
  step('n-broth', '탁만수', 'Tak Mansu', 61, 'm', 75, { at: 'A-7', by: 'ttukseom-hangang' }, { model: 'vest-fishing', head: 'cap-black' }, give('anchovy', 2, 'badabit-dried'), give('miyeok', 2, 'badabit-dried')),
  step('n-errand', '제갈순이', 'Jegal Suni', 57, 'f', 76, { at: 'C-1', by: 'dalmaji-tteok' }, { model: 'coat-camel' }, give('radish', 3, 'saebit-fruit'), give('cabbage', 2, 'saebit-fruit'), give('greenonion', 5, 'saebit-fruit'), go({ store: 'banpo-hangang' }, { night: true }, 'night')),
  // 24. Skill (Lv 77~80; Yozi 2026-12-19: "좀 어려운 것도"): a score to
  // reach, not only a game played. Each counts one go that scores enough.
  step('n-strike', '장태풍', 'Jang Taepung', 38, 'm', 77, { at: 'D-1', by: 'strike-lane-bowling' }, { model: 'hoodie-black', head: 'cap-black' }, best('bowl', 120, { s: 'strike-lane-bowling' }), best('bowl', 150, { s: 'strike-lane-bowling' })),
  step('n-highnote', '나선율', 'Na Seonyul', 26, 'f', 77, { at: 'A-1', by: 'star-noraebang' }, { model: 'jacket-black' }, best('sing', 90, { s: 'star-noraebang' })),
  step('n-sharp', '반석진', 'Ban Seokjin', 22, 'm', 78, { at: 'F-1', near: 'basketball' }, { model: 'track-blue' }, best('hoop', 9, { to: { mark: 'basketball' } }), best('hoop', 13, { to: { mark: 'basketball' } })),
  step('n-bowman', '임사월', 'Im Sawol', 66, 'm', 79, { at: 'B-1', near: 'archery' }, { model: 'coat-charcoal', face: 'glasses' }, best('archery', 3, { to: { mark: 'archery' } }), best('archery', 4, { to: { mark: 'archery' } })),
  step('n-slugger', '강봉구', 'Kang Bonggu', 45, 'm', 80, { at: 'A-6', by: 'homerun-batting' }, { model: 'jacket-indigo', head: 'cap-black' }, { t: 'did', e: 'bat', n: 10, if: { hr: true }, s: 'homerun-batting', key: 'did.bat.hr' }),
];

// The places' own people (Yozi 2026-12-27: "장소가 새로 만든게 많으니까
// 그곳을 열면서 미션을 새로"): light favours only that place has. They are not
// in the line's order (a save keeps a number of FIRST, so nobody can be put in
// its middle): from their level on anyone meets them, one of each place at a
// time, whoever is past that level too. Near Seongsu Square first, the far
// places from Lv 10, once the subway and the taxi are known ("3부터 너무 먼
// 미션이야"), and nothing against the clock ("트랙은 어려워").
// Only ever add at the end of a place's people.
//   place: the place (its name: people.place.<place>); pt: where they stand;
//   pt2: where they wait once the favour is done (they went ahead); inside a
//   park you enter, inRoom() instead: { id (its shop's), at } — from the time
//   they ask, they are in there too, beside what they talk of.
const PAVILION = [-569.2, -90.3], PITCH = [375.5, 800];
const local = (place, pt, pt2, ...who) => ({ ...step(...who), again: true, place, pt, pt2 });
const inRoom = (id, at, l) => ({ ...l, room: { id, at } });
export const PLACES = [
  inRoom('seoul-forest-park', [-355.6, 85], local('forest', null, null, 'p-pond', '지우담', 'Ji Udam', 10, 'm', 3, { at: 'A-1' }, { model: 'hoodie-orange' }, { ...go({ mark: 'forestpond' }, null, 'pond'), r: 18 })),
  inRoom('seoul-forest-park', [-321.4, 33.2], local('forest', [-287.4, 26.4], null, 'p-roses', '장미라', 'Jang Mira', 52, 'f', 6, { at: 'A-7' }, { model: 'coat-camel' }, { ...go({ mark: 'forestroses' }, null, 'roses'), r: 22 })),
  local('eungbong', [-561, -138], [-573, -85], 'p-climb', '마루한', 'Ma Ruhan', 34, 'm', 10, { at: 'A-7' }, { model: 'jacket-olive', head: 'cap-black' }, { ...go({ pt: PAVILION }, null, 'eungbong'), r: 8 }),
  local('eungbong', [-579, -79], null, 'p-view', '반달희', 'Ban Dalhui', 28, 'f', 13, { at: 'A-7' }, { model: 'jacket-cocoa' }, { ...go({ pt: PAVILION }, { night: true }, 'eungbongnight'), r: 8 }),
  local('stadium', [337, 800], [372, 796], 'p-pitch', '구장현', 'Gu Janghyeon', 60, 'm', 15, { at: 'J-1' }, { model: 'vest-padded' }, { ...go({ pt: PITCH }, null, 'pitch'), r: 8 }),
  local('stadium', [381, 806], null, 'p-goal', '한세리', 'Han Seri', 24, 'f', 17, { at: 'J-1' }, { model: 'track-blue' }, { t: 'emote', n: 3, to: { pt: PITCH }, r: 18, key: 'emote.pitch' }),
  local('stadium', [368, 802], null, 'p-lap', '주한빛', 'Ju Hanbit', 41, 'm', 20, { at: 'J-1' }, { model: 'jacket-indigo' }, { ...did('lap'), to: { pt: PITCH }, key: 'did.lap' }),
];

// Back with one more ask (「다시 만나면」): someone of the line above, once you
// have finished with them and your level is `lv`. One favour, their own
// pay ('<base>-2'), the same person and place.
const again = (base, lv, task) => {
  const f = FIRST.find((x) => x.id === base);
  return { ...f, id: base + '-2', base, lv, again: true, at2: null, tasks: [task, task, task], tasks2: null, more: null };
};
// A chapter's person: one of the line above back for a part of the story
// ('<base>-c<ch>'), after the chapter's person before them (after: an id).
// They may ask one, two or more in a row, as in the line.
const chapter = (ch, base, lv, after, a, b = null, ...more) => {
  const f = FIRST.find((x) => x.id === base);
  return { ...f, id: base + '-c' + ch, base, lv, again: true, ch, after, at2: null, tasks: [a, a, a], tasks2: b ? [[b, b, b], [b, b, b], [b, b, b]] : null, more: more.length ? more : null };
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
  // Chapter 1 「불꽃놀이 전날」 (the eve of the fireworks, Lv 60, Yeouido;
  // Yozi 2026-12-17: "후반에도 스토리가 있으면", a chapter every ten levels):
  // people met before, back one after another, each once the one before is
  // done (after). The show itself is not asked for (it is rare: 23:10 every
  // other day), only the night before it.
  chapter(1, 'n-ramen', 60, null, go({ store: 'yeouido-hangang' }, { night: true }, 'night'), did('picnic')),
  chapter(1, 'n-63', 60, 'n-ramen-c1', { t: 'visit', s: 'sky63-deck' }, { t: 'bring', k: 'coffee' }),
  chapter(1, 'n-lawn', 60, 'n-63-c1', did('dal'), did('boattaxi', 2)),
  chapter(1, 'n-finale', 60, 'n-lawn-c1', { t: 'talk', n: 10 }, { t: 'highfive', n: 3 }, go({ store: 'yeouido-hangang' }, { night: true }, 'night')),
];

