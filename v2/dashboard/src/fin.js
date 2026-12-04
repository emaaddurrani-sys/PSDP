// PSDP Pulse finance engine: one place for every figure on the completion, optimisation, throw-forward,
// duplicate and scheme-register pages. Built on PP (src/pages.js), which decodes the scheme register.
// All amounts are PKR million as printed in the PSDP books. Nothing here invents a value: where a book does not
// report something (physical progress, releases, in-year expenditure for 2026-27) the field is null and the
// pages say "not reported".
//
// Book columns used, per PSDP book b (2425, 2526, 2627):
//   cost_b  = approved cost printed in that book
//   exp_b   = cumulative expenditure up to 30 June before that financial year (as printed)
//   alloc_b = that year's original allocation
// Derived (same scheme, same PSDP ID in consecutive books):
//   spend_2425 = exp_2526 − exp_2425 = actual expenditure during FY 2024-25; spend_2526 likewise for FY 2025-26.
window.FIN = (() => {
  const PP = window.PP;
  const D0 = window.__PSDP_DATA || {};
  const rows = PP.rows;
  const byId = new Map(rows.map((r) => [r.id, r]));
  const FYS = [
    { b: '2425', y: 2024, label: '2024-25', long: 'FY 2024–25', expTo: '30 Jun 2024', next: '2526', prev: null },
    { b: '2526', y: 2025, label: '2025-26', long: 'FY 2025–26', expTo: '30 Jun 2025', next: '2627', prev: '2425' },
    { b: '2627', y: 2026, label: '2026-27', long: 'FY 2026–27', expTo: '30 Jun 2026', next: null, prev: '2526' }
  ];
  const FY = Object.fromEntries(FYS.map((f) => [f.b, f]));
  const CUR = '2627';
  const isNum = (x) => typeof x === 'number' && isFinite(x);
  const n0 = (x) => (isNum(x) ? x : 0);

  // ---- Broad sector for each sub-sector printed in the books (an analytical grouping; the sub-sector is kept as printed)
  const SECTOR_OF = {
    'Primary Education': 'Education', 'Middle Education': 'Education', 'General Education': 'Education', 'School Education': 'Education',
    'College Education': 'Education', 'Technical Education': 'Education', 'University Education': 'Education',
    'Curative Health Care': 'Health', 'General Health': 'Health', 'Primary Health Care': 'Health', 'Population Planning': 'Health',
    'Roads': 'Roads & Transport', 'Road (Bda)': 'Roads & Transport', 'Transport': 'Roads & Transport',
    'Water Supply Schemes': 'Water Supply & Sanitation',
    'Dams': 'Irrigation & Dams', 'Surface Irrigation': 'Irrigation & Dams',
    'Agricultural Engineering': 'Agriculture, Livestock & Environment', 'Agricultural Extension': 'Agriculture, Livestock & Environment',
    'Agricultural Research': 'Agriculture, Livestock & Environment', 'Livestock': 'Agriculture, Livestock & Environment',
    'Fisheries': 'Agriculture, Livestock & Environment', 'Food': 'Agriculture, Livestock & Environment',
    'Forestry': 'Agriculture, Livestock & Environment', 'Environment': 'Agriculture, Livestock & Environment',
    'Power': 'Energy',
    'Local Govt': 'Urban & Local Development', 'Urban Planning & Development': 'Urban & Local Development', 'Physical Planning & Housing': 'Urban & Local Development',
    'Qda': 'Urban & Local Development', 'Gwadar Dev: Authority': 'Urban & Local Development', 'Balochistan Coastal Dev: Authority': 'Urban & Local Development',
    'Balochistan Development Authority': 'Urban & Local Development',
    'Home': 'Governance & Public Services', 'Judiciary': 'Governance & Public Services', 'L.E.A.S/G.A Buildings': 'Governance & Public Services',
    'S&Gad': 'Governance & Public Services', 'Governance': 'Governance & Public Services', 'Board Of Revenue': 'Governance & Public Services',
    'Excise': 'Governance & Public Services', 'Information': 'Governance & Public Services', 'Pdma': 'Governance & Public Services',
    'Industries': 'Economy, Industry & Tourism', 'Minerals': 'Economy, Industry & Tourism', 'Labour & Manpower': 'Economy, Industry & Tourism',
    'Information Technology': 'Economy, Industry & Tourism', 'Research': 'Economy, Industry & Tourism', 'Tourism': 'Economy, Industry & Tourism', 'Culture': 'Economy, Industry & Tourism',
    'Social Welfare': 'Social Protection & Community', 'Women Development': 'Social Protection & Community', 'Minority Affairs': 'Social Protection & Community',
    'Religious Affairs': 'Social Protection & Community', 'Sports': 'Social Protection & Community', 'Youth Affairs': 'Social Protection & Community',
    'Multi Sector': 'Multi-Sector & Other', 'Others': 'Multi-Sector & Other'
  };
  const sectorOf = (sub) => SECTOR_OF[sub] || (sub ? 'Multi-Sector & Other' : 'Unspecified');

  // ---- Configurable analytical thresholds (shown on the pages; changing them redraws)
  const T = {
    zero: 0.011,      // PKR million: the books print two decimals, so a remainder of PKR 0.01 M or less is rounding
                      // (the book's own throw-forward column prints 0 for these): such a scheme counts as fully funded
    minorPct: 0.10,   // additional funding ≤ 10% of approved cost = minor
    modPct: 0.25,     // ≤ 25% = moderate
    substPct: 0.50,   // ≤ 50% = substantial; above = unlikely in FY 2026-27
    capFactor: 1.5,   // completing needs > 1.5 × the best observed year of actual spending → execution concern
    newLargeM: 100    // a new scheme of PKR 100 M or more has no spending history to show it can finish in one year
  };

  // Best observed year of actual spending for the same scheme (FY 2024-25 or 2025-26). Negative values are
  // restatements in the books, not spending: ignored.
  const bestSpend = (r) => { const s = [r.spend_2425, r.spend_2526].filter((x) => isNum(x) && x >= 0); return s.length ? Math.max(...s) : null; };

  // ---- Completion classes for FY 2026-27 (A2)
  const CLS = [
    { k: 'full', label: 'Fully funded for completion in FY 2026–27', short: 'Fully funded', tone: 'emerald' },
    { k: 'minor', label: 'Feasible with minor additional allocation', short: 'Minor top-up', tone: 'sky' },
    { k: 'moderate', label: 'Feasible with moderate additional allocation', short: 'Moderate top-up', tone: 'yellow' },
    { k: 'substantial', label: 'Requires substantial additional allocation', short: 'Substantial', tone: 'amber' },
    { k: 'unlikely', label: 'Unlikely to be completed in FY 2026–27', short: 'Unlikely', tone: 'rose' },
    { k: 'nodata', label: 'Insufficient data to assess completion', short: 'No data', tone: 'slate' }
  ];
  const CLS_BY = Object.fromEntries(CLS.map((c) => [c.k, c]));

  // ---- Throw-forward % bands (A4)
  const TFB = [
    { k: 'z', label: '0% — no remaining liability', lo: -Infinity, hi: 0 },
    { k: 'vl', label: 'Above 0% to 10% — very low', lo: 0, hi: 10 },
    { k: 'l', label: 'Above 10% to 25% — low', lo: 10, hi: 25 },
    { k: 'm', label: 'Above 25% to below 50% — moderate', lo: 25, hi: 50, openHi: true },
    { k: 'h', label: '50% to 75% — high', lo: 50, hi: 75, closedLo: true },
    { k: 'vh', label: 'Above 75% to 100% — very high', lo: 75, hi: 100 }
  ];
  const tfBand = (pct) => {
    if (pct == null) return 'anom';
    if (pct <= 0.00001) return 'z';
    if (pct <= 10) return 'vl'; if (pct <= 25) return 'l'; if (pct < 50) return 'm'; if (pct <= 75) return 'h'; if (pct <= 100) return 'vh';
    return 'anom';
  };

  // ---- One scheme as reported in one PSDP book
  const cache = new Map();
  // ---- GoB / FPA split of the 2026-27 book (foreign project assistance; data/fpa2627.json). Schemes not listed are
  // wholly GoB-funded. gobAddl / fpaAddl = what each side still needs after its own 2026-27 allocation.
  const FPA = ((window.__PSDP_DATA || {}).fpa2627 || {}).rows || {};
  const fpaSplit = (v) => {
    const x = FPA[v.id];
    if (!x || v.cost == null) return { costFpa: 0, allocFpa: 0, fpaAddl: 0, gobAddl: v.addl, gobDone: v.addl != null && v.addl <= T.zero, hasFpa: false };
    const [cF, eF, aF] = x; const cG = v.cost - cF, eG = v.exp - eF, aG = v.alloc - aF;
    const gobAddl = Math.max(0, cG - eG - aG), fpaAddl = Math.max(0, cF - eF - aF);
    return { costFpa: cF, expFpa: eF, allocFpa: aF, fpaAddl, gobAddl, gobDone: gobAddl <= T.zero, hasFpa: true };
  };
  const view = (r, b) => {
    const key = r.id + '|' + b; if (cache.has(key)) return cache.get(key);
    const B = FY[b];
    const cost = r['cost_' + b], exp = r['exp_' + b], alloc = r['alloc_' + b];
    const ok = isNum(cost) && isNum(exp) && isNum(alloc);
    const isNew = r.id_year === B.y;
    const age = B.y - r.id_year;
    const tf = ok ? cost - exp : null;                   // remaining financial liability at the opening date
    const tfPct = ok && cost > 0 ? tf / cost * 100 : null;
    const addl = ok ? Math.max(0, tf - alloc) : null;     // additional funding for financial completion
    const surplus = ok ? Math.max(0, alloc - Math.max(0, tf)) : null;
    const fp = ok && cost > 0 ? exp / cost : null;
    const target = ok && cost > 0 ? (exp + alloc) / cost : null; // book's financial target for the year
    // actual expenditure during this financial year: only when the next book reports the same scheme
    let annual = null;
    if (b === '2425' && r.in_2526 === 1 && isNum(r.spend_2425)) annual = r.spend_2425;
    if (b === '2526' && r.in_2627 === 1 && isNum(r.spend_2526)) annual = r.spend_2526;
    const inNext = B.next ? r['in_' + B.next] === 1 : null;
    let status;
    if (b === CUR) status = (r.risk === 'Red' || r.risk === 'Orange') ? `Problematic (${r.risk})` : addl === 0 ? 'Fully funded in 2026-27' : isNew ? 'New' : 'Ongoing';
    else if (inNext) status = `Carried forward to ${FY[B.next].label}`;
    else if (r.status === 'Left PSDP: likely completed') status = 'Left PSDP — likely completed (fully funded)';
    else if (r.status === 'Left PSDP: not fully funded') status = 'Left PSDP — not fully funded';
    else status = `Absent from ${FY[B.next].label} book (re-entered later)`;
    const anomalies = [];
    if (!ok) anomalies.push('Missing cost, expenditure or allocation');
    if (ok && cost <= 0) anomalies.push('Zero approved cost');
    if (ok && exp > cost + 0.005) anomalies.push('Expenditure exceeds approved cost');
    if (ok && tf < -0.005) anomalies.push('Negative remaining liability');
    if (ok && alloc > Math.max(0, tf) + 0.005) anomalies.push('Allocation exceeds remaining liability');
    if (annual != null && annual < 0) anomalies.push('Cumulative expenditure fell between books (restated)');
    const v = {
      key, id: r.id, title: r.title, b, fy: B.label, expTo: B.expTo,
      dept: r.dept || '', subsector: r.sector || '', sector: sectorOf(r.sector), district: r.district || 'Unspecified', division: r.division || 'Unmapped',
      type: isNew ? 'New' : 'Ongoing', isNew, idYear: r.id_year, initFy: r.first_fy || '', firstBook: r.first_book || '', age,
      cost: ok ? cost : null, alloc: ok ? alloc : null, exp: ok ? exp : null, annual, releases: null,
      fp, tf, tfPct, tfBand: ok ? tfBand(tfPct) : 'anom', addl, surplus, target, tfAfter: ok ? cost - exp - alloc : null,
      // throw-forward left at the end of the year if the year's allocation is spent in full (never below zero)
      tfAfterPct: ok && cost > 0 ? (Math.max(0, cost - exp - alloc) / cost) * 100 : null,
      cover: ok && tf > 0 ? alloc / tf : null,
      status, inNext, risk: b === CUR ? (r.risk || '') : '',
      problematic: b === CUR && (r.risk === 'Red' || r.risk === 'Orange'),
      legacy: !isNew && age > 5,
      completed: b !== CUR && !inNext && r.status === 'Left PSDP: likely completed',
      anomalies, raw: r
    };
    v.tfBandAfter = v.tfAfterPct == null ? 'anom' : v.addl <= T.zero ? 'z' : tfBand(v.tfAfterPct);
    if (b === CUR) { Object.assign(v, completion(v, r)); Object.assign(v, fpaSplit(v)); }
    cache.set(key, v);
    return v;
  };

  // A2 / A3 for FY 2026-27
  const completion = (v, r) => {
    const out = { best: bestSpend(r), stalled: !v.isNew && r.no_spend_2526 === 1, stalled2: !v.isNew && r.no_spend_years >= 2, execNote: [] };
    if (v.cost == null || v.cost <= 0 || v.exp == null || v.alloc == null) return { ...out, cls: 'nodata', execOk: null, sched: false };
    const share = v.addl / v.cost;
    let base = v.addl <= T.zero ? 'full' : share <= T.minorPct ? 'minor' : share <= T.modPct ? 'moderate' : share <= T.substPct ? 'substantial' : 'unlikely';
    const need = Math.max(0, v.tf); // spending needed in FY 2026-27 to finish financially
    if (!v.isNew) {
      if (out.stalled) out.execNote.push('no spending in FY 2025-26');
      if (out.best != null && need > 0.05 && out.best === 0) out.execNote.push('no spending observed in the books');
      else if (out.best != null && need > T.capFactor * out.best + 0.05) out.execNote.push(`needs PKR ${PP.f1(need)} M this year, ${PP.f1(need / Math.max(out.best, 0.01))}× its best year of spending`);
      if (out.best == null) out.execNote.push('no spending history (not in an earlier book as the same scheme)');
    } else if (v.cost >= T.newLargeM) out.execNote.push(`new scheme of PKR ${PP.f0(v.cost)} M with no spending history`);
    if (v.risk === 'Red') out.execNote.push('Red risk class');
    const concern = out.execNote.length > 0 && !(out.execNote.length === 1 && out.best == null && !v.isNew && need <= 5);
    out.execOk = !concern;
    // Completion is judged on money alone (decision of 4 Dec 2026, docs/decisions/2026-12-04-completion-money-only.md):
    // if the allocation covers the remaining cost the scheme is expected to finish. The spending record is kept
    // as information (execOk, execNote) and shown on the Spending Record page; it no longer changes the class.
    out.cls = base;
    out.sched = v.target != null && v.target >= 0.9995; // the book's own financial target reaches 100% this year
    return out;
  };


  // ---- Expected completion year (indicative). FY 2026-27 comes from the completion classes above; later years
  // assume the scheme keeps receiving its 2026-27 allocation every year: years = remaining requirement ÷ allocation.
  const FINISH = [
    { k: 'y1', label: 'FY 2026–27 · expected to complete', short: 'FY 2026–27', note: 'the 2026-27 allocation covers the remaining cost', tone: 'emerald' },
    { k: 'y2', label: 'FY 2027–28', short: 'FY 2027–28', note: 'at the 2026-27 allocation pace', tone: 'sky' },
    { k: 'y3', label: 'FY 2028–29', short: 'FY 2028–29', note: 'at the 2026-27 allocation pace', tone: 'indigo' },
    { k: 'y4', label: 'FY 2029–30', short: 'FY 2029–30', note: 'at the 2026-27 allocation pace', tone: 'yellow' },
    { k: 'y5', label: 'FY 2030–31', short: 'FY 2030–31', note: 'at the 2026-27 allocation pace', tone: 'amber' },
    { k: 'y6', label: 'FY 2031–32 or later', short: 'FY 2031–32 +', note: 'six or more years at the 2026-27 allocation pace', tone: 'rose' },
    { k: 'none', label: 'No allocation in 2026–27', short: 'No allocation', note: 'cannot be projected', tone: 'slate' },
    { k: 'nodata', label: 'Insufficient data', short: 'No data', note: 'cost, expenditure or allocation missing', tone: 'slate' }
  ];
  const finishOf = (v) => {
    if (!v.cls || v.cls === 'nodata') return 'nodata';
    if (v.cls === 'full' || v.addl <= T.zero) return 'y1';
    if (!(v.alloc > 0)) return 'none';
    const n = Math.ceil(Math.max(0, v.tf) / v.alloc - 1e-9);
    return n <= 1 ? 'y1' : n >= 6 ? 'y6' : 'y' + n;
  };
  const finishYears = (vs) => { const by = groupBy(vs, finishOf); return FINISH.map((c) => { const l = by.get(c.k) || []; return { c, l, a: agg(l) }; }).filter((o) => o.l.length); };

  // ---- Filters (shared by every page; kept in this browser and in the address)
  const DEF = { fy: ['2627'], dept: '', sector: '', sub: '', division: '', district: '', group: '', comp: '', tf: '', q: '' };
  const LS = 'psdp-fin-filters';
  let F = { ...DEF };
  try { const s = JSON.parse(localStorage.getItem(LS) || 'null'); if (s) F = { ...DEF, ...s }; } catch (e) { /* private window */ }
  const qs = new URLSearchParams(location.search);
  Object.keys(DEF).forEach((k) => { if (qs.has(k)) F[k] = k === 'fy' ? qs.get(k).split(',').filter((x) => FY[x]) : qs.get(k); });
  if (!F.fy.length) F.fy = ['2627'];
  const subs = new Set();
  const getF = () => ({ ...F, fy: F.fy.slice() });
  const setF = (patch) => {
    F = { ...F, ...patch }; if (!F.fy || !F.fy.length) F.fy = ['2627'];
    try { localStorage.setItem(LS, JSON.stringify(F)); } catch (e) { /* ignore */ }
    subs.forEach((fn) => fn(getF()));
  };
  const resetF = (keepFy) => setF({ ...DEF, fy: keepFy ? F.fy : DEF.fy });
  const onF = (fn) => { subs.add(fn); return () => subs.delete(fn); };

  const GROUPS = [['', 'All schemes'], ['new', 'New schemes'], ['ongoing', 'Ongoing schemes'], ['completed', 'Completed (left PSDP fully funded)'],
    ['problematic', 'Problematic (Red/Orange, 2026-27)'], ['legacy', 'Legacy (ongoing > 5 years)']];
  const TFF = [['', 'Any throw-forward'], ['lt50', 'Less than 50%'], ...TFB.map((b) => [b.k, b.label]), ['anom', 'Data anomalies']];
  const pass = (v, f, skip) => {
    if (f.dept && v.dept !== f.dept) return false;
    if (f.sector && v.sector !== f.sector) return false;
    if (f.sub && v.subsector !== f.sub) return false;
    if (f.division && v.division !== f.division) return false;
    if (f.district && v.district !== f.district) return false;
    if (f.group === 'new' && !v.isNew) return false;
    if (f.group === 'ongoing' && v.isNew) return false;
    if (f.group === 'completed' && !v.completed) return false;
    if (f.group === 'problematic' && !v.problematic) return false;
    if (f.group === 'legacy' && !v.legacy) return false;
    if (f.comp && skip !== 'comp' && v.cls !== f.comp) return false;
    if (f.tf && skip !== 'tf') {
      if (f.tf === 'lt50') { if (!(v.tfPct != null && v.tfPct < 50 && v.tfPct >= 0)) return false; }
      else if (f.tf === 'anom') { if (!v.anomalies.length) return false; }
      else if (v.tfBand !== f.tf) return false;
    }
    if (f.q) { const w = f.q.toLowerCase().split(/\s+/).filter(Boolean); const s = (v.id + ' ' + v.title + ' ' + v.district + ' ' + v.dept).toLowerCase(); if (!w.every((x) => s.includes(x))) return false; }
    return true;
  };
  // Every scheme-year in the selected books that passes the filters. One row per scheme per book.
  const views = (f = F, opt = {}) => {
    const out = []; const fys = opt.fy || f.fy;
    fys.forEach((b) => rows.forEach((r) => { if (r['in_' + b] === 1) { const v = view(r, b); if (pass(v, f, opt.skip)) out.push(v); } }));
    return out;
  };
  // One row per scheme: its latest selected book (prevents double counting across years)
  const latest = (vs) => { const m = new Map(); vs.forEach((v) => { const o = m.get(v.id); if (!o || o.b < v.b) m.set(v.id, v); }); return Array.from(m.values()); };
  const cur = (f = F, skip) => views(f, { fy: [CUR], skip });

  // ---- Sums. Values that are null (not reported) stay out of a sum and are counted separately.
  const sum = (vs, k) => vs.reduce((s, v) => s + n0(v[k]), 0);
  const agg = (vs) => ({
    n: vs.length, cost: sum(vs, 'cost'), alloc: sum(vs, 'alloc'), exp: sum(vs, 'exp'), tf: sum(vs, 'tf'), addl: sum(vs, 'addl'), surplus: sum(vs, 'surplus'),
    annual: sum(vs, 'annual'), annualN: vs.filter((v) => v.annual != null).length, newN: vs.filter((v) => v.isNew).length
  });
  const groupBy = (vs, key) => { const m = new Map(); vs.forEach((v) => { const k = typeof key === 'function' ? key(v) : v[key]; if (!m.has(k)) m.set(k, []); m.get(k).push(v); }); return m; };

  // ---- Department utilisation of FY 2025-26: actual spend ÷ allocation, same schemes (used for the projected year-end)
  const deptUtil = (() => {
    const m = new Map();
    rows.forEach((r) => { if (r.in_2526 === 1 && r.in_2627 === 1 && isNum(r.spend_2526) && r.spend_2526 >= 0 && isNum(r.alloc_2526) && r.alloc_2526 > 0) {
      const o = m.get(r.dept) || { s: 0, a: 0 }; o.s += r.spend_2526; o.a += r.alloc_2526; m.set(r.dept, o); } });
    const all = Array.from(m.values()).reduce((o, x) => ({ s: o.s + x.s, a: o.a + x.a }), { s: 0, a: 0 });
    const res = {}; m.forEach((o, k) => { res[k] = Math.min(1, o.a ? o.s / o.a : 0); }); res._all = Math.min(1, all.a ? all.s / all.a : 0);
    return res;
  })();

  // ---- Throw-forward projections for FY 2026-27 views (E2)
  const project = (vs) => {
    const a = agg(vs);
    const opening = a.tf; // Σ (approved cost − cumulative expenditure to 30 Jun 2026)
    // Allocation-based: assume each scheme spends its allocation, never more than it still needs
    const allocUse = vs.reduce((s, v) => s + Math.min(n0(v.alloc), Math.max(0, n0(v.tf))), 0);
    // Utilisation-adjusted: each department spends the share of allocation it actually spent in FY 2025-26
    const utilUse = vs.reduce((s, v) => s + Math.min(Math.max(0, n0(v.tf)), n0(v.alloc) * (deptUtil[v.dept] ?? deptUtil._all)), 0);
    return { opening, latest: opening, allocUse, projAlloc: opening - allocUse, utilUse, projUtil: opening - utilUse, budget: a.alloc };
  };

  // ---- Budget optimisation (D7). Pool = FY 2026-27 schemes still needing money after their allocation.
  const STRATS = [
    { k: 'A', label: 'A · Maximum number of schemes', short: 'Max schemes', note: 'Lowest additional funding first.' },
    { k: 'B', label: 'B · Maximum near-completion schemes', short: 'Near-completion', note: 'Highest financial progress first (at least the progress threshold), then lowest additional funding. Physical progress is not reported in the books.' },
    { k: 'C', label: 'C · Maximum development investment unlocked', short: 'Investment unlocked', note: 'Largest approved cost completed per rupee of additional funding first.' },
    { k: 'D', label: 'D · Sector priority', short: 'Sector priority', note: 'Schemes in the chosen sectors first (lowest additional funding first), then the rest.' },
    { k: 'E', label: 'E · Legacy scheme clearance', short: 'Legacy clearance', note: 'Legacy (ongoing > 5 years) and problematic schemes first, oldest first, then lowest additional funding.' },
    { k: 'F', label: 'F · Balanced development', short: 'Balanced', note: 'Budget shared across departments or divisions (equally or by throw-forward); each share goes to its lowest-cost completions; unused shares roll over.' }
  ];
  const pool = (f = F, o = {}) => cur(f).filter((v) => v.cls !== 'nodata' && v.addl > T.zero && (!o.feasibleOnly || v.cls !== 'unlikely'));
  const greedy = (list, budget) => { const sel = []; let used = 0; list.forEach((v) => { if (used + v.addl <= budget + 1e-6) { sel.push(v); used += v.addl; } }); return { sel, used }; };
  const optimize = (budget, k, o = {}, f = F) => {
    const P = pool(f, o);
    const byAddl = (a, b) => a.addl - b.addl || b.fp - a.fp;
    let sel = [], used = 0;
    if (k === 'A') ({ sel, used } = greedy(P.slice().sort(byAddl), budget));
    if (k === 'B') { const th = o.fpMin ?? 0.7; ({ sel, used } = greedy(P.filter((v) => v.fp >= th).sort((a, b) => b.fp - a.fp || a.addl - b.addl), budget)); }
    if (k === 'C') ({ sel, used } = greedy(P.slice().sort((a, b) => b.cost / b.addl - a.cost / a.addl || a.addl - b.addl), budget));
    if (k === 'D') { const pri = new Set(o.sectors || []); const first = P.filter((v) => pri.has(v.sector)).sort(byAddl); const rest = o.onlyPriority ? [] : P.filter((v) => !pri.has(v.sector)).sort(byAddl); ({ sel, used } = greedy(first.concat(rest), budget)); }
    if (k === 'E') { const L = (v) => v.legacy || v.problematic; ({ sel, used } = greedy(P.filter(L).sort((a, b) => b.age - a.age || a.addl - b.addl).concat(o.onlyPriority ? [] : P.filter((v) => !L(v)).sort(byAddl)), budget)); }
    if (k === 'F') {
      const gk = o.by === 'division' ? 'division' : 'dept'; const G = groupBy(P, gk);
      const wt = new Map(); G.forEach((l, g) => wt.set(g, o.weight === 'tf' ? l.reduce((s, v) => s + Math.max(0, v.tf), 0) : 1));
      const W = Array.from(wt.values()).reduce((s, x) => s + x, 0) || 1;
      const taken = new Set();
      G.forEach((l, g) => { const share = budget * wt.get(g) / W; const r = greedy(l.slice().sort(byAddl), share); r.sel.forEach((v) => taken.add(v.key)); sel.push(...r.sel); used += r.used; });
      const r2 = greedy(P.filter((v) => !taken.has(v.key)).sort(byAddl), budget - used); sel.push(...r2.sel); used += r2.used;
    }
    return summarize(sel, used, budget, f);
  };
  const summarize = (sel, used, budget, f = F) => {
    const all = cur(f); const pr = project(all);
    const conf = { high: 0, med: 0, low: 0 };
    sel.forEach((v) => { if (v.execOk) conf[v.fp >= 0.5 || v.isNew && v.cost < 50 ? 'high' : 'med']++; else conf.low++; });
    const liab = sel.reduce((s, v) => s + Math.max(0, v.tf), 0);
    return {
      sel, budget, used, left: budget - used, n: sel.length, cost: sum(sel, 'cost'), exp: sum(sel, 'exp'), alloc: sum(sel, 'alloc'), addl: used,
      surplus: sum(all, 'surplus'), liab, tfBefore: pr.projAlloc, tfAfter: pr.projAlloc - used, opening: pr.opening,
      conf, confPct: sel.length ? conf.high / sel.length : null
    };
  };

  // ---- Throw-forward history (E1) and the bridge from 2025-26 to the projected 30 June 2027 (E3 waterfall)
  const tfYears = (f = DEF) => FYS.map((B) => {
    const vs = rows.filter((r) => r['in_' + B.b] === 1).map((r) => view(r, B.b)).filter((v) => pass(v, f));
    const a = agg(vs);
    const prevSpend = B.prev ? 'spend_' + B.prev : null; // set only for the same scheme in consecutive books
    const prevCost = B.prev ? vs.filter((v) => v.raw['in_' + B.prev] === 1 && isNum(v.raw['cost_' + B.prev]) && isNum(v.raw[prevSpend])).reduce((s, v) => s + (v.cost - v.raw['cost_' + B.prev]), 0) : null;
    let closing = null, closingN = 0, reusedN = 0, restN = 0, restSum = 0;
    if (B.next) { // actual closing = next book's opening liability of the same schemes (reused or re-scoped IDs are counted apart)
      closing = 0; vs.forEach((v) => { if (!v.inNext) return; if (v.annual == null) { reusedN++; return; } closing += n0(v.raw['cost_' + B.next]) - n0(v.raw['exp_' + B.next]); closingN++; if (v.annual < 0) { restN++; restSum += v.annual; } });
    }
    return { b: B.b, fy: B.long, n: a.n, newN: a.newN, cost: a.cost, exp: a.exp, opening: a.tf, alloc: a.alloc, releases: null, annual: a.annual, annualN: a.annualN,
      revised: prevCost, closingCarried: closing, closingN, reusedN, restN, restSum, leftN: B.next ? vs.filter((v) => !v.inNext).length : null,
      projected: vs.reduce((s, v) => s + Math.max(0, n0(v.tfAfter)), 0), printedTf: vs.reduce((s, v) => s + n0(v.tfAfter), 0) };
  });
  const bridge = (f = DEF) => {
    const p = rows.filter((r) => r.in_2526 === 1).map((r) => view(r, '2526')).filter((v) => pass(v, f, 'comp'));
    const c = rows.filter((r) => r.in_2627 === 1).map((r) => view(r, '2627')).filter((v) => pass(v, f));
    const open25 = sum(p, 'tf');
    const pIds = new Set(p.map((v) => v.id));
    const carried = c.filter((v) => pIds.has(v.id));
    const cIds = new Set(c.map((v) => v.id));
    const left = p.filter((v) => !cIds.has(v.id));
    // same scheme = same PSDP ID whose content did not change (FY 2025-26 spending is observable); reused or re-scoped IDs are separate
    const same = carried.filter((v) => isNum(v.raw.spend_2526)), reused = carried.filter((v) => !isNum(v.raw.spend_2526));
    const spend = same.reduce((s, v) => s + v.raw.spend_2526, 0);
    const restated = same.filter((v) => v.raw.spend_2526 < 0), restSum = restated.reduce((s, v) => s + v.raw.spend_2526, 0);
    const revis = same.reduce((s, v) => s + (v.cost - n0(v.raw.cost_2526)), 0);
    const reusedD = reused.reduce((s, v) => s + (v.tf - (n0(v.raw.cost_2526) - n0(v.raw.exp_2526))), 0);
    const newS = c.filter((v) => v.isNew && !pIds.has(v.id)), reent = c.filter((v) => !v.isNew && !pIds.has(v.id));
    const open27 = sum(c, 'tf');
    const pr = project(c);
    const steps = [
      { label: 'Opening 2025-26', v: open25, kind: 'start', tip: `Σ approved cost − expenditure to 30 Jun 2025, ${PP.f0(p.length)} schemes (2025-26 book)` },
      { label: 'Spent in 2025-26', v: -spend, kind: 'down', tip: `Actual spending in FY 2025-26 by the ${PP.f0(same.length)} same schemes carried into 2026-27 (rise in cumulative expenditure)` + (restated.length ? `; net of PKR ${PP.f1(-restSum)} M of expenditure restated down in ${restated.length} schemes` : '') },
      { label: 'Left after 2025-26', v: -sum(left, 'tf'), kind: 'down', tip: `${PP.f0(left.length)} schemes not in the 2026-27 book with these filters (completed, dropped, merged or moved): their remaining liability at 30 Jun 2025` },
      { label: 'Cost revisions', v: revis, kind: revis >= 0 ? 'up' : 'down', tip: `Change in approved cost of the ${PP.f0(same.length)} same schemes between the two books` },
      { label: 'Reused / re-scoped IDs', v: reusedD, kind: reusedD >= 0 ? 'up' : 'down', tip: `${PP.f0(reused.length)} PSDP IDs that carry a different or substantially changed scheme in 2026-27: change in their remaining liability (not spending)` },
      { label: 'New schemes 2026-27', v: sum(newS, 'tf'), kind: 'up', tip: `${PP.f0(newS.length)} new schemes (approved cost less any expenditure)` },
      { label: 'Re-entered / moved in', v: sum(reent, 'tf'), kind: 'up', tip: `${PP.f0(reent.length)} older schemes in 2026-27 that were not in the 2025-26 selection (re-entered after absence, or moved in from another department/district)` },
      { label: 'Opening 2026-27', v: open27, kind: 'end', tip: 'Σ approved cost − expenditure to 30 Jun 2026 (2026-27 book)' },
      { label: 'Allocation 2026-27', v: -pr.allocUse, kind: 'down', tip: 'Estimate: every allocation fully used, never beyond what a scheme still needs' },
      { label: 'Projected 30 Jun 2027', v: pr.projAlloc, kind: 'end', tip: 'Allocation-based projection (assumes full utilisation)' }
    ];
    if (!reused.length) steps.splice(4, 1);
    // residual so the bridge always closes exactly; shown, never hidden
    const resid = open27 - (open25 - spend - sum(left, 'tf') + revis + reusedD + sum(newS, 'tf') + sum(reent, 'tf'));
    if (Math.abs(resid) > 0.5) steps.splice(steps.findIndex((x) => x.label === 'Opening 2026-27'), 0, { label: 'Other adjustments', v: resid, kind: resid >= 0 ? 'up' : 'down', tip: 'Rounding and other differences between the two books' });
    return { steps, resid, spend, restated: restated.length, restSum, counts: { p: p.length, c: c.length, carried: carried.length, same: same.length, reused: reused.length, left: left.length, newN: newS.length, reent: reent.length } };
  };

  // ---- Duplicate candidates (C)
  const DC = D0.dupcands || { pairs: [], meta: {}, same_id: {} };
  const CATS = [
    { k: 1, label: 'Same name – same district', short: 'Same name, same district' },
    { k: 2, label: 'Same name – different district', short: 'Same name, other district' },
    { k: 3, label: 'Numbered series (part / phase / package)', short: 'Numbered series' },
    { k: 4, label: 'Similar name (≥ 90%) – same district', short: 'Similar name' },
    { k: 5, label: 'Historical repetition (across PSDP years)', short: 'Historical repetition' }
  ];
  const VER = ['Pending verification', 'Legitimate separate schemes', 'Legitimate historical continuation', 'Potential overlap', 'Confirmed duplicate (verification on record)', 'Requires departmental clarification'];
  const VLS = 'psdp-dup-verification';
  let verif = {}; try { verif = JSON.parse(localStorage.getItem(VLS) || '{}') || {}; } catch (e) { verif = {}; }
  const pairKey = (p) => p.a + '~' + p.b;
  const getVer = (p) => verif[pairKey(p)] || { status: VER[0] };
  const setVer = (p, status, note) => { verif[pairKey(p)] = { status, note: note || '', at: new Date().toISOString().slice(0, 10) }; try { localStorage.setItem(VLS, JSON.stringify(verif)); } catch (e) { /* ignore */ } };
  const pairView = (p) => {
    const ra = byId.get(p.a), rb = byId.get(p.b);
    const fa = p.cat < 5 ? '2627' : (ra && ['2627', '2526', '2425'].find((b) => ra['in_' + b] === 1));
    const fb = p.cat < 5 ? '2627' : (rb && ['2627', '2526', '2425'].find((b) => rb['in_' + b] === 1));
    return { ...p, va: ra && fa ? view(ra, fa) : null, vb: rb && fb ? view(rb, fb) : null, ver: getVer(p) };
  };
  const pairs = () => DC.pairs.map(pairView);

  return { FINISH, finishOf, finishYears, FYS, FY, CUR, T, CLS, CLS_BY, TFB, TFF, GROUPS, SECTOR_OF, sectorOf, rows, byId, view, views, latest, cur, agg, sum, groupBy, tfBand,
    getF, setF, resetF, onF, DEF, pass, deptUtil, project, STRATS, pool, optimize, summarize, tfYears, bridge,
    DC, CATS, VER, pairs, pairKey, getVer, setVer, clearCache: () => cache.clear(), isNum };
})();
