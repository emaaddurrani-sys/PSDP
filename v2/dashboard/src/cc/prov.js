// Provincial comparison: Balochistan against Punjab, Khyber Pakhtunkhwa and Sindh
window.pv = {};
pv.P = ['Balochistan', 'Punjab', 'Khyber Pakhtunkhwa', 'Sindh'];
pv.B = ['Balochistan', 'Punjab', 'Khyber Pakhtunkhwa', 'Sindh'];
pv.col = { Balochistan: '#1EAB73', Punjab: '#518FE0', 'Khyber Pakhtunkhwa': '#D8BA79', Sindh: '#98BDED' };
pv.short = { Balochistan: 'Balochistan', Punjab: 'Punjab', 'Khyber Pakhtunkhwa': 'KP', Sindh: 'Sindh' };
pv.num = (v, d = 0) => (v == null || Number.isNaN(Number(v)) ? null : Number(v));
pv.clamp = (x) => Math.max(0, Math.min(100, x));
pv.w = (k, d) => { const v = dash.params()[k]; return v === '' || v == null || Number.isNaN(Number(v)) ? d[k] : Number(v); };

dash.loader('pvschemes', {
  description: 'Scheme rows stored as columns with numbered word lists; this turns them back into one row per scheme.',
  fn: ({ answer }) => {
    const cols = answer.columns, dicts = answer.dicts;
    const data = answer.data.map((a) => { const r = {}; cols.forEach((c, j) => { const v = a[j]; r[c] = dicts[c] && v !== null ? dicts[c][v] : v; }); return r; });
    return { data, columns: cols, meta: answer.meta };
  }
});

// Value lookup: metric key -> province -> row
pv.idx = (metrics) => { const m = {}; metrics.forEach((r) => { (m[r.metric] = m[r.metric] || {})[r.province] = r; }); return m; };
pv.get = (m, k, p) => (m[k] && m[k][p] && m[k][p].value != null ? Number(m[k][p].value) : null);

dash.calc('pvhead', {
  title: 'Province headline figures, 2026-27',
  description: 'One row per province: budget, development outlay and the main ratios, with how each figure is known (verified, reported, calculated or not available).',
  inputs: ['pvmetrics'],
  fn: (metrics) => {
    const m = pv.idx(metrics);
    const keys = ['budget', 'dev', 'dev_own', 'dev_ext', 'dev_prev', 'dev_share', 'dev_pc', 'dev_km2', 'dev_yoy', 'ext_share', 'schemes', 'ongoing', 'new', 'alloc_per_scheme', 'alloc_new_share', 'tf_local', 'tf_ratio', 'tf_pc', 'token', 'pop', 'area', 'fed_alloc', 'fed_tf',
      'tf_open', 'tf_close', 'tf_ratio_open', 'clearance', 'tf_pct_budget', 'tf_per_scheme', 'funding_cov', 'new_cost', 'alloc_ongoing', 'alloc_newsch', 'avg_cost', 'median_cost', 'overdue_share', 'schemes_per_bn',
      'completion_rate', 'completed', 'util_2526', 'dev_per_district', 'schemes_per_m', 'dev_own_rev', 'districts', 'own_rev', 'cost', 'exp', 'approved', 'unapproved', 'alloc_book', 'dev_rev_2526'];
    return pv.P.map((p) => { const o = { province: p }; keys.forEach((k) => { o[k] = pv.get(m, k, p); o[k + '_st'] = m[k] && m[k][p] ? m[k][p].status : 'Not available'; }); return o; });
  }
});

dash.calc('pvh2h', {
  title: 'Balochistan against the chosen province',
  description: 'Key ratios for Balochistan and the province chosen in the selector, with the difference and how each figure is known.',
  inputs: ['pvhead'],
  fn: (head) => {
    const cmp = dash.params().cmp || 'Khyber Pakhtunkhwa';
    const b = head.find((r) => r.province === 'Balochistan'), c = head.find((r) => r.province === cmp) || head[1];
    const L = [['budget', 'Total budget', 'PKR Bn'], ['dev', 'Development outlay', 'PKR Bn'], ['dev_share', 'Development share of budget', '%'], ['dev_pc', 'Development per person', 'PKR'], ['dev_km2', 'Development per sq km', 'PKR'],
      ['dev_per_district', 'Development per district', 'PKR Bn'], ['dev_yoy', 'Change vs 2025-26 budget', '%'], ['ext_share', 'Foreign and federal share', '%'], ['schemes', 'Schemes in the ADP', ''], ['schemes_per_m', 'Schemes per million people', 'dec'],
      ['schemes_per_bn', 'Schemes per PKR 1 Bn allocated', 'dec'], ['avg_cost', 'Average approved cost per scheme', 'PKR M'], ['median_cost', 'Median approved cost per scheme', 'PKR M'], ['alloc_per_scheme', 'Average allocation per scheme', 'PKR M'],
      ['alloc_new_share', 'Allocation to new schemes', '%'], ['tf_open', 'Opening throw-forward', 'PKR Bn'], ['tf_ratio_open', 'Throw-forward ratio', 'years'], ['clearance', 'Funding clearance period', 'years'],
      ['tf_pc', 'Provincial throw-forward per person', 'PKR'], ['funding_cov', 'Funding adequacy of ongoing schemes', '%'], ['util_2526', 'Utilisation 2025-26', '%'], ['completion_rate', 'Annual completion rate', '%'], ['overdue_share', 'Ongoing schemes past normal duration', '%']];
    return L.map(([k, label, unit]) => ({ key: k, label, unit, bal: b[k], other: c[k], bal_st: b[k + '_st'], other_st: c[k + '_st'], diff: b[k] != null && c[k] != null ? b[k] - c[k] : null,
      pct: b[k] != null && c[k] ? b[k] / c[k] - 1 : null, ratio: b[k] != null && c[k] ? Math.round(b[k] / c[k] * 100) / 100 : null, cmp: c.province }));
  }
});

