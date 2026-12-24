// Jobs (rules and keepers in core/career.js): which keeper to use, the last
// thing it said, and the shifts. The part-time panels (ui/job-ui.js) and
// the delivery run (game/delivery.js) start and end shifts here; the job
// picker (ui/career-ui.js) loads when an Information Center guide is asked.
import { LocalCareer, SupabaseCareer, skillOf, CAREER_JOBS, SKILL, DAY_MAX, passPts, stageBonus } from '../core/career.js';

// game: { cloud, wallet }.
export function createCareer(game) {
  let keeper = null, local = null;
  let known = { job: null, next: 0, skills: {}, today: 0 };
  const store = () => {
    const live = game.cloud?.status === 'cloud' && game.cloud.client && game.cloud.user;
    if (live && !(keeper instanceof SupabaseCareer)) keeper = new SupabaseCareer(game.cloud, game.wallet);
    if (!live || keeper?.missing) return (local ||= new LocalCareer(game.wallet));
    return keeper;
  };
  // A keeper that said its tables aren't there yet is asked once more with the local one.
  async function ask(f) {
    let k = store(), r = await f(k);
    if (r?.error === 'missing') { k = store(); r = await f(k); }
    return r;
  }
  async function refresh() {
    const r = await ask((k) => k.info());
    if (!r.error) known = r;
    return known;
  }
  const skill = (job) => skillOf(known.skills?.[job]?.xp || 0);

  return {
    jobs: CAREER_JOBS,
    get known() { return known; },
    refresh,
    skill,
    mine: (job) => SKILL.open && known.job === job,
    get open() { return SKILL.open; }, // (job skill: closed for now, core/career.js SKILL)
    async choose(job) {
      const r = await ask((k) => k.choose(job));
      if (!r.error) known = { ...known, job: r.job, next: r.next };
      else if (r.next) known = { ...known, next: r.next };
      return r;
    },
    // A shift: begin() when it starts, end() when it is done. begin resolves
    // { run, stage, left } (or { error: 'busy' | 'limit' }); end resolves
    // { paid, xp, lv, up, stage, pass, more, left } or { error }. mode: 'new',
    // 'next' or 'again' (core/career.js).
    // (the stage numbers, for a place that isn't loaded with the game)
    stages: { DAY_MAX, passPts, bonusPct: (stage) => Math.round((stageBonus(stage) - 1) * 100) },
    begin: (job, storeName, mode) => ask((k) => k.start(job, storeName, mode)),
    async end(run, score, note, play) {
      if (!run) return { error: 'run' };
      const r = await store().finish(run, score, note, play);
      if (!r.error) refresh(); // (the new skill and today's count)
      return r;
    },
  };
}
