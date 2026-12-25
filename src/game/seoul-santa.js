// Christmas night 2026: Santa's sleigh crosses Seoul's sky (Yozi 2026-12-25,
// "오늘 당일" event). Two short passes after the drone show, 23:48 and 23:56 KST
// on 25 December, by the shared clock, so everyone looks up at once. The
// sleigh, reindeer and gold dust are Rovaniemi's (core/arctic-santa.js); here
// the path is drawn in front of each player as the pass begins, wherever they
// stand, so nobody misses it. Downloaded by main.js only around those times
// (or with ?santasky=1, a pass every 45 seconds, for testing).
import * as THREE from 'three';
import { createSantaFlight } from '../core/arctic-santa.js';

export const PASSES = [Date.UTC(2026, 11, 25, 14, 48), Date.UTC(2026, 11, 25, 14, 56)]; // 23:48, 23:56 KST
export const FLIGHT = 30; // seconds
export const HO = 13; // seconds in: about overhead, his greeting
export const END = PASSES[PASSES.length - 1] + FLIGHT * 1000;
const TEST_FROM = Date.now() + 8000;

const TEXT = {
  look: { en: '🎅 Look up! Santa\'s sleigh is flying over Seoul!', ko: '🎅 하늘을 봐! 산타 썰매가 서울 하늘을 지나가!', ja: '🎅 空を見て！サンタのソリがソウルの空を飛んでいる！', zh: '🎅 抬头看！圣诞老人的雪橇正飞过首尔上空！', hant: '🎅 抬頭看！聖誕老人的雪橇正飛過首爾上空！' },
  ho: { en: '🎅 Ho ho ho! Merry Christmas, Seoul!', ko: '🎅 호호호! 메리 크리스마스, 서울!', ja: '🎅 ホッホッホー！メリークリスマス、ソウル！', zh: '🎅 呵呵呵！首尔，圣诞快乐！', hant: '🎅 呵呵呵！首爾，聖誕快樂！' },
};
const say = (k, lang) => { const d = TEXT[k], l = String(lang || 'en'); return d[l] || d[l.split('-')[0]] || d.en; };

// Seconds into a pass at `now`, with that pass's start, or null.
export function passAt(now, test = false) {
  if (test) { const t = ((now - TEST_FROM) / 1000) % 45; return now >= TEST_FROM && t < FLIGHT ? { t, start: Math.floor((now - TEST_FROM) / 45e3) } : null; }
  for (const s of PASSES) { const t = (now - s) / 1000; if (t >= 0 && t < FLIGHT) return { t, start: s }; }
  return null;
}

// scene, me() → the player's position, camera, sfx() → the game's sounds,
// toast(text, ms), lang(), light: a plain phone.
export function createSeoulSanta({ scene, me, camera, sfx, toast, lang, light = false, test = false }) {
  let way = null, pass = null, bells = null, said = null, shown = null;
  const clips = {};
  const ctx = () => { const s = sfx(); return (s?.on !== false && s?._ctx?.()) || null; };
  const clip = (name) => clips[name] ??= (async () => (await ctx()).decodeAudioData(await (await fetch(`${import.meta.env.BASE_URL}audio/sfx/${name}.mp3`)).arrayBuffer()))().catch(() => null);
  function play(name, loud, loop = 0) {
    const c = ctx(); if (!c) return null;
    const g = c.createGain(), h = { g, off: false, src: null }; g.gain.value = loud; g.connect(c.destination);
    clip(name).then((b) => { if (!b || h.off) return; const q = h.src = c.createBufferSource(); q.buffer = b; if (loop) { q.loop = true; q.loopStart = 0.05; q.loopEnd = 0.05 + loop; } q.connect(g); q.start(0, 0.05); });
    return h;
  }
  const stopBells = () => { if (!bells) return; bells.off = true; try { bells.src?.stop(); } catch { /* not begun */ } bells.g.disconnect(); bells = null; };

  // A path across the view, 55 m ahead: in low from the left, highest over the
  // middle, up and away to the right.
  function drawWay() {
    const p = me(), f = new THREE.Vector3(); camera.getWorldDirection(f); f.y = 0;
    if (f.lengthSq() < 1e-6) f.set(0, 0, -1); f.normalize();
    const r = new THREE.Vector3(-f.z, 0, f.x), y = p.y;
    const at = (side, ahead, up) => new THREE.Vector3(p.x + r.x * side + f.x * ahead, y + up, p.z + r.z * side + f.z * ahead);
    return new THREE.CatmullRomCurve3([at(-190, 120, 30), at(-110, 75, 34), at(-40, 55, 38), at(20, 55, 42), at(80, 70, 50), at(150, 110, 68), at(260, 180, 105)], false, 'centripetal');
  }
  const along = (t) => { const k = Math.min(1, Math.max(0, t / FLIGHT)); return 0.06 * k + 0.94 * k ** 1.15; };
  const flight = createSantaFlight(scene, {
    light, flight: FLIGHT, scale: 2.6,
    at: () => (pass ? pass.t : null),
    spot: (t, out = new THREE.Vector3()) => way.getPointAt(along(t), out),
  });

  return {
    // street: out on the streets (not inside, not on the map).
    tick(street) {
      const now = Date.now(), q = street ? passAt(now, test) : null;
      if (!q) { if (pass) { pass = null; way = null; flight.tick(now); } stopBells(); return; }
      if (!pass || pass.start !== q.start) way = drawWay();
      pass = q; flight.tick(now);
      if (shown !== q.start) { shown = q.start; toast(say('look', lang()), 7000); }
      const c = ctx();
      if (!c) stopBells(); else { bells ??= play('sleigh-bells', 0, 16 / 3); clip('santa-hohoho'); bells.g.gain.value = 0.35 * Math.min(1, q.t / 3) * Math.min(1, (FLIGHT - q.t) / 4) * (1 - Math.abs(q.t - HO) / FLIGHT); }
      if (q.t >= HO && q.t < HO + 4 && said !== q.start) { said = q.start; play('santa-hohoho', 0.9); toast(say('ho', lang()), 5000); }
    },
    done: () => !test && Date.now() > END,
  };
}