pv.band = (cost) => cost < 10 ? 'Micro < 10M' : cost < 50 ? 'Small 10–50M' : cost < 100 ? 'Medium 50–100M' : cost < 500 ? 'Large 100–500M' : cost < 1000 ? 'Major 500M–1Bn' : cost < 5000 ? 'Strategic 1–5Bn' : cost < 10000 ? 'Mega 5–10Bn' : 'Flagship ≥ 10Bn';
pv.bands = ['Micro < 10M', 'Small 10–50M', 'Medium 50–100M', 'Large 100–500M', 'Major 500M–1Bn', 'Strategic 1–5Bn', 'Mega 5–10Bn', 'Flagship ≥ 10Bn'];
dash.calc('pvcat', {
  title: 'Schemes by cost category',
  description: 'Schemes of all four provinces in their 2026-27 books by approved cost (PKR M): count, cost, allocation and throw-forward, each also as a share of the province total.',
  inputs: ['pvschemes'],
  fn: (s) => {
    const out = [];
    pv.B.forEach((p) => {
      const g = s.filter((r) => r.prov === p);
      const T = { n: g.length, cost: pdSum(g, 'cost'), alloc: pdSum(g, 'alloc'), tf: pdSum(g, 'tf') };
      pv.bands.forEach((band) => { const v = g.filter((r) => pv.band(r.cost) === band);
        out.push({ key: p + '|' + band, province: p, band, schemes: v.length, cost_bn: pdBn(pdSum(v, 'cost')), alloc_bn: pdBn(pdSum(v, 'alloc')), tf_bn: pdBn(pdSum(v, 'tf')),
          sh_schemes: v.length / T.n, sh_cost: pdSum(v, 'cost') / T.cost, sh_alloc: pdSum(v, 'alloc') / T.alloc, sh_tf: pdSum(v, 'tf') / T.tf }); });
    });
    return out;
  }
});

dash.calc('pvport', {
  title: 'Portfolio structure: concentration, token funding and age',
  description: 'All four provinces: share of allocation in the 10, 20 and 50 largest schemes, schemes on token or zero allocation, new-scheme share, and schemes by age since first inclusion.',
  inputs: ['pvschemes'],
  fn: (s) => pv.B.map((p) => {
    const g = s.filter((r) => r.prov === p), A = pdSum(g, 'alloc'), C = pdSum(g, 'cost');
    const byA = g.map((r) => r.alloc).sort((a, b) => b - a), byC = g.map((r) => r.cost).sort((a, b) => b - a);
    const top = (arr, n, T) => arr.slice(0, n).reduce((x, y) => x + y, 0) / T;
    const on = g.filter((r) => r.prog === 'Ongoing'), age = (r) => 2026 - (r.start || 2026);
    return { province: p, schemes: g.length, ongoing: on.length, new: g.filter((r) => r.prog === 'New').length, alloc_bn: pdBn(A), cost_bn: pdBn(C), tf_bn: pdBn(pdSum(g, 'tf')),
      top10_alloc: top(byA, 10, A), top20_alloc: top(byA, 20, A), top50_alloc: top(byA, 50, A), top10_cost: top(byC, 10, C), top50_cost: top(byC, 50, C),
      token: g.filter((r) => r.token === 1).length, token_share: g.filter((r) => r.token === 1).length / g.length, zero: g.filter((r) => r.zero === 1).length,
      new_share_alloc: pdSum(g.filter((r) => r.prog === 'New'), 'alloc') / A, under_10m: g.filter((r) => r.alloc < 10).length,
      approved: g.filter((r) => r.appr === 'Approved').length, unapproved: g.filter((r) => r.appr === 'Unapproved').length, revision: g.filter((r) => r.appr === 'Under revision').length,
      age_0_2: on.filter((r) => age(r) <= 2).length, age_3_5: on.filter((r) => age(r) > 2 && age(r) <= 5).length, age_6_10: on.filter((r) => age(r) > 5 && age(r) <= 10).length, age_10p: on.filter((r) => age(r) > 10).length };
  })
});

