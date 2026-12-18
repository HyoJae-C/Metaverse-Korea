// 「신당의 밤」 board 복: the pieces are animals of the twelve, not ink blocks (Yozi 2026-12-18:
// "how about animal shapes instead of blocks … and the square blocks could be sheep").
// A long stroke is a snake, the stem a dragon, a short side stroke a rabbit, a frame (口 田)
// a flock of sheep standing in that shape; decoys add a rooster, a monkey, a mouse.
// Drawn as SVG in cell units (one cell = 1), head at the piece's first cell, so a turned
// piece turns its animal. k: the kind; col: body colour (snakes, dragon, monkey);
// cells: [[x, y], …] where it lies. Returns SVG markup for inside an <svg>.
export function animal(k, col, cells) {
  const c = cells.map(([x, y]) => [x + 0.5, y + 0.5]), [hx, hy] = c[0];
  const d = c.length > 1 ? [Math.sign(c[0][0] - c[1][0]), Math.sign(c[0][1] - c[1][1])] : [0, -1], n = [-d[1], d[0]];
  const at = (f, s) => [hx + d[0] * f + n[0] * s, hy + d[1] * f + n[1] * s];
  const eyes = (r = 0.07) => [0.16, -0.16].map((s) => { const [x, y] = at(0.12, s); return `<circle cx="${x}" cy="${y}" r="${r + 0.035}" fill="#fff"/><circle cx="${x + d[0] * 0.03}" cy="${y + d[1] * 0.03}" r="${r * 0.7}" fill="#1b1410"/>`; }).join('');
  const path = (w, col) => `<polyline points="${c.map((q) => q.join(',')).join(' ')}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  if (k === 'pen') { // a flock of sheep standing in the shape: wool joined along the cells, a dark face on each
    const has = new Set(cells.map((q) => q.join(',')));
    const wool = cells.map(([x, y]) => (has.has((x + 1) + ',' + y) ? `<rect x="${x + 0.5}" y="${y + 0.2}" width="1" height=".6" fill="#f3efe6"/>` : '') + (has.has(x + ',' + (y + 1)) ? `<rect x="${x + 0.2}" y="${y + 0.5}" width=".6" height="1" fill="#f3efe6"/>` : '')
      + [[0.3, 0.3], [0.7, 0.3], [0.3, 0.7], [0.7, 0.7], [0.5, 0.5]].map(([u, v]) => `<circle cx="${x + u}" cy="${y + v}" r=".25" fill="#f3efe6"/>`).join('')).join('');
    const faces = cells.map(([x, y], j) => { const fx = x + 0.5 + (j % 2 ? 0.06 : -0.06), fy = y + 0.52; return `<ellipse cx="${fx - 0.2}" cy="${fy - 0.06}" rx=".09" ry=".05" fill="#3a302a"/><ellipse cx="${fx + 0.2}" cy="${fy - 0.06}" rx=".09" ry=".05" fill="#3a302a"/><ellipse cx="${fx}" cy="${fy}" rx=".15" ry=".19" fill="#3a302a"/><circle cx="${fx - 0.06}" cy="${fy - 0.03}" r=".03" fill="#fff"/><circle cx="${fx + 0.06}" cy="${fy - 0.03}" r=".03" fill="#fff"/>`; }).join('');
    return `<g stroke="#b9b09c" stroke-width=".05" paint-order="stroke">${wool}</g>${wool}${faces}`; }
  if (k === 'mouse') return `<path d="M${hx + 0.2} ${hy + 0.25}q.25 .1 .22 -.2" fill="none" stroke="#b98a8a" stroke-width=".06"/><ellipse cx="${hx}" cy="${hy + 0.08}" rx=".3" ry=".34" fill="#8d8d93"/><circle cx="${hx - 0.2}" cy="${hy - 0.2}" r=".14" fill="#8d8d93" stroke="#d9a7a7" stroke-width=".05"/><circle cx="${hx + 0.2}" cy="${hy - 0.2}" r=".14" fill="#8d8d93" stroke="#d9a7a7" stroke-width=".05"/><circle cx="${hx - 0.1}" cy="${hy}" r=".045" fill="#1b1410"/><circle cx="${hx + 0.1}" cy="${hy}" r=".045" fill="#1b1410"/><circle cx="${hx}" cy="${hy + 0.14}" r=".04" fill="#d98a8a"/>`;
  if (k === 'rabbit') { const [tx, ty] = c[1]; const ear = (s) => { const [x, y] = at(-0.42, s); return `<ellipse cx="${x}" cy="${y}" rx="${d[0] ? 0.3 : 0.09}" ry="${d[0] ? 0.09 : 0.3}" fill="#f6f2ea" stroke="#d9a7a7" stroke-width=".05"/>`; };
    return path(0.6, '#f6f2ea') + `<circle cx="${tx - d[0] * 0.3}" cy="${ty - d[1] * 0.3}" r=".15" fill="#fff" stroke="#cfc8b8" stroke-width=".03"/>` + ear(0.15) + ear(-0.15) + `<circle cx="${hx + d[0] * 0.08}" cy="${hy + d[1] * 0.08}" r=".33" fill="#f6f2ea" stroke="#cfc8b8" stroke-width=".03"/>` + eyes(0.055) + (() => { const [x, y] = at(0.3, 0); return `<circle cx="${x}" cy="${y}" r=".045" fill="#d98a8a"/>`; })(); }
  if (k === 'rooster') { const [mx, my] = c[2];
    const arm = (q, col, wide) => { const ax = q[0] - mx, ay = q[1] - my; return `<ellipse cx="${mx + ax * 0.62}" cy="${my + ay * 0.62}" rx="${ax ? 0.72 : wide}" ry="${ay ? 0.72 : wide}" fill="${col}"/>`; };
    const hd = [hx - mx, hy - my], [bx, by] = [hx + hd[0] * 0.33, hy + hd[1] * 0.33], side = [-hd[1], hd[0]];
    return arm(c[4], '#2f5a4a', 0.3) + arm(c[1], '#b5652a', 0.3) + arm(c[3], '#b5652a', 0.3) + `<circle cx="${mx}" cy="${my}" r=".5" fill="#f2ead8"/>`
      + `<circle cx="${hx - hd[0] * 0.1}" cy="${hy - hd[1] * 0.1}" r=".34" fill="#f2ead8"/><circle cx="${hx - hd[0] * 0.3}" cy="${hy - hd[1] * 0.3}" r=".14" fill="#c62f24"/><circle cx="${bx - hd[0] * 0.1}" cy="${by - hd[1] * 0.1}" r=".08" fill="#e0a52e"/>`
      + [0.14, -0.14].map((t) => `<circle cx="${hx + side[0] * t}" cy="${hy + side[1] * t}" r=".045" fill="#1b1410"/>`).join(''); }
  const [lx, ly] = c[c.length - 1];
  let o = path(k === 'dragon' ? 0.66 : 0.56, col);
  if (k === 'snake') o += c.slice(1).map(([x, y], j) => `<path d="M${x - 0.14} ${y}l.14 -.14l.14 .14l-.14 .14z" fill="${j % 2 ? '#e9d98a' : '#2a3a1a'}" opacity=".75"/>`).join('');
  if (k === 'dragon') o += c.slice(1).map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".13" fill="#e9c75a"/><path d="M${x + n[0] * 0.33 - d[0] * 0.15} ${y + n[1] * 0.33 - d[1] * 0.15}l${n[0] * 0.16 + d[0] * 0.15} ${n[1] * 0.16 + d[1] * 0.15}l${-n[0] * 0.16 + d[0] * 0.15} ${-n[1] * 0.16 + d[1] * 0.15}z" fill="#c62f24"/>`).join('');
  if (k === 'monkey') o += `<path d="M${lx} ${ly}q.35 .1 .3 -.3" fill="none" stroke="${col}" stroke-width=".1" stroke-linecap="round"/>`;
  o += `<circle cx="${hx}" cy="${hy}" r="${k === 'dragon' ? 0.44 : 0.4}" fill="${col}"/>`;
  if (k === 'monkey') o += [0.36, -0.36].map((s) => { const [x, y] = at(-0.05, s); return `<circle cx="${x}" cy="${y}" r=".13" fill="#e8c9a0" stroke="${col}" stroke-width=".05"/>`; }).join('') + (() => { const [x, y] = at(0.08, 0); return `<circle cx="${x}" cy="${y}" r=".27" fill="#e8c9a0"/>`; })();
  if (k === 'dragon') o += [0.2, -0.2].map((s) => { const [a, b] = at(-0.2, s), [e, f] = at(-0.52, s * 1.7); return `<path d="M${a} ${b}L${e} ${f}" stroke="#e9c75a" stroke-width=".09" stroke-linecap="round"/>`; }).join('') + [0.3, -0.3].map((s) => { const [a, b] = at(0.3, s * 0.5), [e, f] = at(0.46, s * 1.5); return `<path d="M${a} ${b}L${e} ${f}" stroke="#e9c75a" stroke-width=".05" stroke-linecap="round"/>`; }).join('');
  o += eyes();
  if (k === 'snake') { const [a, b] = at(0.36, 0), [e, f] = at(0.49, 0); o += `<path d="M${a} ${b}L${e} ${f}" stroke="#c62f24" stroke-width=".06" stroke-linecap="round"/>`; }
  return o;
}
