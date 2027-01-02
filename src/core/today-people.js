// 「오늘의 사람 찾기」 (Today's people): the day's missions (Yozi
// 2026-12-14, in place of the five repeated missions of core/daily.js).
// Each Korean day (kstDay) three people are somewhere in town, the same three
// for everyone: a real-sounding Korean name (a common surname and a given
// name that fits their age), a place and a clue. Find them, talk, pick one
// of three funny answers to their question; each answer leads to a
// different small favour (a snack, five emotes, twenty fish, a trip to the
// hair salon together, ...). Come back,
// pick a goodbye, and they pay ₩45,000 (reward 'mission', like the old
// missions). No wrong answers. No DOM, so it can be unit-tested; the words
// are in i18n/people/<lang>.js, the street side is game/today-people.js.
import { seededRandom } from './geom.js';
import { AGAIN, FIRST, PLACES } from './first-steps.js';
export { FIRST };

// Three a day, each a bit of work (Yozi 2026-12-15: "a little harder, three
// a day", so the stories last longer).
export const PEOPLE_PER_DAY = 3;
export const PEOPLE_PAY = 45000; // each: the most the server's rule 'mission' pays at once (6 a day, 45k each)
export const NEAR_M = 400; // a favour's place is near within this of where they stand
export const NEAR_WATER_M = 700; // (fishing is a trip to the river anyway)
export const FAR_PAY = 5000; // more for a favour over twice as far as near (inside PEOPLE_PAY)
export const EXPENSE_MAX = 20000; // the most a favour's cost is given back
// Seoul Outing by level (Yozi 2026-12-17: "금액도 레벨별로 차등", then "돈이
// 조금 여유 있게": enough for clothes on the way and a bigger home): people of
// Lv 21~40 pay 1.5 times, Lv 41~60 twice (Yozi's pick) (the server's rule 'first' allows
// up to PEOPLE_PAY times the most, supabase/146).
export const STORY_PAY = [[41, 2], [21, 1.5]];
export const storyPay = (s) => (s?.first ? STORY_PAY.find(([lv]) => s.lv >= lv)?.[1] || 1 : 1);
export const PEOPLE_PAY_MIN = 30000; // two easy favours (payFor below)
const KEY = 'mk.people';

// Common surnames, roughly as often as in Korea (weights out of 100).
export const SURNAMES = [
  ['김', 'Kim', 21], ['이', 'Lee', 15], ['박', 'Park', 8], ['최', 'Choi', 5], ['정', 'Jung', 5],
  ['강', 'Kang', 3], ['조', 'Cho', 3], ['윤', 'Yoon', 3], ['장', 'Jang', 3], ['임', 'Lim', 3],
  ['한', 'Han', 2], ['오', 'Oh', 2], ['서', 'Seo', 2], ['신', 'Shin', 2], ['권', 'Kwon', 2],
  ['황', 'Hwang', 2], ['안', 'Ahn', 2], ['송', 'Song', 2], ['류', 'Ryu', 1], ['홍', 'Hong', 1],
];
// Given names by age band and gender, with their romanization: names people
// of that age really have (a grandfather is no 서준).
export const GIVEN = {
  kid: {
    m: { 도하: 'Doha', 이준: 'Ijun', 로운: 'Roun', 하준: 'Hajun', 시안: 'Sian', 은우: 'Eunu' },
    f: { 이서: 'Iseo', 아린: 'Arin', 서아: 'Seoa', 하린: 'Harin', 지안: 'Jian', 소이: 'Soi' },
  },
  young: {
    m: { 서준: 'Seojun', 민준: 'Minjun', 도윤: 'Doyun', 지호: 'Jiho', 예준: 'Yejun', 주원: 'Juwon', 건우: 'Geonu', 우진: 'Ujin', 준혁: 'Junhyeok', 지훈: 'Jihun' },
    f: { 서연: 'Seoyeon', 지유: 'Jiyu', 하윤: 'Hayun', 수아: 'Sua', 유나: 'Yuna', 예은: 'Yeeun', 채은: 'Chaeeun', 다인: 'Dain', 민서: 'Minseo', 서윤: 'Seoyun' },
  },
  mid: {
    m: { 석훈: 'Seokhun', 성민: 'Seongmin', 준호: 'Junho', 동현: 'Donghyeon', 상우: 'Sangu', 재훈: 'Jaehun', 민수: 'Minsu', 정훈: 'Jeonghun', 태호: 'Taeho', 현석: 'Hyeonseok' },
    f: { 은정: 'Eunjeong', 미영: 'Miyeong', 수진: 'Sujin', 지영: 'Jiyeong', 혜정: 'Hyejeong', 선영: 'Seonyeong', 은주: 'Eunju', 미경: 'Migyeong', 현주: 'Hyeonju', 경희: 'Gyeonghui' },
  },
  old: {
    m: { 영철: 'Yeongcheol', 상철: 'Sangcheol', 정호: 'Jeongho', 병철: 'Byeongcheol', 종수: 'Jongsu', 영수: 'Yeongsu', 광수: 'Gwangsu', 동수: 'Dongsu', 만수: 'Mansu', 춘식: 'Chunsik' },
    f: { 영숙: 'Yeongsuk', 순자: 'Sunja', 정숙: 'Jeongsuk', 영자: 'Yeongja', 옥순: 'Oksun', 말순: 'Malsun', 경자: 'Gyeongja', 순희: 'Sunhui', 명숙: 'Myeongsuk', 춘자: 'Chunja' },
  },
};
export const AGES = { kid: [8, 11], young: [21, 29], mid: [34, 52], old: [63, 78] };
// How they look, so a grandfather is not drawn as a girl with long hair:
// hairstyles (data/appearance.js HAIR_STYLES) and hair colours by age and gender.
export const HAIR = {
  kid: { m: ['bowl', 'short'], f: ['twin', 'bob', 'pony'] },
  young: { m: ['comma', 'dandy', 'short', 'side', 'crop'], f: ['long', 'bob', 'pony', 'wave', 'hush', 'layered'] },
  mid: { m: ['short', 'side', 'crop', 'slick'], f: ['curly', 'bob', 'bun'] },
  old: { m: ['short', 'side', 'crop'], f: ['curly', 'bun'] },
};
export const HAIR_COLOR = { kid: ['black', 'espresso'], young: ['black', 'espresso', 'chestnut', 'caramel'], mid: ['black', 'espresso'], old: ['ash'] };
// What they wear, by age and gender (Yozi 2026-12-15: "a grandfather must
// look like one"): outfits (data/characters), trousers, and for the old
// silver hair and often glasses. A story can say its own (STORIES `wear`:
// the angler's fishing vest, the office worker's suit).
export const WEAR = {
  kid: { m: { model: ['basic'], shirt: ['butter', 'sky', 'mint'], pants: ['denim', 'olive'] }, f: { model: ['basic'], shirt: ['coral', 'peach', 'lilac'], pants: ['denim', 'sand'] } },
  young: { m: { model: ['hoodie-black', 'hoodie-orange', 'track-blue', 'jacket-indigo', 'shirt-denim'], pants: ['denim', 'charcoal', 'sand'] }, f: { model: ['knit-cream', 'hoodie-wine', 'jacket-cocoa', 'shirt-white'], pants: ['denim', 'sand', 'charcoal'], lip: ['coral', 'pink', 'rose'], blush: ['peach', 'pink'] } },
  mid: { m: { model: ['knit-navy', 'jacket-olive', 'shirt-white', 'suit-charcoal'], pants: ['navy', 'charcoal'] }, f: { model: ['cardigan-brown', 'knit-grey', 'coat-camel', 'vest-padded'], pants: ['navy', 'cocoa', 'charcoal'], lip: ['rose', 'nude', 'camellia'] } },
  old: { m: { model: ['cardigan-brown', 'knit-grey', 'vest-padded', 'coat-charcoal'], pants: ['charcoal', 'cocoa'], dye: ['silver'], face: ['glasses', 'glasses-gold', null] }, f: { model: ['cardigan-brown', 'knit-cream', 'vest-padded'], pants: ['cocoa', 'charcoal', 'navy'], lip: ['mauve', 'rose'], dye: ['silver'], face: ['glasses-gold', null, null] } },
};
// What a clothes shop has for them when you go together (task 'with', w
// 'shop'): three outfits (data/characters) to pick one from, by age and gender.
export const OUTFITS = {
  kid: { m: ['onesie-dino', 'hoodie-orange', 'jersey-red'], f: ['onesie-bunny', 'dress-floral-yellow', 'sweat-pistachio'] },
  young: { m: ['varsity-navy', 'puffer-black', 'breton-navy'], f: ['dress-floral-navy', 'trench-beige', 'varsity-green'] },
  mid: { m: ['coat-charcoal', 'turtle-camel', 'polo-mint'], f: ['trench-brown', 'dress-floral-navy', 'turtle-camel'] },
  old: { m: ['suit-charcoal', 'fleece-orange', 'hoodie-orange'], f: ['dress-floral-yellow', 'coat-camel', 'padding-white'] },
};
export const outfitsFor = (p) => OUTFITS[storyOf(p.story)?.who[0]]?.[p.g] || [];
// Together favours that count something you do while they are with you
// (the others end at a place: the game says when, went()).
const WITH_COUNTS = { fish: 'fish', emote: 'emote' };
const SKIN = ['light', 'fair', 'fair', 'warm'];
// Full names of well-known people (actors, singers, athletes, politicians,
// historic figures) that these lists could make: never used, so nobody
// takes a passer-by for the real person. (김석훈 is an actor.)
export const FAMOUS = new Set([
  '김석훈', '유재석', '강호동', '이민호', '김수현', '박보검', '송중기', '이병헌', '김태희', '송혜교', '전지현',
  '김연아', '손흥민', '박지성', '이효리', '김혜수', '이영자', '박명수', '정준하', '김종국', '이광수', '송지효',
  '김민재', '이강인', '김연경', '박찬호', '류현진', '이승엽', '최민식', '송강호', '황정민', '정우성', '이정재',
  '김우빈', '박서준', '이종석', '차은우', '강동원', '장동건', '고소영', '한가인', '김희선', '이영애', '김정은',
  '박근혜', '문재인', '이명박', '윤석열', '이재명', '김대중', '노무현', '박정희', '이승만', '김영삼', '전두환',
  '노태우', '한동훈', '김건희', '이순신', '김구', '안중근', '유관순', '윤동주', '이서진', '서지훈', '김민준',
  '박서연', '이지훈', '김지훈', '정지훈', '이준호', '김동현', '박정민', '김성민', '이수진', '박지영', '김영철',
  '이경규', '김국진', '신동엽', '김구라', '이영숙', '최민수', '한석규', '김상철', '박명숙', '김미경', '이은주',
  '김현주', '한지민', '김혜정', '오정세', '김영수', '김종수', '안정환', '송종국', '이동국', '박하선', '이준', '최지우',
  '권상우', '조인성', '이동욱', '박해일', '김남길', '이선균', '조정석', '유해진', '박보영', '김고은', '한효주', '김태리',
  '박은빈', '김지원', '이도현', '김선호', '남주혁', '박형식', '임영웅', '이찬원', '김호중', '나훈아', '이미자', '조용필',
  '김건모', '이승기', '이승철', '김범수', '성시경', '박효신', '이문세', '김광석', '신승훈', '이선희', '김연자', '주현미',
  '최불암', '이순재', '김혜자', '나문희', '윤여정', '김영옥', '고두심', '박정자', '김수미', '이상민', '서장훈', '이대호',
  '추신수', '김하성', '이정후', '황희찬', '조규성', '차범근', '홍명보', '박세리', '장미란', '김병만', '이수근', '강호순',
  '유영철', '조두순', '이춘재', '정남규', '김길태', '오원춘',
]);

