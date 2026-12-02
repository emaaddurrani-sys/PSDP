// Shared filter: every module reads the same global filters.
window.pdF = (rows, p) => {
  const q = (p.q || '').trim().toLowerCase();
  return rows.filter((r) =>
    (!p.fy || r['in_' + p.fy] === 1) &&
    (!p.division || r.division === p.division) &&
    (!p.district || r.district === p.district) &&
    (!p.dept || r.dept === p.dept) &&
    (!p.sector || r.sector === p.sector) &&
    (!p.status || r.status === p.status) &&
    (!p.risk || r.risk === p.risk) &&
    (!p.age || r.age_band === p.age) &&
    (!p.costb || r.cost_band === p.costb) &&
    (!p.fpb || r.fp_band === p.fpb) &&
    (!p.fc || r.forecast_bucket === p.fc) &&
    (!p.cont || r.continuity === p.cont) &&
    (!p.init || r.first_fy === p.init) &&
    (!p.cause || r.probable_cause === p.cause) &&
    (!p.rec || r.recovery === p.rec) &&
    (!p.rep || r.repeat_class === p.rep) &&
    (!p.dupc || r.dup_class === p.dupc) &&
    (!q || (r.title || '').toLowerCase().includes(q) || (r.id || '').toLowerCase().includes(q) || (r.district || '').toLowerCase().includes(q)));
};
window.pdSum = (rows, f) => rows.reduce((s, r) => s + (Number(r[f]) || 0), 0);
window.pdBn = (x) => Math.round(x / 100) / 10;

dash.loader('register', {
  description: 'The file stores columns once and repeated words as numbered lists; this turns it back into one row per scheme.',
  fn: ({ answer }) => {
    const cols = answer.columns, dicts = answer.dicts;
    const data = answer.data.map((a) => {
      const r = {};
      cols.forEach((c, j) => { const v = a[j]; r[c] = dicts[c] && v !== null ? dicts[c][v] : v; });
      return r;
    });
    return { data, columns: cols, meta: answer.meta };
  }
});

dash.calc('flt', {
  title: 'Schemes under the global filters',
  description: 'Every Project ID from the three PSDP books, after the filters and search at the top of the page.',
  inputs: ['register'],
  fn: (register) => window.pdF(register, dash.params())
});

dash.calc('kpi', {
  title: 'Headline figures',
  description: 'Portfolio counts and PKR Bn totals for the filtered schemes. Cost, spending and remaining need use the 2026-27 book.',
  inputs: ['flt'],
  fn: (flt) => {
    const now = flt.filter((r) => r.in_2627 === 1);
    const on = flt.filter((r) => r.status === 'Ongoing');
    const cost = pdSum(now, 'cost_2627'), exp = pdSum(now, 'exp_2627'), alloc = pdSum(now, 'alloc_2627');
    return [{
      unique: flt.length, n27: now.length, newsch: now.filter((r) => r.status === 'New in 2026-27').length,
      cost_bn: pdBn(cost), exp_bn: pdBn(exp), remaining_bn: pdBn(cost - exp), alloc_bn: pdBn(alloc),
      completed: flt.filter((r) => r.status === 'Left PSDP: likely completed').length,
      ongoing: on.length,
      problem: on.filter((r) => r.risk === 'Red' || r.risk === 'Orange').length,
      red: on.filter((r) => r.risk === 'Red').length,
      stalled: on.filter((r) => r.no_spend_2526 === 1).length,
      dup: now.filter((r) => (r.dup_class || '').startsWith('Potential duplicate')).length,
      pending5: on.filter((r) => r.age > 5).length,
      fundedpoor: flt.filter((r) => r.funded_despite_poor === 1).length,
      years: alloc > 0 ? Math.round((cost - exp) / alloc * 10) / 10 : null,
      near_gap_bn: pdBn(pdSum(on.filter((r) => r.near === 1), 'throw_fwd_m'))
    }];
  }
});

