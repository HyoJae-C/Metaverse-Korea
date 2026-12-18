// Modu Archery Range (모두 활터), a made-up 국궁 range at the foot of
// Inwangsan by Sajik-ro (core/archery-site.js), in the Gyeongbokgung
// district's map: its landmark, its name on the map, the grass of the range
// and a footpath up to it from Sajik-ro.
//
// Real: the spot is near Hwanghakjeong (황학정, Sajik-dong), Seoul's best-known
// archery range, and real ranges shoot 145 m. Made up (the landmark's `why`
// says so): this range itself, its name, its look and the path.
//
// Run after build-gyeongbokgung.mjs and build-north-wall.mjs (they rewrite
// the map), then build-closed.mjs (the land round it opens):
//   node scripts/build-archery.mjs && node scripts/build-closed.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { toGame } from '../src/core/seoul-grid.js';
import { ARCHERY_SPOT, FIELD, PATH_X } from '../src/core/archery-site.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const R = path.join(root, 'public', 'regions', 'another-seoul');
const MAP = path.join(R, 'districts', 'gyeongbokgung.json');
const readJson = (f) => JSON.parse(readFileSync(f, 'utf8'));
const region = readJson(path.join(R, 'region.json'));
const map = readJson(MAP);
const off = region.districts.find((d) => d.id === 'gyeongbokgung').offset;
const r1 = (v) => Math.round(v * 10) / 10;
for (const k of ['pois', 'landmarks', 'areas', 'roads']) map[k] = (map[k] || []).filter((it) => !it.ar);

const [gx, gz] = toGame(ARCHERY_SPOT.lat, ARCHERY_SPOT.lon);
const x = r1(gx - off[0]), z = r1(gz - off[1]);
const why = 'made up: a 국궁 range of our own near the real Hwanghakjeong (황학정, Sajik-dong), not a copy of it (Yozi 2026-12-18); flat ground at the foot of Inwangsan, shooting north (the city wall is close to the west)';
const name = { ko: '모두 활터', en: 'Modu Archery Range', ja: 'モドゥ弓道場', zh: '模度射箭场' };
map.landmarks.push({ type: 'archery', x, z, ry: 0, clear: 4, label: name, ar: 1, why, real: [ARCHERY_SPOT.lat, ARCHERY_SPOT.lon] });
map.pois.push({ kind: 'landmark', x, z: r1(z + FIELD.z0 / 2), name, ar: 1 });
map.areas.push({ k: 'grass', p: [[x + FIELD.x0, z + FIELD.z0], [x + FIELD.x1, z + FIELD.z0], [x + FIELD.x1, z + FIELD.z1], [x + FIELD.x0, z + FIELD.z1]], ar: 1 });
// The footpath: from Sajik-ro's north kerb straight up to the range.
const sajik = map.roads.find((r) => r.n?.en?.startsWith('Sajik-ro'));
const [a] = sajik.p;
if (Math.abs(a[0] - x - PATH_X) > 6) throw new Error('Sajik-ro no longer starts by the range');
const kerb = a[1] - sajik.w / 2;
map.roads.push({ k: 'walk', w: 3, p: [[r1(x + PATH_X), r1(kerb)], [r1(x + PATH_X), r1(z + 1)]], ar: 1, n: { ko: '활터길', en: 'Hwalteo-gil' }, approx: 1, why: 'made up: the way up to the range' });
// Nothing else may stand on the range.
const box = [x + FIELD.x0, z + FIELD.z0, x + FIELD.x1, z + FIELD.z1];
const inBox = ([px, pz]) => px > box[0] && px < box[2] && pz > box[1] && pz < box[3];
for (const k of ['buildings', 'blockers']) for (const it of map[k]) if ((it.p || []).some(inBox)) throw new Error(`the range stands on a ${k} item`);
const pretty = (o) => JSON.stringify(o, null, 2).replace(/\[\s*([^\[\]{}]*?)\s*\]/g, (m, body) => '[' + body.split(/,\s*/).join(', ') + ']'); // (the file's layout, as build-north-wall.mjs writes it)
writeFileSync(MAP, pretty(map) + '\n');
console.log(`archery range at district (${x}, ${z}), path ${r1(kerb - (z + 1))} m from Sajik-ro`);