// The stories. who: age band and gender (null: either); spots: meeting
// zones (zones.json) that fit them (default any); tasks: what each of the
// three answers asks for, in answer order.
//   bring k     bring something in your hand (food | coffee): they take it
//   give g n    hand over n of a market's produce from your bag (g: 'carrot'; s: the stall)
//   emote n     do n emotes          talk n   say hi to n passers-by
//   sit         sit down somewhere   bike     ride a bike
//   eat         finish a meal        pet      pat an animal
//   fish n      catch n fish         cook     finish a cooking game
//   job         a part-time shift    subway   ride the subway
//   visit c     go into a shop of category c
export const STORIES = [
  { id: 'mom', who: ['kid', null], tasks: [{ t: 'bring', k: 'food' }, { t: 'with', w: 'emote', n: 5 }, { t: 'bike' }], tasks2: [[{ t: 'with', w: 'cafe' }, { t: 'talk', n: 5 }, { t: 'bring', k: 'coffee' }], [{ t: 'eat' }, { t: 'pet' }, { t: 'sit' }], [{ t: 'with', w: 'fish', n: 5 }, { t: 'subway' }, { t: 'bring', k: 'food' }]] },
  { id: 'gift', who: ['old', 'm'], wear: { model: 'cardigan-brown', face: 'glasses' }, tasks: [{ t: 'with', w: 'shop' }, { t: 'bring', k: 'coffee' }, { t: 'with', w: 'walk' }], tasks2: [[{ t: 'emote', n: 5 }, { t: 'visit', c: 'cafe' }, { t: 'bring', k: 'food' }], [{ t: 'emote', n: 5 }, { t: 'with', w: 'salon' }, { t: 'eat' }], [{ t: 'visit', c: 'market' }, { t: 'bike' }, { t: 'pet' }]] },
  { id: 'busker', who: ['young', 'm'], wear: { model: 'hoodie-black' }, spots: ['E-1', 'E-2', 'D-1', 'A-1', 'A-3', 'G-2', 'C-1'], tasks: [{ t: 'talk', n: 5 }, { t: 'emote', n: 5 }, { t: 'bring', k: 'coffee' }], tasks2: [[{ t: 'with', w: 'emote', n: 5 }, { t: 'sit' }, { t: 'bring', k: 'food' }], [{ t: 'with', w: 'cafe' }, { t: 'subway' }, { t: 'talk', n: 5 }], [{ t: 'with', w: 'emote', n: 5 }, { t: 'eat' }, { t: 'job' }]] },
  { id: 'dog', who: ['old', 'f'], spots: ['A-4', 'B-3', 'E-2', 'E-3', 'A-2', 'B-5'], tasks: [{ t: 'pet' }, { t: 'talk', n: 5 }, { t: 'emote', n: 5 }], tasks2: [[{ t: 'visit', c: 'market' }, { t: 'bike' }, { t: 'bring', k: 'food' }], [{ t: 'with', w: 'cafe' }, { t: 'subway' }, { t: 'sit' }], [{ t: 'eat' }, { t: 'with', w: 'shop' }, { t: 'with', w: 'fish', n: 5 }]] },
  { id: 'office', who: ['mid', 'm'], wear: { model: 'suit-navy', face: 'glasses-black' }, spots: ['B-1', 'B-2', 'G-1', 'G-3', 'J-1', 'K-1', 'A-6'], tasks: [{ t: 'with', w: 'eat' }, { t: 'bring', k: 'coffee' }, { t: 'job' }], tasks2: [[{ t: 'with', w: 'cafe' }, { t: 'with', w: 'fish', n: 5 }, { t: 'subway' }], [{ t: 'with', w: 'cafe' }, { t: 'subway' }, { t: 'sit' }], [{ t: 'with', w: 'shop' }, { t: 'bring', k: 'food' }, { t: 'pet' }]] },
  { id: 'workout', who: ['mid', 'f'], wear: { model: 'track-blue' }, spots: ['A-7', 'F-1', 'F-2', 'K-1', 'E-2'], tasks: [{ t: 'bike' }, { t: 'with', w: 'emote', n: 5 }, { t: 'bring', k: 'food' }], tasks2: [[{ t: 'fish', n: 10 }, { t: 'talk', n: 5 }, { t: 'bring', k: 'coffee' }], [{ t: 'with', w: 'shop' }, { t: 'job' }, { t: 'cook' }], [{ t: 'sit' }, { t: 'subway' }, { t: 'with', w: 'walk' }]] },
  { id: 'exam', who: ['young', 'f'], wear: { model: 'hoodie-wine', face: 'glasses' }, tasks: [{ t: 'bring', k: 'food' }, { t: 'emote', n: 5 }, { t: 'sit' }], tasks2: [[{ t: 'with', w: 'cafe' }, { t: 'job' }, { t: 'pet' }], [{ t: 'fish', n: 10 }, { t: 'bike' }, { t: 'with', w: 'eat' }], [{ t: 'bring', k: 'coffee' }, { t: 'with', w: 'emote', n: 5 }, { t: 'subway' }]] },
  { id: 'angler', who: ['old', 'm'], wear: { model: 'vest-fishing' }, spots: ['K-1', 'F-2', 'A-7'], tasks: [{ t: 'with', w: 'fish', n: 5 }, { t: 'fish', n: 20 }, { t: 'bring', k: 'food' }], tasks2: [[{ t: 'cook' }, { t: 'with', w: 'eat' }, { t: 'visit', c: 'market' }], [{ t: 'bring', k: 'coffee' }, { t: 'with', w: 'emote', n: 5 }, { t: 'sit' }], [{ t: 'bike' }, { t: 'talk', n: 5 }, { t: 'pet' }]] },
  { id: 'creator', who: ['young', 'f'], wear: { model: 'knit-cream' }, spots: ['A-1', 'A-3', 'A-5', 'E-1', 'G-2', 'C-1', 'J-1'], tasks: [{ t: 'with', w: 'emote', n: 5 }, { t: 'with', w: 'cafe' }, { t: 'bring', k: 'coffee' }], tasks2: [[{ t: 'bike' }, { t: 'bring', k: 'food' }, { t: 'talk', n: 5 }], [{ t: 'subway' }, { t: 'cook' }, { t: 'pet' }], [{ t: 'with', w: 'salon' }, { t: 'with', w: 'eat' }, { t: 'sit' }]] },
  { id: 'granny', who: ['old', 'f'], wear: { model: 'vest-padded' }, spots: ['G-3', 'B-1', 'B-2', 'B-4', 'G-1', 'G-2'], tasks: [{ t: 'with', w: 'walk' }, { t: 'with', w: 'shop' }, { t: 'sit' }], tasks2: [[{ t: 'visit', c: 'market' }, { t: 'with', w: 'cafe' }, { t: 'with', w: 'eat' }], [{ t: 'cook' }, { t: 'visit', c: 'market' }, { t: 'bring', k: 'food' }], [{ t: 'talk', n: 5 }, { t: 'job' }, { t: 'bring', k: 'coffee' }]] },
  { id: 'chef', who: ['mid', 'm'], wear: { model: 'shirt-white' }, tasks: [{ t: 'cook' }, { t: 'with', w: 'eat' }, { t: 'visit', c: 'market' }], tasks2: [[{ t: 'with', w: 'fish', n: 5 }, { t: 'bring', k: 'coffee' }, { t: 'talk', n: 5 }], [{ t: 'with', w: 'emote', n: 5 }, { t: 'visit', c: 'market' }, { t: 'sit' }], [{ t: 'bike' }, { t: 'job' }, { t: 'bring', k: 'food' }]] },
  { id: 'rider', who: ['young', 'm'], wear: { model: 'jacket-black', head: 'cap-black' }, tasks: [{ t: 'job' }, { t: 'bike' }, { t: 'sit' }], tasks2: [[{ t: 'with', w: 'eat' }, { t: 'bring', k: 'coffee' }, { t: 'with', w: 'emote', n: 5 }], [{ t: 'subway' }, { t: 'talk', n: 5 }, { t: 'bring', k: 'food' }], [{ t: 'pet' }, { t: 'with', w: 'fish', n: 5 }, { t: 'with', w: 'cafe' }]] },
  { id: 'lost', who: ['young', 'm'], wear: { model: 'jacket-indigo' }, tasks: [{ t: 'with', w: 'walk' }, { t: 'subway' }, { t: 'sit' }], tasks2: [[{ t: 'with', w: 'eat' }, { t: 'fish', n: 10 }, { t: 'talk', n: 5 }], [{ t: 'with', w: 'walk' }, { t: 'with', w: 'cafe' }, { t: 'bike' }], [{ t: 'bring', k: 'food' }, { t: 'with', w: 'shop' }, { t: 'talk', n: 5 }]] },
  { id: 'diet', who: ['mid', 'f'], wear: { model: 'knit-grey' }, tasks: [{ t: 'bring', k: 'food' }, { t: 'with', w: 'walk' }, { t: 'emote', n: 5 }], tasks2: [[{ t: 'with', w: 'eat' }, { t: 'bike' }, { t: 'sit' }], [{ t: 'with', w: 'cafe' }, { t: 'visit', c: 'market' }, { t: 'with', w: 'emote', n: 5 }], [{ t: 'cook' }, { t: 'with', w: 'shop' }, { t: 'pet' }]] },
  { id: 'poet', who: ['old', 'm'], wear: { model: 'coat-charcoal', face: 'glasses-gold' }, spots: ['B-2', 'B-3', 'B-4', 'A-7', 'E-2', 'F-2', 'K-1'], tasks: [{ t: 'sit' }, { t: 'bring', k: 'coffee' }, { t: 'talk', n: 5 }], tasks2: [[{ t: 'with', w: 'walk' }, { t: 'pet' }, { t: 'with', w: 'cafe' }], [{ t: 'with', w: 'cafe' }, { t: 'fish', n: 10 }, { t: 'visit', c: 'market' }], [{ t: 'with', w: 'emote', n: 5 }, { t: 'subway' }, { t: 'eat' }]] },
  { id: 'magic', who: ['young', 'm'], wear: { model: 'suit-charcoal' }, spots: ['E-1', 'A-1', 'A-5', 'G-2', 'D-1', 'G-1'], tasks: [{ t: 'with', w: 'emote', n: 5 }, { t: 'bring', k: 'coffee' }, { t: 'talk', n: 5 }], tasks2: [[{ t: 'visit', c: 'fashion' }, { t: 'with', w: 'salon' }, { t: 'job' }], [{ t: 'with', w: 'cafe' }, { t: 'sit' }, { t: 'pet' }], [{ t: 'bike' }, { t: 'with', w: 'eat' }, { t: 'emote', n: 5 }]] },
  { id: 'bride', who: ['young', 'f'], wear: { model: 'shirt-white' }, tasks: [{ t: 'with', w: 'shop' }, { t: 'eat' }, { t: 'sit' }], tasks2: [[{ t: 'with', w: 'salon' }, { t: 'visit', c: 'market' }, { t: 'emote', n: 5 }], [{ t: 'with', w: 'eat' }, { t: 'cook' }, { t: 'bike' }], [{ t: 'with', w: 'cafe' }, { t: 'talk', n: 5 }, { t: 'bring', k: 'coffee' }]] },
  { id: 'spy', who: ['kid', null], tasks: [{ t: 'talk', n: 5 }, { t: 'with', w: 'walk' }, { t: 'bring', k: 'food' }], tasks2: [[{ t: 'visit', c: 'cafe' }, { t: 'pet' }, { t: 'with', w: 'emote', n: 5 }], [{ t: 'sit' }, { t: 'with', w: 'shop' }, { t: 'subway' }], [{ t: 'with', w: 'fish', n: 5 }, { t: 'bike' }, { t: 'visit', c: 'market' }]] },
  { id: 'brag', who: ['old', 'f'], wear: { model: 'cardigan-brown' }, tasks: [{ t: 'sit' }, { t: 'with', w: 'cafe' }, { t: 'visit', c: 'fashion' }], tasks2: [[{ t: 'bring', k: 'food' }, { t: 'with', w: 'walk' }, { t: 'talk', n: 5 }], [{ t: 'cook' }, { t: 'with', w: 'eat' }, { t: 'pet' }], [{ t: 'with', w: 'shop' }, { t: 'subway' }, { t: 'emote', n: 5 }]] },
  { id: 'cabbie', who: ['mid', 'm'], wear: { model: 'jacket-olive' }, tasks: [{ t: 'with', w: 'eat' }, { t: 'bike' }, { t: 'bring', k: 'coffee' }], tasks2: [[{ t: 'with', w: 'walk' }, { t: 'fish', n: 10 }, { t: 'sit' }], [{ t: 'subway' }, { t: 'with', w: 'fish', n: 5 }, { t: 'job' }], [{ t: 'with', w: 'cafe' }, { t: 'talk', n: 5 }, { t: 'visit', c: 'market' }]] },
  { id: 'trainee', who: ['young', 'f'], wear: { model: 'hoodie-wine' }, spots: ['E-1', 'E-2', 'D-1', 'A-1', 'A-3', 'G-2', 'J-1'], tasks: [{ t: 'with', w: 'emote', n: 5 }, { t: 'bring', k: 'food' }, { t: 'talk', n: 5 }], tasks2: [[{ t: 'with', w: 'salon' }, { t: 'bike' }, { t: 'sit' }], [{ t: 'with', w: 'eat' }, { t: 'cook' }, { t: 'pet' }], [{ t: 'with', w: 'shop' }, { t: 'subway' }, { t: 'visit', c: 'cafe' }]] },
  { id: 'film', who: ['mid', 'm'], wear: { model: 'knit-navy', head: 'cap-black' }, tasks: [{ t: 'sit' }, { t: 'with', w: 'walk' }, { t: 'pet' }], tasks2: [[{ t: 'with', w: 'emote', n: 5 }, { t: 'visit', c: 'cafe' }, { t: 'bike' }], [{ t: 'with', w: 'cafe' }, { t: 'fish', n: 10 }, { t: 'talk', n: 5 }], [{ t: 'with', w: 'fish', n: 5 }, { t: 'visit', c: 'market' }, { t: 'bring', k: 'coffee' }]] },
  { id: 'novel', who: ['mid', 'f'], wear: { model: 'knit-grey', face: 'glasses' }, tasks: [{ t: 'with', w: 'cafe' }, { t: 'bring', k: 'coffee' }, { t: 'talk', n: 5 }], tasks2: [[{ t: 'with', w: 'walk' }, { t: 'pet' }, { t: 'sit' }], [{ t: 'with', w: 'eat' }, { t: 'bike' }, { t: 'visit', c: 'market' }], [{ t: 'with', w: 'emote', n: 5 }, { t: 'with', w: 'shop' }, { t: 'fish', n: 10 }]] },
  { id: 'cook', who: ['kid', 'f'], tasks: [{ t: 'bring', k: 'food' }, { t: 'with', w: 'walk' }, { t: 'cook' }], tasks2: [[{ t: 'with', w: 'emote', n: 5 }, { t: 'visit', c: 'market' }, { t: 'eat' }], [{ t: 'with', w: 'shop' }, { t: 'pet' }, { t: 'sit' }], [{ t: 'with', w: 'eat' }, { t: 'bring', k: 'food' }, { t: 'talk', n: 5 }]] },
  { id: 'gamer', who: ['young', 'm'], wear: { model: 'hoodie-black' }, tasks: [{ t: 'with', w: 'emote', n: 5 }, { t: 'with', w: 'walk' }, { t: 'fish', n: 10 }], tasks2: [[{ t: 'with', w: 'cafe' }, { t: 'bike' }, { t: 'talk', n: 5 }], [{ t: 'with', w: 'eat' }, { t: 'sit' }, { t: 'pet' }], [{ t: 'with', w: 'fish', n: 5 }, { t: 'job' }, { t: 'with', w: 'shop' }]] },
  { id: 'fortune', who: ['old', 'm'], wear: { model: 'vest-padded', face: 'glasses' }, tasks: [{ t: 'job' }, { t: 'with', w: 'walk' }, { t: 'bring', k: 'coffee' }], tasks2: [[{ t: 'with', w: 'eat' }, { t: 'visit', c: 'market' }, { t: 'fish', n: 10 }], [{ t: 'with', w: 'cafe' }, { t: 'sit' }, { t: 'talk', n: 5 }], [{ t: 'with', w: 'emote', n: 5 }, { t: 'pet' }, { t: 'subway' }]] },
  { id: 'florist', who: ['mid', 'f'], wear: { model: 'coat-camel' }, tasks: [{ t: 'with', w: 'walk' }, { t: 'emote', n: 5 }, { t: 'talk', n: 5 }], tasks2: [[{ t: 'with', w: 'cafe' }, { t: 'visit', c: 'market' }, { t: 'sit' }], [{ t: 'with', w: 'emote', n: 5 }, { t: 'pet' }, { t: 'bike' }], [{ t: 'with', w: 'eat' }, { t: 'bring', k: 'coffee' }, { t: 'with', w: 'shop' }]] },
  { id: 'soldier', who: ['young', 'm'], wear: { model: 'shirt-denim', head: 'cap-black' }, tasks: [{ t: 'with', w: 'eat' }, { t: 'with', w: 'emote', n: 5 }, { t: 'bring', k: 'food' }], tasks2: [[{ t: 'with', w: 'salon' }, { t: 'with', w: 'cafe' }, { t: 'bike' }], [{ t: 'with', w: 'walk' }, { t: 'sit' }, { t: 'talk', n: 5 }], [{ t: 'with', w: 'shop' }, { t: 'eat' }, { t: 'subway' }]] },
  { id: 'runner', who: ['mid', 'm'], wear: { model: 'track-blue' }, spots: ['A-7', 'F-1', 'F-2', 'K-1', 'E-2'], tasks: [{ t: 'sit' }, { t: 'with', w: 'walk' }, { t: 'bring', k: 'coffee' }], tasks2: [[{ t: 'with', w: 'eat' }, { t: 'pet' }, { t: 'with', w: 'emote', n: 5 }], [{ t: 'with', w: 'cafe' }, { t: 'bike' }, { t: 'fish', n: 10 }], [{ t: 'with', w: 'shop' }, { t: 'talk', n: 5 }, { t: 'cook' }]] },
  { id: 'knit', who: ['old', 'f'], wear: { model: 'knit-cream', face: 'glasses-gold' }, tasks: [{ t: 'sit' }, { t: 'with', w: 'walk' }, { t: 'talk', n: 5 }], tasks2: [[{ t: 'with', w: 'cafe' }, { t: 'bring', k: 'coffee' }, { t: 'pet' }], [{ t: 'with', w: 'shop' }, { t: 'bike' }, { t: 'visit', c: 'market' }], [{ t: 'with', w: 'emote', n: 5 }, { t: 'with', w: 'eat' }, { t: 'subway' }]] },
  { id: 'newbie', who: ['young', 'f'], wear: { model: 'jacket-cocoa' }, tasks: [{ t: 'bring', k: 'coffee' }, { t: 'with', w: 'walk' }, { t: 'emote', n: 5 }], tasks2: [[{ t: 'with', w: 'eat' }, { t: 'job' }, { t: 'talk', n: 5 }], [{ t: 'with', w: 'cafe' }, { t: 'sit' }, { t: 'subway' }], [{ t: 'with', w: 'emote', n: 5 }, { t: 'with', w: 'shop' }, { t: 'pet' }]] },
  { id: 'coin', who: ['kid', 'm'], tasks: [{ t: 'with', w: 'walk' }, { t: 'talk', n: 5 }, { t: 'bring', k: 'food' }], tasks2: [[{ t: 'with', w: 'fish', n: 5 }, { t: 'sit' }, { t: 'visit', c: 'market' }], [{ t: 'with', w: 'emote', n: 5 }, { t: 'pet' }, { t: 'bike' }], [{ t: 'with', w: 'shop' }, { t: 'eat' }, { t: 'subway' }]] },
  { id: 'dad', who: ['mid', 'm'], wear: { model: 'knit-navy' }, tasks: [{ t: 'with', w: 'shop' }, { t: 'with', w: 'eat' }, { t: 'with', w: 'emote', n: 5 }], tasks2: [[{ t: 'bring', k: 'food' }, { t: 'visit', c: 'fashion' }, { t: 'talk', n: 5 }], [{ t: 'cook' }, { t: 'with', w: 'cafe' }, { t: 'pet' }], [{ t: 'with', w: 'walk' }, { t: 'bike' }, { t: 'sit' }]] },
  { id: 'dance', who: ['old', 'f'], wear: { model: 'cardigan-brown' }, tasks: [{ t: 'with', w: 'emote', n: 5 }, { t: 'sit' }, { t: 'with', w: 'walk' }], tasks2: [[{ t: 'with', w: 'cafe' }, { t: 'bike' }, { t: 'talk', n: 5 }], [{ t: 'with', w: 'salon' }, { t: 'pet' }, { t: 'visit', c: 'fashion' }], [{ t: 'with', w: 'eat' }, { t: 'emote', n: 5 }, { t: 'subway' }]] },
  { id: 'barista', who: ['young', 'm'], wear: { model: 'shirt-white' }, tasks: [{ t: 'sit' }, { t: 'bring', k: 'coffee' }, { t: 'with', w: 'walk' }], tasks2: [[{ t: 'with', w: 'eat' }, { t: 'pet' }, { t: 'emote', n: 5 }], [{ t: 'with', w: 'cafe' }, { t: 'talk', n: 5 }, { t: 'bike' }], [{ t: 'with', w: 'emote', n: 5 }, { t: 'job' }, { t: 'with', w: 'shop' }]] },
  { id: 'stamp', who: ['old', 'm'], wear: { model: 'knit-grey', face: 'glasses-gold' }, tasks: [{ t: 'talk', n: 5 }, { t: 'with', w: 'walk' }, { t: 'sit' }], tasks2: [[{ t: 'with', w: 'cafe' }, { t: 'bring', k: 'coffee' }, { t: 'subway' }], [{ t: 'with', w: 'emote', n: 5 }, { t: 'pet' }, { t: 'visit', c: 'market' }], [{ t: 'with', w: 'eat' }, { t: 'fish', n: 10 }, { t: 'bike' }]] },
  { id: 'science', who: ['kid', 'f'], tasks: [{ t: 'with', w: 'walk' }, { t: 'bike' }, { t: 'bring', k: 'food' }], tasks2: [[{ t: 'with', w: 'emote', n: 5 }, { t: 'pet' }, { t: 'sit' }], [{ t: 'with', w: 'fish', n: 5 }, { t: 'subway' }, { t: 'talk', n: 5 }], [{ t: 'with', w: 'eat' }, { t: 'cook' }, { t: 'visit', c: 'market' }]] },
  { id: 'stock', who: ['mid', 'm'], wear: { model: 'suit-charcoal' }, tasks: [{ t: 'with', w: 'emote', n: 5 }, { t: 'with', w: 'eat' }, { t: 'sit' }], tasks2: [[{ t: 'with', w: 'walk' }, { t: 'pet' }, { t: 'bike' }], [{ t: 'with', w: 'cafe' }, { t: 'visit', c: 'market' }, { t: 'job' }], [{ t: 'with', w: 'fish', n: 5 }, { t: 'talk', n: 5 }, { t: 'bring', k: 'coffee' }]] },
  { id: 'teacher', who: ['old', 'f'], wear: { model: 'coat-camel', face: 'glasses' }, tasks: [{ t: 'cook' }, { t: 'with', w: 'walk' }, { t: 'with', w: 'cafe' }], tasks2: [[{ t: 'with', w: 'eat' }, { t: 'talk', n: 5 }, { t: 'subway' }], [{ t: 'with', w: 'shop' }, { t: 'sit' }, { t: 'pet' }], [{ t: 'with', w: 'emote', n: 5 }, { t: 'bring', k: 'food' }, { t: 'visit', c: 'market' }]] },
  { id: 'broke', who: ['young', 'm'], wear: { model: 'hoodie-orange' }, tasks: [{ t: 'bring', k: 'food' }, { t: 'with', w: 'walk' }, { t: 'sit' }], tasks2: [[{ t: 'with', w: 'eat' }, { t: 'job' }, { t: 'fish', n: 10 }], [{ t: 'with', w: 'cafe' }, { t: 'bike' }, { t: 'subway' }], [{ t: 'with', w: 'emote', n: 5 }, { t: 'talk', n: 5 }, { t: 'with', w: 'shop' }]] },
  { id: 'baker', who: ['mid', 'f'], wear: { model: 'vest-padded' }, tasks: [{ t: 'talk', n: 5 }, { t: 'with', w: 'cafe' }, { t: 'with', w: 'emote', n: 5 }], tasks2: [[{ t: 'with', w: 'walk' }, { t: 'bring', k: 'coffee' }, { t: 'visit', c: 'market' }], [{ t: 'with', w: 'eat' }, { t: 'cook' }, { t: 'sit' }], [{ t: 'with', w: 'shop' }, { t: 'bike' }, { t: 'pet' }]] },
  { id: 'catmom', who: ['young', 'f'], wear: { model: 'knit-cream' }, tasks: [{ t: 'pet' }, { t: 'with', w: 'walk' }, { t: 'with', w: 'emote', n: 5 }], tasks2: [[{ t: 'with', w: 'cafe' }, { t: 'bring', k: 'food' }, { t: 'sit' }], [{ t: 'with', w: 'fish', n: 5 }, { t: 'talk', n: 5 }, { t: 'visit', c: 'market' }], [{ t: 'with', w: 'eat' }, { t: 'bike' }, { t: 'with', w: 'shop' }]] },
];
// Meeting zones nobody stands in (a ride, not a place).
const NO_SPOT = new Set(['K-2']);

