// Jobs (직업, Yozi 2026-11-21): rules and keepers. No DOM, unit-tested.
//
// Effort is not capped: part-time shifts have no daily limit. Pick one job
// at an Information Center (change it once a week); shifts of your job pay a
// bonus that grows with its skill level and give skill points, other shifts
// pay the base rate. Pay follows the time a shift takes, so an hour earns
// about the same in every job: base ₩25k an hour, your job Lv1 ₩30k, Lv3
// ₩40k, Lv5 ₩50k, Lv10 ₩60k. The first five shifts a day pay ₩5,000 each.
//
// On the server (supabase/065_jobs.sql, the same numbers) the server times
// each shift and pays it with a receipt. Without the server (local play,
// tests, or before the SQL is run) LocalCareer keeps it in this browser.
//
// Every keeper answers the same:
//   info()                 → { job, next, skills: { job: { xp, shifts } }, today } or { error }
//   choose(job)            → { job, next } or { error: 'same' | 'wait' | ..., next? }
//   start(job, store)      → { run } or { error: 'busy' | ... }
//   finish(run, score, note) → { paid, xp, lv, up } or { error: 'fast' | ... }


export const CAREER_JOBS = ['delivery', 'mart', 'serving'];
export const JOB_ICON = { delivery: '🛵', mart: '🏪', serving: '🍽️' };
export const LEVELS = [ // { lv, xp needed, pay x base for your own job }
  { lv: 1, xp: 0, mult: 1.2 }, { lv: 2, xp: 20, mult: 1.4 }, { lv: 3, xp: 60, mult: 1.6 },
  { lv: 4, xp: 200, mult: 1.8 }, { lv: 5, xp: 450, mult: 2.0 }, { lv: 6, xp: 750, mult: 2.1 },
  { lv: 7, xp: 1100, mult: 2.2 }, { lv: 8, xp: 1500, mult: 2.3 }, { lv: 9, xp: 1950, mult: 2.35 },
  { lv: 10, xp: 2500, mult: 2.4 },
];
export const PER_MIN = 420; // won a minute at the base rate (₩25k an hour)
export const STD_SEC = { delivery: 80, mart: 60, serving: 60, wrap: 60 }; // seconds a shift is paid for, at most
// Job skill (picking a job, its levels and their pay bonus) is closed for now
// (Yozi 2026-12-24, while the shifts are reworked: "숙련도 시스템을 일시적으로
// 폐쇄하자"): everyone is paid the base rate, nobody gains skill. The server
// has the same switch, job_settings.skill_on (supabase/219_skill_closed.sql).
export const SKILL = { open: false };
export const FIRST_N = 5, FIRST_PAY = 5000; // the day's first shifts, as before jobs
// Faster than this pays nothing (not a person). Delivery lowered on
// 2026-12-24 (supabase/216_job_min_sec.sql, Yozi): real riders were refused as
// "too quick" (in 14 days 27 of 246 deliveries, most at 7-15 s). Pay follows
// the time worked, so a quick shift pays little anyway. The match-3 rounds
// always last 60 s.
export const MIN_SEC = { delivery: 5, mart: 25, serving: 25, wrap: 20 };
export const CHANGE_DAYS = 7;
// Shifts that are no one's job, only worked where they are: the North Pole
// elves' gift wrapping (game/arctic.js), paid 1.25x (Yozi 2026-12-23: the
// trip there is a bother), on top of your best job's skill: 1.25x what you'd make
// at that job in Seoul, not less. The server has the same: job_kinds.pay_mult,
// supabase/212_arctic_wrap.sql.
export const SIDE_JOBS = ['wrap'];
export const PAY_MULT = { wrap: 1.25 };
// Shifts that are a game with points (the serving shift's food match-3,
// core/match3.js): pay goes from lo times the base (no points) to hi times (a
// full score), the day's first shifts too. Elsewhere 0.6 + 0.4 x the score.
// The server has the same: job_kinds pay_lo / pay_hi, supabase/214_serving_match3.sql.
export const SCORED = { serving: { lo: 0.2, hi: 1.4 }, wrap: { lo: 0.2, hi: 1.4 }, mart: { lo: 0.2, hi: 1.4 } }; // (wrap: the same match-3, supabase/215_wrap_match3.sql; mart: the shelves, core/stock.js, 217_mart_stock.sql)
const DAY = 864e5;

