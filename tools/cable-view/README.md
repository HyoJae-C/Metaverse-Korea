The view from the Namsan cable car: `bake.py` makes `public/cable-view.json`, which
`src/game/cable-view.js` draws (downloaded only when you come to a station).

It needs numpy and pillow, and twenty elevation tiles (AWS Terrain Tiles, SRTM, public domain):
`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/12/<x>/<y>.png`, x 3491-3494,
y 1583-1587, saved as `/tmp/dem/<x>-<y>.png`. The buildings come from the map's own
quarter-size tiles, so what is left off the map is left off here too.