// Events from the game that count for a task type (a delivery run is a shift).
const ALIAS = { delivery: 'job' };

// A name for a person of this age band and gender, from r(); not a famous
// one, and not a surname or given name already used today (`used`).
export function nameFor(r, band, g, used = new Set()) {
  const total = SURNAMES.reduce((s, x) => s + x[2], 0);
  for (let tries = 0; tries < 50; tries++) {
    let k = r() * total, sur = SURNAMES[0];
    for (const x of SURNAMES) { if ((k -= x[2]) < 0) { sur = x; break; } }
    const names = Object.entries(GIVEN[band][g]);
    const [given, roman] = names[Math.floor(r() * names.length)];
    const ko = sur[0] + given;
    if (FAMOUS.has(ko) || ((used.has(sur[0]) || used.has(given)) && tries < 40)) continue;
    used.add(sur[0]);
    used.add(given);
    return { ko, roman: `${sur[1]} ${roman}` };
  }
  return { ko: '김민지', roman: 'Kim Minji' }; // (never reached)
}

// How far a favour is from a zone, in "nears": 1 is just near (NEAR_M, or
// NEAR_WATER_M for fishing). far(zone, task): metres, 0 where any place does.
const nearOf = (task) => (task.t === 'fish' || task.w === 'fish' ? NEAR_WATER_M : NEAR_M);
export const stretchOf = (far, zone, task) => (far && task ? (far(zone, task) || 0) / nearOf(task) : 0);
const stretch = (far, zone, s) => Math.max(0, ...[...s.tasks, ...(s.tasks2 || []).flat()].map((task) => stretchOf(far, zone, task)));

