import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ALL, FACES, GROUP_MAX, Inbox, LocalFriends, ME, NO_FACE, ONLINE_MS, STATUS_MAX, cleanRoomName, cleanStatus, cmpId, convKey, cleanBody, faceOf, isRoom, roomKey, whereIs } from '../src/core/friends.js';

const memory = () => {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)) };
};

test('a message belongs to the friend I talk with, or to All friends', () => {
  assert.equal(convKey({ from: 'a', to: 'b' }, 'a'), 'b');
  assert.equal(convKey({ from: 'b', to: 'a' }, 'a'), 'b');
  assert.equal(convKey({ from: 'b', to: null }, 'a'), ALL);
  assert.equal(cleanBody('  hi\nthere  '), 'hi there');
  assert.equal(cleanBody('x'.repeat(300)).length, 200);
});

test('inbox merges history and live messages once, oldest first, and counts unread', () => {
  const box = new Inbox('me');
  box.add([{ id: 2, from: 'f', to: 'me', body: 'b', at: '2026-01-01T00:00:02Z' }]);
  box.add({ id: 1, from: 'me', to: 'f', body: 'a', at: '2026-01-01T00:00:01Z' });
  assert.equal(box.add({ id: 2, from: 'f', to: 'me', body: 'b', at: '2026-01-01T00:00:02Z' }).length, 0);
  assert.deepEqual(box.messages('f').map((m) => m.id), [1, 2]);
  assert.equal(box.unread('f'), 1); // my own line is never unread
  const marks = box.markRead('f');
  assert.equal(box.unread('f'), 0);
  const again = new Inbox('me', marks);
  again.add({ id: 2, from: 'f', to: 'me', body: 'b', at: '2026-01-01T00:00:02Z' });
  again.add({ id: 3, from: 'g', to: null, body: 'c', at: '2026-01-01T00:00:03Z' });
  assert.equal(again.unread('f'), 0);
  assert.equal(again.totalUnread(), 1);
});

test('local friends: request, accept, chat; All friends takes no new messages', async () => {
  const storage = memory();
  const a = new LocalFriends('A', 'Mina', storage);
  const b = new LocalFriends('B', 'Joon', storage);
  const c = new LocalFriends('C', 'Sora', storage);
  assert.equal(await a.add('nobody'), 'notfound');
  assert.equal(await a.add('mina'), 'self');
  assert.equal(await a.add('joon'), 'requested');
  assert.deepEqual((await b.list()).incoming, [{ uid: 'A', name: 'Mina' }]);
  assert.equal((await a.send('B', 'hi')).error, 'notfriend'); // not until accepted
  assert.equal(await b.accept('A'), 'friends');
  assert.deepEqual((await a.list()).friends, [{ uid: 'B', name: 'Joon' }]);

  assert.ok((await a.send('B', 'hello')).message);
  assert.ok((await b.send('A', 'hey!')).message);
  assert.equal((await a.send(ALL, 'to all my friends')).error, 'closed'); // (group rooms instead, 113 SQL)
  assert.deepEqual((await b.history('A')).map((m) => m.body), ['hello', 'hey!']);
  // Not a friend: can't read the chat.
  assert.deepEqual(await c.history('A'), []);

  // Unfriend hides the chat on both sides.
  assert.equal(await b.remove('A'), 'ok');
  assert.deepEqual(await a.history('B'), []);
  assert.deepEqual((await a.list()).friends, []);
  for (const x of [a, b, c]) x.close();
});

test('a friend request sender is placed as the screen sees it', () => {
  const me = { x: 0, z: 0 }, ahead = { x: 0, z: -1 }; // camera looking down -z
  assert.deepEqual(whereIs(me, { x: 1, z: 2 }, ahead), { m: 2, dir: 'near' });
  assert.deepEqual(whereIs(me, { x: 0, z: -10 }, ahead), { m: 10, dir: 'ahead' });
  assert.deepEqual(whereIs(me, { x: 0, z: 12 }, ahead), { m: 12, dir: 'behind' });
  assert.deepEqual(whereIs(me, { x: 8, z: -1 }, ahead), { m: 8, dir: 'right' });
  assert.deepEqual(whereIs(me, { x: -8, z: 1 }, ahead), { m: 8, dir: 'left' });
  // Turned to face +x: what was on the right is now ahead.
  assert.equal(whereIs(me, { x: 8, z: 0 }, { x: 3, z: 0 }).dir, 'ahead');
  assert.equal(whereIs(me, { x: 0, z: 8 }, { x: 1, z: 0 }).dir, 'right');
});