export const levelOf = (xp, levels = LEVELS) => {
  let lv = levels[0];
  for (const l of levels) if ((xp || 0) >= l.xp) lv = l;
  return lv;
};
// { lv, mult, xp, into (points into this level), need (points for the next; 0 at the top) }
export function skillOf(xp = 0, levels = LEVELS) {
  const l = levelOf(xp, levels), next = levels.find((x) => x.lv === l.lv + 1);
  return { lv: l.lv, mult: l.mult, xp, into: xp - l.xp, need: next ? next.xp - l.xp : 0 };
}
export const bonusPct = (mult) => Math.round((mult - 1) * 100);
// Won an hour: your job at a level, or the base rate (lv null).
export const hourly = (lv, levels = LEVELS) => Math.round(PER_MIN * 60 * (lv ? levels.find((l) => l.lv === lv)?.mult || 1 : 1) / 1000) * 1000;
// Skill points for a shift of your own job: 1..3 by how well it went.
export const xpFor = (score) => 1 + Math.round(2 * Math.max(0, Math.min(score, 1)));

// Pay for one shift. todayN: shifts already paid today; sec: how long it took.
// ---- stages and hearts ----
// Shifts that go on by stages (Yozi 2026-12-24): after a round of a points
// game the player stops or, with the stage's pass points, goes on to the next
// stage, which is harder and pays more, up to STAGE_CAP. A heart is one go
// from stage 1; a round under its goal ends the go, or one more heart tries
// that stage again. A day has DAY_MAX hearts for each of these jobs (delivery
// has none). Each stage is a shift of its own on the server, which keeps the
// stage itself (supabase/218_job_stages.sql has the same numbers).
export const DAY_MAX = 10; // (Yozi 2026-12-24: 30, then 20, then "처음엔 10개로 하자")
export const STAGE_CAP = 10; // the last stage of a go
export const STAGE_STEP = 0.1; // more pay for each stage after the first…
export const STAGE_MAX = 0.5; // …up to this
export const PASS = { base: 800, step: 200, max: 2400 }; // (2,000 / 300 / 3,500 at first: nobody passed, supabase/220_stages_easier.sql) // points to go on
export const STAGED = ['serving', 'wrap', 'mart'];

const whole = (n) => Math.max(1, Math.floor(Number(n) || 1));
export const stageBonus = (stage) => 1 + Math.min(STAGE_MAX, STAGE_STEP * (whole(stage) - 1));
export const passPts = (stage) => Math.min(PASS.max, PASS.base + PASS.step * (whole(stage) - 1));
export const passed = (stage, pts) => (Number(pts) || 0) >= passPts(stage);
// Stars for a round, as puzzle games show them: none under the pass points,
// one at them, three at the game's full-pay points, two half way between.
export function stars(stage, pts, full) {
  const p = Number(pts) || 0, pass = passPts(stage);
  if (p < pass) return 0;
  if (p >= full) return 3;
  return p >= (pass + full) / 2 ? 2 : 1;
}

// stage: a later stage of a points game pays more (above).
export function shiftPayFor({ job, sec, score, mine, xp = 0, todayN = 0, stage = 1 }) {
  if (sec < (MIN_SEC[job] ?? 40)) return 0;
  const k = (PAY_MULT[job] || 1) * (SCORED[job] ? stageBonus(stage) : 1), sc = SCORED[job];
  const s = Math.max(0, Math.min(score, 1));
  const f = sc ? sc.lo + (sc.hi - sc.lo) * s : 0.6 + 0.4 * s;
  if (todayN < FIRST_N) return Math.round(FIRST_PAY * (sc ? f : 1) * k / 10) * 10;
  const mult = SKILL.open && (mine || (SIDE_JOBS.includes(job) && xp > 0)) ? levelOf(xp).mult : 1; // (a side shift: xp is your best job's)
  return Math.round((PER_MIN * Math.min(sec, STD_SEC[job] || 90) / 60 * mult * f * k) / 10) * 10;
}
// When the job may be changed again (ms; 0 = now).
export const nextChange = (chosen, now = Date.now()) => (chosen && chosen + CHANGE_DAYS * DAY > now ? chosen + CHANGE_DAYS * DAY : 0);