// Development Scheme Risk Score (master prompt §5): 0–100 per ongoing scheme, weights and class thresholds set by the sliders.
// Components are pre-scored 0–100 in the data; a component with no data for a scheme is left out and the rest re-weighted.
pv.sdef = [['sw1', 'Time overrun and scheme age', 'r1', 'age ÷ normal duration for its cost (2–6 years): half the normal age or less = 0, twice or more = 100'],
  ['sw2', 'Funding inadequacy', 'r2', 'years to finish at this year’s allocation: 1 year or less = 0, 10 years or more (or no allocation) = 100'],
  ['sw3', 'Financial progress deficiency', 'r3', 'expected spending for its age minus actual spending: no gap = 0, 60 points behind = 100'],
  ['sw4', 'Cost escalation', 'r4', 'rise in approved cost since its first PSDP book, 50%+ = 100 (Balochistan only: other books have one year)'],
  ['sw5', 'Repeated allocation without progress', 'r5', 'funding pattern across three books (Balochistan only)']];
pv.sw0 = { sw1: 25, sw2: 25, sw3: 20, sw4: 15, sw5: 15 };
pv.th0 = { th1: 80, th2: 60, th3: 40 };
pv.cls = ['Critical', 'High', 'Moderate', 'Low', 'Not scored'];
pv.clsCol = { Critical: '#D65D5D', High: '#DABE80', Moderate: '#D6B773', Low: '#23C484', 'Not scored': '#99B3A9' };
pv.sScore = (r, W, T) => {
  if (r.prog !== 'Ongoing' || !(r.cost >= 1)) return { score: null, cls: 'Not scored', cov: 0 };
  let s = 0, w = 0, all = 0;
  pv.sdef.forEach(([k, , f]) => { all += W[k]; if (r[f] != null) { s += W[k] * r[f]; w += W[k]; } });
  const score = w ? Math.round(s / w) : null;
  return { score, cov: all ? w / all : 0, cls: score == null ? 'Not scored' : score >= T.th1 ? 'Critical' : score >= T.th2 ? 'High' : score >= T.th3 ? 'Moderate' : 'Low' };
};
pv.sw = () => ({ W: Object.fromEntries(pv.sdef.map(([k]) => [k, pv.w(k, pv.sw0)])), T: { th1: pv.w('th1', pv.th0), th2: pv.w('th2', pv.th0), th3: pv.w('th3', pv.th0) } });

dash.calc('pvscored', {
  title: 'Schemes of all four provinces with their risk score',
  description: 'Every scheme in the four 2026-27 books with its Development Scheme Risk Score (0–100) and class under the current weights and thresholds. New schemes, other programmes and placeholder entries costing under PKR 1 M are not scored.',
  inputs: ['pvschemes'],
  fn: (s) => { const { W, T } = pv.sw(); return s.map((r) => ({ ...r, ...pv.sScore(r, W, T) })); }
});
dash.calc('pvrclass', {
  title: 'Schemes by risk class and province',
  description: 'Number of schemes, 2026-27 allocation and opening throw-forward (PKR Bn) in each risk class, per province.',
  inputs: ['pvscored'],
  fn: (s) => { const out = []; pv.P.forEach((p) => { const g = s.filter((r) => r.prov === p);
    pv.cls.forEach((c) => { const v = g.filter((r) => r.cls === c); out.push({ key: p + '|' + c, province: p, cls: c, schemes: v.length, share: v.length / g.length, alloc_bn: pdBn(pdSum(v, 'alloc')), tf_bn: pdBn(pdSum(v, 'tf_open')) }); }); });
    return out; }
});
pv.views = {
  risk: ['Risk-ranked register', (a, b) => (b.score ?? -1) - (a.score ?? -1) || b.tf_open - a.tf_open],
  oldest: ['Oldest incomplete schemes', (a, b) => (b.age ?? -1) - (a.age ?? -1) || b.tf_open - a.tf_open],
  clearance: ['Longest funding clearance', (a, b) => (b.yrs ?? 1e9) - (a.yrs ?? 1e9)],
  inadequate: ['Inadequate allocation (token-funded)', (a, b) => b.tf_open - a.tf_open],
  unapproved: ['Unapproved but funded', (a, b) => b.alloc - a.alloc],
  liability: ['Largest outstanding liability', (a, b) => b.tf_open - a.tf_open]
};
dash.calc('pvrlist', {
  title: 'Problematic scheme register, four provinces',
  description: 'Schemes under the province, risk-class, sector-group and search filters, for the chosen view (risk-ranked, oldest, longest clearance, token-funded, unapproved but funded, largest liability); first 400.',
  inputs: ['pvscored'],
  fn: (s) => {
    const p = dash.params(), q = (p.pvq || '').trim().toLowerCase(), v = p.pvv || 'risk';
    const f = s.filter((r) => (!p.pvp || r.prov === p.pvp) && (!p.pvcl || r.cls === p.pvcl) && (!p.pvgr || r.group === p.pvgr)
      && (!q || (r.title || '').toLowerCase().includes(q) || String(r.id || '').toLowerCase().includes(q) || (r.place || '').toLowerCase().includes(q))
      && (v === 'risk' ? r.score != null : v === 'oldest' ? r.prog === 'Ongoing' : v === 'clearance' ? r.prog === 'Ongoing' && r.yrs != null : v === 'inadequate' ? r.token === 1 && r.prog === 'Ongoing'
        : v === 'unapproved' ? r.appr === 'Unapproved' && r.alloc > 0 : true));
    return f.sort((pv.views[v] || pv.views.risk)[1]).slice(0, 400).map((r) => ({ key: r.prov + '|' + r.id + '|' + r.page, prov: r.prov, id: r.id, title: r.title, place: r.place, sector: r.sector, start: r.start, age: r.age,
      appr: r.appr, cost: r.cost, exp: r.exp, alloc: r.alloc, tf_open: r.tf_open, fin: r.fin, yrs: r.yrs, score: r.score, cls: r.cls, page: r.page, total: f.length }));
  }
});

