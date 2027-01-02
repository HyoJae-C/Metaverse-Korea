// Religious places (a cathedral and two temples): like homes, the operators'
// 👁 view never shows them (Yozi 2027-01-01). The server holds the same list
// and is what decides (supabase/290_ops_watch.sql, tests/watch.test.mjs
// compares); this copy only closes the view the moment someone walks in,
// before their next report. Jongmyo, Dongmyo and the palaces are heritage
// sites, not on the list.
export const WORSHIP_ROOMS = ['myeongdong-cathedral', 'jogyesa-daeungjeon', 'bongeunsa-daeungjeon'];

// Their grounds on the street: [x0, z0, x1, z1] in world metres.
export const WORSHIP_GROUNDS = [
  [-1542, -556, -1478, -483], // Myeongdong Cathedral and its yard
  [-1659, -845, -1609, -791], // Jogyesa (data/jogyesa.js site)
  [-50, 744, 79, 866], // Bongeunsa (scripts/bongeunsa-layout.mjs grounds)
];

export const inWorship = (x, z) => WORSHIP_GROUNDS.some(([x0, z0, x1, z1]) => x >= x0 && x <= x1 && z >= z0 && z <= z1);