dash.calc('classes', {
  title: 'Schemes by risk class',
  description: 'Schemes in the 2026-27 PSDP by class, with remaining need (PKR Bn). Grey = new schemes or IDs whose content changed: not enough history.',
  inputs: ['flt'],
  fn: (flt) => ['Red', 'Orange', 'Yellow', 'Green', 'Grey'].map((risk) => {
    const g = flt.filter((r) => r.in_2627 === 1 && r.risk === risk);
    return { risk, schemes: g.length, need_bn: pdBn(pdSum(g, 'remaining_m')) };
  })
});

dash.calc('regview', {
  title: 'Project register',
  description: 'Filtered schemes for the chosen register view, sorted by the chosen column.',
  inputs: ['flt'],
  fn: (flt) => {
    const p = dash.params();
    const pre = {
      '': (r) => r.in_2627 === 1, all: () => true, ongoing: (r) => r.status === 'Ongoing',
      problem: (r) => r.risk === 'Red' || r.risk === 'Orange', stalled: (r) => r.status === 'Ongoing' && r.no_spend_2526 === 1,
      dup: (r) => r.in_2627 === 1 && (r.dup_class || '').startsWith('Potential duplicate'), pending5: (r) => r.status === 'Ongoing' && r.age > 5,
      fundedpoor: (r) => r.funded_despite_poor === 1, completed: (r) => r.status === 'Left PSDP: likely completed', near: (r) => r.near === 1
    }[p.preset || ''] || ((r) => r.in_2627 === 1);
    const key = p.sort || 'pdi', dir = p.dir === 'asc' ? 1 : -1;
    const val = (r) => r[key];
    return flt.filter(pre).sort((a, b) => {
      const x = val(a), y = val(b);
      if (x == null && y == null) return 0; if (x == null) return 1; if (y == null) return -1;
      return (typeof x === 'number' ? x - y : String(x).localeCompare(String(y))) * dir;
    }).map((r) => ({ id: r.id, title: r.title, district: r.district, dept: r.dept, first_fy: r.first_fy, cost_latest: r.cost_latest, exp_latest: r.exp_latest,
      delay_yrs: r.delay_yrs, pdi: r.pdi, risk: r.risk, probable_cause: r.probable_cause }));
  }
});

dash.calc('repeats', {
  title: 'How schemes recur across PSDP books',
  description: 'Each Project ID classed by how it appears across the 2024-25, 2025-26 and 2026-27 books.',
  inputs: ['flt'],
  fn: (flt) => {
    const order = ['Legitimate carry-forward', 'Recurring without documented closure', 'Slightly modified title (same ID)', 'Different scheme under the same ID', 'Carried forward, then left', 'Single appearance'];
    return order.map((c) => { const g = flt.filter((r) => r.repeat_class === c); return { repeat_class: c, schemes: g.length, alloc_bn: pdBn(pdSum(g, 'alloc_total')) }; });
  }
});

dash.calc('pairs', {
  title: 'Possible duplicate and overlapping schemes',
  description: 'Pairs of different Project IDs in the same district with similar titles, where at least one scheme passes the filters.',
  inputs: ['flt', 'dups'],
  fn: (flt, dups) => {
    const ids = new Set(flt.map((r) => r.id));
    return dups.filter((d) => ids.has(d.id_a) || ids.has(d.id_b)).sort((a, b) => b.confidence - a.confidence)
      .map((d, i) => ({ key: d.id_a + '|' + d.id_b, ...d }));
  }
});

dash.calc('dupsum', {
  title: 'Duplicate pairs by class',
  description: 'Number of pairs and smaller-scheme cost (PKR Bn) per duplication class.',
  inputs: ['pairs'],
  fn: (pairs) => ['Potential duplicate: same location and scope', 'Completed scheme reappearing under new ID', 'Same scheme under a different PSDP ID', 'Potential overlapping intervention']
    .map((c) => { const g = pairs.filter((d) => d.class === c); return { class: c, pairs: g.length, exposure_bn: pdBn(pdSum(g, 'exposure_m')) }; })
});

