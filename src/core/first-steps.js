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
];
