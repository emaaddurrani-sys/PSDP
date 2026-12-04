// Prints the dashboard engine's figures as JSON, for tests/independent_check.py and tests/e2e_pages.py.
const C = require('./harness.js'); const F = C.FIN;
const r1 = (x) => Math.round(x * 10) / 10;
const c = F.cur(F.DEF); const agg = F.agg(c); const P = F.project(c);
const out = { books: {}, cur: {} };
F.tfYears(F.DEF).forEach((y) => { out.books[y.b] = { n: y.n, newN: y.newN, cost: r1(y.cost), exp: r1(y.exp), alloc: r1(y.alloc), tf: r1(y.opening) }; });
const cnt = (l) => l.length;
const dept = {}; F.groupBy(c, 'dept').forEach((l, k) => { dept[k] = { n: l.length, cost: r1(F.sum(l, 'cost')), alloc: r1(F.sum(l, 'alloc')) }; });
const dist = {}; F.groupBy(c, 'district').forEach((l, k) => { dist[k] = { n: l.length, tf: r1(F.sum(l, 'tf')) }; });
const fin = {}; F.finishYears(c).forEach((o) => { fin[o.c.k] = { n: o.l.length, tf: r1(o.a.tf) }; });
Object.assign(out.cur, {
  n: agg.n, newN: agg.newN, cost: r1(agg.cost), alloc: r1(agg.alloc), exp: r1(agg.exp), tf: r1(agg.tf), addl: r1(agg.addl), surplus: r1(agg.surplus),
  projAlloc: r1(P.projAlloc), projUtil: r1(P.projUtil),
  full: cnt(c.filter((v) => v.cls === 'full')), minor: cnt(c.filter((v) => v.cls === 'minor')), moderate: cnt(c.filter((v) => v.cls === 'moderate')),
  substantial: cnt(c.filter((v) => v.cls === 'substantial')), unlikely: cnt(c.filter((v) => v.cls === 'unlikely')),
  problematic: cnt(c.filter((v) => v.problematic)), red: cnt(c.filter((v) => v.risk === 'Red')), orange: cnt(c.filter((v) => v.risk === 'Orange')),
  legacy: cnt(c.filter((v) => v.legacy)), lt50: cnt(c.filter((v) => v.tfPct != null && v.tfPct >= 0 && v.tfPct < 50)),
  zeroAfter: cnt(c.filter((v) => v.tfBandAfter === 'z')), lowcost: cnt(c.filter((v) => v.addl > F.T.zero && v.addl <= 10)),
  gobDone: cnt(c.filter((v) => v.gobDone)), waitDonor: cnt(c.filter((v) => v.gobDone && v.cls !== 'full')), waitDonorFpa: r1(F.sum(c.filter((v) => v.gobDone && v.cls !== 'full'), 'fpaAddl')),
  dept, dist, finish: fin, depts: Object.keys(dept).length
});
console.log(JSON.stringify(out));