dash.calc('timeline', {
  title: 'Appearance across books',
  description: 'Largest recurring schemes (by total allocation) and the books they appear in.',
  inputs: ['flt'],
  fn: (flt) => flt.filter((r) => r.books >= 2 || r.repeat_class === 'Different scheme under the same ID')
    .sort((a, b) => b.alloc_total - a.alloc_total).slice(0, 30)
    .map((r) => ({ id: r.id, title: r.title, repeat_class: r.repeat_class, dup_class: r.dup_class, alloc_2425: r.alloc_2425, alloc_2526: r.alloc_2526, alloc_2627: r.alloc_2627, alloc_total: r.alloc_total }))
});

dash.calc('fcb', {
  title: 'Completion forecast',
  description: 'Schemes in the 2026-27 PSDP by forecast time to complete at their recent actual spending rate; remaining need in PKR Bn.',
  inputs: ['flt'],
  fn: (flt) => ['Within 1 year', '1–3 years', '3–5 years', '5–10 years', 'Beyond 10 years', 'No reliable forecast'].map((b) => {
    const g = flt.filter((r) => r.in_2627 === 1 && r.forecast_bucket === b);
    return { bucket: b, schemes: g.length, need_bn: pdBn(pdSum(g, 'remaining_m')) };
  })
});

dash.calc('fscen', {
  title: 'Completion under three rates',
  description: 'Ongoing schemes finishing within 1, 3 and 5 years at today’s spending rate, 1.5× that rate, and full funding capped at twice the best year’s spending.',
  inputs: ['flt'],
  fn: (flt) => {
    const on = flt.filter((r) => r.status === 'Ongoing');
    const row = (name, f) => ({ scenario: name,
      within_1: on.filter((r) => r[f] != null && r[f] <= 1).length, within_3: on.filter((r) => r[f] != null && r[f] <= 3).length,
      within_5: on.filter((r) => r[f] != null && r[f] <= 5).length, no_forecast: on.filter((r) => r[f] == null).length });
    return [row('Existing funding and execution rate', 'yrs_by_spend'), row('Accelerated (1.5× execution)', 'yrs_accel'), row('Full funding, capped by execution capacity', 'yrs_fullfund')];
  }
});

dash.calc('faccel', {
  title: 'Funding to finish in three years',
  description: 'For ongoing schemes forecast at 1–10 years: annual funding needed to finish within 3 years versus their 2026-27 allocation (PKR Bn).',
  inputs: ['flt'],
  fn: (flt) => {
    const g = flt.filter((r) => r.status === 'Ongoing' && ['1–3 years', '3–5 years', '5–10 years'].includes(r.forecast_bucket));
    const need = pdSum(g, 'remaining_m') / 3, now = pdSum(g, 'alloc_2627');
    return [{ schemes: g.length, annual_need_bn: pdBn(need), alloc_now_bn: pdBn(now), extra_bn: pdBn(Math.max(0, need - now)),
      inconsistent: flt.filter((r) => r.in_2627 === 1 && r.forecast_gap).length }];
  }
});

dash.calc('ageb', {
  title: 'Ongoing schemes by age',
  description: 'Ongoing schemes by years since first PSDP inclusion (Project ID year); remaining need in PKR Bn.',
  inputs: ['flt'],
  fn: (flt) => ['< 2 yrs', '2–5 yrs', '5–10 yrs', '10–15 yrs', '> 15 yrs'].map((b) => {
    const g = flt.filter((r) => r.status === 'Ongoing' && r.age_band === b);
    return { band: b, schemes: g.length, red: g.filter((r) => r.risk === 'Red').length, need_bn: pdBn(pdSum(g, 'remaining_m')) };
  })
});

