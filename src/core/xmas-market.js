// Christmas markets (크리스마스 마켓): wooden booths, a big lit tree and a
// reindeer carousel, out only for a few weeks in December, as Seoul's own
// are (Yozi 2026-12-03: Gwanghwamun and Jamsil both). No three.js here:
// game/xmas-market.js puts a market on the street, core/xmas-market-model.js
// draws it (downloaded the first time you come near one that is open).
//
// Gwanghwamun: the real "Gwanghwamun Market" of the Seoul Winter Festa
// (2025: Dec 12 to 31, 17:30 to 21:30, a "Santa Village" of European-style
// booths with a free Rudolph carousel). Its booths here are made up: the
// square's north half has the lion dance and the tightrope (main.js
// makePalaceShow), so the market fills the square between King Sejong's and
// Admiral Yi's statues. Jamsil: below.
import { gameHour } from './show-clock.js';

// The gyeongbokgung district's offset (region.json): its metres are
// Gwanghwamun Gate at (0, 0), x east, z south. The square is x -34..34, z 26..138.
const GB = [-1741, -871];
const gb = (x, z) => [GB[0] + x, GB[1] + z];
// The songpa district's offset (region.json), and its World Park lawn's
// slant: along it (east, a little north) and across it (south) in its metres.
const SP = [438, 771];
const sp = (x, z) => [SP[0] + x, SP[1] + z];
const ACROSS = [0.33, 0.944];
const STRIP_RY = Math.atan2(ACROSS[0], ACROSS[1]); // a booth whose counter faces across the lawn, south (its width along the lawn)
const strip = (x, z, o) => sp(x + ACROSS[0] * o, z + ACROSS[1] * o); // o metres across the lawn from its middle line

// A booth's own metres: 3 m wide along x, its counter facing +z (the
// customers stand there), its seller inside behind the counter.
export const BOOTH = { w: 3, d: 2.2, wall: 2.3, peak: 3.3 };
export const BOOTH_SELLER_Z = -0.25;
export const BOOTH_BUY_Z = 1.75;

// Each site: dates (Seoul calendar, [month, day] from the first day to the
// last, inclusive), its booths [x, z, ry] in world metres, the tree and the
// carousel. ry turns a booth so its counter faces the lane down the middle.
const ROW = [78, 84.5, 91, 97.5, 104]; // booth z on each side, between the statues (74.3 and 108.5)
export const MARKET_SITES = [
  {
    id: 'gwanghwamun',
    from: [12, 12], until: [12, 31],
    at: gb(0, 91), // its middle (distances are from here)
    booths: [
      ...ROW.map((z) => [...gb(-24, z), Math.PI / 2]), // the west row, facing east
      ...ROW.map((z) => [...gb(24, z), -Math.PI / 2]), // the east row, facing west
    ],
    tree: { at: gb(-11, 91), h: 8 }, // (a landmark, not 1/4: you see it from Cheonggye Plaza)
    carousel: { at: gb(12, 82), r: 3.4 }, // (north of Gwanghwamun station's exit 2, at (13, 94.6))
    arches: [[...gb(0, 79), 0], [...gb(0, 103), Math.PI]], // the market's name over each end of the lane (clear of the statues' pedestals)
    name: { en: 'Gwanghwamun Christmas Market', ko: '광화문 크리스마스 마켓', ja: '光化門クリスマスマーケット', zh: '光化门圣诞市集' },
  },
  {
    // Jamsil: the real one is on the lawn east of the tower (World Park),
    // 2025-11-20 to 2026-01-04 (a 13 m tree, a two-storey carousel). Here
    // on songpa.json's "world-park" lawn, a slanting strip 14.5 to 24 m
    // wide between HANEUL MALL and Jamsil-ro: the tree at its west end
    // (clear of Modu Sky's door at the tower's south-east face), four
    // booths each side of the carousel. No brand names.
    id: 'jamsil',
    from: [11, 20], until: [1, 4],
    at: sp(640, 111),
    booths: [
      ...[[632, 115], [635.3, 113.5], [652.5, 105.5], [655.8, 104.1]].map(([x, z]) => [...strip(x, z, -4.6), STRIP_RY]), // the north row, facing south
      ...[[632, 115], [635.3, 113.5], [652.5, 105.5], [655.8, 104.1]].map(([x, z]) => [...strip(x, z, 4.6), STRIP_RY - Math.PI]), // the south row, facing north
    ],
    tree: { at: sp(625, 116.5), h: 9 },
    carousel: { at: sp(645, 109), r: 3.4 },
    arches: [],
    name: { en: 'Jamsil Christmas Market', ko: '잠실 크리스마스 마켓', ja: '蚕室クリスマスマーケット', zh: '蚕室圣诞市集' },
  },
];

// The day in Seoul as [month, day].
const seoulDate = (ms) => { const d = new Date(ms + 9 * 3600e3); return [d.getUTCMonth() + 1, d.getUTCDate()]; };
// Is it market season at this site (the booths stand, day and night)?
export function marketSeason(site, ms = Date.now()) {
  const [m, d] = seoulDate(ms), k = m * 100 + d;
  const a = site.from[0] * 100 + site.from[1], b = site.until[0] * 100 + site.until[1];
  return a <= b ? k >= a && k <= b : k >= a || k <= b; // (a market over New Year: Dec to Jan)
}
// Open (sellers in, lights on, the carousel turning) from the game's sunset
// to ten at night on its clock (the real one shuts at 21:30): about 40
// minutes of each three-hour game day.
export const OPEN_FROM = 16.5, OPEN_UNTIL = 22;
export const marketOpenHour = (ms = Date.now()) => { const h = gameHour(ms); return h >= OPEN_FROM && h < OPEN_UNTIL; };
