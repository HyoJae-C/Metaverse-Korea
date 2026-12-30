// The cast, bobber, bite and reel in 3D (core/fishing-rig.js), downloaded at
// the first rod anybody takes out by the water, you or somebody near. What
// happened while it loaded is played to it as soon as it is here.
let mod = null, loading = null;
const load = () => (loading ||= import('../core/fishing-rig.js').then((m) => (mod = m)).catch((e) => { loading = null; throw e; }));

export function createFishingRig(opts, get = load) {
  let rig = null, gone = false, asked = false, waiting = null; // the phases since the first, while it loads
  const start = () => { if (!gone && mod) { rig = mod.createFishingRig(opts); for (const p of waiting || []) rig.phase(...p); waiting = null; } };
  return {
    phase(name, data) {
      if (rig) { rig.phase(name, data); return; }
      if (name === 'off' && !waiting) return; // (no line out yet)
      waiting = [...(waiting || []).slice(-3), [name, data]];
      if (mod) start();
      else if (!asked) { asked = true; get().then((m) => { mod = m; start(); }).catch(() => { asked = false; waiting = null; }); } // (offline: the next phase asks again)
    },
    update(dt, ch) { rig?.update(dt, ch); },
    dispose() { gone = true; rig?.dispose(); },
  };
}