dash.calc('heat', {
  title: 'Initiation year against current status',
  description: 'Count of schemes by first PSDP year and where they stand now.',
  inputs: ['flt'],
  fn: (flt) => {
    const cat = (r) => r.status === 'Ongoing' ? r.risk : r.status === 'New in 2026-27' ? 'New' : r.status === 'Left PSDP: likely completed' ? 'Likely completed' : 'Left, not funded';
    const yrs = Array.from(new Set(flt.map((r) => r.first_fy))).sort();
    return yrs.map((y) => { const g = flt.filter((r) => r.first_fy === y); const o = { first_fy: y };
      ['Red', 'Orange', 'Yellow', 'Green', 'Likely completed', 'Left, not funded', 'New'].forEach((c) => { o[c] = g.filter((r) => cat(r) === c).length; }); return o; });
  }
});

dash.calc('oldest', {
  title: 'Oldest incomplete schemes',
  description: 'Ongoing schemes by earliest first-inclusion year, then remaining need; top 25.',
  inputs: ['flt'],
  fn: (flt) => flt.filter((r) => r.status === 'Ongoing').sort((a, b) => a.id_year - b.id_year || b.remaining_m - a.remaining_m).slice(0, 25)
    .map((r) => ({ id: r.id, title: r.title, district: r.district, first_fy: r.first_fy, age: r.age, cost_first: r.cost_first, cost_latest: r.cost_latest, fin_progress: r.fin_progress, remaining_m: r.remaining_m, probable_cause: r.probable_cause, risk: r.risk }))
});

dash.calc('consumers', {
  title: 'Largest spenders not yet complete',
  description: 'Ongoing schemes under 90% spent, by expenditure to June 2026; top 25.',
  inputs: ['flt'],
  fn: (flt) => flt.filter((r) => r.status === 'Ongoing' && (r.fin_progress || 0) < 0.9).sort((a, b) => b.exp_latest - a.exp_latest).slice(0, 25)
    .map((r) => ({ id: r.id, title: r.title, district: r.district, first_fy: r.first_fy, exp_latest: r.exp_latest, fin_progress: r.fin_progress, remaining_m: r.remaining_m, risk: r.risk }))
});

dash.calc('why', {
  title: 'Why legacy schemes are still incomplete',
  description: 'Ongoing schemes over five years old by their main recorded or probable cause.',
  inputs: ['flt'],
  fn: (flt) => {
    const g = flt.filter((r) => r.status === 'Ongoing' && r.age > 5);
    const m = d3.rollups(g, (v) => ({ n: v.length, need: pdSum(v, 'remaining_m'), basis: v[0].cause_basis }), (r) => r.probable_cause || 'No distress signal (on track or moderate)');
    return m.map(([cause, v]) => ({ cause, basis: cause.startsWith('No distress') ? '—' : v.basis, schemes: v.n, need_bn: pdBn(v.need) })).sort((a, b) => b.schemes - a.schemes);
  }
});

dash.calc('contsum', {
  title: 'Is continued funding producing spending?',
  description: 'Schemes funded in two or more books, by what the funding achieved; allocations and spending in PKR Bn.',
  inputs: ['flt'],
  fn: (flt) => ['Continuous allocations, no recorded progress', 'High funding, low progress', 'Adequate allocation, low utilisation', 'Expenditure restated: verify', 'High expenditure, still incomplete', 'Inadequate funding causing delay', 'Low funding, slow progress', 'Mixed', 'Funding producing spending']
    .map((c) => { const g = flt.filter((r) => r.continuity === c); return { continuity: c, schemes: g.length, alloc_bn: pdBn(pdSum(g, 'alloc_total')), spend_bn: pdBn(pdSum(g, 'spend_total')), need_bn: pdBn(pdSum(g, 'remaining_m')) }; })
});

dash.calc('contk', {
  title: 'Funding continuity totals',
  description: 'Schemes funded in all three books despite poor results, and allocations given in years with no spending (PKR Bn).',
  inputs: ['flt'],
  fn: (flt) => [{ fundedpoor: flt.filter((r) => r.funded_despite_poor === 1).length, alloc_inactive_bn: pdBn(pdSum(flt, 'alloc_inactive')),
    three_books: flt.filter((r) => r.books === 3 && r.in_2627 === 1).length }]
});