// Provincial Development Portfolio Performance Index (master prompt §6)
pv.pdef = [['pw1', 'Throw-forward sustainability', (h) => h.tf_ratio_open, (v) => 100 - (v - 2) / 8 * 100, 'opening throw-forward ÷ annual allocation: 2 years or less = 100, 10 years or more = 0'],
  ['pw2', 'Scheme completion efficiency', (h) => h.completion_rate, (v) => v / 0.4 * 100, 'schemes completed in a year ÷ schemes in the previous book: 40%+ = 100'],
  ['pw3', 'Development budget utilisation', (h) => h.util_2526, (v) => Math.min(1, v) * 100, '2025-26 spending ÷ budget, capped at 100%'],
  ['pw4', 'Funding adequacy', (h) => h.funding_cov, (v) => v / 0.33 * 100, 'allocation to ongoing schemes ÷ their remaining cost: a third or more = 100'],
  ['pw5', 'Portfolio concentration and prioritisation', (h) => (h.alloc_per_scheme == null || h.alloc_new_share == null ? null : h), (h) => (pv.clamp((Math.log(Math.max(h.alloc_per_scheme, 1)) - Math.log(25)) / (Math.log(500) - Math.log(25)) * 100) + pv.clamp((1 - h.alloc_new_share - 0.5) / 0.5 * 100)) / 2, 'average of: allocation per scheme (PKR 25 M = 0, 500 M = 100, log) and share to ongoing schemes (50% = 0, 100% = 100)'],
  ['pw6', 'Time and cost management', (h) => h.overdue_share, (v) => 100 - v * 100, 'share of ongoing schemes older than their normal duration: none = 100, all = 0']];
pv.pw0 = { pw1: 25, pw2: 20, pw3: 20, pw4: 15, pw5: 10, pw6: 10 };
pv.score = (parts, W) => { let s = 0, w = 0, all = 0; parts.forEach((p) => { all += W[p.k]; if (p.s != null) { s += W[p.k] * p.s; w += W[p.k]; } }); return { score: w ? Math.round(s / w * 10) / 10 : null, coverage: all ? w / all : 0 }; };
pv.perf = (head, W) => head.map((h) => {
  const parts = pv.pdef.map(([k, , f, sc]) => { const v = f(h); return { k, s: v == null ? null : Math.round(pv.clamp(sc(v))) }; });
  return { province: h.province, ...pv.score(parts, W), parts };
});
dash.calc('pvindex', {
  title: 'Provincial development portfolio performance index',
  description: 'Weighted 0–100 index per province (higher = better) from the six criteria of the brief; weights from the sliders. Rank range is the best and worst rank across eight weightings; ranks are provisional where data covers under 80% of the weight.',
  inputs: ['pvhead'],
  fn: (head) => {
    const W = Object.fromEntries(pv.pdef.map(([k]) => [k, pv.w(k, pv.pw0)]));
    const base = pv.perf(head, W);
    const variants = [W, Object.fromEntries(Object.keys(W).map((k) => [k, 1]))].concat(Object.keys(W).map((k) => ({ ...W, [k]: W[k] * 2 })));
    const ranks = variants.map((V) => { const r = pv.perf(head, V).sort((a, b) => (b.score ?? -1) - (a.score ?? -1)); return Object.fromEntries(r.map((x, i) => [x.province, i + 1])); });
    return base.map((b) => { const rs = ranks.map((r) => r[b.province]); const o = { province: b.province, score: b.score, coverage: b.coverage, rank: ranks[0][b.province], rank_best: Math.min(...rs), rank_worst: Math.max(...rs), provisional: b.coverage < 0.8 };
      b.parts.forEach((p, i) => { o['p' + (i + 1)] = p.s; }); return o; }).sort((a, b) => a.rank - b.rank);
  }
});

