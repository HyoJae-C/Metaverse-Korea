// The Dongdaemun escape room's part of the frame (game/escape-room.js): once
// the door is paid for, the mall opens over the whole screen
// (game/escape-mannequin-stage.js) and stays until the game ends. My own
// body waits meanwhile on the stairs behind the shop. There is nothing to
// look into and no lock: every step is done in the mall, and told from there.
import { stepsDone } from '../core/escape-mannequin-rules.js';

export function createUi(api) {
  const T = (k, o) => api.t('escape.mannequin.' + k, o);
  // (the server says n = 1 to every team, supabase/132: how many we are is in the names)
  const team = (r) => (r?.names?.length || 1) > 1;
  let stage = null, opening = false, shown = false, tried = 0, ending = false;
  const page = (on) => { document.body.classList.toggle('mq-on', on); shown = on; api.game.restView?.(on); }; // (the street leaves the graphics card before the mall comes: a phone can't hold both)
  const steps = (r) => stepsDone(r.done, r.clue?.got);
  async function open(r) {
    if (opening || Date.now() < tried) return;
    opening = true; page(true);
    try {
      const { createStage } = await import('./escape-mannequin-stage.js');
      const s = await createStage({
        host: document.getElementById('hud') || document.body, puzzle: r.clue, at: steps(r), T, sfx: api.game.sfx, look: plain(api.game.myLook), id: api.game.myId || 'me', onWalk: () => document.querySelector('.esc-brief')?.click(),
        mates: () => (api.game.mates?.() || []).filter((m) => m.mq), tell: (what, arg) => api.act(what, arg),
      });
      if (!s) return;
      if (!api.playing()) { s.dispose(); return; } // (over before it was here)
      stage = s; stage.sync(steps(api.run()));
    } catch (e) { tried = Date.now() + 5000; page(false); throw e; } finally { opening = false; if (!stage) page(false); }
  }
  function shut() { stage?.dispose(); stage = null; ending = false; page(false); }
  // My own face and hair, and nothing on the head: they are all made like me.
  const plain = (l = {}) => ({ ...l, head: null, back: null, neck: null, ear: null, hand: null, face: null });

  // No tune in the mall: only a low held chord, now and then.
  const tune = { id: 'escape-mannequin', bpm: 44, swing: 1, chords: [[33, 40], [32, 39], [33, 40], [31, 38]], pad: true, bass: [21, 20, 21, 19], bassHits: [[0, 0, 7]], kick: [], snare: [], rim: [], hat: null, scale: [57], melodyFrom: 99, melody: 0, lead: 'bell' };
  return {
    tune, rush: { ...tune, id: 'escape-mannequin-rush', bpm: 66, kick: [0] },
    dress(b, r, { playing }) {
      b.set?.({ open: playing || r?.state === 'clear' });
      if (playing && r?.clue) { if (stage) stage.sync(steps(r)); else open(r); } else if (stage && !ending && r?.state !== 'clear') shut();
    },
    // The mall says for itself what a step has done.
    solved: () => !!stage,
    finale(done) {
      if (!stage) { done(); return; }
      ending = true; stage.outro(() => { shut(); done(); });
    },
    holds: () => [], bag: () => false,
    hintWhere: (k) => T('hint.where.' + k),
    hintProps: () => [],
    reveal: (k) => api.el('p', 'esc-story', T('hint.do.' + k)),
    pollMs: (r) => (team(r) ? 1500 : 0),
    get mq() { return stage && team(api.run()) ? stage.mq : null; }, // (sent only when somebody else is in it)
    get stage() { return stage; }, get shown() { return shown; }, // (tests)
    leave: shut,
  };
}