// day: 'YYYY-MM-DD' (Korean date). zones: ids of the meeting zones there are.
// Returns the day's people: { i, story, name, roman, age, g, zone, off: [dx, dz], hairStyle, hair, look }.
export function peopleFor(day, zones, far = null) {
  const r = seededRandom('people-' + day);
  const left = STORIES.slice();
  // A real date: the stories go round in a shuffled order, so one you met
  // comes back only after the others had their day. The stories are in two
  // fixed halves; a round plays the first half, then the second, each
  // shuffled anew, so nobody returns sooner than about half a round later.
  const date = /^(\d{4})-(\d\d)-(\d\d)$/.exec(day);
  let turn = null;
  if (date) {
    const n = Math.floor(Date.UTC(+date[1], date[2] - 1, +date[3]) / 864e5), span = Math.max(1, Math.floor(STORIES.length / PEOPLE_PER_DAY));
    const shuffled = (list, seed) => {
      const rr = seededRandom('people-round-' + seed), o = list.slice();
      for (let k = o.length - 1; k > 0; k--) { const j = Math.floor(rr() * (k + 1)); [o[k], o[j]] = [o[j], o[k]]; }
      return o;
    };
    const all = shuffled(STORIES, 'halves'), half = Math.ceil(all.length / 2), round = Math.floor(n / span);
    const order = [...shuffled(all.slice(0, half), round + 'a'), ...shuffled(all.slice(half), round + 'b')];
    turn = order.slice((n % span) * PEOPLE_PER_DAY, (n % span + 1) * PEOPLE_PER_DAY);
  }
  const used = new Set(), usedZones = new Set();
  const open = zones.filter((z) => !NO_SPOT.has(z));
  const out = [];
  for (let i = 0; i < PEOPLE_PER_DAY && left.length; i++) {
    const s = turn?.[i] || left.splice(Math.floor(r() * left.length), 1)[0];
    const band = s.who[0], g = s.who[1] || (r() < 0.5 ? 'm' : 'f');
    const { ko, roman } = nameFor(r, band, g, used);
    const [a, b] = AGES[band];
    const age = a + Math.floor(r() * (b - a + 1));
    const fits = (s.spots || open).filter((z) => open.includes(z));
    // A zone nobody has today, and at most two people in one part of town
    // (the letter of the zone's id: A is Seongsu).
    const crowded = (z) => [...usedZones].filter((u) => u && u[0] === z[0]).length >= 2;
    const free = fits.filter((z) => !usedZones.has(z));
    const spread = free.filter((z) => !crowded(z));
    const pool = spread.length ? spread : free.length ? free : fits.length ? fits : open;
    // Where their favours are near, mostly (far(zone, task): metres from
    // the zone to the nearest place the favour can be done). A zone a
    // favour of theirs is far from is picked less often, not never: a long
    // trip now and then is fun too (Yozi 2026-12-15), and the list says how
    // far each favour is.
    const k = r();
    let zone = pool[Math.floor(k * pool.length)] || null;
    if (far && pool.length) {
      const w = pool.map((z) => { const x = stretch(far, z, s); return x <= 1 ? 1 : x <= 2 ? 0.3 : 0.1; });
      let at = k * w.reduce((a, x) => a + x, 0);
      zone = pool[pool.length - 1];
      for (let j = 0; j < pool.length; j++) { if ((at -= w[j]) < 0) { zone = pool[j]; break; } }
    }
    usedZones.add(zone);
    const ang = r() * Math.PI * 2, dist = 12 + r() * 16; // off the zone's middle: to be looked for (their name tag shows from 30 m)
    const hairStyle = HAIR[band][g][Math.floor(r() * HAIR[band][g].length)], hair = HAIR_COLOR[band][Math.floor(r() * HAIR_COLOR[band].length)];
    // Their look: the same all day and for everyone (drawn from the day's seed).
    const w = WEAR[band][g], one = (a) => (a ? a[Math.floor(r() * a.length)] : null);
    const look = { model: one(w.model), shirt: one(w.shirt) || 'cream', pants: one(w.pants), skin: one(SKIN), dye: one(w.dye), face: one(w.face), lip: one(w.lip), blush: one(w.blush), head: null, hair, hairStyle, ...s.wear };
    out.push({ i, story: s.id, name: ko, roman, age, g, zone, off: [Math.cos(ang) * dist, Math.sin(ang) * dist], hairStyle, hair, look });
  }
  return out;
}