dash.calc('matrix', {
  title: 'Year-wise funding matrix',
  description: 'Schemes funded in two or more books, poor performers first, then by total allocation; top 60.',
  inputs: ['flt'],
  fn: (flt) => flt.filter((r) => r.in_2627 === 1 && r.books >= 2).sort((a, b) => (b.funded_despite_poor - a.funded_despite_poor) || (b.alloc_total - a.alloc_total)).slice(0, 60)
    .map((r) => ({ id: r.id, title: r.title, continuity: r.continuity, alloc_2425: r.alloc_2425, alloc_2526: r.alloc_2526, alloc_2627: r.alloc_2627,
      spend_2425: r.spend_2425, spend_2526: r.spend_2526, util_2425: r.util_2425, util_2526: r.util_2526, fin_progress: r.fin_progress, remaining_m: r.remaining_m }))
});

dash.calc('pareto', {
  title: 'Probable causes of delay',
  description: 'Ongoing schemes with a distress signal, by main recorded or probable cause, with cost, spending, remaining need (PKR Bn) and average projected delay (years).',
  inputs: ['flt'],
  fn: (flt) => {
    const act = {
      'Insufficient annual allocation': ['P&D and Finance', 'Fund to finish in 3 years or re-phase'],
      'Thin spreading: too many ongoing schemes': ['P&D (PSDP section)', 'Cap new starts; consolidate token-funded schemes'],
      'Poor utilisation of allocated funds': ['Administrative department', 'Utilisation review; link releases to progress'],
      'Inactivity: no spending for two years': ['Admin Secretary to ACS (Dev)', 'Verify site; suspend releases if no activity'],
      'Cost escalation / scope revision': ['PDWP', 'Review revised PC-I and scope'],
      'Unknown: needs investigation': ['P&D M&E Wing', 'Field verification'],
      'Start-up delay (approval / procurement), probable': ['Administrative department', 'Confirm PC-I, tender and work order within 90 days'],
      'Record inconsistency (ID or expenditure)': ['P&D with AG Balochistan', 'Reconcile records before releases']
    };
    const g = flt.filter((r) => r.status === 'Ongoing' && r.probable_cause);
    const total = g.length;
    let cum = 0;
    return d3.rollups(g, (v) => v, (r) => r.probable_cause).map(([cause, v]) => ({ cause, basis: v[0].cause_basis, schemes: v.length,
      cost_bn: pdBn(pdSum(v, 'cost_latest')), exp_bn: pdBn(pdSum(v, 'exp_latest')), need_bn: pdBn(pdSum(v, 'remaining_m')),
      avg_delay: Math.round(d3.mean(v, (r) => r.delay_yrs) * 10) / 10, authority: (act[cause] || ['—'])[0], action: (act[cause] || ['—', '—'])[1] }))
      .sort((a, b) => b.schemes - a.schemes).map((r) => { cum += r.schemes; return { ...r, cum_pct: total ? Math.round(cum / total * 100) : 0 }; });
  }
});

