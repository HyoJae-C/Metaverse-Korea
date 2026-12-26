# Seoul-wide test map (1/4)

The whole of Seoul at the game's scale (`toGame()` in `src/core/seoul-grid.js`):
ground with hills and the river, every OSM road, and a plain box for every
building in Overture's footprints. Not part of the game yet; the page here is a
test ride (`src/game/seoul-city.js` + its worker do the drawing and loading).

## Data (in a scratch folder, not in git)

1. `python3 -I extract.py south-korea-latest.osm.pbf <work>`: roads, areas, Seoul
   outline, streams from the Geofabrik pbf (`pip install osmium`).
2. `python3 -I overture.py` (run in `<work>`): Overture buildings in the Seoul box
   (`pip install pyarrow`; anonymous S3, about 30 s). OSM + Shi et al. 2023 footprints.
3. Terrain: AWS Terrain Tiles, terrarium z13, x 6980–6990, y 3167–3176, into `<work>/dem/x_y.png`.
4. `python3 -I build_tiles.py <work> <out>`: 62 gzip tiles of 1 km (9.2 MB) + index.json.

## Page

`OUT=<dist> npx vite build -c tools/seoul-city/vite.config.mjs`, then copy
`<out>` to `<dist>/city/` and `public/models/kaykit2` to `<dist>/models/kaykit2/`.

Credits: © OpenStreetMap contributors (ODbL); Overture Maps Foundation (ODbL);
Shi et al. 2023, doi:10.5281/zenodo.8174931 (CC BY 4.0); AWS Terrain Tiles.

## build_quarter.py: a game district's real blocks at 1/4