// Since 2026-12-15 (Yozi: "someone who skipped a day throws those people
// away") a person no longer belongs to a date: each story's person is the
// same for everyone and always (name, age, look), and waits in the
// player's own line until their favours are done (TodayPeople below).
let fixed = null;
export function fixedPeople() {
  if (fixed) return fixed;
  fixed = new Map();
  const full = new Set(), given = new Set();
  for (const s of [...FIRST, ...STORIES, ...PLACES]) { // (PLACES last: everyone before keeps their name)
    const r = seededRandom('person-' + s.id);
    const band = s.who[0], g = s.who[1] || (r() < 0.5 ? 'm' : 'f');
    let nm = s.name ? { ko: s.name[0], roman: s.name[1] } : null; // (the story line's people have their own names)
    for (let k = 0; k < 300 && !nm; k++) { const c = nameFor(r, band, g); if (!full.has(c.ko) && (k > 80 || !given.has(c.ko.slice(1)))) nm = c; }
    nm ||= nameFor(r, band, g);
    full.add(nm.ko); given.add(nm.ko.slice(1));
    const [a, b] = AGES[band];
    const age = s.age || a + Math.floor(r() * (b - a + 1));
    const hairStyle = HAIR[band][g][Math.floor(r() * HAIR[band][g].length)], hair = HAIR_COLOR[band][Math.floor(r() * HAIR_COLOR[band].length)];
    const w = WEAR[band][g], one = (list) => (list ? list[Math.floor(r() * list.length)] : null);
    const look = { model: one(w.model), shirt: one(w.shirt) || 'cream', pants: one(w.pants), skin: one(SKIN), dye: one(w.dye), face: one(w.face), lip: one(w.lip), blush: one(w.blush), head: null, hair, hairStyle, ...s.wear };
    fixed.set(s.id, { story: s.id, name: nm.ko, roman: nm.roman, age, g, hairStyle, hair, look, first: !!s.first, plain: !!s.plain, lv: s.lv || 0 });
  }
  // (back at a higher level with one more ask: the same person, core/first-steps.js AGAIN)
  for (const a of AGAIN) if (fixed.has(a.base)) fixed.set(a.id, { ...fixed.get(a.base), story: a.id, base: a.base, lv: a.lv });
  return fixed;
}
// Where someone stands while they wait: a zone that fits them, not one
// another waiting person has, mostly where their favours are near (as
// peopleFor). Returns [zone, off].
function standFor(s, r, zones, usedZones, far, crowd = usedZones) {
  const open = zones.filter((z) => !NO_SPOT.has(z));
  const fits = (s.spots || open).filter((z) => open.includes(z));
  const crowded = (z) => [...crowd].filter((u) => u && u[0] === z[0]).length >= 2;
  const free = fits.filter((z) => !usedZones.has(z));
  const spread = free.filter((z) => !crowded(z));
  const pool = s.at && open.includes(s.at) ? [s.at] : spread.length ? spread : free.length ? free : fits.length ? fits : open;
  const k = r();
  let zone = pool[Math.floor(k * pool.length)] || null;
  if (far && pool.length > 1) {
    const w = pool.map((z) => { const x = stretch(far, z, s); return x <= 1 ? 1 : x <= 2 ? 0.3 : 0.1; });
    let at = k * w.reduce((a, x) => a + x, 0);
    zone = pool[pool.length - 1];
    for (let j = 0; j < pool.length; j++) { if ((at -= w[j]) < 0) { zone = pool[j]; break; } }
  }
  const ang = r() * Math.PI * 2, dist = 12 + r() * 16;
  return [zone, [Math.round(Math.cos(ang) * dist * 10) / 10, Math.round(Math.sin(ang) * dist * 10) / 10]];
}
export const FIRST_OPEN = 2; // of Seoul's first steps (core/first-steps.js) waiting at a time
export const FIRST_EXTRA = 2; // more of them let in while those waiting ask for the night and it is day
// The favour an open entry asks now (before they are met: the one they will ask).
const entryTask = (e) => { const p = { story: e.id }, s = storyOf(e.id); return e.st < 1 ? s?.tasks?.[0] || null : e.k != null ? s?.more?.[e.k] || null : e.b != null ? task2Of(p, e.a, e.b) : taskOf(p, e.a); };
export const CLAIMS_PER_DAY = 6; // pays the guide hands over a day (the server's 'mission' rule)