const newId = () => (globalThis.crypto?.randomUUID?.() || `${Date.now().toString(16)}-${Math.random().toString(16).slice(2)}`);
const kstDay = (ms) => new Date(ms + 9 * 36e5).toISOString().slice(0, 10);
const LOCAL_KEY = 'mk.career'; // goes with the cloud save like other mk. keys

// In this browser only. wallet: { add(n, note, opt) }.
export class LocalCareer {
  constructor(wallet, storage = globalThis.localStorage, clock = () => Date.now()) {
    Object.assign(this, { wallet, storage, clock });
    this.runs = new Map();
  }
  _load() {
    let s = null;
    try { s = JSON.parse(this.storage.getItem(LOCAL_KEY) || 'null'); } catch { /* broken */ }
    return { job: s?.job || null, chosen: s?.chosen || 0, skills: s?.skills || {}, day: s?.day || '', today: s?.today || 0, jobs: s?.jobs || {} };
  }
  _save(s) { try { this.storage.setItem(LOCAL_KEY, JSON.stringify(s)); } catch { /* storage blocked */ } }
  async info() {
    const s = this._load(), now = this.clock();
    return { job: s.job, next: nextChange(s.chosen, now), skills: s.skills, today: s.day === kstDay(now) ? s.today : 0 };
  }
  async choose(job) {
    if (!SKILL.open) return { error: 'closed' };
    if (!CAREER_JOBS.includes(job)) return { error: 'job' };
    const s = this._load(), now = this.clock();
    if (s.job === job) return { error: 'same' };
    const wait = s.job ? nextChange(s.chosen, now) : 0;
    if (wait) return { error: 'wait', next: wait };
    s.job = job; s.chosen = now;
    this._save(s);
    return { job, next: now + CHANGE_DAYS * DAY };
  }
  // mode (the staged jobs, core/career.js): 'new' a go from stage 1 (a
  // heart), 'next' the stage after the one just passed (none), 'again' the
  // stage just missed once more (a heart). As on the server.
  async start(job, store, mode = 'new') {
    if (!CAREER_JOBS.includes(job) && !SIDE_JOBS.includes(job)) return { error: 'job' };
    const s = this._load(), now = this.clock(), day = kstDay(now);
    if (s.day !== day) { s.day = day; s.today = 0; s.jobs = {}; }
    const staged = STAGED.includes(job), last = this.last;
    let stage = 1, heart = staged;
    if (staged && last && last.job === job && now - last.at < 600e3) {
      if (mode === 'next' && last.pass && last.stage < STAGE_CAP) { stage = last.stage + 1; heart = false; }
      else if (mode === 'again' && !last.pass) stage = last.stage;
    }
    const n = s.jobs?.[job] || 0;
    if (heart && n >= DAY_MAX) return { error: 'limit', left: 0 };
    if (heart) { s.jobs = { ...(s.jobs || {}), [job]: n + 1 }; this._save(s); }
    const run = newId();
    this.runs.set(run, { job, at: now, mine: SKILL.open && s.job === job, stage });
    return { run, stage, left: staged ? DAY_MAX - n - (heart ? 1 : 0) : null };
  }
  // play: { pts, moves } from a points game.
  async finish(run, score, note, play) {
    const r = this.runs.get(run);
    if (!r) return { error: 'run' };
    this.runs.delete(run);
    const s = this._load(), now = this.clock(), day = kstDay(now);
    if (s.day !== day) { s.day = day; s.today = 0; s.jobs = {}; }
    const sk = s.skills[r.job] || { xp: 0, shifts: 0 };
    const lv0 = levelOf(sk.xp).lv;
    const sec = (now - r.at) / 1000;
    const stage = r.stage || 1, staged = STAGED.includes(r.job);
    const paid = shiftPayFor({ job: r.job, sec, stage, score, mine: r.mine, xp: SIDE_JOBS.includes(r.job) ? Math.max(0, ...CAREER_JOBS.map((j) => s.skills[j]?.xp || 0)) : sk.xp, todayN: s.today });
    if (sec < (MIN_SEC[r.job] ?? 40)) return { error: 'fast' };
    const xp = r.mine ? xpFor(score) : 0;
    s.skills[r.job] = { xp: sk.xp + xp, shifts: sk.shifts + 1 };
    s.today += 1;
    this._save(s);
    const pass = !!play && staged && passed(stage, play.pts);
    this.last = { job: r.job, stage, pass, at: now };
    if (paid) this.wallet.add(paid, note, { r: r.job === 'delivery' ? 'delivery' : 'job' });
    const lv = levelOf(sk.xp + xp).lv;
    return { paid, xp, lv, up: lv > lv0, stage, pass, more: pass && stage < STAGE_CAP, left: staged ? DAY_MAX - (s.jobs?.[r.job] || 0) : null };
  }
}