test('local friends: online friends show a dot unless they hide it', async () => {
  const storage = memory();
  const a = new LocalFriends('A', 'Mina', storage);
  const b = new LocalFriends('B', 'Joon', storage);
  const c = new LocalFriends('C', 'Sora', storage);
  await a.add('Joon'); await b.add('Mina');
  await a.add('Sora'); // only asked: not friends yet
  const t0 = 1_000_000;
  b.touch(t0); c.touch(t0);
  let r = await a.online(t0 + 1000);
  assert.deepEqual([...r.online], ['B']); // Sora isn't a friend yet
  assert.equal(r.shown, true); // on by default
  assert.equal((await a.online(t0 + ONLINE_MS + 1)).online.size, 0); // gone quiet: offline
  b.touch(t0 + 2000);
  assert.deepEqual((await b.setShown(false)), { shown: false });
  r = await a.online(t0 + 3000);
  assert.equal(r.online.size, 0); // Joon hid it
  assert.equal((await b.online(t0 + 3000)).shown, false);
  assert.deepEqual([...(await b.online(t0 + 3000)).online], ['A']); // hiding mine still shows theirs
  await b.setShown(true);
  assert.deepEqual([...(await a.online(t0 + 4000)).online], ['B']);
  b.touch(t0 + 5000, true); // no input for 30 min: away (yellow), not online
  r = await a.online(t0 + 6000);
  assert.deepEqual([[...r.online], [...r.away]], [[], ['B']]);
  for (const x of [a, b, c]) x.close();
});

test('profile faces: a fixed free set, kept as keys, shown to friends (110 SQL)', async () => {
  assert.equal(Object.keys(FACES).length, 16);
  assert.equal(faceOf('bear'), '🐻');
  assert.equal(faceOf(null), NO_FACE);
  assert.equal(faceOf('toString'), NO_FACE); // only the set's own keys
  // The server allows exactly the same keys.
  const sql = readFileSync(new URL('../supabase/110_profile_faces.sql', import.meta.url), 'utf8');
  const keys = sql.match(/array\[([^\]]+)\]/)[1].match(/'([a-z]+)'/g).map((k) => k.slice(1, -1));
  assert.deepEqual(keys, Object.keys(FACES));

  const store = memory();
  const a = new LocalFriends('a', 'Ann', store), b = new LocalFriends('b', 'Bo', store);
  assert.equal(await a.myFace(), null);
  await a.add('Bo'); await b.add('Ann');
  assert.equal(await a.setFace('rabbit'), 'ok');
  assert.equal(await a.setFace('unicorn'), 'invalid');
  assert.equal(await a.myFace(), 'rabbit');
  const seen = await b.list();
  assert.equal(seen.friends[0].face, 'rabbit');
  assert.equal(faceOf((await a.list()).friends[0].face), NO_FACE); // Bo hasn't picked one
  a.close(); b.close();
});

test('profile faces: "my character" keeps only a look, never a picture', async () => {
  const store = memory();
  const a = new LocalFriends('a', 'Ann', store), b = new LocalFriends('b', 'Bo', store);
  await a.add('Bo'); await b.add('Ann');
  assert.equal(await a.setFace(ME), 'invalid'); // needs the look
  assert.equal(await a.setFace(ME, 'data:image/png;base64,AAAA'), 'invalid');
  assert.equal(await a.setFace(ME, { hair: 'x'.repeat(3000) }), 'invalid'); // too big
  assert.equal(await a.setFace(ME, { hair: 'black', shirt: 'red' }), 'ok');
  const f = (await b.list()).friends[0];
  assert.equal(f.face, ME);
  assert.deepEqual(f.look, { hair: 'black', shirt: 'red' });
  assert.equal(await a.setFace('cat'), 'ok');
  assert.equal((await b.list()).friends[0].look, undefined); // an emoji again: the look is gone
  a.close(); b.close();
});

test('status messages: 20 characters, shown to friends, cleared with an empty one', async () => {
  assert.equal(STATUS_MAX, 20);
  assert.equal([...cleanStatus('🌸'.repeat(30))].length, 20); // counted in characters, not units
  const store = memory();
  const a = new LocalFriends('a', 'Ann', store), b = new LocalFriends('b', 'Bo', store);
  await a.add('Bo'); await b.add('Ann');
  assert.equal(await a.myStatus(), null);
  assert.equal(await a.setStatus('  Seongsu walk 🌸  '), 'ok');
  assert.equal(await a.myStatus(), 'Seongsu walk 🌸');
  assert.equal((await b.list()).friends[0].status, 'Seongsu walk 🌸');
  assert.equal(await a.setStatus(''), 'ok');
  assert.equal((await b.list()).friends[0].status, undefined);
  a.close(); b.close();
});

test('deleted chats compare server and local ids', () => {
  assert.ok(cmpId(12, 9) > 0 && cmpId('l3', 'l10') < 0 && cmpId(5, 5) === 0);
});

