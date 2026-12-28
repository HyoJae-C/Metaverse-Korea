// The dalgona handcart beside Seongsu Square, where a new player starts (Yozi
// 2026-12-29): where it stands and what it is called. No three.js here:
// game/dalgona-cart.js puts it on the street, core/dalgona-cart-model.js draws
// it, ui/dalgona-ui.js is the game itself.
import { PEOPLE_K } from './world-scale.js';

// The middle of the cart; its counter faces +z turned by ry (to the start
// point), on the north side of the square, clear of its notice boards.
export const CART_SPOT = { x: -9.2, z: 37.2, ry: 0.75 };
// In the cart's own metres.
export const CART = { hx: 0.8, hz: 0.42 };
export const CART_SELLER = { x: 0, z: -0.78 };
export const CART_STAND = { x: -0.25, z: 1.15 }; // where you stand to play
export const LOW_TABLE = { x: 1.55, z: 0.95, hx: 0.3, hz: 0.22 }; // the kids' (one each side of it)
export const CART_KIDS = [{ x: 1.0, z: 0.95, ry: Math.PI / 2 }, { x: 2.1, z: 0.95, ry: -Math.PI / 2 }];

export function cartPoint(x, z, s = CART_SPOT) {
  const c = Math.cos(s.ry) * PEOPLE_K, n = Math.sin(s.ry) * PEOPLE_K;
  return { x: s.x + x * c + z * n, z: s.z - x * n + z * c };
}
const box = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, z]) => { const p = cartPoint(x, z); return [p.x, p.z]; });
// What you can't walk through: the cart, and the kids at their table.
export const cartFootprints = () => [box(-CART.hx, -CART.hz, CART.hx, CART.hz), box(0.85, LOW_TABLE.z - 0.3, 2.25, LOW_TABLE.z + 0.3)];
// No tree on it, nor where people stand (core/world.js: [x, z, r]).
export const cartClear = () => { const p = cartPoint(0.6, 0.4); return [p.x, p.z, 3.2 * PEOPLE_K]; };

export const CART_NAME = { en: 'Dalgona', ko: '달고나 뽑기', ja: 'タルゴナ', zh: '椪糖', es: 'Dalgona', fr: 'Dalgona', pt: 'Dalgona', id: 'Dalgona', th: 'ทัลโกนา', vi: 'Dalgona', ar: 'دالغونا' };
export const CART_SELLER_NAME = { en: 'Dalgona grandpa', ko: '달고나 할아버지', ja: 'タルゴナのおじいさん', zh: '椪糖爷爷', es: 'Abuelo del dalgona', fr: 'Papi dalgona', pt: 'Vovô do dalgona', id: 'Kakek dalgona', th: 'คุณปู่ทัลโกนา', vi: 'Ông bán dalgona', ar: 'جدّ الدالغونا' };
export const CART_PLAY = { en: 'Play dalgona', ko: '달고나 뽑기', ja: 'タルゴナ型抜きをする', zh: '玩椪糖抠形', es: 'Jugar al dalgona', fr: 'Jouer au dalgona', pt: 'Jogar dalgona', id: 'Main dalgona', th: 'เล่นทัลโกนา', vi: 'Chơi dalgona', ar: 'العب دالغونا' };
// (as the other sellers' lines: Korean, how it sounds, what it means)
export const CART_HI = [
  ['달고나 뽑기 하고 가!', 'dalgona ppopgi hago ga!', 'Come and try dalgona!'],
  ['살살 긁어야 안 깨져!', 'salsal geulgeoya an kkaejyeo!', 'Scratch gently or it breaks!'],
  ['다섯 개 다 뽑으면 선물 있어!', 'daseot gae da ppobeumyeon seonmul isseo!', 'Get all five and there is a gift!'],
];
export const CART_BRAVO = ['잘 뽑았네!', 'jal ppobanne!', 'Nicely done!'];