export const storyOf = (id) => STORIES.find((s) => s.id === id) || FIRST.find((s) => s.id === id) || AGAIN.find((s) => s.id === id) || PLACES.find((s) => s.id === id);
export const AGAIN_OPEN = 3; // of the story line's people back with one more ask, at a time
export const taskOf = (p, answer) => storyOf(p.story)?.tasks[answer] || null;
// The second favour: the first answer a decides the second question, and
// answer b to that decides the favour.
export const task2Of = (p, a, b) => storyOf(p.story)?.tasks2?.[a]?.[b] || null;
// How hard a favour is: 1 (go somewhere, bring something), 2 (five of
// something, a shift, a dish, ten fish), 3 (twenty fish).
export const taskWeight = (task) => (!task ? 1 : task.t === 'fish' ? (task.n >= 20 ? 3 : 2) : (task.n > 1 || task.t === 'job' || task.t === 'cook' || task.t === 'with') ? 2 : 1);
// What a person pays for their two favours (Yozi 2026-12-15: by how hard):
// ₩30,000 for two easy ones, ₩5,000 more for each step harder, at most
// PEOPLE_PAY (the server's most for one 'mission' payment).
export const payFor = (t1, t2) => Math.min(PEOPLE_PAY, PEOPLE_PAY_MIN + 5000 * (taskWeight(t1) + taskWeight(t2) - 2));
// How many times the task must happen (bring: once, when you come back).
export const taskNeed = (task) => task?.n || 1;
// A favour with a condition ({ if: { park, star, night, … } }) counts an
// event only when what the game says about it fits: star and score are "at least",
// the rest must be the same (night: true = only at night).
export const fits = (cond, info) => Object.entries(cond).every(([k, v]) => (k === 'star' || k === 'score' ? (info?.[k] || 0) >= v : info?.[k] === v));

// The player's own line of people, kept in this browser and the cloud
// save (mk.people). Nobody is lost to the calendar:
//   Today's people (STORIES): the stories in an order shuffled for this
//     player; up to PEOPLE_PER_DAY wait at a time. A new day takes away
//     those you finished and lets the next ones in; an unfinished one
//     stays. Giving up sends them to the back of the line. After the last
//     story the line is shuffled anew (round 2), and a story added later
//     goes to the front.
//   Seoul's first steps (FIRST): the same order for everyone, FIRST_OPEN
//     at a time, each teaching one thing the city has.
// s: { v: 2, seed, day, round, q: [story ids to come], f: how many FIRST
//   were let in, open: [entry], due: [{ once, n }] pay waiting at the
//   square guide, paid: { day, n } }.
// entry: { id, r: round, z: zone, off, st: 0 not met | 1 a favour asked |
//   2 done | 3 given up, a: first answer, b: second answer (set once the
//   second favour is asked), n: count for the favour asked now, f: goodbye }.
export class TodayPeople {
  // wallet: { add(n, note, opt) }; zones: meeting zone ids; today(): Korean date
  constructor(wallet, zones, today, store = globalThis.localStorage, far = null) {
    this.far = far;
    this.wallet = wallet;
    this.zones = zones;
    this.today = today;
    this.store = store;
    this.listeners = [];
    this.s = this._read();
    this._roll();
  }
  _read() {
    try { const s = JSON.parse(this.store?.getItem(KEY) || '{}'); return s && typeof s === 'object' && !Array.isArray(s) ? s : {}; } catch { return {}; }
  }
  _write() { try { this.store?.setItem(KEY, JSON.stringify(this.s)); } catch { /* storage blocked */ } }
  _shuffled(ids, key) {
    const r = seededRandom('people-line-' + this.s.seed + '-' + key), o = ids.slice();
    for (let k = o.length - 1; k > 0; k--) { const j = Math.floor(r() * (k + 1)); [o[k], o[j]] = [o[j], o[k]]; }
    return o;
  }
  // The save from before the line (2026-12-15: { day, p: [state] } for the
  // date's three people): today's three keep their place and progress.
  _fromDates(old, day) {
    const s = { v: 2, seed: Math.random().toString(36).slice(2, 10), day: null, round: 0, q: [], f: 0, open: [], due: [], paid: { day, n: 0 } };
    if (old?.day === day && Array.isArray(old.p)) {
      for (const p of peopleFor(day, this.zones, this.far)) s.open.push({ id: p.story, r: 0, z: p.zone, off: p.off, st: 0, n: 0, ...(old.p[p.i] || {}), old: p.i });
    }
    return s;
  }
  // Someone joins the open people, at a free spot of a zone that suits them.
  // (the first steps' people, mostly in Seongsu, do not crowd the others out of it)
  _letIn(story) {
    const s = this.s;
    const [z, off] = standFor(story, seededRandom('people-stand-' + s.seed + '-' + story.id + '-' + s.round), this.zones, new Set(s.open.map((e) => e.z)), this.far, new Set(s.open.filter((e) => !storyOf(e.id)?.first).map((e) => e.z)));
    s.open.push({ id: story.id, r: s.round, z, off, st: 0, n: 0 });
  }
  // Seoul's first steps: FIRST_OPEN of them wait at a time, and the next
  // comes as soon as one is finished (Yozi 2026-12-15: "no need for only
  // two a day"), at the end of the list so nobody's place in it moves.
  // One whose favour now is "at night" doesn't hold a place while it is day
  // (nor one "in the rain" while it is dry)
  // (this.night(): is it the game's night; JH 2026-12-19 had both places
  // asking for the night and nothing to do for hours): up to FIRST_EXTRA
  // more come in meanwhile, and the night one stays for the night.
  _firsts() {
    const s = this.s, day = this.night ? !this.night() : false, dry = this.wet ? !this.wet() : false;
    const open = () => s.open.filter((e) => storyOf(e.id)?.first && !storyOf(e.id).again && e.st !== 2);
    // (the same for "when it rains or snows" while it is dry: Lv 41 has two in a row)
    const notNow = (c) => !!c && ((day && c.night) || (dry && c.wet));
    const waits = (e) => !(e.st !== 3 && notNow(entryTask(e)?.if));
    // (and not someone already standing there as a chapter's person: 윤가람 waits until her chapter part is done)
    const here = (f) => s.open.some((e) => e.st !== 2 && fixedPeople().get(e.id)?.name === fixedPeople().get(f.id)?.name);
    let n = 0;
    while (open().filter(waits).length < FIRST_OPEN && open().length < FIRST_OPEN + FIRST_EXTRA && s.f < FIRST.length && !here(FIRST[s.f])) { this._letIn(FIRST[s.f++]); n++; }
    return n;
  }
  // The clock moved on (the game asks now and then): someone new may come in.
  tick() { this._roll(); if (this._firsts()) { this.list = null; this._write(); this._emit(); } }
  // Someone of the story line you finished with comes back with one more
  // ask once your level is theirs (AGAIN): up to AGAIN_OPEN at a time, and
  // only while the game knows your level.
  _agains() {
    const lv = this.level?.(), s = this.s;
    if (lv == null) return 0;
    s.ag ||= [];
    let n = this._places(lv);
    for (const a of AGAIN) {
      if (s.open.filter((e) => storyOf(e.id)?.again && !storyOf(e.id).place && e.st !== 2).length >= AGAIN_OPEN) break;
      const who = fixedPeople().get(a.id)?.name;
      if (a.lv > lv || s.ag.includes(a.id) || s.open.some((e) => e.id === a.id || e.id === a.base || fixedPeople().get(e.id)?.name === who)) continue; // (one of each person at a time: 윤가람 is three of the line)
      if (a.after && !s.ag.includes(a.after)) continue; // (a chapter: the one before first)
      if (FIRST.findIndex((f) => f.id === a.base) >= s.f) continue; // (not met yet)
      this._letIn(a); n++;
    }
    return n;
  }
  // The places' own people (PLACES): from their level on, one of each place
  // at a time, in the order they are listed there.
  _places(lv) {
    const s = this.s, busy = new Set(s.open.filter((e) => e.st !== 2).map((e) => storyOf(e.id)?.place).filter(Boolean));
    let n = 0;
    for (const a of PLACES) {
      if (a.lv > lv || busy.has(a.place) || s.ag.includes(a.id) || s.open.some((e) => e.id === a.id)) continue;
      this._letIn(a); busy.add(a.place); n++;
    }
    return n;
  }
  // The game learnt your level (or it went up): who is back?
  sync() { this._roll(); if (this._agains()) { this.list = null; this._write(); this._emit(); } }
  _roll() {
    const day = this.today();
    if (this.s.v !== 2 || !Array.isArray(this.s.open)) { this.s = this._fromDates(this.s, day); this.list = null; }
    const s = this.s;
    // The story line took over from the 41 first steps (2026-12-17): those
    // still waiting leave, and the new line starts from its first person.
    if (s.fv !== 2) {
      s.open = s.open.filter((e) => storyOf(e.id) && !storyOf(e.id).first);
      s.f = 0; s.fv = 2; s.day = null; this.list = null;
    }
    // A chain made shorter since (#1238 took Yeouido out of 어영수's and
    // 한강수's): someone still asking a favour the game no longer has would
    // wait for ever. What came before it was paid, so they end as done.
    for (const e of s.open) {
      const story = storyOf(e.id);
      if (e.st !== 1 || e.k == null || !story || story.more?.[e.k]) continue;
      e.st = 2; e.n = 0; e.f = 0;
      if (story.again && !(s.ag ||= []).includes(e.id)) s.ag.push(e.id);
      this.list = null; this._write();
    }
    // Seoul Dal's stamp could only be pressed by those who didn't have it, so
    // whoever had it and was asked for it here was stuck however often they
    // flew (JH 2027-01-02): theirs counts as pressed. Once per save: from now
    // on the button shows again when someone asks (asksStamp).
    if (!s.df) {
      s.df = 1;
      let had = false;
      try { had = !!JSON.parse(this.store?.getItem('mk.stamps') || '{}')['seoul-dal']; } catch { /* no stamps */ }
      if (had) for (const e of s.open) { const task = e.st === 1 && e.k != null && storyOf(e.id)?.more?.[e.k]; if (task?.e === 'stamp' && task.id === 'seoul-dal') e.n = 1; }
      this._write();
    }
    if (s.day !== day) {
      // A new day: those you finished leave, one you gave up on goes to the
      // back of the line (a first step: asks again), and the next come in.
      const greeting = s.open.some((e) => e.st === 1 && [taskOf({ story: e.id }, e.a), e.b != null ? task2Of({ story: e.id }, e.a, e.b) : null].some((k) => k?.e === 'greet'));
      const stay = [], moved = s.day == null && s.open.some((e) => e.old != null); // (just moved from the dates: today's finished stay today)
      for (const e of s.open) {
        const first = !!storyOf(e.id)?.first;
        if (moved) { stay.push(e); continue; }
        if (e.back && storyOf(e.id) && greeting) { stay.push(e); continue; } // (called back to be greeted: they stay until that is done)
        if (!storyOf(e.id) || e.st === 2) continue;
        if (e.st === 3 && !first) { s.q.push(e.id); continue; }
        stay.push(e.st === 3 ? { id: e.id, r: e.r, z: e.z, off: e.off, st: 0, n: 0 } : e);
      }
      s.open = stay;
      const letIn = (story) => this._letIn(story);
      const count = (first) => s.open.filter((e) => !!storyOf(e.id)?.first === first).length;
      this._firsts();
      this._agains();
      // The line: at first every story, shuffled for this player; a story
      // added to the game since goes to the front; when the line is empty a
      // new round starts, shuffled anew.
      const all = STORIES.map((x) => x.id), here = () => new Set(s.open.map((e) => e.id));
      s.q = (s.q || []).filter((id) => all.includes(id) && !here().has(id));
      s.got ||= [];
      const known = new Set([...s.q, ...here(), ...s.got]), fresh = all.filter((id) => !known.has(id));
      if (s.on) s.q.unshift(...fresh); else { s.q = this._shuffled(fresh, 0); s.on = 1; }
      while (count(false) < PEOPLE_PER_DAY) {
        if (!s.q.length) {
          const next = all.filter((id) => !here().has(id));
          if (!next.length) break;
          s.round += 1;
          s.got = [];
          s.q = this._shuffled(next, s.round);
        }
        letIn(storyOf(s.q.shift()));
      }
      s.open.sort((a, b) => (storyOf(b.id)?.first ? 1 : 0) - (storyOf(a.id)?.first ? 1 : 0));
      s.day = day;
      this._write();
      this.list = null;
    }
    const token = day + '#' + s.open.map((e) => e.id).join(',');
    if (!this.list || this.list.day !== token) {
      const all = fixedPeople();
      this.list = s.open.map((e, i) => ({ ...all.get(e.id), i, zone: e.z, off: e.off }));
      this.list.day = token;
    }
    return day;
  }
  get people() { this._roll(); return this.list; }
  state(i) { this._roll(); return this.s.open[i] || { st: 0, n: 0 }; }
  _set(i, v) {
    const e = this.s.open[i];
    if (!e) return;
    this.s.open[i] = { id: e.id, r: e.r, z: e.z, off: e.off, ...(e.old != null ? { old: e.old } : {}), ...v };
    this._write(); this._emit();
  }
  done(i) { return this.state(i).st === 2; }
  doneCount() { return this.people.filter((p) => this.done(p.i)).length; }
  allDone() { return this.doneCount() === this.people.length; }
  // Pay waiting at the square guide (Yozi 2026-12-15: today's people pay
  // there, "한 장소에 모이게"): how many, and the coins.
  get due() { this._roll(); return this.s.due || []; }
  dueCoins(n = Infinity) { return this.due.slice(0, n).reduce((a, d) => a + d.n, 0); }
  // How many pays the guide can still hand over today.
  claimsLeft() { const day = this._roll(), p = this.s.paid; return CLAIMS_PER_DAY - (p?.day === day ? p.n : 0); }
  // The guide hands it over: up to CLAIMS_PER_DAY pays a Korean day (the
  // server's rule gives no more); the rest waits. Returns { n, coins }.
  collect() {
    const day = this._roll(), s = this.s;
    if (s.paid?.day !== day) s.paid = { day, n: 0 };
    let n = 0, coins = 0;
    while (s.due?.length && s.paid.n < CLAIMS_PER_DAY) {
      const d = s.due.shift();
      this.wallet.add(d.n, { k: 'ledger.mission' }, { r: 'mission', once: d.once });
      s.paid.n++; n++; coins += d.n;
    }
    if (n) { this._write(); this._emit(); }
    return { n, coins };
  }

