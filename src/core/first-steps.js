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
const step = (id, ko, roman, age, g, lv, where, wear, a, b = null) => ({
  id, name: [ko, roman], age, who: [band(age), g], lv, ...where, wear, first: true, plain: true,
  tasks: [a, a, a], tasks2: b ? [[b, b, b], [b, b, b], [b, b, b]] : null,
});
const did = (e, n = 1) => ({ t: 'did', e, n });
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
];
