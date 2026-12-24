// The clubs of Itaewon are dressed for Christmas (game/xmas-clubs.js) from
// 8 December until Finland closes, 20:00 on the 31st in Korea (Yozi 12-25).
// ?xmas=2: any day.
import { xmasPhase } from './xmas-trees.js';
import { arcticOpen } from './arctic.js';

const force = Number(new URLSearchParams(globalThis.location?.search || '').get('xmas')) || null;
export const clubXmas = (now = Date.now()) => force === 2 || (xmasPhase(now) === 2 && arcticOpen(now));