  // You picked answer a (0..2) to their question: their favour starts.
  answer(i, a) {
    const st = this.state(i);
    if (st.st !== 0 || !taskOf(this.people[i], a) || this.locked(i)) return null;
    this._set(i, { st: 1, a, n: 0 });
    if (taskOf(this.people[i], a).e === 'greet') this._callBack(taskNeed(taskOf(this.people[i], a)) + 2);
    if (!this.people[i].first) this.record('meet'); // (the square guide's ask: go and meet one of today's people)
    return taskOf(this.people[i], a);
  }
  // The favour asked now (the second one once you answered again).
  task(i) { const st = this.state(i); return st.st < 1 ? null : st.k != null ? storyOf(this.people[i].story)?.more?.[st.k] || null : st.b != null ? task2Of(this.people[i], st.a, st.b) : taskOf(this.people[i], st.a); }
  // 1 or 2: which favour is asked (0: none yet).
  step(i) { const st = this.state(i); return st.st < 1 ? 0 : st.k != null ? 3 + st.k : st.b != null ? 2 : 1; }
  // How many favours they have in all (the story line: 1, 2, or a chain of 3 or 4).
  steps(i) { const s = storyOf(this.people[i]?.story); return 1 + (s?.tasks2 ? 1 : 0) + (s?.more?.length || 0); }
  // A chain (story.more): the favour after the one asked now, once the second is asked.
  more(i) { const st = this.state(i), s = storyOf(this.people[i]?.story); return st.st === 1 && st.b != null ? s?.more?.[st.k == null ? 0 : st.k + 1] || null : null; }
  // Back with a chain's favour done: they pay for it on the spot and ask
  // the next (each favour of a chain is its own pay: the second closes the
  // person's own pay, the third and fourth are '<id>:3' and '<id>:4').
  // Returns { task, coins } or null.
  next(i, held = null) {
    const st = this.state(i), task = this.more(i), e = this.s.open[i];
    if (!task || !e || !this.ready(i, held)) return null;
    const coins = this.pay(i);
    this._giveBack(st);
    this.wallet.add(coins, { k: 'ledger.mission' }, { r: 'first', once: 'people:first:' + e.id + (st.k != null ? ':' + (st.k + 3) : '') });
    this._set(i, { st: 1, a: st.a, b: st.b, k: st.k == null ? 0 : st.k + 1, n: 0, ...(st.h ? { h: st.h } : {}), ...(st.o ? { o: st.o } : {}) });
    return { task, coins };
  }
  // What they pay at the end (known once the second favour is asked).
  // (Seoul Outing pays more the higher the person's level: STORY_PAY)
  pay(i) { return Math.round(this._pay(i) * storyPay(storyOf(this.people[i]?.story))); }
  _pay(i) {
    const st = this.state(i), p = this.people[i];
    if (st.k != null) return PEOPLE_PAY_MIN; // (a chain's third or fourth favour)
    if (st.b == null) return this.single(i) && st.st >= 1 ? PEOPLE_PAY_MIN : 0;
    const t1 = taskOf(p, st.a), t2 = task2Of(p, st.a, st.b);
    return Math.min(PEOPLE_PAY, payFor(t1, t2) + FAR_PAY * [t1, t2].filter((task) => this.isFar(i, task)).length);
  }
  // A long trip: the favour's place is over twice "near" from where they stand.
  isFar(i, task = this.task(i)) { return stretchOf(this.far, this.people[i]?.zone, task) > 2; }
  // Back with the first favour done, you picked answer b (0..2) to their
  // second question: the second favour starts.
  answer2(i, b, held = null) {
    const st = this.state(i);
    if (st.b != null || !this.ready(i, held) || !task2Of(this.people[i], st.a, b)) return null;
    this._giveBack(st);
    this._set(i, { st: 1, a: st.a, b, n: 0, ...(st.h ? { h: st.h } : {}), ...(st.o ? { o: st.o } : {}) });
    return task2Of(this.people[i], st.a, b);
  }
  // What the favour cost you (Yozi 2026-12-15: "그 음식비용 같은 건 줘야
  // 되고"): the snack you brought them, the meal, the fare. spent(i, op, n):
  // the payment (the wallet's op id) and its price; they give it back when
  // you return, as a refund of that payment: the server gives back no more
  // than was paid, once (015_wallet.sql), and the game asks for EXPENSE_MAX
  // at most. back: what the last return gave back.
  spent(i, op, n) {
    const st = this.state(i);
    if (st.st !== 1 || !op || !(n > 0)) return false;
    this._set(i, { ...st, x: [op, Math.min(EXPENSE_MAX, Math.round(n))] });
    return true;
  }
  _giveBack(st) {
    this.back = 0;
    if (!st.x || !this.wallet.refund) return;
    this.wallet.refund(st.x[1], st.x[0], { k: 'ledger.mission' });
    this.back = st.x[1];
  }
  // Is the favour done? held: what is in your hand ('food', 'coffee', ...).
  ready(i, held = null) {
    const st = this.state(i), task = this.task(i);
    if (st.st !== 1 || !task) return false;
    if (task.t === 'bring') return held === task.k || (task.k === 'coffee' && held === 'glass');
    if (task.t === 'give') return this.got(i) >= taskNeed(task);
    return st.n >= taskNeed(task);
  }
  // How far the favour asked now has come: its count, or for an errand
  // ('give') how many of the things are in your bag (this.bag(g), the game's).
  got(i) { const st = this.state(i), task = this.task(i); return task?.t === 'give' ? Math.min(taskNeed(task), this.bag?.(task.g) || 0) : st.n || 0; }

