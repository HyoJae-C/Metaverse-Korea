// The street's everyday songs (Yozi 2026-12-24): twelve written tunes in three
// moods, calm, bouncy and dreamy (data/street-songs.js), in place of the one
// lo-fi loop. Which mood plays leans on the game's hour, the weather and the
// neighbourhood: bouncy in the morning and in the busy streets, dreamy at
// night and by the river, calm in the rain and around the palaces. Each song
// plays twice, then another (core/music.js useStreet). This file and the
// songs load the first time the music is on. Until the end of 26 December
// the four carols join the shuffle (game/carol-music.js).

// How much each mood fits a time of the game's day (core/show-clock.js:
// morning 5:18–8:00, day to 16:30, sunset to 18:42, then night).
const BY_TIME = {
  morning: { bouncy: 3, calm: 1, dreamy: 0.2 },
  day: { bouncy: 2, calm: 2, dreamy: 0.5 },
  sunset: { bouncy: 0.5, calm: 2, dreamy: 2 },
  night: { bouncy: 0.3, calm: 1, dreamy: 3 },
};
// The neighbourhoods that lean one way (the rest follow the clock).
const LEAN = {
  bouncy: ['seongsu', 'hongdae', 'yeonnam', 'itaewon', 'myeongdong', 'gangnam', 'samseong', 'euljiro', 'dongmyo', 'songpa', 'seoul-station'],
  calm: ['gyeongbokgung', 'bukchon', 'jongmyo', 'changdeokgung', 'seonjeongneung', 'seodaemun', 'bukhansan', 'oksu', 'arts-center'],
  dreamy: ['mangwon', 'nanji', 'yeouido', 'banpo-jamwon', 'olympic-park', 'grand-park', 'magok', 'mokdong'],
};
const leanOf = (place) => Object.keys(LEAN).find((m) => LEAN[m].includes(place)) || null;

export const timeOf = (hour) => (hour >= 5.3 && hour < 8 ? 'morning' : hour >= 8 && hour < 16.5 ? 'day' : hour >= 16.5 && hour < 18.7 ? 'sunset' : 'night');

// The weight of each mood now: { calm, bouncy, dreamy }.
export function moodWeights({ hour, wet = false, place = null }) {
  const w = { ...BY_TIME[timeOf(hour)] };
  const lean = leanOf(place);
  if (lean) w[lean] += 1.5;
  if (wet) { w.calm += 4; w.bouncy *= 0.3; } // (rain or snow: quieter)
  return w;
}

export function pickMood(weights, r = Math.random()) {
  const list = Object.entries(weights);
  let x = r * list.reduce((a, [, v]) => a + v, 0);
  for (const [m, v] of list) if ((x -= v) < 0) return m;
  return list[list.length - 1][0];
}

// next(): a song of the mood picked now, never the one just played, and
// going round all of a mood's songs before one comes back. extra(): songs of
// a season (the carols) that join the shuffle as songs of their own, each as
// likely as any one everyday song.
export function streetPicker(songs, now, rand = Math.random, extra = () => null) {
  const heard = new Set();
  let last = null;
  return () => {
    const more = extra() || [];
    const mood = more.length && rand() < more.length / (songs.length + more.length) ? 'season' : pickMood(moodWeights(now()), rand());
    const of = (mood === 'season' ? more : songs.filter((s) => s.mood === mood)).filter((s) => s !== last);
    let fresh = of.filter((s) => !heard.has(s.id));
    if (!fresh.length) { for (const s of of) heard.delete(s.id); fresh = of; }
    const song = fresh[Math.floor(rand() * fresh.length)] || last;
    heard.add(song.id);
    last = song;
    return song;
  };
}

// Start them (main.js calls this the first time the music is on): the
// songs, the picker and the voices they play on.
export async function startStreetMusic(music, now) {
  const { STREET_SONGS } = await import('../data/street-songs.js');
  music.voice = voice;
  music.useStreet(streetPicker(STREET_SONGS, now, Math.random, () => music.season));
}

// A note on one of the street songs' voices, into a soft room echo when
// the song asks (verb: how much).
export function voice(music, kind, f, t, dur, vol, verb = 0) {
  const c = music.ctx;
  const g = c.createGain();
  g.connect(music.master);
  if (verb) {
    if (!music.room) { // a 2 s room, made once
      const len = c.sampleRate * 2, ir = c.createBuffer(2, len, c.sampleRate);
      for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 4; }
      music.room = c.createConvolver();
      music.room.buffer = ir;
      music.room.connect(music.master);
    }
    const send = c.createGain();
    send.gain.value = verb;
    g.connect(send).connect(music.room);
  }
  // [partial, loudness, how fast it fades (s; 0: as long as the note)]
  const parts = {
    marimba: [[1, 1, 0], [4, 0.12, 0.06]],
    musicbox: [[1, 1, 0], [2, 0.18, 0.4], [5.4, 0.06, 0.08]],
    epiano: [[1, 1, 0], [1.003, 0.5, 0], [2, 0.22, 0.25], [7, 0.03, 0.05]],
    flute: [[1, 1, 0], [2, 0.12, 0], [3, 0.05, 0]],
    whistle: [[1, 1, 0], [2, 0.05, 0]],
  }[kind];
  const held = kind === 'flute' || kind === 'whistle';
  const len = held ? dur : Math.min(Math.max(dur, kind === 'marimba' ? 0.35 : 0.9), kind === 'marimba' ? 0.7 : 2.2);
  if (held) { // breathed in, held, let go
    const att = kind === 'flute' ? 0.07 : 0.03;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + att);
    g.gain.setValueAtTime(vol, t + Math.max(att, dur - 0.08));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.18);
  } else { // struck: fast in, a ringing fade
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  }
  const end = t + (held ? dur + 0.25 : len + 0.05);
  let lfo = null;
  if (held && dur > 0.35) { // a little vibrato on long notes
    lfo = c.createOscillator();
    lfo.frequency.value = 5;
    const depth = c.createGain();
    depth.gain.setValueAtTime(0, t);
    depth.gain.linearRampToValueAtTime(f * 0.006, t + 0.4);
    lfo.connect(depth);
    lfo.start(t);
    lfo.stop(end);
    lfo.depth = depth;
  }
  for (const [mul, v, fade] of parts) {
    const o = c.createOscillator();
    o.type = kind === 'flute' && mul === 1 ? 'triangle' : 'sine';
    o.frequency.value = f * mul;
    if (lfo) lfo.depth.connect(o.frequency);
    const og = c.createGain();
    og.gain.setValueAtTime(v, t);
    if (fade) og.gain.exponentialRampToValueAtTime(0.0001, t + fade);
    o.connect(og).connect(g);
    o.start(t);
    o.stop(end);
  }
}
