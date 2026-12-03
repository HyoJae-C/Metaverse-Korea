import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// The operators' tunnel (core/tunnel.js, game/tunnel.js): "/땅굴 <place>"
// digs down where the operator stands and up at the place typed.
const { TUNNEL, tunnelCode, findPlace, travelSecs, sinkAt, riseAt, tunnelMsg, parseTunnelMsg } = await import('../src/core/tunnel.js');

test('chat code: /땅굴 <place>, /tunnel <place>', () => {
  assert.deepEqual(tunnelCode('땅굴 경복궁'), { query: '경복궁' });
  assert.deepEqual(tunnelCode(' Tunnel  Seoul Forest '), { query: 'Seoul Forest' });
  assert.deepEqual(tunnelCode('땅굴'), { query: '' });
  assert.equal(tunnelCode('땅굴파기'), null);
  assert.equal(tunnelCode('헬기'), null);
  assert.equal(tunnelCode(null), null);
});

const SRC = {
  districts: [{ id: 'seongsu', name: { en: 'Seongsu', ko: '성수' }, x: 0, z: 0 }, { id: 'gangnam', name: { en: 'Gangnam', ko: '강남' }, x: 900, z: 2000 }],
  landmarks: [{ name: { en: '63 Building', ko: '63빌딩' }, also: ['육삼빌딩'], x: -2000, z: 900 }, { name: { en: 'Bosingak Bell Pavilion', ko: '보신각' }, also: ['종각'], x: -1500, z: -700 }],
  stations: [{ name: { en: 'Seongsu Station', ko: '성수역' }, x: 12, z: 5 }, { name: { en: 'Gangnam Station', ko: '강남역' }, x: 880, z: 2010 }],
  zones: [{ id: 'A-1', name: { en: 'Station Square', ko: '역 광장' }, x: 30, z: 30 }],
  stores: [{ name: { en: 'Seongsu Bakery', ko: '성수 베이커리' }, x: 50, z: 60 }, { name: { en: 'Moon Tarot', ko: '달빛 타로' }, x: 70, z: -40 }],
};

test('the place typed: whole names first, then districts before stations and shops', () => {
  assert.equal(findPlace('성수', SRC).kind, 'district');
  assert.deepEqual(findPlace('성수역', SRC), { kind: 'station', x: 12, z: 5, name: SRC.stations[0].name });
  assert.equal(findPlace('gangnam station', SRC).x, 880);
  assert.equal(findPlace('종각', SRC).name.ko, '보신각');
  assert.equal(findPlace('63', SRC).kind, 'landmark');
  assert.equal(findPlace('a-1', SRC).kind, 'zone');
  assert.equal(findPlace('타로', SRC).name.en, 'Moon Tarot');
  assert.equal(findPlace('베이커리', SRC).kind, 'store');
  assert.equal(findPlace('없는곳', SRC), null);
  assert.equal(findPlace('', SRC), null);
});

test('a name typed with 역 / 동 on the end still finds the place without it', () => {
  const noStations = { ...SRC, stations: [] };
  assert.equal(findPlace('강남역', noStations).kind, 'district');
  assert.equal(findPlace('성수동', SRC).kind, 'district');
});

test('"x z" is that spot in metres', () => {
  assert.deepEqual(findPlace('120 -340', SRC), { kind: 'spot', x: 120, z: -340, name: { en: '120, -340' } });
  assert.equal(findPlace('12.5,7', {}).x, 12.5);
});

test('the dig: down out of sight, a few seconds under, up to the ground again', () => {
  assert.equal(sinkAt(0), 0);
  assert.equal(sinkAt(TUNNEL.dig), TUNNEL.depth);
  assert.equal(riseAt(0), TUNNEL.depth);
  assert.equal(riseAt(TUNNEL.rise), 0);
  for (let t = 0.1; t < TUNNEL.dig; t += 0.1) assert.ok(sinkAt(t) >= sinkAt(t - 0.1));
  assert.ok(TUNNEL.depth > 1.9, 'deeper than a person is tall');
  assert.equal(travelSecs(0), TUNNEL.minTravel);
  assert.equal(travelSecs(1e6), TUNNEL.maxTravel);
  assert.ok(travelSecs(900) > travelSecs(100));
});

test('the message to the people near an end', () => {
  assert.equal(tunnelMsg('in', 12.34, -5.67), 'tn:in:12.3:-5.7');
  assert.deepEqual(parseTunnelMsg('tn:out:-1200:33.5'), { verb: 'out', x: -1200, z: 33.5 });
  assert.equal(parseTunnelMsg('tn:up:1:2'), null);
  assert.equal(parseTunnelMsg('heli:join:abc'), null);
  assert.equal(parseTunnelMsg('tn:in:1e9:2'), null);
});

test('main.js loads the tunnel only when used, and operators only', () => {
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  assert.match(main, /import\('\.\/game\/tunnel\.js'\)/);
  assert.doesNotMatch(main, /from '\.\/game\/tunnel\.js'/);
  const game = readFileSync(new URL('../src/game/tunnel.js', import.meta.url), 'utf8');
  assert.match(game, /rpc\('am_operator'\)/);
  assert.match(game, /if \(!k \|\| !\(await isOperator\(\)\)\) return false;/);
});
