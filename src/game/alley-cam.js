// The camera in a narrow alley at the all-1/4 size (?scale=quarter). A wall
// close behind you used to bring it in until it sat in your hair; the houses
// are only 2 to 4 m tall there, so it goes up instead and looks down the
// alley. No wall is crossed: it stays over the same spot, only higher.
const STEEP = 1.8; // at most this much up for each metre back (about 60°)
const FROM = 0.8, FULL = 0.5; // share of the way back left: from where it rises, and where it has risen all the way

// back: how far back it stands now; want: how far with nothing in the way;
// dist: the camera's whole distance; rise: how high it would be; pitch: the
// player's (looking up at something: left alone). Returns how high it goes.
export function alleyRise({ back, want, dist, rise, pitch }) {
  if (pitch < 0.15 || !(want > 0)) return rise;
  const k = Math.max(0, Math.min(1, (FROM - back / want) / (FROM - FULL)));
  const up = Math.min(STEEP * back, Math.sqrt(Math.max(0, (dist * 0.85) ** 2 - back * back)));
  return up > rise ? rise + (up - rise) * k : rise;
}