const pdPerf = (flt, key) => {
  return d3.rollups(flt, (v) => {
    const on = v.filter((r) => r.status === 'Ongoing'), now = v.filter((r) => r.in_2627 === 1);
    const done = v.filter((r) => r.status === 'Left PSDP: likely completed').length, left = v.filter((r) => r.status === 'Left PSDP: not fully funded').length;
    const prob = on.filter((r) => r.risk === 'Red' || r.risk === 'Orange').length;
    const sp = on.filter((r) => r.spend_2526 != null && r.alloc_2526);
    return { schemes: now.length, ongoing: on.length, completed: done, completion_rate: (done + left + on.length) ? Math.round(done / (done + left + on.length) * 100) : null,
      problematic: prob, problem_pct: on.length ? Math.round(prob / on.length * 100) : null, avg_age: on.length ? Math.round(d3.mean(on, (r) => r.age) * 10) / 10 : null,
      cost_bn: pdBn(pdSum(now, 'cost_latest')), exp_bn: pdBn(pdSum(now, 'exp_latest')), need_bn: pdBn(pdSum(now, 'remaining_m')),
      red_need_bn: pdBn(pdSum(on.filter((r) => r.risk === 'Red'), 'remaining_m')),
      utilisation: pdSum(sp, 'alloc_2526') ? Math.round(pdSum(sp, 'spend_2526') / pdSum(sp, 'alloc_2526') * 100) : null,
      legacy: on.filter((r) => r.age > 5).length, dups: now.filter((r) => (r.dup_class || '').startsWith('Potential duplicate')).length,
      fundedpoor: v.filter((r) => r.funded_despite_poor === 1).length };
  }, (r) => r[key]).map(([k, o]) => ({ [key]: k, ...o })).filter((r) => r.schemes > 0)
    .sort((a, b) => ((a.ongoing >= 10 ? 0 : 1) - (b.ongoing >= 10 ? 0 : 1)) || ((b.problem_pct ?? -1) - (a.problem_pct ?? -1)));
};
window.pdPerf = pdPerf;
dash.calc('dperf', {
  title: 'District performance',
  description: 'Per district (ranked by problematic share; districts with fewer than 10 ongoing schemes listed last): schemes, completion rate (likely completed ÷ all that ever appeared), problematic share of ongoing, average age, PKR Bn totals and FY25-26 spend ÷ allocation.',
  inputs: ['flt'], fn: (flt) => window.pdPerf(flt.filter((r) => !['Provincial', 'Unspecified', 'Outside Balochistan'].includes(r.district)), 'district')
});
dash.calc('deptperf', {
  title: 'Department performance',
  description: 'Per department, the same measures as the district table.',
  inputs: ['flt'], fn: (flt) => window.pdPerf(flt, 'dept')
});

dash.calc('recsum', {
  title: 'Recommended interventions',
  description: 'Schemes by recommended management intervention; remaining need in PKR Bn.',
  inputs: ['flt'],
  fn: (flt) => d3.rollups(flt.filter((r) => r.in_2627 === 1), (v) => ({ n: v.length, need: pdSum(v, 'remaining_m') }), (r) => r.recovery)
    .map(([recovery, v]) => ({ recovery, schemes: v.n, need_bn: pdBn(v.need) })).sort((a, b) => b.schemes - a.schemes)
});

dash.calc('near', {
  title: 'Near-completion schemes',
  description: 'Ongoing schemes at least 80% spent, by unfunded balance after 2026-27 (PKR M).',
  inputs: ['flt'],
  fn: (flt) => flt.filter((r) => r.near === 1).sort((a, b) => b.throw_fwd_m - a.throw_fwd_m)
    .map((r) => ({ id: r.id, title: r.title, district: r.district, dept: r.dept, fin_progress: r.fin_progress, alloc_2627: r.alloc_2627, throw_fwd_m: r.throw_fwd_m }))
});

dash.calc('sim', {
  title: 'Funding simulator: schemes funded',
  description: 'Ongoing schemes funded in full (their balance after 2026-27) in the chosen priority order until the budget entered is used.',
  inputs: ['flt'],
  fn: (flt) => {
    const p = dash.params();
    const budget = (Number(p.budget) || 0) * 1000;
    const c = flt.filter((r) => r.status === 'Ongoing' && r.throw_fwd_m > 0);
    const order = { near: (a, b) => b.fin_progress - a.fin_progress, small: (a, b) => a.throw_fwd_m - b.throw_fwd_m,
      balanced: (a, b) => (0.5 * b.fin_progress + 0.5 * (1 - (b.pdi || 0) / 100)) - (0.5 * a.fin_progress + 0.5 * (1 - (a.pdi || 0) / 100)) }[p.rule || 'near'];
    let used = 0; const out = [];
    c.sort(order).forEach((r) => { if (used + r.throw_fwd_m <= budget) { used += r.throw_fwd_m; out.push({ id: r.id, title: r.title, district: r.district, fin_progress: r.fin_progress, throw_fwd_m: r.throw_fwd_m, cost_latest: r.cost_latest, cum_m: Math.round(used * 10) / 10 }); } });
    return out;
  }
});
dash.calc('simsum', {
  title: 'Funding simulator: result',
  description: 'Schemes the budget completes financially, budget used and value of schemes completed (PKR Bn).',
  inputs: ['sim', 'flt'],
  fn: (sim, flt) => [{ funded: sim.length, used_bn: pdBn(pdSum(sim, 'throw_fwd_m')), value_bn: pdBn(pdSum(sim, 'cost_latest')),
    candidates: flt.filter((r) => r.status === 'Ongoing' && r.throw_fwd_m > 0).length }]
});