// In Supabase. cloud: the game's CloudSave (signed in).
export class SupabaseCareer {
  constructor(cloud, wallet) {
    Object.assign(this, { cloud, wallet });
    this.missing = false; // 065_jobs.sql isn't set up yet
    this.applied = new Set();
  }
  get client() { return this.cloud.client; }
  _sf() { return (this.wallet.server && this.wallet._sf?.()) || 1; } // won per server unit
  async _call(fn, args) {
    try {
      const { data, error } = await this.client.rpc(fn, args);
      if (error) {
        if (error.code === '42P01' || error.code === 'PGRST205' || error.code === 'PGRST202' || /does not exist|schema cache|could not find/i.test(error.message || '')) { this.missing = true; return { error: 'missing' }; }
        return { error: 'network' };
      }
      if (!data || data.status !== 'ok') return { ...(data || {}), error: data?.status || 'network' };
      return data;
    } catch { return { error: 'network' }; }
  }
  async info() {
    const d = await this._call('job_info');
    if (d.error) return d;
    return { job: d.job || null, next: Number(d.next) || 0, skills: d.skills || {}, today: Number(d.today) || 0 };
  }
  async choose(job) {
    const d = await this._call('job_choose', { p_job: job });
    return d.error ? { error: d.error, next: Number(d.next) || 0 } : { job: d.job, next: Number(d.next) || 0 };
  }
  async start(job, store, mode = 'new') {
    const args = { p_job: job, p_store: store || null };
    let d = await this._call('job_start_stage', { ...args, p_mode: mode });
    if (d.error === 'missing') { this.missing = false; d = await this._call('job_start', args); } // (218_job_stages.sql not run yet: no stages)
    return d.error ? { error: d.error } : { run: d.run, stage: Number(d.stage) || 1, left: d.left == null ? null : Number(d.left) };
  }
  // play: { pts, moves } from a game with points (the server checks them,
  // and knows the shift's stage itself).
  async finish(run, score, note, play) {
    if (this.wallet.server) await this.wallet.flush(); // (what I earned or spent just now reaches the server first)
    const args = { p_run: run, p_score: Math.max(0, Math.min(score, 1)) };
    const pts = play && { ...args, p_pts: Math.round(play.pts), p_moves: Math.round(play.moves) };
    let d = play ? await this._call('job_finish_stage', pts) : await this._call('job_finish', args);
    if (play && d.error === 'missing') { this.missing = false; d = await this._call('job_finish_pts', pts); } // (218_job_stages.sql not run yet: no stages)
    if (play && d.error === 'missing') { this.missing = false; d = await this._call('job_finish', args); } // (214_serving_match3.sql not run yet)
    if (d.error) return { error: d.error };
    const paid = Number(d.paid) * this._sf() || 0;
    if (!this.applied.has(run)) {
      this.applied.add(run);
      if (this.wallet.server && d.ver != null) this.wallet.credited(paid, d, note);
    }
    return { paid, xp: Number(d.xp) || 0, lv: Number(d.lv) || 1, up: !!d.up, stage: Number(d.stage) || 1, pass: !!d.pass, more: !!d.more, plain: d.pass == null, left: d.left == null ? null : Number(d.left) };
  }
}