`python3 tools/seoul-city/build_quarter.py <work dir> <district> [...]` (always every
district in `QUARTER_DISTRICTS`, together: each keeps off the others) writes
`public/regions/another-seoul/quarter/<district>.json` for the all-1/4 size
(`?scale=quarter`, `src/game/quarter-map.js`): Overture's footprints and OSM's
roads inside the district, and where each shop's door goes. Parks, plazas,
walks and landmarks' own buildings stay. A building with no height on record
(3,482 of Seongsu's 3,952) gets its storeys from its kind or its ground area,
give or take one. Then list the district in `QUARTER_DISTRICTS`.

## build_ddp.py: DDP at its real size

`python3 tools/seoul-city/build_ddp.py <work dir> <south-korea .osm.pbf>` (a minute; run it
before `build_quarter.py`) writes `public/regions/another-seoul/quarter/ddp.json`
(`src/game/quarter-sites.js`): DDP's real outline, the park's lawns and the city
wall's remains beside it, and where the hall's door, the meeting spot, the
stamp and subway exit 1 go. The outline and places are on record; the wall's
height, the way in and the roof strip are made up.

## build_stream.py: Cheonggyecheon at 1/4

`python3 tools/seoul-city/build_stream.py` (run it before `build_quarter.py`) writes
`public/regions/another-seoul/quarter/stream.json` (`src/game/quarter-sites.js`): the channel
5.5 m wide on today's centre line, its bridges, stairs, stones and lanterns where they were
along it, and Cheonggyecheon-ro close beside it. Its numbers are in metres of `k`
(`src/core/stream.js`). Deeper than a true quarter (1.7 m, not 1.1), so people clear the bridges.

## build_nanji.py: the real parks at Nanji at 1/4

`extract_place.py <south-korea.osm.pbf> <work dir>/nanji-osm.json 126.858 37.553 126.905 37.581`, then
`build_nanji.py <work dir>` writes `quarter/nanji.json` (Noeul Park's hill, the
Han River Park, the Peace Park, Nanjicheon Park, the Oil Tank Culture Park, the
World Cup Stadium). Run it before `build_fill.py`, which keeps off its ground.
A new place goes in like it, listed in `src/game/quarter-places-west.js` or
`-east.js` (x = -1300 is the line), its data in `quarter/places/<id>.json`: see
`src/game/quarter-places.js`. `build_fill.py` then keeps off all their ground.

## secure.py: military and security sites stay out

`build_quarter.py`, `build_fill.py`, `build_park.py` and `build_nanji.py` drop every building and
inner lane on them (`build_fill.py` also the buildings up in the woods that no source names), and
plain wood covers the ground. The list is private: it lives in the project's shared folder, never
here, and without it these scripts stop. Write no site's name or spot in code, commits or pull
requests. A script of your own calls `secure.sites(work)` and leaves out what touches it.

## build_park.py: a park at 1/4

`python3 tools/seoul-city/build_park.py <work dir> <id> [...]` reads `<work dir>/<id>-osm.json`
(`extract_place.py`, its box in `SPEC`) and writes `quarter/places/<id>.json`: ground, paths,
pitches, car parks, ponds, houses, halls, sculptures, rides and trees. `src/game/park-grounds.js`
draws it. Olympic Park and Children's Grand Park are made with it
(`src/game/quarter-places-remade.js`). A place with a hill to climb adds a `placehill` landmark
(`src/game/nanji-walk.js`).

## build_dreamforest.py: Dream Forest and the roads to it

`extract_place.py <south-korea.osm.pbf> <work dir>/dreamforest-osm.json 127.000 37.588 127.056 37.632`,
the terrain tiles named at the top of the script, then `build_dreamforest.py <work dir>`
writes `quarter/places/dreamforest.json`: the park, three hills with their ways up
(`hills`: game/nanji-walk.js `placehill`) and the real roads from the base map's
last one (`roads`). Three things wait for pictures (named in the script).

## build_eungbong.py: Eungbongsan

`extract_place.py <south-korea.osm.pbf> <work dir>/eungbong-osm.json 127.018 37.540 127.042 37.560`,
the terrain tiles named at the top of the script, then `build_eungbong.py <work dir>`
writes `quarter/places/eungbong.json`: the hill, its ways up, bare rock, woods and
forsythias (each bush's spot is made up). The looks of the pavilion and of the climbing walls are made up too.

## build_gwangnaru.py: Gwangnaru Hangang Park

`extract_place.py <south-korea.osm.pbf> <work dir>/gwangnaru-osm.json 127.092 37.532 127.140 37.572`,
then `build_gwangnaru.py <work dir>` writes `quarter/places/gwangnaru.json`: the south
bank from Jamsil Railway Bridge to Amsa Ecological Park, four bridges (`bridges`: slices
across each, with their height), Olympic-daero (`express`, `traffic`) and the river the
base map stops short of. The bridges' heights are estimates.

## build_jamsil.py: Jamsil Sports Complex

`extract_place.py <south-korea.osm.pbf> <work dir>/jamsil-osm.json 127.058 37.503 127.088 37.525`,
then `build_jamsil.py <work dir>` writes `quarter/places/jamsil.json`: the Olympic Stadium
(`stadium_`: how far its wall and its stands' inner edge are from the middle, every 5
degrees; `gates`: the slices you walk in through, made up), the halls, courts and paths,
and Asia Park. Modu Ballpark stays the songpa district's. Heights are estimates.

## build_peacehall.py: Kyung Hee University and its Peace Hall

`extract_place.py <south-korea.osm.pbf> <work dir>/peacehall-osm.json 127.024 37.571 127.068 37.606`,
then `build_peacehall.py <work dir>` writes `quarter/places/peacehall.json`: the campus, its
houses, courts, ponds and trees, the wooded slope of Cheonjangsan behind it, and the real roads
from the base map's end of Wangsan-ro to the gate, with a bridge over Jeongneungcheon. The Peace
Hall and the main hall stand on their real outlines; their looks and heights are made up
(`src/game/peacehall-grounds.js`). The campus is flat; the real one climbs.

## build_fill.py: the real buildings between the districts at 1/4

`python3 tools/seoul-city/build_fill.py <work dir>` (about 2 minutes; run it after
`build_quarter.py`) writes `public/regions/another-seoul/quarter/fill/`: every
building and lane of Seoul that no district or place has, in 500 m tiles that `src/game/quarter-fill.js` loads round the player.
Heights with no record are guessed the same way as above.

It also writes the parks, lawns and woods there (OSM, cut along the 125 m cells)
and trees: a jittered grid inside them, and a ring at the foot of every block of
9 storeys or more. The ring is made up: which blocks have lawn is not on record.

Then run `python3 tools/seoul-city/build_fill_map.py`: all of it as one 0.5 MB
picture (`fill/map.png`, 4 m a pixel), which the game's map shows until it is
near enough to draw single houses (`src/game/map-fill.js`). All of Seoul can be
walked (`src/game/quarter-city.js`): a negative number of storeys in a tile
only says that the land was closed when the tiles were made.
