Draft of the Namsan cable car's own scene (not in the game yet).

`npx vite --port 5199`, then open `/tools/cable-view/index.html?look=day|sunset|night&snow=0..1` and call
`ride(t)` (0-40 s) or `shot(k, 'in' | 'out' | 'top')` in the console.
`bake.py` makes `view.json` from the quarter-size map and AWS terrain tiles
(elevation-tiles-prod/terrarium/12, x 3491-3494, y 1583-1587, saved as /tmp/dem/x-y.png).
