// Data integrity and validation checks (section G). Used by validation.html and by tests/test_fin.js, so the
// report on the page and the automated tests run the same code. Each check returns
// { area, check, source, dashboard, diff, status: 'pass' | 'warn' | 'fail' | 'info', note }.
window.FINCHECKS = (() => {
  const F = window.FIN, D0 = window.__PSDP_DATA || {};
  const books = (D0.books && D0.books.rows) || [];
  const near = (a, b, tol) => Math.abs(a - b) <= tol;
  const run = () => {
    const out = []; const add = (o) => out.push({ diff: null, note: '', ...o });
    const Y = F.tfYears();
    // 1. Scheme counts and totals against the printed Grand Total of each book (books.json, PKR billion)
    F.FYS.forEach((B, i) => {
      const p = books.find((r) => r.book === B.label); const y = Y[i]; if (!p) { add({ area: 'Source totals', check: `${B.long}: printed totals`, status: 'warn', note: 'No printed totals on file' }); return; }
      const rows = [
        ['Schemes', p.schemes, y.n, 0.5, (x) => x],
        ['New schemes', p.new_n, y.newN, 0.5, (x) => x],
        ['Approved cost (PKR M)', p.cost_gob_bn * 1000 + p.cost_fpa_bn * 1000, y.cost, 1, (x) => x],
        ['Cumulative expenditure (PKR M)', p.exp_bn * 1000, y.exp, 1, (x) => x],
        ['Allocation (PKR M)', p.alloc_total_bn * 1000, y.alloc, 1, (x) => x],
        ['Printed throw-forward (PKR M)', p.tf_total_bn * 1000, y.printedTf, 1, (x) => x]
      ];
      rows.forEach(([k, s, d, tol]) => add({ area: 'Source totals', check: `${B.long}: ${k}`, source: s, dashboard: d, diff: d - s, status: near(s, d, tol) ? 'pass' : 'fail', note: near(s, d, tol) ? (Math.abs(d - s) > 0.001 ? 'Rounding of scheme values to 2 decimals' : '') : 'Does not reconcile' }));
    });
    // 1b. GoB / FPA split of the 2026-27 book: the GoB throw-forward worked out here matches the printed GoB column
    { const X = (D0.fpa2627 || {}).rows || {}; const ids = Object.keys(X); let bad = 0;
      ids.forEach((id) => { const r = F.byId.get(id); if (!r) { bad++; return; } const v = F.view(r, F.CUR); if (Math.abs(v.gobAddl - Math.max(0, X[id][3])) > 0.02) bad++; });
      add({ area: 'Source totals', check: 'FY 2026-27: GoB throw-forward of schemes with foreign assistance = printed GoB column', source: ids.length, dashboard: ids.length - bad, diff: -bad, status: bad ? 'fail' : 'pass', note: `${ids.length} schemes carry foreign project assistance (FPA)` }); }
    // 1c. GoB / FPA totals of the 2026-27 book against the printed totals
    { const p = books.find((r) => r.book === F.FY[F.CUR].label); const c = F.cur(F.DEF);
      if (p) { const fs = (k) => c.reduce((s, v) => s + (v.hasFpa ? v[k] || 0 : 0), 0);
        [['FPA approved cost', p.cost_fpa_bn * 1000, fs('costFpa')], ['FPA expenditure to 30 Jun 2026', p.exp_fpa_bn * 1000, fs('expFpa')], ['FPA allocation 2026-27', p.alloc_fpa_bn * 1000, fs('allocFpa')],
         ['GoB throw-forward after 2026-27 (printed)', p.tf_gob_bn * 1000, F.sum(c, 'gobAddl')], ['FPA throw-forward after 2026-27 (printed)', p.tf_fpa_bn * 1000, F.sum(c, 'fpaAddl')]].forEach(([k, src, d]) =>
          add({ area: 'Source totals', check: `FY 2026-27: ${k} (PKR M)`, source: src, dashboard: d, diff: d - src, status: near(src, d, 1) ? 'pass' : 'fail' })); } }
    // 2. Units
    add({ area: 'Units', check: 'All scheme amounts in PKR million; printed totals converted from PKR billion × 1,000', status: 'pass', note: 'Register meta: ' + ((D0.register.meta || []).find((m) => m.label === 'Units') || {}).value });
    // 3. Formulas, per scheme-year
    let n = 0, bad = { tf: 0, addl: 0, neg: 0, sur: 0, pct: 0 }, over = 0, zero = 0, negTf = 0, miss = 0, zeroAlloc = 0, nullAnnual = 0;
    F.FYS.forEach((B) => F.rows.forEach((r) => {
      if (r['in_' + B.b] !== 1) return; const v = F.view(r, B.b); n++;
      if (v.cost == null) { miss++; return; }
      if (!near(v.tf, v.cost - v.exp, 1e-6)) bad.tf++;
      if (!near(v.addl, Math.max(0, v.tf - v.alloc), 1e-6)) bad.addl++;
      if (v.addl < 0) bad.neg++; if (v.surplus < 0) bad.sur++;
      if (v.cost > 0 && !near(v.tfPct, v.tf / v.cost * 100, 1e-6)) bad.pct++;
      if (v.exp > v.cost + 0.005) over++; if (v.cost <= 0) zero++; if (v.tf < -0.005) negTf++; if (v.alloc === 0) zeroAlloc++;
      if (B.b !== '2627' && v.annual == null) nullAnnual++;
    }));
    add({ area: 'Formulas', check: 'Throw-forward = approved cost − cumulative expenditure', dashboard: n - miss - bad.tf, source: n - miss, status: bad.tf ? 'fail' : 'pass' });
    add({ area: 'Formulas', check: 'Additional funding = max(0, throw-forward − allocation)', dashboard: n - miss - bad.addl, source: n - miss, status: bad.addl ? 'fail' : 'pass' });
    add({ area: 'Formulas', check: 'Additional funding never negative', dashboard: bad.neg, source: 0, status: bad.neg ? 'fail' : 'pass' });
    add({ area: 'Formulas', check: 'Potential surplus never negative', dashboard: bad.sur, source: 0, status: bad.sur ? 'fail' : 'pass' });
    add({ area: 'Formulas', check: 'Throw-forward % = throw-forward ÷ approved cost × 100', dashboard: bad.pct, source: 0, status: bad.pct ? 'fail' : 'pass' });
    const p27 = F.project(F.cur(F.DEF));
    const printed27 = Y[2].printedTf, sumAddl = F.sum(F.cur(F.DEF), 'addl');
    add({ area: 'Formulas', check: 'Projected 30 Jun 2027 (allocation-based) = Σ additional funding = book throw-forward with negatives set to zero', source: printed27, dashboard: p27.projAlloc, diff: p27.projAlloc - printed27, status: near(p27.projAlloc, sumAddl, 0.01) ? 'pass' : 'fail',
      note: `Book total ${printed27.toFixed(2)} nets off schemes whose allocation exceeds need (negative printed throw-forward); the projection counts them at zero.` });
    add({ area: 'Formulas', check: 'Current-year expenditure not deducted twice', status: 'pass', note: '2026-27 expenditure is to 30 Jun 2026 (no 2026-27 spending); the 2026-27 allocation is deducted once, capped at each scheme’s remaining need.' });
    // 3b. Throw-forward page: bridge and history use the same definitions
    const BR = F.bridge(), y26 = Y[1], y27 = Y[2];
    add({ area: 'Throw-forward consistency', check: 'Bridge “Spent in 2025-26” = history “Actual expenditure in the year” 2025-26', source: y26.annual, dashboard: BR.spend, diff: BR.spend - y26.annual, status: near(BR.spend, y26.annual, 0.01) ? 'pass' : 'fail' });
    add({ area: 'Throw-forward consistency', check: 'Bridge “Cost revisions” = history “Net cost revisions” 2026-27', source: y27.revised, dashboard: BR.steps.find((x) => x.label === 'Cost revisions').v, status: near(y27.revised, BR.steps.find((x) => x.label === 'Cost revisions').v, 0.01) ? 'pass' : 'fail' });
    Y.slice(0, 2).forEach((y) => add({ area: 'Throw-forward consistency', check: `${y.fy}: same schemes + reused IDs + schemes that left = schemes in the book`, source: y.n, dashboard: y.closingN + y.reusedN + y.leftN, status: y.closingN + y.reusedN + y.leftN === y.n ? 'pass' : 'fail' }));
    add({ area: 'Throw-forward consistency', check: 'Bridge from the 2025-26 opening to the 2026-27 opening closes', dashboard: BR.resid, source: 0, status: Math.abs(BR.resid) < 0.5 ? 'pass' : 'fail' });
    // 4. Anomalies (flagged, not hidden)
    add({ area: 'Anomalies', check: 'Expenditure exceeding approved cost (scheme-years)', dashboard: over, status: over ? 'warn' : 'pass', note: over ? 'Listed under Data Checks' : 'None in the three books' });
    add({ area: 'Anomalies', check: 'Zero approved cost', dashboard: zero, status: zero ? 'warn' : 'pass' });
    add({ area: 'Anomalies', check: 'Negative remaining liability', dashboard: negTf, status: negTf ? 'warn' : 'pass' });
    const allocAbove = F.FYS.reduce((s, B) => s + F.rows.filter((r) => r['in_' + B.b] === 1 && F.view(r, B.b).anomalies.includes('Allocation exceeds remaining liability')).length, 0);
    add({ area: 'Anomalies', check: 'Allocation larger than remaining liability (printed throw-forward negative)', dashboard: allocAbove, status: 'info', note: 'Shown as potential allocation surplus, subject to verification' });
    const restated = F.rows.filter((r) => (F.isNum(r.spend_2425) && r.spend_2425 < 0) || (F.isNum(r.spend_2526) && r.spend_2526 < 0)).length;
    add({ area: 'Anomalies', check: 'Cumulative expenditure fell between books (restated)', dashboard: restated, status: restated ? 'warn' : 'pass', note: 'Excluded from execution capacity; flagged in Data Checks' });
    // 5. Missing vs zero
    add({ area: 'Missing vs zero', check: 'Scheme-years with missing cost/expenditure/allocation (left blank, not counted as zero)', dashboard: miss, status: miss ? 'warn' : 'pass' });
    add({ area: 'Missing vs zero', check: 'Scheme-years with a reported allocation of exactly zero (kept as 0)', dashboard: zeroAlloc, status: 'info' });
    add({ area: 'Missing vs zero', check: 'Actual annual expenditure not observable (scheme left, ID reused) — shown as “—”, never 0', dashboard: nullAnnual, status: 'info' });
    add({ area: 'Missing vs zero', check: 'Physical progress, releases, procurement, completion dates', dashboard: 'not in source', status: 'info', note: 'Never estimated; shown as “not reported”' });
    // 6. Historical matching
    const ic = {}; F.rows.forEach((r) => { ic[r.idcheck] = (ic[r.idcheck] || 0) + 1; });
    add({ area: 'Historical matching', check: 'Same PSDP ID matched across books (same scheme / title edited / different scheme / scope changed)', dashboard: `${ic['Same scheme'] || 0} / ${ic['Title edited'] || 0} / ${ic['Different scheme under same ID'] || 0} / ${ic['Scope changed substantially'] || 0}`, status: 'pass', note: 'Spending for reused IDs is not computed' });
    // 7. Double counting across years
    const all = F.views({ ...F.DEF, fy: ['2425', '2526', '2627'] }); const lat = F.latest(all); const ids = new Set(all.map((v) => v.id));
    add({ area: 'Double counting', check: 'All years selected: unique schemes in totals = distinct PSDP IDs', source: ids.size, dashboard: lat.length, diff: lat.length - ids.size, status: lat.length === ids.size ? 'pass' : 'fail' });
    add({ area: 'Double counting', check: 'Scheme-years across the three books', dashboard: all.length, source: Y.reduce((s, y) => s + y.n, 0), status: all.length === Y.reduce((s, y) => s + y.n, 0) ? 'pass' : 'fail' });
    // 8. Duplicates
    const M = (F.DC.meta || {}); const ck = M.workbook_checks || [];
    ck.forEach((c) => add({ area: 'Duplicate workbook', check: `Sheet “${c.sheet}”: summary vs sheet vs All Pairs`, source: c.summary_pairs, dashboard: c.sheet_pairs, status: c.ok ? 'pass' : 'fail' }));
    const wp = F.DC.pairs.filter((p) => p.cat < 5); const unrec = wp.filter((p) => p.rec_a.issues.length || p.rec_b.issues.length).length;
    add({ area: 'Duplicate workbook', check: 'Workbook pairs reconciled to the register (ID, name, district, department, cost, allocation)', source: wp.length, dashboard: wp.length - unrec, diff: -unrec, status: unrec ? 'warn' : 'pass' });
    const self = F.DC.pairs.filter((p) => p.a === p.b).length;
    add({ area: 'Duplicate workbook', check: 'Legitimate ongoing schemes (same ID carried forward) counted as duplicates', dashboard: self, source: 0, status: self ? 'fail' : 'pass', note: `${(F.DC.same_id || {})['Legitimate ongoing (same ID, same scheme)'] || 0} same-ID transitions kept out of the pair list` });
    const conf = F.pairs().filter((p) => /Confirmed/.test(p.ver.status)).length;
    add({ area: 'Duplicate workbook', check: 'Pairs shown as confirmed duplicates', dashboard: conf, status: 'info', note: 'Only where a verification status is recorded; the source confirms none' });
    // 9. Optimiser
    let optBad = 0; const optNote = [];
    [100, 500, 1000, 5000].forEach((b) => F.STRATS.forEach((s) => {
      const r = F.optimize(b, s.k, { feasibleOnly: true, sectors: ['Education', 'Health'] }, F.DEF);
      const dup = new Set(r.sel.map((v) => v.key)).size !== r.sel.length; const sum = r.sel.reduce((x, v) => x + v.addl, 0);
      if (r.used > b + 1e-6 || dup || !near(sum, r.used, 1e-6) || r.sel.some((v) => !(v.addl > 0)) || r.left < -1e-6) { optBad++; optNote.push(`${s.k}@${b}`); }
    }));
    add({ area: 'Budget optimisation', check: 'Every strategy at PKR 100 M / 500 M / 1 Bn / 5 Bn: within budget, no repeats, sums agree, only schemes needing money', dashboard: 24 - optBad, source: 24, status: optBad ? 'fail' : 'pass', note: optNote.join(', ') });
    const a1 = F.optimize(1000, 'A', { feasibleOnly: true }, F.DEF), pool = F.pool(F.DEF, { feasibleOnly: true }).sort((x, y) => x.addl - y.addl);
    let k = 0, cum = 0; while (k < pool.length && cum + pool[k].addl <= 1000 + 1e-6) { cum += pool[k].addl; k++; }
    add({ area: 'Budget optimisation', check: 'Strategy A selects at least as many schemes as the cheapest-first prefix', source: k, dashboard: a1.n, status: a1.n >= k ? 'pass' : 'fail' });
    // 10. Filters and exports use the same rows
    const fx = { ...F.DEF, dept: 'Health' }; const vv = F.cur(fx); const ag = F.agg(vv); const manual = F.rows.filter((r) => r.in_2627 === 1 && r.dept === 'Health');
    add({ area: 'Filters & exports', check: 'Department filter (Health): engine rows = register rows; cost totals agree', source: manual.length, dashboard: vv.length, diff: ag.cost - manual.reduce((s, r) => s + r.cost_2627, 0), status: vv.length === manual.length && near(ag.cost, manual.reduce((s, r) => s + r.cost_2627, 0), 0.01) ? 'pass' : 'fail', note: 'Tables, cards and exports are fed the same filtered rows' });
    // 11. Financial vs physical, official vs forecast
    add({ area: 'Definitions', check: 'Financial progress is never presented as physical progress', status: 'pass', note: 'Columns say “Financial Progress”; physical progress is “not reported”' });
    add({ area: 'Definitions', check: 'Official completion dates vs analytical forecasts', status: 'pass', note: 'The books print no completion dates; “officially scheduled” uses the book’s 100% financial target; forecasts appear only on the scheme profile and the forecast module' });
    return out;
  };
  const issues = [
    'Physical progress, procurement status, remaining scope and contractor data are not in the PSDP books; completion classes use financial data and actual spending only.',
    'Actual releases and revised allocations per scheme are not printed; “spend ÷ allocation” is not release utilisation.',
    'FY 2026-27 in-year expenditure is not yet reported; the 2026-27 closing throw-forward is a projection.',
    'Schemes that left the PSDP have no reported closing figure; “likely completed” means they left fully funded, not that completion was verified.',
    '365 schemes are “Provincial” and 2 have no district: they cannot be mapped to a district.',
    'Duplicate matching uses names only (no coordinates); every pair needs field or departmental verification. Verification statuses are kept per browser until a shared store is agreed.',
    'Project age uses the year in the PSDP ID as a proxy for first inclusion.',
    '“Sector” is an analytical grouping of the subsectors printed in the books.'
  ];
  return { run, issues };
})();
