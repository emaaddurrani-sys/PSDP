// Financial baseline for the redesign: every key output of the engine. `node tests/baseline.js --write` records it in
// docs/baseline_financials.json; tests/test_fin.js then checks the current outputs still match it exactly.
const fs = require('fs'), path = require('path');
const w = require('./harness.js'); const F = w.FIN;
const r2 = (x) => (x == null ? null : (Math.round(x * 100) / 100) || 0); // || 0 turns -0 into 0
const agg = (vs) => { const a = F.agg(vs); return { n: a.n, newN: a.newN, cost: r2(a.cost), alloc: r2(a.alloc), exp: r2(a.exp), tf: r2(a.tf), addl: r2(a.addl), surplus: r2(a.surplus) }; };
const snap = () => {
  const c = F.cur(F.DEF), P = F.project(c);
  const by = (k) => Object.fromEntries(Array.from(F.groupBy(c, k)).sort().map(([g, l]) => [g, agg(l)]));
  const cls = {}; F.CLS.forEach((k) => { cls[k.k] = agg(c.filter((v) => v.cls === k.k)); });
  const bands = {}; F.TFB.forEach((b) => { bands[b.k] = c.filter((v) => v.tfBand === b.k).length; });
  const opt = {}; [100, 1000, 5000].forEach((b) => F.STRATS.forEach((s) => { const o = F.optimize(b, s.k, { feasibleOnly: true }, F.DEF); opt[`${s.k}@${b}`] = { n: o.n, used: r2(o.used), tfAfter: r2(o.tfAfter) }; }));
  return {
    years: F.tfYears().map((y) => ({ fy: y.fy, n: y.n, newN: y.newN, cost: r2(y.cost), exp: r2(y.exp), opening: r2(y.opening), alloc: r2(y.alloc), annual: r2(y.annual), closing: r2(y.closingCarried), projected: r2(y.projected) })),
    portfolio2627: agg(c), projection: { opening: r2(P.opening), projAlloc: r2(P.projAlloc), projUtil: r2(P.projUtil) },
    bridge: F.bridge().steps.map((s) => [s.label, r2(s.v)]),
    completion: cls, tfBands: bands, problematic: c.filter((v) => v.problematic).length, legacy: c.filter((v) => v.legacy).length,
    lt50: c.filter((v) => v.tfPct != null && v.tfPct >= 0 && v.tfPct < 50).length,
    duplicates: Object.fromEntries(F.CATS.map((k) => [k.k, F.DC.pairs.filter((p) => p.cat === k.k).length])),
    optimiser: opt, departments: by('dept'), sectors: by('sector'), districts: by('district')
  };
};
module.exports = snap;
if (require.main === module && process.argv.includes('--write')) {
  const f = path.join(__dirname, '..', 'docs', 'baseline_financials.json');
  fs.writeFileSync(f, JSON.stringify({ recorded: new Date().toISOString().slice(0, 10), note: 'Financial outputs before the Emerald Glass redesign; tests/test_fin.js requires the engine to reproduce them exactly.', ...snap() }, null, 1));
  console.log('baseline written', f);
}
