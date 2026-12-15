// 「서울 첫걸음」 (Seoul's first steps, Yozi 2026-12-15: "like MapleStory",
// "more than ten: we have more than ten things to do"): people who each
// teach one thing the city has, met in the same order by everyone, two a
// day (core/today-people.js lets them in; nobody is lost to the calendar).
// They talk like today's people (a question, three answers, a favour, a
// second question, a second favour, goodbye), but the favours are theirs
// whatever you answer: only what they say back differs.
//   at: the meeting zone they stand in; do: [first favour, second favour]
//   (tasks as in today-people.js; visit s: go into that very shop).
const one = (id, who, at, wear, a, b) => ({ id, who, at, wear, first: true, tasks: [a, a, a], tasks2: [[b, b, b], [b, b, b], [b, b, b]] });
export const FIRST = [
  // 1. Seongsu, the basics
  one('f-coffee', ['mid', 'f'], 'A-2', { model: 'cardigan-brown' }, { t: 'bring', k: 'coffee' }, { t: 'with', w: 'cafe' }),
  one('f-meal', ['young', 'm'], 'A-1', { model: 'hoodie-orange' }, { t: 'eat' }, { t: 'bring', k: 'food' }),
  one('f-hair', ['young', 'f'], 'A-3', { model: 'knit-cream' }, { t: 'with', w: 'salon' }, { t: 'emote', n: 3 }),
  one('f-style', ['young', 'm'], 'A-4', { model: 'shirt-denim' }, { t: 'with', w: 'shop' }, { t: 'visit', c: 'fashion' }),
  one('f-cat', ['kid', 'f'], 'A-2', null, { t: 'visit', s: 'nyang-cat-cafe' }, { t: 'pet' }),
  one('f-bike', ['mid', 'm'], 'A-5', { model: 'track-blue' }, { t: 'bike' }, { t: 'sit' }),
  // 2. Getting around
  one('f-subway', ['old', 'f'], 'A-6', { model: 'vest-padded' }, { t: 'subway' }, { t: 'with', w: 'walk' }),
  one('f-taxi', ['mid', 'm'], 'A-1', { model: 'jacket-olive' }, { t: 'taxi' }, { t: 'talk', n: 3 }),
  one('f-guide', ['young', 'f'], 'A-3', { model: 'jacket-cocoa' }, { t: 'visit', c: 'info' }, { t: 'with', w: 'walk' }),
  one('f-boat', ['old', 'm'], 'A-7', { model: 'coat-charcoal', face: 'glasses' }, { t: 'ride' }, { t: 'sit' }),
  // 3. Earning
  one('f-job', ['young', 'm'], 'A-4', { model: 'jacket-black', head: 'cap-black' }, { t: 'job' }, { t: 'bring', k: 'food' }),
  one('f-fish', ['old', 'm'], 'A-5', { model: 'vest-fishing' }, { t: 'with', w: 'fish', n: 5 }, { t: 'visit', s: 'seongsu-fishmarket' }),
  one('f-cook', ['mid', 'f'], 'B-3', { model: 'knit-grey' }, { t: 'cook' }, { t: 'with', w: 'eat' }),
  one('f-bank', ['mid', 'f'], 'A-6', { model: 'suit-navy' }, { t: 'visit', s: 'seoul-bank-seongsu' }, { t: 'bring', k: 'coffee' }),
  one('f-invest', ['mid', 'm'], 'K-1', { model: 'suit-charcoal', face: 'glasses-black' }, { t: 'visit', s: 'modu-securities' }, { t: 'sit' }),
  // From here on they wait all over Seoul (Yozi 2026-12-15: "not all packed
  // into Seongsu"), each by the place they teach.
  // 4. Home
  one('f-used', ['old', 'm'], 'B-5', { model: 'vest-padded', face: 'glasses' }, { t: 'visit', s: 'hwanghak-used-furniture' }, { t: 'talk', n: 3 }),
  one('f-parrot', ['kid', 'm'], 'B-5', null, { t: 'visit', s: 'cheonggye-parrot-shop' }, { t: 'pet' }),
  one('f-appliance', ['mid', 'f'], 'J-1', { model: 'coat-camel' }, { t: 'visit', s: 'teheran-appliances' }, { t: 'sit' }),
  // 5. Play
  one('f-bowl', ['young', 'm'], 'D-1', { model: 'hoodie-black' }, { t: 'visit', s: 'strike-lane-bowling' }, { t: 'emote', n: 3 }),
  one('f-board', ['young', 'm'], 'E-1', { model: 'shirt-denim', face: 'glasses' }, { t: 'visit', s: 'dice-and-tea' }, { t: 'with', w: 'cafe' }),
  one('f-sing', ['young', 'f'], 'D-1', { model: 'hoodie-wine' }, { t: 'visit', s: 'mic-drop-noraebang' }, { t: 'with', w: 'emote', n: 3 }),
  one('f-tarot', ['old', 'f'], 'E-1', { model: 'cardigan-brown' }, { t: 'visit', s: 'lucky-piggy-tarot' }, { t: 'talk', n: 3 }),
  one('f-movie', ['mid', 'm'], 'D-1', { model: 'knit-navy' }, { t: 'visit', s: 'byeolbit-cinema' }, { t: 'bring', k: 'food' }),
  one('f-photo', ['young', 'f'], 'E-2', { model: 'knit-cream' }, { t: 'visit', s: 'film-day-photo' }, { t: 'with', w: 'walk' }),
  one('f-club', ['young', 'm'], 'C-1', { model: 'jacket-black' }, { t: 'visit', s: 'club-808' }, { t: 'emote', n: 5 }),
  one('f-land', ['kid', 'f'], 'F-2', null, { t: 'visit', s: 'another-land' }, { t: 'sit' }),
  one('f-zoo', ['kid', 'm'], 'H-1', null, { t: 'visit', s: 'cgp-zoo' }, { t: 'pet' }),
  one('f-ball', ['mid', 'm'], 'J-1', { model: 'jacket-indigo', head: 'cap-black' }, { t: 'visit', s: 'seoul-another-dome' }, { t: 'eat' }),
  one('f-pool', ['mid', 'm'], 'F-1', { model: 'track-blue' }, { t: 'visit', s: 'olympic-park-pool' }, { t: 'bike' }),
  // 6. Learning
  one('f-word', ['young', 'f'], 'D-1', { model: 'jacket-cocoa', face: 'glasses' }, { t: 'visit', s: 'hyojae-academy' }, { t: 'visit', s: 'chaekmaru-library' }),
  one('f-dance', ['young', 'f'], 'E-1', { model: 'hoodie-orange' }, { t: 'visit', s: 'modu-dance-academy' }, { t: 'with', w: 'emote', n: 5 }),
  one('f-yoga', ['mid', 'f'], 'E-1', { model: 'knit-grey' }, { t: 'visit', s: 'sum-yoga' }, { t: 'sit' }),
  // 7. Sights
  one('f-hanbok', ['mid', 'f'], 'B-1', { model: 'coat-camel' }, { t: 'visit', s: 'dano-hanbok' }, { t: 'with', w: 'walk' }),
  one('f-cable', ['old', 'm'], 'G-2', { model: 'coat-charcoal' }, { t: 'visit', s: 'namsan-sky-cable' }, { t: 'visit', s: 'namsan-deck' }),
  one('f-museum', ['old', 'm'], 'C-1', { model: 'cardigan-brown', face: 'glasses-gold' }, { t: 'visit', s: 'national-museum' }, { t: 'sit' }),
  one('f-ddp', ['young', 'f'], 'G-1', { model: 'shirt-white' }, { t: 'visit', s: 'ddp-hall' }, { t: 'talk', n: 3 }),
  one('f-sky', ['mid', 'm'], 'F-2', { model: 'suit-navy' }, { t: 'visit', s: 'modu-sky' }, { t: 'with', w: 'cafe' }),
  one('f-aqua', ['young', 'f'], 'J-1', { model: 'knit-cream' }, { t: 'visit', s: 'konext-aquarium' }, { t: 'bring', k: 'coffee' }),
  one('f-63', ['old', 'f'], 'K-1', { model: 'vest-padded' }, { t: 'visit', s: 'sky63-deck' }, { t: 'with', w: 'fish', n: 3 }),
  // 8. People
  one('f-friend', ['young', 'm'], 'B-2', { model: 'hoodie-orange' }, { t: 'talk', n: 3 }, { t: 'with', w: 'emote', n: 3 }),
  one('f-market', ['old', 'f'], 'E-3', { model: 'vest-padded' }, { t: 'visit', c: 'market' }, { t: 'with', w: 'eat' }),
];
