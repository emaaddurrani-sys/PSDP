// Unit, integration and reconciliation tests for the finance engine.  Run:  node tests/test_fin.js
const assert = require('assert');
const w = require('./harness.js');
const F = w.FIN;
let passed = 0, failed = 0;
const t = (name, fn) => { try { fn(); passed++; console.log('  ok   ' + name); } catch (e) { failed++; console.log('  FAIL ' + name + '\n       ' + e.message); } };
const near = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol;

console.log('Unit: scheme formulas (synthetic schemes from the brief)');
const mk = (id, cost, exp, alloc, extra = {}) => ({ id, title: id, dept: 'Test', sector: 'Roads', district: 'Quetta', division: 'Quetta', id_year: 2020, first_fy: '2020-21', first_book: '2026-27',
  in_2627: 1, cost_2627: cost, exp_2627: exp, alloc_2627: alloc, risk: 'Green', no_spend_2526: 0, no_spend_years: 0, spend_2425: null, spend_2526: null, status: 'Ongoing', ...extra });
const A = F.view(mk('TEST-A', 10, 0, 1), '2627'), B = F.view(mk('TEST-B', 1000, 900, 10), '2627');
t('Scheme A: remaining 10, additional 9, allocation coverage 10%', () => { assert(near(A.tf, 10)); assert(near(A.addl, 9)); assert(near(A.cover, 0.1)); });
t('Scheme B: progress 90%, remaining 100, additional 90', () => { assert(near(B.fp, 0.9)); assert(near(B.tf, 100)); assert(near(B.addl, 90)); });
t('A needs less additional funding than B despite lower progress', () => assert(A.addl < B.addl && A.fp < B.fp));
const S = F.view(mk('TEST-S', 100, 95, 8), '2627');
t('Surplus = max(0, allocation − remaining) = 3; additional = 0', () => { assert(near(S.surplus, 3)); assert(near(S.addl, 0)); assert(S.anomalies.includes('Allocation exceeds remaining liability')); });
t('Throw-forward bands', () => { assert.strictEqual(F.tfBand(0), 'z'); assert.strictEqual(F.tfBand(10), 'vl'); assert.strictEqual(F.tfBand(25), 'l'); assert.strictEqual(F.tfBand(49.99), 'm'); assert.strictEqual(F.tfBand(50), 'h'); assert.strictEqual(F.tfBand(75.01), 'vh'); });
t('Fully funded scheme counts as expected to complete whatever its spending record (decision 2026-12-04)', () => { const v = F.view(mk('TEST-ST', 50, 40, 10, { no_spend_2526: 1, spend_2526: 0, spend_2425: 5 }), '2627'); assert.strictEqual(v.addl, 0); assert.strictEqual(v.cls, 'full'); assert(v.execNote.length > 0 && v.execOk === false); });
t('Missing values give "nodata", not zero', () => { const v = F.view(mk('TEST-N', null, null, null), '2627'); assert.strictEqual(v.cls, 'nodata'); assert.strictEqual(v.tf, null); });

console.log('Integration: filters, years, optimiser');
t('FY filter multi-select returns scheme-years of each book', () => { const v = F.views({ ...F.DEF, fy: ['2526', '2627'] }); assert.strictEqual(v.length, 6183 + 5618); });
t('Latest-per-scheme removes double counting', () => { const v = F.views({ ...F.DEF, fy: ['2425', '2526', '2627'] }); assert.strictEqual(F.latest(v).length, new Set(v.map((x) => x.id)).size); });
t('Problematic group exists only in 2026-27', () => { assert.strictEqual(F.views({ ...F.DEF, fy: ['2526'], group: 'problematic' }).length, 0); assert(F.cur({ ...F.DEF, group: 'problematic' }).length > 0); });
t('Completion classes cover every 2026-27 scheme once', () => { const v = F.cur(F.DEF); const n = F.CLS.reduce((s, c) => s + v.filter((x) => x.cls === c.k).length, 0); assert.strictEqual(n, v.length); });
t('Strategy A is cheapest-first and within budget', () => { const r = F.optimize(500, 'A', {}, F.DEF); assert(r.used <= 500 + 1e-6); for (let i = 1; i < r.sel.length; i++) assert(r.sel[i].addl >= r.sel[i - 1].addl - 1e-9); });
t('Strategy D puts priority sectors first', () => { const r = F.optimize(300, 'D', { sectors: ['Health'], onlyPriority: true }, F.DEF); assert(r.sel.every((v) => v.sector === 'Health')); });
t('Strategy F (balanced) spreads across departments', () => { const r = F.optimize(2000, 'F', { by: 'dept', weight: 'equal' }, F.DEF); assert(new Set(r.sel.map((v) => v.dept)).size > 5); });
t('Scenario never changes actual throw-forward', () => { const before = F.project(F.cur(F.DEF)).latest; F.optimize(5000, 'C', {}, F.DEF); assert(near(F.project(F.cur(F.DEF)).latest, before)); });
t('Bridge from 2025-26 to 2026-27 closes', () => { const b = F.bridge(); assert(Math.abs(b.resid) < 0.5); });
t('Bridge closes under a department filter', () => { const b = F.bridge({ ...F.DEF, dept: 'School Education' }); assert(Math.abs(b.resid) < 0.5, 'residual ' + b.resid); });

console.log('Reconciliation: data validation report (src/finchecks.js)');
const rep = w.FINCHECKS.run();
rep.forEach((r) => t(`[${r.area}] ${r.check}`, () => assert(r.status !== 'fail', `source ${r.source} dashboard ${r.dashboard} ${r.note || ''}`)));

console.log('Regression: financial outputs unchanged since the redesign baseline (docs/baseline_financials.json)');
{
  const fs = require('fs'), path = require('path'); const bf = path.join(__dirname, '..', 'docs', 'baseline_financials.json');
  if (fs.existsSync(bf)) {
    const base = JSON.parse(fs.readFileSync(bf, 'utf8')); const now = require('./baseline.js')();
    Object.keys(now).forEach((k) => t(`baseline: ${k}`, () => assert.deepStrictEqual(JSON.parse(JSON.stringify(now[k])), base[k])));
  }
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