  // A favour done together (task 'with': you take them to a hair salon and
  // pick their cut, or to a restaurant and wait while they eat; the game
  // says when, game/today-people.js). going(i): that favour, while it is
  // still to do. went(i, h): done; h is the hairstyle you picked for them,
  // which they keep for the day.
  // keep: { h } the cut or { o } the outfit you picked, worn for the day.
  going(i) { const st = this.state(i), task = this.task(i); return st.st === 1 && task?.t === 'with' && st.n < taskNeed(task) ? task : null; }
  went(i, keep = null) {
    const task = this.going(i);
    if (!task) return false;
    this._set(i, { ...this.state(i), n: taskNeed(task), ...(keep?.h ? { h: keep.h } : {}), ...(keep?.o ? { o: keep.o } : {}) });
    return true;
  }

  // Something happened in the game (the old missions' events); `cat` is the
  // shop's category for a visit. Returns the people whose favour it finished.
  record(type, cat = null, target = null, info = null) {
    this._roll();
    const types = ALIAS[type] ? [type, ALIAS[type]] : [type];
    const finished = [];
    for (const p of this.list) {
      const st = this.s.open[p.i], task = st?.st === 1 && this.task(p.i);
      const kind = task && (task.t === 'with' ? WITH_COUNTS[task.w] : task.t === 'did' ? (task.e === 'at' ? 'at:' + p.story : task.e) : task.t);
      if (!task || task.t === 'bring' || task.t === 'give' || !kind || !types.includes(kind) || st.n >= taskNeed(task)) continue;
      if (task.t === 'visit' && (task.s ? task.s !== target : task.c !== cat)) continue;
      if (task.t === 'did' && task.id && task.id !== target) continue; // (this very one: a stamp stand)
      if (task.if && !fits(task.if, info)) continue; // (only where, when or what they said: core/first-steps.js)
      if (this.accept && this.accept(p, task, target) === false) continue; // (the game's own say: the stop a ride must end at)
      st.n += 1;
      if (st.n >= taskNeed(task)) finished.push(p);
    }
    if (finished.length || types.some((t) => this.list.some((p) => { const k = this.task(p.i); return k && (k.t === 'with' ? WITH_COUNTS[k.w] : k.t === 'did' ? k.e : k.t) === t; }))) { this._write(); this._emit(); }
    return finished;
  }

  // Is someone asking me to press this stamp, and I haven't yet?
  asksStamp(id) { return this.people.some((p) => { const st = this.state(p.i), task = st.st === 1 && this.task(p.i); return task?.e === 'stamp' && task.id === id && st.n < taskNeed(task); }); }
  // A fish that was not what someone asked for only by its stars (the place
  // and the hour were right): who asked, or null.
  tooFewStars(info) {
    return this.people.find((p) => {
      const st = this.state(p.i), task = st.st === 1 && this.task(p.i), c = task?.e === 'catch' && task.if;
      return !!c?.star && st.n < taskNeed(task) && !fits(c, info) && fits({ ...c, star: 0 }, info);
    }) || null;
  }

  // Give up on someone (Yozi 2026-12-15): their favours end for the day,
  // with no pay (st 3; not "done", so the day is not all done either).
  giveUp(i) {
    const st = this.state(i);
    if (st.st !== 1) return false;
    this._set(i, { st: 3, a: st.a, ...(st.b != null ? { b: st.b } : {}), n: 0, ...(st.h ? { h: st.h } : {}), ...(st.o ? { o: st.o } : {}) });
    return true;
  }
  gaveUp(i) { return this.state(i).st === 3; }

  // You came back with the second favour done and picked goodbye f: they pay.
  // Returns the coins (0 if not ready or already paid).
  finish(i, f, held = null) {
    const st = this.state(i);
    if ((st.b == null && !this.single(i)) || !this.ready(i, held) || this.more(i)) return 0;
    const coins = this.pay(i);
    this._giveBack(st);
    this._set(i, { a: st.a, ...(st.b != null ? { b: st.b } : {}), ...(st.k != null ? { k: st.k } : {}), n: st.n, ...(st.h ? { h: st.h } : {}), ...(st.o ? { o: st.o } : {}), st: 2, f });
    const e = this.s.open[i], s = this.s;
    if (e.old != null) this.wallet.add(coins, { k: 'ledger.mission' }, { r: 'mission', once: 'people:' + s.day + ':' + e.old }); // (met before the line: paid as that day's)
    else if (storyOf(e.id)?.first) {
      // (a guide to the game, not a daily mission, Yozi 2026-12-15: paid on the spot every time,
      // under its own server rule 'first', each person once per account, outside the day's six pays)
      this.wallet.add(coins, { k: 'ledger.mission' }, { r: 'first', once: 'people:first:' + e.id + (st.k != null ? ':' + (st.k + 3) : '') });
      if (storyOf(e.id).again) (s.ag ||= []).push(e.id);
      if (this._firsts() + this._agains()) this.list = null; // the next one comes right away
    } else { (s.due ||= []).push({ once: 'people:' + e.id + ':' + e.r, n: coins }); (s.got ||= []).push(e.id); }
    this._write();
    this._emit();
    return coins;
  }

  // The story line (core/first-steps.js): one favour only; held back until
  // your level (this.level(): a number, or null while the game has none).
  single(i) { return !storyOf(this.people[i]?.story)?.tasks2; }
  locked(i) { const lv = this.level?.(), p = this.people[i]; return !!p?.first && lv != null && (p.lv || 0) > lv && this.state(i).st === 0; }
  // Where they are now: { zone, off, in (a shop's id), near (a landmark type) };
  // after the first favour some have gone ahead (at2).
  where(i) {
    const p = this.people[i], s = storyOf(p?.story), e = this.s.open[i];
    if (!p || !e) return null;
    // (gone ahead as soon as the first favour is done: you meet them there)
    const ahead = e.b != null || e.st === 2 || (e.st === 1 && e.n >= taskNeed(s?.tasks[0]));
    if (s?.room && ahead) return { zone: p.zone, off: p.off, in: s.room.id, place: s.place }; // (in the park you enter: beside what they asked you to see)
    if (s?.at2 && ahead) return { zone: s.at2, off: p.off };
    if (s?.place && ((ahead && s.pt2) || s.pt)) return { zone: p.zone, off: p.off, pt: (ahead && s.pt2) || s.pt, place: s.place };
    return { zone: p.zone, off: p.off, in: s?.in || null, near: s?.near || null, by: s?.by || null };
  }
  // Their own spot in a room they are in, [x, z]: from the time they ask
  // (seen in there, it is them you find), and for good once it is done.
  spotIn(i, room) {
    const r = storyOf(this.people[i]?.story)?.room, st = this.s.open[i]?.st;
    return r?.id === room && (st === 1 || st === 2) ? r.at : null;
  }
  // Some of the story line's people you finished with stand at their places
  // again (done, nothing to ask), to be greeted.
  _callBack(n) {
    const s = this.s, here = new Set(s.open.map((e) => e.id)), mine = this.people.findIndex((p) => storyOf(p.story)?.tasks[0]?.e === 'greet');
    const me = FIRST.find((x) => x.id === this.people[mine]?.story)?.name?.[0];
    // (someone finished earlier today is still on the list: they stay; someone unfinished is not asked)
    const before = FIRST.slice(0, Math.max(0, s.f - 1)).filter((f) => !f.in && f.name?.[0] !== me && (!here.has(f.id) || s.open.find((e) => e.id === f.id).st === 2));
    for (const f of this._shuffled(before.map((x) => x.id), 'back').slice(0, n)) {
      const e = s.open.find((x) => x.id === f);
      if (e) { e.back = 1; continue; }
      this._letIn(storyOf(f));
      Object.assign(s.open[s.open.length - 1], { st: 2, a: 0, back: 1 });
    }
    this.list = null;
    this._write();
  }
  // Saying hello again to someone of the story line you finished with
  // (the last one's ask): each person counts once.
  greet(id) {
    this._roll();
    let hit = false;
    for (const p of this.list) {
      const st = this.s.open[p.i], task = st?.st === 1 && this.task(p.i);
      if (!task || task.t !== 'did' || task.e !== 'greet' || p.story === id || (st.g || []).includes(id) || st.n >= taskNeed(task)) continue;
      st.g = [...(st.g || []), id];
      st.n += 1;
      hit = true;
    }
    if (hit) { this._write(); this._emit(); }
    return hit;
  }
  // Is their pay handed over by the square guide (today's people) or by themselves?
  atGuide(i) { const e = this.s.open[i]; return !!e && e.old == null && !storyOf(e.id)?.first; }
  // Seoul's first steps: [finished, all].
  firstIds() { return FIRST.map((f) => f.id); } // (the story line in order: tests)
  firstCount() { this._roll(); return [Math.max(0, this.s.f - this.s.open.filter((e) => storyOf(e.id)?.first && !storyOf(e.id).again && e.st !== 2).length), FIRST.length]; }
  onChange(f) { this.listeners.push(f); }
  _emit() { this.listeners.forEach((f) => f()); }
}