dash.calc('prof', {
  title: 'Selected scheme',
  description: 'The full record of the scheme chosen anywhere on the page.',
  inputs: ['register'],
  fn: (register) => { const id = dash.params().scheme; return register.filter((r) => r.id === id); }
});
dash.calc('profbooks', {
  title: 'Selected scheme by book',
  description: 'Cost, cumulative spending, allocation and actual spend for the chosen scheme in each PSDP book (PKR M).',
  inputs: ['prof'],
  fn: (prof) => {
    if (!prof.length) return [];
    const r = prof[0];
    return [['2024-25', '2425'], ['2025-26', '2526'], ['2026-27', '2627']].map(([book, k]) => ({ book, present: r['in_' + k] === 1 ? 'Yes' : 'No',
      cost: r['cost_' + k], exp: r['exp_' + k], alloc: r['alloc_' + k], spend: k === '2627' ? null : r['spend_' + k], util: k === '2627' ? null : r['util_' + k],
      title: r['title_' + k] || (r['in_' + k] === 1 ? r.title : null), page: r['page_' + k] }));
  }
});
dash.calc('profdups', {
  title: 'Selected scheme: similar schemes',
  description: 'Possible duplicate or overlapping schemes for the chosen scheme.',
  inputs: ['dups'],
  fn: (dups) => { const id = dash.params().scheme; return dups.filter((d) => d.id_a === id || d.id_b === id).map((d) => ({ key: d.id_a + '|' + d.id_b, other: d.id_a === id ? d.id_b : d.id_a, other_title: d.id_a === id ? d.title_b : d.title_a, class: d.class, confidence: d.confidence })); }
});

// Root causes by department: who must act on what
window.pdShortCause = { 'Insufficient annual allocation': 'Under-funded', 'Thin spreading: too many ongoing schemes': 'Thin spreading', 'Poor utilisation of allocated funds': 'Poor utilisation',
  'Inactivity: no spending for two years': 'No spending 2 yrs', 'Cost escalation / scope revision': 'Cost escalation', 'Unknown: needs investigation': 'Unknown',
  'Start-up delay (approval / procurement), probable': 'Start-up delay', 'Record inconsistency (ID or expenditure)': 'Record issues' };
dash.calc('causedept', {
  title: 'Causes of delay by department',
  description: 'Ongoing schemes with a distress signal, counted by department (the ten with most) and main cause, with remaining need (PKR Bn).',
  inputs: ['flt'],
  fn: (flt) => {
    const g = flt.filter((r) => r.status === 'Ongoing' && r.probable_cause);
    const depts = d3.rollups(g, (v) => v.length, (r) => r.dept).sort((a, b) => b[1] - a[1]).slice(0, 10).map((d) => d[0]);
    const out = [];
    depts.forEach((dept) => { const dv = g.filter((r) => r.dept === dept);
      d3.rollups(dv, (v) => ({ n: v.length, need: pdSum(v, 'remaining_m') }), (r) => r.probable_cause)
        .forEach(([cause, a]) => out.push({ key: dept + '|' + cause, dept, cause, schemes: a.n, need_bn: pdBn(a.need), dept_total: dv.length })); });
    return out;
  }
});