// Sector groups by province: schemes, cost, allocation, throw-forward and years to clear
dash.calc('pvsector', {
  title: 'Sector groups by province',
  description: 'Per province and sector group: schemes, approved cost, 2026-27 allocation, opening throw-forward (PKR Bn), average cost (PKR M), share of allocation and years of throw-forward at this year’s allocation.',
  inputs: ['pvschemes'],
  fn: (s) => { const out = []; pv.P.forEach((p) => { const g = s.filter((r) => r.prov === p), A = pdSum(g, 'alloc');
    d3.groups(g, (r) => r.group).forEach(([grp, v]) => { const a = pdSum(v, 'alloc'), al = p === 'Sindh' ? pdSum(v, 'local_alloc') : a;
      out.push({ key: p + '|' + grp, province: p, group: grp, schemes: v.length, cost_bn: pdBn(pdSum(v, 'cost')), alloc_bn: pdBn(a), tf_bn: pdBn(pdSum(v, 'tf_open')), avg_cost: Math.round(pdSum(v, 'cost') / v.length),
        share: a / A, years: al > 0 ? Math.round(pdSum(v, 'tf_open') / al * 10) / 10 : null }); }); });
    return out; }
});

// Mandatory comparative master table (master prompt §9)
pv.spec = [['budget', 'Total provincial budget', 'PKR Bn'], ['dev', 'Total development budget', 'PKR Bn'], ['dev_share', 'Development budget percentage', '%'], ['schemes', 'Total schemes', ''], ['new', 'New schemes', ''],
  ['ongoing', 'Ongoing schemes', ''], ['completed', 'Completed schemes (latest year)', ''], ['cost', 'Total approved scheme cost', 'PKR Bn'], ['avg_cost', 'Average cost per scheme', 'PKR M'], ['alloc_per_scheme', 'Average allocation per scheme', 'PKR M'],
  ['alloc_ongoing', 'Allocation to ongoing schemes', 'PKR Bn'], ['alloc_newsch', 'Allocation to new schemes', 'PKR Bn'], ['exp', 'Cumulative expenditure', 'PKR Bn'], ['dev_rev_2526', 'Actual annual expenditure (2025-26, revised)', 'PKR Bn'],
  ['tf_open', 'Opening throw-forward', 'PKR Bn'], ['tf_close', 'Projected closing throw-forward', 'PKR Bn'], ['tf_ratio_open', 'Throw-forward ratio', 'years'], ['clearance', 'Estimated funding clearance period', 'years'],
  ['dev_pc', 'Development budget per capita', 'PKR'], ['util_2526', 'Budget utilisation', '%'], ['completion_rate', 'Scheme completion rate', '%'], ['index', 'Portfolio performance score', '/100']];
dash.calc('pvspec', {
  title: 'Comparative master table',
  description: 'The brief’s mandatory indicators for the four provinces, each with its value, how it is known and its source.',
  inputs: ['pvmetrics', 'pvindex'],
  fn: (metrics, idx) => { const m = pv.idx(metrics);
    return pv.spec.map(([k, label, unit], i) => { const o = { key: k + '|' + i, label, unit };
      pv.P.forEach((p, j) => { const r = k === 'index' ? null : m[k] && m[k][p]; const ix = k === 'index' ? idx.find((x) => x.province === p) : null;
        o['v' + j] = ix ? ix.score : r ? r.value : null; o['s' + j] = ix ? (ix.provisional ? 'Calculated (provisional)' : 'Calculated') : r ? r.status : 'Not available'; o['src' + j] = ix ? 'Index on the risk & performance page' : r ? r.source + (r.page ? ', ' + r.page : '') : ''; o['n' + j] = r ? r.note : ''; o['u' + j] = r ? r.url : ''; });
      return o; }); }
});