test('group rooms: made with friends, up to 20, notices, invite, rename, leave (113 SQL)', async () => {
  assert.equal(convKey({ from: 'b', to: null, room: 7 }, 'a'), 'g:7');
  assert.ok(isRoom(roomKey(7)) && !isRoom('B') && !isRoom(ALL));
  assert.equal(cleanRoomName('  성수 낚시단\n  '), '성수 낚시단');
  assert.equal([...cleanRoomName('🎣'.repeat(30))].length, 20);
  const storage = memory();
  const [a, b, c, d] = [['A', 'Mina'], ['B', 'Joon'], ['C', 'Sora'], ['D', 'Haru']].map(([u, n]) => new LocalFriends(u, n, storage));
  const befriend = async (x, y, yName) => { await x.add(yName); await y.accept(x.uid); };
  await befriend(a, b, 'joon');
  await befriend(a, c, 'sora');
  await befriend(b, d, 'haru');
  assert.equal((await a.roomCreate(' ', ['B'])).error, 'name');
  assert.equal((await a.roomCreate('x', [])).error, 'few');
  assert.equal((await a.roomCreate('x', ['D'])).error, 'notfriend'); // only my own friends
  const { key } = await a.roomCreate('Fishing', ['B', 'C']);
  assert.ok(isRoom(key));
  assert.deepEqual((await b.rooms()).map((g) => [g.name, g.members.map((m) => m.uid)]), [['Fishing', ['A', 'B', 'C']]]);
  assert.ok((await b.send(key, 'hi room')).message);
  // D isn't in it: can't read or write.
  assert.deepEqual(await d.history(key), []);
  assert.equal((await d.send(key, 'x')).error, 'notmember');
  // B invites their own friend D, who sees the room from then on.
  assert.equal(await c.roomInvite(key, ['D']), 'notfriend');
  assert.equal(await b.roomInvite(key, ['D']), 'ok');
  assert.deepEqual((await d.history(key)).map((m) => m.sys || m.body), ['invite']);
  assert.equal(await d.roomRename(key, 'Han river'), 'ok');
  assert.equal(await d.roomLeave(key), 'ok');
  const lines = (await a.history(key)).map((m) => (m.sys ? m.sys + ':' + m.body : m.body));
  assert.deepEqual(lines, ['create:Joon, Sora', 'hi room', 'invite:Haru', 'rename:Han river', 'leave:Haru']);
  assert.deepEqual((await d.rooms()), []);
  // A notice is never unread.
  const box = new Inbox('A');
  box.add(await a.history(key));
  assert.equal(box.unread(key), 1);
  // Up to GROUP_MAX people, me included.
  const many = Array.from({ length: GROUP_MAX }, (_, i) => 'x' + i);
  assert.equal((await a.roomCreate('Big', many)).error, 'many');
  for (const x of [a, b, c, d]) x.close();
});

test('group rooms SQL (113): members only, friends only, 20 people, ops list', () => {
  const sql = readFileSync(new URL('../supabase/113_group_rooms.sql', import.meta.url), 'utf8');
  for (const fn of ['group_rooms_mine', 'group_create', 'group_invite', 'group_leave', 'group_rename', 'group_send', 'group_history', 'group_report']) {
    assert.match(sql, new RegExp(`grant execute on function public\\.${fn}\\(`), fn);
    assert.ok(readFileSync(new URL('../src/core/friends.js', import.meta.url), 'utf8').includes(`'${fn}'`), fn + ' used by the game');
  }
  assert.match(sql, /cardinality\(who\) > 19/); // + me = 20
  assert.match(sql, /\+ cardinality\(who\) > 20/);
  assert.match(sql, /function public\.ops_group_chat\([^]*?perform public\.ops_check\(\)/);
  assert.match(sql, /if to_user is null then return jsonb_build_object\('error', 'closed'\)/);
});

// Album photos in MODUTALK (Yozi 2026-12-25; supabase/233_camera_talk.sql).
test('a photo sent in a talk: the line says which picture, and only that line', async () => {
  const { photoBody, photoOf } = await import('../src/core/friends.js');
  const key = 'aaaaaaaa-0000-0000-0000-000000000001/22222222-0000-0000-0000-000000000001';
  assert.equal(photoOf(photoBody(key)), key);
  assert.equal(photoOf('📷🎁 → 📒'), null); // (230's plain line)
  assert.equal(photoOf('look ' + photoBody(key)), null);
  assert.equal(photoOf(photoBody('a/b/c')), null);
  assert.equal(photoOf(photoBody('https://x.test/a.jpg')), null);
  assert.equal(photoOf(null), null);
});

test('a print of my album as my face: friends get where the picture is', async () => {
  const { PHOTO } = await import('../src/core/friends.js');
  const storage = memory();
  const a = new LocalFriends('A', 'Mina', storage), b = new LocalFriends('B', 'Joon', storage);
  await a.add('joon'); await b.accept('A');
  assert.equal(await a.setFace(PHOTO, null), 'invalid');
  assert.equal(await a.setFace(PHOTO, { p: 'not a key' }), 'invalid');
  assert.equal(await a.setFace(PHOTO, { p: 'A/p1', more: 1 }), 'ok');
  assert.equal(await a.myFace(), PHOTO);
  assert.equal(await a.myPhoto(), 'A/p1');
  assert.deepEqual((await b.list()).friends, [{ uid: 'A', name: 'Mina', face: PHOTO, look: { p: 'A/p1' } }]);
  assert.equal(await a.setFace('cat'), 'ok');
  assert.equal(await a.myPhoto(), null);
  assert.deepEqual((await b.list()).friends, [{ uid: 'A', name: 'Mina', face: 'cat' }]);
  a.close(); b.close();
});
