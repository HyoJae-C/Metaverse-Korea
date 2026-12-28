// Seoul Botanic Park (서울식물원, Magok: the map's "botanic" landmark). From
// the street it is closed glass and a lid of woods and flower hills
// (game/botanic-site.js, downloaded when you come near). Its garden and its
// greenhouse are rooms (core/botanic-rooms.js, on the first visit): the
// garden has three gates, and a door on into the greenhouse, which has a
// street door of its own too: both are there however you came in. Out in the garden the weather is the street's:
// the same hour, clouds, rain and snow; under the glass only the light is
// (Yozi 2026-12-27). This small part is in the first download.
//
//   const botanic = createBotanicNear({ scene, landmarks, collision, seats, weather, coverScene, snow, darkness, fronts, store, t, get interior, enterInner, leaveBy, backTo });
//   botanic.update(p)       every frame on the street
//   botanic.sky(dt, p)      every frame: the weather, in a room of the park
//   botanic.entry(item, built)  where you come in, by the gate you used (enterStore)
//   botanic.action(p)       in its rooms: the gates and the doors
//   botanic.underSky        in the garden, out in the weather
//   botanic.group           what loaded (main.js FarCull), or null
//
// Seoul Forest works the same way (Yozi 2026-12-28), its one room by six gates:
// game/forest-site.js on the street, game/forest-park.js inside.
export const BOTANIC_NEAR = 480; // m: past the fog, so it is there before you see it
const DOOR = 1.7; // m: close enough to a gate or a door
const GARDEN = 'seoul-botanic-garden'; // (stores.json)
const GATES = ['theme', 'station', 'lake']; // (core/botanic-lid.js GATES, core/theme-garden.js GARDEN_GATES)
const DAY = [0.749, 0.89, 1]; // the day's sky, as drawn on the rooms' domes (weather.js SKY.day)

export function createBotanicNear(game) {
  const l = (game.landmarks || []).find((q) => q.type === 'botanic');
  let site = null, loading = false, forestAct = null;
  const lid = (game.landmarks || []).find((q) => q.type === 'forestlid'); let wood = null, woodLoading = false;
  const near = (p, q) => Math.hypot(p.x - q.x, p.z - q.z) < DOOR;
  return {
    landmark: l || null,
    get underSky() { return !!game.interior?.openSky?.night && !game.interior.openSky.glass; },
    update(p) {
      if (wood) wood.near(p);
      else if (lid && game.scene && !woodLoading && Math.hypot(p.x - lid.x, p.z - lid.z) < BOTANIC_NEAR + 200) {
        woodLoading = true;
        import('./forest-site.js').then((m) => { wood = m.buildForestSite(lid); game.scene.add(wood.group); }).catch((e) => { woodLoading = false; console.warn('forest', e); });
      }
      if (site) return site.near(p);
      if (!l || !game.scene || loading || Math.hypot(p.x - l.x, p.z - l.z) > BOTANIC_NEAR) return;
      loading = true;
      import('./botanic-site.js').then(({ buildBotanicSite }) => {
        site = buildBotanicSite(l);
        game.scene.add(site.group);
        game.collision?.add(site.colliders.map((q) => ({ p: q, low: true })));
        game.seats?.push(...site.seats);
      }).catch((e) => { loading = false; console.warn('botanic', e); });
    },
    sky(dt, p) {
      const w = game.weather, room = game.interior, S = room?.openSky;
      if (S) {
        w.update(dt, p.x, p.z);
        const dark = game.darkness();
        for (const k of ['hemi', 'sun', 'ambient']) { S[k].color.copy(w[k].color); S[k].intensity = w[k].intensity * (S.glass ? 0.9 : 1); }
        S.hemi.groundColor.copy(w.hemi.groundColor);
        S.sun.position.copy(w.sunset.offset);
        S.dome.material.color.setRGB(Math.min(1, w.sky.r / DAY[0]), Math.min(1, w.sky.g / DAY[1]), Math.min(1, w.sky.b / DAY[2]));
        room.scene.background.copy(w.sky);
        if (room.scene.fog) { room.scene.fog.color.copy(w.sky); room.scene.fog.near = w.kind === 'fog' ? 12 : S.near || 60; room.scene.fog.far = w.kind === 'fog' ? 75 : S.far || 170; }
        S.at?.(p);
        S.night?.(dark, !!w.particles);
        if (S.glass) game.snow.value = 0;
        else if (game.snow.value > 0 && !S.snowy) { S.snowy = true; game.coverScene(room.scene); }
      }
      // (one set of drops: it falls where you are)
      const drops = w.particles, home = S && !S.glass ? room.scene : game.scene;
      if (drops && drops.parent !== home) home.add(drops);
    },
    entry(item, built) {
      if (built.stations?.streetDoor) { // the greenhouse: in from the garden, or from the street
        const d = item.parkFront ? built.stations.gardenDoor : built.stations.streetDoor;
        built.exit.x = d.x; built.exit.z = d.z;
        return { x: d.x + Math.sin(d.ry) * 1.4, z: d.z + Math.cos(d.ry) * 1.4, ry: d.ry };
      }
      if (built.forest) import('./forest-park.js').then((m) => { forestAct = m.forestAct; });
      if (!built.gates) return null;
      const g = built.gates[Math.max(0, game.fronts(item.store.id).indexOf(item))] || built.gates[0];
      built.exit.x = g.x; built.exit.z = g.z; // (the way out is the way you came, for what looks for one)
      return { x: g.x + Math.sin(g.ry) * 1.6, z: g.z + Math.cos(g.ry) * 1.6, ry: g.ry };
    },
    action(p) {
      const room = game.interior;
      if (room?.forest) return forestAct?.(p, room, game) || null;
      if (room?.gates) {
        const i = room.gates.findIndex((g) => near(p, g)), d = room.stations.greenhouseDoor;
        if (i >= 0) return { key: 'garden-gate:' + i, label: '🚪 ' + game.t('shop.leave') + ' · ' + game.t('botanic.gate.' + GATES[i]), run: () => game.leaveBy(game.fronts(room.store.id)[i]) };
        if (near(p, d)) return { key: 'garden-glass', label: '🌴 ' + game.t('botanic.glass'), run: () => game.enterInner(game.store(l.store)) };
      } else if (room?.stations?.streetDoor) {
        if (near(p, room.stations.streetDoor)) return { key: 'glass-street', label: '🚪 ' + game.t('shop.leave'), run: () => game.leaveBy(game.fronts(room.store.id)[0]) };
        if (near(p, room.stations.gardenDoor)) return { key: 'glass-garden', label: '🌷 ' + game.t('botanic.garden'), run: () => game.backTo(room.front?.parkFront || game.fronts(GARDEN)[0], (b) => ({ x: b.stations.greenhouseDoor.x, z: b.stations.greenhouseDoor.z + 0.6, ry: 0 })) };
      }
      return null;
    },
    get group() { return site?.group || null; },
    get site() { return site; },
    get forest() { return wood; },
  };
}