// Balochistan scenarios and policy package (master prompt §7)
pv.sc0 = { sc_g: 5, sc_e: 5, sc_u: 90, sc_b: 20, sc_bud: 247 };
pv.pl0 = { pl_rat: 50, pl_ns: 20, pl_fy: 33, pl_gate: 4, pl_du: 5, pl_b: 0, pl_de: 1, pl_h: 5 };
pv.plBau = { pl_rat: 0, pl_ns: 44, pl_fy: 28, pl_gate: 0, pl_du: 0, pl_b: 0, pl_de: 0 };
pv.plPresets = { bau: pv.plBau, rec: { pl_rat: 50, pl_ns: 20, pl_fy: 33, pl_gate: 4, pl_du: 5, pl_b: 0, pl_de: 1 }, amb: { pl_rat: 100, pl_ns: 10, pl_fy: 50, pl_gate: 3, pl_du: 10, pl_b: 20, pl_de: 2 } };
pv.fy = (t) => `${2026 + t}-${String(27 + t).slice(-2)}`;
// One-year-at-a-time model. Existing schemes (legacy stock) and schemes started from 2027-28 (new stock) are tracked apart.
// Each year: both stocks escalate; new schemes add their full cost (k × first-year allocation); spending pays the new schemes' own
// first-year allocation, then the existing portfolio, then older new schemes. Money left once everything is paid is freed fiscal space.
pv.sim = (o) => {
  let L = Math.max(0, o.TF0 - (o.cut || 0)), N = 0, cleared = null, cumLeg = 0, cumEsc = 0, cumAdd = 0, cumNewAlloc = 0, cumFree = 0;
  const B0 = o.B0 * (1 + (o.b || 0));
  const rows = [{ year: 0, fy: '2026-27', tf: L, leg: L, nw: 0, budget: B0, ratio: L / B0, ns: o.ns, add: 0, esc: 0, spend: 0, spend_leg: 0, new_alloc: 0, free: 0, cum_leg: 0, cum_esc: 0, cum_add: 0, cum_free: 0, gated: false }];
  for (let t = 1; t <= 40; t++) {
    const B = o.B0 * Math.pow(1 + o.g, t) * (1 + (o.b || 0)), tf0 = L + N;
    const gated = o.gate > 0 && tf0 / B > o.gate, ns = gated ? 0 : o.ns;
    const esc = o.e * tf0; L *= 1 + o.e; N *= 1 + o.e;
    const add = o.k * ns * B; N += add;
    let money = o.u * B; const spend = money;
    const sNew = Math.min(N, money * ns); N -= sNew; money -= sNew;
    const sLeg = Math.min(L, money); L -= sLeg; money -= sLeg;
    const sOld = Math.min(N, money); N -= sOld; money -= sOld;
    cumLeg += sLeg; cumEsc += esc; cumAdd += add; cumNewAlloc += ns * B; cumFree += money;
    const tf = L + N;
    if (tf <= 1e-6 && cleared == null) cleared = t - money / spend;
    if (t <= 10) rows.push({ year: t, fy: pv.fy(t), tf, leg: L, nw: N, budget: B, ratio: tf / B, ns, add, esc, spend: spend - money, spend_leg: sLeg, new_alloc: ns * B, free: money, cum_leg: cumLeg, cum_esc: cumEsc, cum_add: cumAdd, cum_free: cumFree, gated });
  }
  return { rows, cleared };
};
pv.polBase = (s, reg) => {
  const w = (k) => pv.w(k, pv.sc0);
  const b = s.filter((r) => r.prov === 'Balochistan'), Bbook = pdSum(b, 'alloc') / 1000;
  const nw = b.filter((r) => r.prog === 'New');
  const flagged = reg.filter((r) => r.in_2627 === 1 && ['Consider suspension or closure', 'Review potential duplication'].includes(r.recovery));
  const bal = b.filter((r) => r.prog === 'Ongoing' && r.tf > 0).map((r) => r.tf / 1000).sort((x, y) => x - y);
  const cum = []; bal.reduce((a, v) => { cum.push(a + v); return a + v; }, 0);
  return { TF0: pdSum(b, 'tf') / 1000, B0: w('sc_bud'), g: w('sc_g') / 100, e: w('sc_e') / 100, u: w('sc_u') / 100, bp: w('sc_b') / 100,
    ns0: pdSum(nw, 'alloc') / 1000 / Bbook, k0: pdSum(nw, 'cost') / pdSum(nw, 'alloc'), cut: pdSum(flagged, 'throw_fwd_m') / 1000, flagged: flagged.length, cum };
};
pv.closes = (cum, money) => { let lo = 0, hi = cum.length; while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] <= money) lo = m + 1; else hi = m; } return lo; };
pv.plLevers = [
  ['pl_rat', 'Rationalise flagged schemes', (o, v, B) => ({ ...o, cut: B.cut * v / 100 })],
  ['pl_ns', 'Cap on new-scheme share', (o, v) => ({ ...o, ns: v / 100 })],
  ['pl_fy', 'Full first-year financing of new schemes', (o, v) => ({ ...o, k: 100 / Math.max(5, v) })],
  ['pl_gate', 'Throw-forward gate on new starts', (o, v) => ({ ...o, gate: v })],
  ['pl_du', 'Better utilisation', (o, v) => ({ ...o, u: o.u + v / 100 })],
  ['pl_b', 'Extra budget for ongoing schemes', (o, v) => ({ ...o, b: v / 100, ns: o.ns / (1 + v / 100) })],
  ['pl_de', 'Cost-escalation control', (o, v) => ({ ...o, e: Math.max(0, o.e - v / 100) })]
];
pv.plVals = () => Object.fromEntries(pv.plLevers.map(([k]) => [k, pv.w(k, pv.pl0)]));
pv.bauOpts = (B) => ({ TF0: B.TF0, B0: B.B0, g: B.g, b: 0, ns: B.ns0, u: B.u, e: B.e, k: B.k0, gate: 0, cut: 0 });
pv.pkgOpts = (B, V, upto = pv.plLevers.length) => pv.plLevers.slice(0, upto).reduce((o, [k, , f]) => f(o, V[k], B), pv.bauOpts(B));
dash.calc('pvscen', {
  title: 'Balochistan throw-forward under seven scenarios',
  description: 'Throw-forward (PKR Bn) each year to 2036-37 under six policy scenarios and the user’s own policy package, from the 2026-27 PSDP and the shared assumptions (budget, growth, escalation, utilisation, size of the budget increase). Projections, not forecasts.',
  inputs: ['pvschemes', 'register'],
  fn: (s, reg) => {
    const B = pv.polBase(s, reg), base = pv.bauOpts(B), bp = B.bp;
    const S = [['Business as usual', base], ['No new schemes', { ...base, ns: 0 }], ['Completion first (80:20)', { ...base, ns: 0.2 }], ['Accelerated completion', { ...base, ns: 0.2, u: Math.min(1.2, B.u + 0.15) }],
      [`Budget +${Math.round(bp * 100)}% to ongoing`, { ...base, ns: B.ns0 / (1 + bp), b: bp }], ['Portfolio rationalisation', { ...base, ns: 0.2, cut: B.cut }],
      ['Your policy package', pv.pkgOpts(B, pv.plVals())]];
    const out = [];
    S.forEach(([name, o], i) => { const r = pv.sim(o);
      r.rows.forEach((x) => out.push({ key: name + '|' + x.year, scenario: name, order: i, year: x.year, fy: x.fy, tf_bn: Math.round(x.tf * 10) / 10, budget: x.budget, cum_on: x.cum_leg, cleared: r.cleared, new_share: o.ns, util: o.u, cut: o.cut || 0, gate: o.gate || 0 })); });
    return out;
  }
});
dash.calc('pvscensum', {
  title: 'Scenario results at three, five and ten years',
  description: 'For each scenario: throw-forward after 3, 5 and 10 years (PKR Bn), years to clear the backlog (blank = not within 40 years), the yearly funding deficit against clearing the backlog in five years, fiscal space for new projects, and how many existing ongoing schemes the money spent on them could close financially (smallest balances first).',
  inputs: ['pvscen', 'pvschemes', 'register'],
  fn: (rows, s, reg) => { const cum = pv.polBase(s, reg).cum;
    return d3.groups(rows, (r) => r.scenario).map(([scenario, v]) => { const at = (t) => v.find((r) => r.year === t), a = at(0), y3 = at(3), y5 = at(5), y10 = at(10);
      const need5 = y5.tf_bn / 5, onFund5 = y5.budget * a.util * (1 - a.new_share);
      return { scenario, order: a.order, tf_now: a.tf_bn, tf_3: y3.tf_bn, tf_5: y5.tf_bn, tf_10: y10.tf_bn, change_pct: a.tf_bn ? Math.round((y10.tf_bn / a.tf_bn - 1) * 100) : null,
        cleared: a.cleared == null ? null : Math.round(a.cleared * 10) / 10, deficit_5: Math.round(Math.max(0, need5 - onFund5) * 10) / 10, space_5: Math.round(Math.max(0, y5.budget - need5) * 10) / 10,
        closes_3: pv.closes(cum, y3.cum_on), closes_5: pv.closes(cum, y5.cum_on), closes_10: pv.closes(cum, y10.cum_on), new_share: a.new_share, util: a.util, cut: Math.round(a.cut * 10) / 10 }; })
      .sort((a, b) => a.order - b.order); }
});
dash.calc('pvpol', {
  title: 'Policy package against business as usual, year by year',
  description: 'Balochistan throw-forward each year to 2036-37 (PKR Bn) for business as usual and for the policy package set with the levers: existing schemes and new commitments shown apart, with budget, spending, new commitments added, escalation, money freed and the throw-forward ratio (years of that year’s budget).',
  inputs: ['pvschemes', 'register'],
  fn: (s, reg) => { const B = pv.polBase(s, reg), V = pv.plVals(), out = [];
    [['Business as usual', pv.bauOpts(B)], ['Your policy package', pv.pkgOpts(B, V)]].forEach(([name, o]) => { const r = pv.sim(o);
      r.rows.forEach((x) => out.push({ key: name + '|' + x.year, scenario: name, year: x.year, fy: x.fy, tf_bn: x.tf, leg_bn: x.leg, new_bn: x.nw, budget_bn: x.budget, ratio: x.ratio, spend_bn: x.spend, spend_leg_bn: x.spend_leg,
        new_alloc_bn: x.new_alloc, add_bn: x.add, esc_bn: x.esc, free_bn: x.free, cum_leg: x.cum_leg, cum_esc: x.cum_esc, cum_add: x.cum_add, cum_free: x.cum_free, new_share: x.ns, gated: x.gated, cleared: r.cleared, cut_bn: o.cut || 0 })); });
    return out; }
});
dash.calc('pvpolsum', {
  title: 'Policy package results',
  description: 'Headline results of the policy package against business as usual: throw-forward at the chosen horizon and at five years, throw-forward ratio, first year the ratio is three years or less, year the backlog is cleared, existing schemes closed financially in five years, escalation avoided and new commitments over ten years, money freed.',
  inputs: ['pvpol', 'pvschemes', 'register'],
  fn: (rows, s, reg) => { const Bs = pv.polBase(s, reg), h = pv.w('pl_h', pv.pl0);
    const get = (n) => rows.filter((r) => r.scenario === n), P = get('Your policy package'), Q = get('Business as usual');
    const at = (v, t) => v.find((r) => r.year === t);
    const hit = (v) => { const r = v.find((x) => x.year > 0 && x.ratio <= 3); return r ? r.fy : null; };
    const clr = (v) => v[0].cleared == null ? null : Math.round(v[0].cleared * 10) / 10;
    return [{ horizon: h, h_fy: pv.fy(h), tf_now: P[0].tf_bn, bau_now: Q[0].tf_bn, tf_h: at(P, h).tf_bn, bau_h: at(Q, h).tf_bn, tf_5: at(P, 5).tf_bn, bau_5: at(Q, 5).tf_bn, tf_10: at(P, 10).tf_bn, bau_10: at(Q, 10).tf_bn,
      ratio_now: Q[0].ratio, ratio_5: at(P, 5).ratio, bau_ratio_5: at(Q, 5).ratio, target_fy: hit(P), bau_target_fy: hit(Q), cleared: clr(P), bau_cleared: clr(Q),
      closes_5: pv.closes(Bs.cum, at(P, 5).cum_leg), bau_closes_5: pv.closes(Bs.cum, at(Q, 5).cum_leg), esc_10: at(P, 10).cum_esc, bau_esc_10: at(Q, 10).cum_esc,
      add_10: at(P, 10).cum_add, bau_add_10: at(Q, 10).cum_add, free_10: at(P, 10).cum_free, cut: P[0].cut_bn, flagged_bn: Bs.cut, flagged_n: Bs.flagged, ns0: Bs.ns0, k0: Bs.k0,
      gated_years: P.filter((r) => r.gated).length, legacy_left_5: at(P, 5).leg_bn, bau_legacy_left_5: at(Q, 5).leg_bn }]; }
});
dash.calc('pvlevers', {
  title: 'What each policy lever does',
  description: 'For each lever: its setting, the change in throw-forward at the chosen horizon if it were the only change from business as usual, and its contribution when the levers are added one after another in the order listed (PKR Bn; negative = lower throw-forward). Contributions depend on the order because the levers interact.',
  inputs: ['pvschemes', 'register'],
  fn: (s, reg) => { const B = pv.polBase(s, reg), V = pv.plVals(), h = pv.w('pl_h', pv.pl0), base = pv.bauOpts(B);
    const tfAt = (o) => pv.sim(o).rows[h].tf, bau = tfAt(base);
    let prev = bau;
    return pv.plLevers.map(([k, label, f], i) => { const alone = tfAt(f(base, V[k], B)) - bau, cumv = tfAt(pv.pkgOpts(B, V, i + 1)), step = cumv - prev; prev = cumv;
      return { key: k, order: i, lever: label, value: V[k], bau_value: pv.plBau[k], alone_bn: alone, step_bn: step, after_bn: cumv, bau_bn: bau, horizon: pv.fy(h) }; }); }
});

