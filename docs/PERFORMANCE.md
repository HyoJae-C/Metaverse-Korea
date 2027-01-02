# Performance budget

The game keeps growing, so "it still runs" has to be checked, not hoped for.
These are the limits every change should stay inside, and how to stay there.

## Budgets

| What | Budget | Now (2026-12-02) | Checked by |
|---|---|---|---|
| Start screen download, gzipped (`src/boot.js` + CSS) | 80 KB | 61 KB (71 before panel styles moved to `src/ui/panels.css`) | `node scripts/check-size.mjs` in CI |
| Game download before "Next" works, gzipped (`src/main.js` + static imports) | 1,150 KB | 1,039 KB (1,127 that morning) | same |
| Any single script, gzipped | 1,000 KB | 379 KB (main.js) | same |
| Draw calls on a street | 600 | ~640 at Seongsu station looking west (was ~1,370 before 2026-11-11); ~620 in Seoul Forest looking east | `?debug`, then `__mk.renderInfo()` |
| Draw calls inside a room or park | 300 | ~180 | same |
| Triangles per frame on a street | 150k | ~87k | same |
| Page memory | see `tests/e2e/memory.mjs` | | CI e2e |

Text tables (`{ en, ko, ja, zh, es, … }` at a module's top level) keep only
en, ko, ja and zh in the build; es, fr, pt, id, th, vi and ar go to
`dist/lang/<lang>.json`, downloaded only by that language's players before
the game starts (`scripts/lang-split.mjs`, `src/core/lang-fill.js`; 2026-12-25:
1,150 → 1,086 KB, start screen 81 → 76 KB). A pack is about 30 KB gzipped and
is not in the budget above. Tables made inside a function stay whole, so
keep text tables at the top level.

Known hot spots: the Banpo (~3,200), Ttukseom (~2,000) and Mangwon (~800)
park gates draw every prop as its own mesh. The Han River park work is merging
those.

2026-12-29: 1,148 → 1,124 KB. How the furniture shops' pieces are drawn
(`core/furniture-shop.js`; the names and sizes the bag needs are in
`core/furniture-list.js`) and the arcade games (`game/arcade.js`, reached
through `game/arcade-door.js`) come with the rooms; the fishing line
(`core/fishing-rig.js`) comes with the first rod taken out. Draw a new piece
in the first, list it in the second.

2027-01-02: 1,149 → 1,129 KB. Jongmyo's people, cards and manners
(`game/jongmyo.js`) come within 400 m of it, through `game/jongmyo-door.js`.
The Bukchon cards and craft counter, the notice boards, the stamp book and the
duck boat's sheet are `lazyPanel()`s; the few words the street shows are in
`ui/bukchon-labels.js`, `ui/board-names.js` and `ui/stamp-labels.js`.

## Frame rate and heat

The game draws at most 60 frames a second (30 with Battery saver in
Settings; on phones, 30 while standing still with hands off the screen for
2 s, and for a day on a phone that can't hold 45; an even 45 on a 90 Hz phone), and steps down resolution and shadows by itself when the frame
rate stays low (`src/core/graphics-quality.js`). Anything big added to the
street that is not in `FarCull` (main.js) is drawn even 2 km away behind the
fog: the zoo alone cost ~1,500 draw calls a frame from Bukchon until it was
added. Check `__mk.renderInfo()` facing every direction, not just one.

## How the page starts

`index.html` runs `src/boot.js`, which only shows the language step and starts
downloading `src/main.js`. On an emulated mid-range phone on 4G the language
step appears in about 0.5 s instead of about 6 s; the game arrives while the
player chooses. Keep `boot.js` tiny: anything it imports is on the critical
path.

Everything `src/main.js` does while it loads happens in one or two long freezes
before the street shows, so it must not look through all of Seoul for each
shop, gate or lamp: there are 30,000 buildings and 8,000 streets. Ask
`buildingsNear` (`src/core/buildings-near.js`), `roadFinder`
(`src/core/world.js`) or the collision map, which look only round the spot
(2026-12-27: 9.6 → 4.5 s of script in the cloud browser). Draw signs and load
models and pictures of one place when they first come into view
(`onBeforeRender`: `src/core/park-signs.js`, `icecream` in
`src/core/park-art.js`), not at the start.

## Rules for new features

1. **Start as a module.** New features live in their own file under
   `src/game/` (or `src/core/` for pure logic), created with a
   `createX(game)` factory that reads main.js state through getters. Do not
   add new top-level functions or `*_TEXT` tables to `src/main.js`.
2. **Load it when first used.** A store interior, a minigame or a district
   that you only see after walking somewhere should come in with
   `await import('./game/x.js')`, not a static import. Static imports all land
   in the first download. For a panel object, `lazyPanel()`
   (`src/core/lazy-panel.js`) stands in until it loads; see
   `src/game/cooking-classes.js`. Keep the few words the street needs (button
   label, name tag) in a small labels file, like `src/ui/cooking-labels.js`.
   Something used only inside one kind of room (the zoo, the pool hall, the
   tarot cafés, the record café's listening bar) is exported from
   `src/game/room-kit.js`, which downloads with the room builder, and main.js
   starts it when that room is first built, with a small stand-in object until
   then. A panel's own styles go in `src/ui/panels.css`, which the panels
   import (`import './panels.css'`), not in `src/style.css` (the start
   screen's download).
3. **Repeat with InstancedMesh, merge what never moves.** One mesh per bench,
   lamp or tree costs one draw call each. Use one InstancedMesh per kind, or
   merge static geometry (`BufferGeometryUtils.mergeGeometries`). Big instanced
   meshes are split into 80 m tiles at start-up (`src/core/split-instances.js`)
   so the off-screen ones are skipped.
4. **Hide what is far.** People past 150 m are skipped (`src/core/far-people.js`).
   Props smaller than a person can usually go at 60–100 m.
   A low thing of thousands of triangles (a flower bed) goes by itself, early
   (`lowMax`, `src/core/enclosure.js`): ten beds of Seoul Forest, 300 m away,
   were half of what Seongsu Square drew.
5. **Let rooms go.** Only the last few rooms visited stay built (4 on a
   phone, 10 on a computer: `src/game/room-cache.js`); an older one is
   rebuilt when walked into again. Keep a room's people in `built.xxxNpc` /
   `built.xxxNpcs` fields so their name tags leave with it, and anything else
   that must be freed in `built.dispose()`.
6. **Don't do per-frame work that can wait.** Distance checks, label
   positions and UI text can run every 0.1–0.25 s.
7. **Compress assets.** Prefer WebP/KTX2 textures at the size they are shown,
   and Opus/AAC audio. `dist/` is about 34 MB, mostly books and audio, which
   load only when used; keep it that way.
8. **A corner's small numbers go four at a time.** Uint8/Int8/Uint16 vertex
   attributes of 1 or 3 numbers are rewritten by many graphics chips, mesh by
   mesh, the first time each is drawn: turning round in Seongsu stopped the
   picture for most of a second. Pad them to 4 and hand over all 4
   (`src/core/slim-geometry.js`).
9. **Make nothing in a loop that runs every frame.** Arrays, `Math.hypot` and
   `[a, b]` taken apart in a function's brackets leave rubbish behind, and
   clearing it stops the picture. Standing still made 1.2 MB a frame, 0.6 MB
   since 2027-01-03. Meshes that share a material but not their kind of colour
   are drawn grouped (`src/core/draw-order.js`).

## When a budget fails

Find what grew (`node scripts/check-size.mjs` lists each file), and move it
behind `import()`. Raise a budget only on purpose, in its own commit, with the
reason in the message.