dash.calc('pvprofcmp', {
  title: 'Selected scheme against similar schemes in the four provinces',
  description: 'For the scheme chosen in the profile: its sector group, then for each province the ongoing schemes in the same group (scored, costing PKR 1 M or more): how many, their median approved cost, age and years to finish at this year’s allocation, and where this scheme’s cost falls among them.',
  inputs: ['prof', 'pvschemes'],
  fn: (prof, s) => { if (!prof.length) return []; const id = prof[0].id; const me = s.find((r) => r.prov === 'Balochistan' && r.id === id); if (!me) return [];
    const med = (a) => { const v = a.filter((x) => x != null).sort((x, y) => x - y); if (!v.length) return null; const m = v.length >> 1; return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2; };
    return pv.P.map((p) => { const g = s.filter((r) => r.prov === p && r.group === me.group && r.prog === 'Ongoing' && r.cost >= 1);
      return { province: p, group: me.group, schemes: g.length, med_cost: med(g.map((r) => r.cost)), med_age: med(g.map((r) => r.age)), med_yrs: med(g.map((r) => r.yrs)),
        pct_cost: g.length ? g.filter((r) => r.cost < me.cost).length / g.length : null, my_cost: me.cost, my_age: me.age, my_yrs: me.yrs }; }); }
});
dash.calc('pvmaster', {
  title: 'Master comparison table',
  description: 'Every figure used on the comparison pages, one row per province and metric, with value, unit, how it is known, source, URL, year and notes. Filtered by the group chips.',
  inputs: ['pvmetrics'],
  fn: (metrics) => { const g = dash.params().pvg || ''; const order = Object.fromEntries(pv.P.map((p, i) => [p, i]));
    return metrics.filter((r) => !g || r.group === g).slice().sort((a, b) => a.group.localeCompare(b.group) || a.label.localeCompare(b.label) || order[a.province] - order[b.province]); }
});
dash.calc('pvquality', {
  title: 'Data quality by province',
  description: 'Number of figures per province by how they are known: verified in an official document, reported from budget documents, calculated here, estimated, or not available.',
  inputs: ['pvmetrics'],
  fn: (metrics) => pv.P.map((p) => { const g = metrics.filter((r) => r.province === p); const c = (s) => g.filter((r) => r.status === s).length;
    return { province: p, verified: c('Verified'), reported: c('Reported'), calculated: c('Calculated'), estimated: c('Estimated'), missing: c('Not available'), total: g.length }; })
});
