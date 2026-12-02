// Development Command Center: map-first view of the PSDP across Pakistan → province → division → district → scheme.
// Every figure comes from the shared filtered register (flt), the province figures (pvhead) or the census table (dcpop).
window.dc = {};
dc.B = ['2425', '2526', '2627'];
dc.FY = { 2425: '2024-25', 2526: '2025-26', 2627: '2026-27' };
dc.OUT = new Set(['Provincial', 'Unspecified', 'Outside Balochistan']);
dc.P = ['Balochistan', 'Punjab', 'Khyber Pakhtunkhwa', 'Sindh'];
dc.p = () => dash.params();
dc.book = () => dc.p().fy || '2627';
dc.prov = () => dc.p().dcp || 'Balochistan';
dc.arr = (x) => (Array.isArray(x) ? x : x && Array.isArray(x.rows) ? x.rows : []);
dc.RM = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
dc.dark = () => (dash.params().theme || 'dark') !== 'light';
dc.f0 = d3.format(',.0f'); dc.f1 = d3.format(',.1f');
dc.bn = (m) => (m == null ? 'n/a' : 'PKR ' + (Math.abs(m) >= 100000 ? dc.f0(m / 1000) : dc.f1(m / 1000)) + ' Bn');
dc.level = () => {
  const p = dc.p(), pr = dc.prov();
  if (pr === 'Pakistan') return 'nation';
  if (pr !== 'Balochistan') return 'province';
  if (p.district && !dc.OUT.has(p.district)) return 'district';
  if (p.division && p.division !== 'Provincial / unmapped') return 'division';
  return 'balochistan';
};
dc.el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
dc.btn = (cls, text, on, title) => { const b = dc.el('button', cls, text); b.type = 'button'; if (title) b.title = title; if (on) b.addEventListener('click', on); return b; };

// District headquarters (approximate, schematic) and divisions
dc.pts = () => dc.arr(px.ok('districts'));
dc.divOf = (d) => { const r = dc.pts().find((x) => x.district === d); return r ? r.division : ''; };

// Census 2023: population and area per PSDP district (shared where the census counted several PSDP districts together)
dc.census = () => {
  const rows = dc.arr(px.ok('dcpop')); const m = new Map();
  rows.forEach((r) => { const mem = String(r.psdp_districts || '').split(';').map((s) => s.trim()).filter(Boolean);
    mem.forEach((d) => m.set(d, { census: r.census_district, pop: r.pop_2023, area: r.area_km2, members: mem, division: r.division })); });
  return { rows, by: m };
};

// Rows: geography is applied by the shared filters (division, district); dc.base drops them for comparisons
dc.cache = {};
dc.memo = (key, fn) => { const reg = px.ok('register'); const k = key + '|' + JSON.stringify(dc.p()) + '|' + (reg ? reg.length : 0); if (dc.cache[key] && dc.cache[key].k === k) return dc.cache[key].v; const v = fn(); dc.cache[key] = { k, v }; return v; };
dc.base = () => dc.memo('base', () => { const reg = px.ok('register'); return reg ? window.pdF(reg, { ...dc.p(), district: '', division: '' }) : []; });
dc.allBooks = () => dc.memo('allb', () => { const reg = px.ok('register'); return reg ? window.pdF(reg, { ...dc.p(), fy: '' }) : []; });

// Aggregate one set of scheme rows for one book. Amounts in PKR million, as in the books.
dc.agg = (rows, b) => {
  const sum = (a, f) => a.reduce((s, r) => s + (Number(r[f]) || 0), 0);
  const inB = rows.filter((r) => r['in_' + b] === 1);
  const cost = sum(inB, 'cost_' + b), exp = sum(inB, 'exp_' + b), alloc = sum(inB, 'alloc_' + b);
  const on = rows.filter((r) => r.status === 'Ongoing');
  const u = rows.filter((r) => r.in_2526 === 1 && r.spend_2526 != null), sp = sum(u, 'spend_2526'), al = sum(u, 'alloc_2526');
  return {
    n: inB.length, all: rows.length, cost, exp, alloc, tf: cost - exp, clear: alloc > 0 ? (cost - exp) / alloc : null, util: al > 0 ? sp / al : null,
    on: on.length, nw: rows.filter((r) => r.status === 'New in 2026-27').length, done: rows.filter((r) => r.status === 'Left PSDP: likely completed').length,
    left: rows.filter((r) => r.status === 'Left PSDP: not fully funded').length,
    red: on.filter((r) => r.risk === 'Red').length, ro: on.filter((r) => r.risk === 'Red' || r.risk === 'Orange').length,
    stall: on.filter((r) => r.no_spend_2526 === 1).length, delayed: on.filter((r) => r.delay_yrs > 0).length,
    esc: on.filter((r) => r.cost_esc_pct != null && r.cost_esc_pct >= 25).length,
    token: on.filter((r) => r.in_2627 === 1 && r.cost_2627 > 0 && (r.alloc_2627 || 0) / r.cost_2627 <= 0.031).length,
    rep: rows.filter((r) => r.repeat_class === 'Recurring without documented closure').length,
    prog: (() => { const g = on.filter((r) => r.fin_progress != null); return g.length ? d3.mean(g, (r) => Math.min(1, r.fin_progress)) : null; })()
  };
};
dc.addAgg = (list) => { const o = {}; ['n', 'all', 'cost', 'exp', 'alloc', 'tf', 'on', 'nw', 'done', 'left', 'red', 'ro', 'stall', 'delayed', 'esc', 'token', 'rep'].forEach((k) => { o[k] = d3.sum(list, (a) => a[k] || 0); }); o.clear = o.alloc > 0 ? o.tf / o.alloc : null; o.util = null; return o; };

// Per district (and per division) under the current filters, with census denominators
dc.dist = () => dc.memo('dist', () => {
  const b = dc.book(), rows = dc.base(), C = dc.census();
  const g = d3.group(rows, (r) => r.district);
  const out = dc.pts().map((pt) => { const a = dc.agg(g.get(pt.district) || [], b); return { district: pt.district, division: pt.division, lat: pt.lat, lon: pt.lon, a, c: C.by.get(pt.district) || null }; });
  // equity uses the census unit: districts the census counted together share one denominator
  const byC = d3.group(out.filter((o) => o.c), (o) => o.c.census);
  out.forEach((o) => { if (!o.c) return; const grp = byC.get(o.c.census), ga = dc.addAgg(grp.map((x) => x.a));
    o.eq = { alloc: ga.alloc, n: ga.n, pop: o.c.pop, area: o.c.area, shared: o.c.members.length > 1, census: o.c.census, members: o.c.members }; });
  return out;
});
dc.divs = () => dc.memo('divs', () => {
  const D = dc.dist(), C = dc.census();
  return Array.from(d3.group(D, (o) => o.division), ([division, list]) => {
    const a = dc.addAgg(list.map((o) => o.a)), crs = C.rows.filter((r) => r.division === division);
    const lon = d3.mean(list, (o) => o.lon), lat = d3.mean(list, (o) => o.lat);
    return { division, list, a, lon, lat, eq: { alloc: a.alloc, n: a.n, pop: d3.sum(crs, (r) => r.pop_2023), area: d3.sum(crs, (r) => r.area_km2) } };
  });
});

// Layers: what the symbols on the provincial map measure
dc.eqv = (k, e) => (!e || !e.pop ? null : k === 'pc' ? e.alloc * 1e6 / e.pop : k === 'km2' ? e.alloc * 1e6 / e.area : k === 'spm' ? e.n / (e.pop / 1e6) : null);
dc.L = [
  ['alloc', 'Annual allocation', 'fin', 'bn'], ['cost', 'Approved portfolio cost', 'fin', 'bn'], ['exp', 'Cumulative expenditure', 'fin', 'bn'], ['tf', 'Throw-forward (cost not yet spent)', 'fin', 'bn'],
  ['clear', 'Years of current allocation to clear', 'fin', 'yrs'], ['util', 'Spending ÷ allocation, 2025-26', 'fin', 'pct'],
  ['n', 'Schemes in the book', 'port', 'n'], ['on', 'Ongoing schemes', 'port', 'n'], ['nw', 'New schemes, 2026-27', 'port', 'n'], ['done', 'Left the PSDP, likely completed', 'port', 'n'],
  ['delayed', 'Ongoing past normal duration', 'port', 'n'], ['rep', 'Recurring without documented closure', 'port', 'n'],
  ['ro', 'Red + Orange (problem) schemes', 'risk', 'n'], ['red', 'Red (critical) schemes', 'risk', 'n'], ['stall', 'Stalled: no spending 2025-26', 'risk', 'n'],
  ['esc', 'Cost escalation of 25% or more', 'risk', 'n'], ['token', 'Token allocation (≤3.1% of cost)', 'risk', 'n'],
  ['pc', 'Allocation per person', 'eq', 'pkr'], ['km2', 'Allocation per sq km', 'eq', 'pkr'], ['spm', 'Schemes per million people', 'eq', 'dec']
];
dc.G = { fin: 'Financial', port: 'Portfolio', risk: 'Risk', eq: 'Equity' };
dc.lay = (k) => dc.L.find((l) => l[0] === k) || dc.L[0];
dc.val = (o, k) => { const L = dc.lay(k); return L[2] === 'eq' ? dc.eqv(k, o.eq) : o.a[k]; };
dc.fv = (v, u) => (v == null || Number.isNaN(v) ? 'n/a' : u === 'bn' ? dc.bn(v) : u === 'yrs' ? dc.f1(v) + ' yrs' : u === 'pct' ? Math.round(v * 100) + '%' : u === 'pkr' ? 'PKR ' + dc.f0(v) : u === 'dec' ? dc.f1(v) : dc.f0(v));
dc.fs = (v, u) => (v == null || Number.isNaN(v) ? 'n/a' : u === 'bn' ? dc.f1(v / 1000) : u === 'yrs' ? dc.f1(v) : u === 'pct' ? Math.round(v * 100) + '%' : u === 'pkr' ? (v >= 1e6 ? dc.f1(v / 1e6) + 'M' : v >= 1e4 ? dc.f0(v / 1e3) + 'k' : dc.f0(v)) : u === 'dec' ? dc.f1(v) : dc.f0(v));
dc.modeLayer = { liability: 'tf', equity: 'pc', risk: 'ro' };
dc.layerKey = () => { const p = dc.p(), m = p.dcm || 'bubbles'; let k = p.dcl || 'alloc'; const L = dc.lay(k);
  if (m === 'equity' && L[2] !== 'eq') k = 'pc'; if (m === 'risk' && L[2] !== 'risk') k = 'ro'; if (m === 'liability') k = 'tf'; return k; };
dc.ramp = (grp) => { const d = dc.dark();
  if (grp === 'risk') return d3.interpolateRgb(d ? '#52401B' : '#E8D6B0', d ? '#E18888' : '#D04848');
  if (grp === 'eq') return d3.interpolateRgb(d ? '#123D2C' : '#D0F7E7', d ? '#64E4B1' : '#143C71');
  if (grp === 'port') return d3.interpolateRgb(d ? '#493918' : '#F5EEDE', d ? '#E6D3A9' : '#C7A458');
  return d3.interpolateRgb(d ? '#144532' : '#E0EBF9', d ? '#8EB6EB' : '#194A8B'); };
dc.name = () => { const lv = dc.level(), p = dc.p(); return lv === 'nation' ? 'Pakistan' : lv === 'province' ? dc.prov() : lv === 'district' ? p.district + ' district' : lv === 'division' ? p.division + ' division' : 'Balochistan'; };
dc.geoSet = (o) => dash.setParams({ dcp: '', division: '', district: '', ...o });

// ---------------- command bar ----------------
dash.draw('dc-sync', (el) => {
  const reg = px.ok('register'), flt = px.ok('flt'); el.replaceChildren();
  const ok = !!(reg && flt); const dot = dc.el('i', 'dc-dot' + (ok ? '' : ' off')); el.append(dot);
  const t = dc.el('span', 'dc-sync-t', ok ? 'Synced with PSDP Pulse filters' : 'Loading data…'); el.append(t);
  if (ok) el.append(dc.el('small', '', `${dc.f0(flt.length)} of ${dc.f0(reg.length)} schemes · last verified: PSDP ${dc.FY[dc.book()]} book, Census 2023`));
});
dash.draw('dc-bellcount', (el) => { const A = dc.alerts(); el.textContent = A.length ? String(A.length) : ''; el.hidden = !A.length; });
dash.draw('dc-alerts', (el) => {
  el.replaceChildren(); const A = dc.alerts();
  el.append(dc.el('p', 'dc-al-h', 'Alerts for ' + dc.name()));
  if (!A.length) { el.append(dc.el('p', 'dc-muted', 'No alerts for the current selection.')); return; }
  A.forEach((a) => { const li = dc.el('div', 'dc-al dc-sev-' + a.sev); li.append(dc.el('b', '', a.sevl), dc.el('span', '', a.t)); el.append(li); });
});

// Alerts: thresholds applied to the current geography (Balochistan levels only; province levels use the comparison figures)
dc.alerts = () => {
  const lv = dc.level();
  if (lv === 'nation' || lv === 'province') {
    const H = px.ok('pvhead'); if (!H) return [];
    const rows = lv === 'nation' ? H : H.filter((r) => r.province === dc.prov()), out = [];
    rows.forEach((r) => { if (r.clearance != null && r.clearance > 8) out.push({ sev: 'c', sevl: 'Critical', t: `${pv.short[r.province]}: ${dc.f1(r.clearance)} years to clear the throw-forward at this year's ongoing allocation (${r.clearance_st}).` });
      if (r.overdue_share != null && r.overdue_share > 0.35) out.push({ sev: 'h', sevl: 'High', t: `${pv.short[r.province]}: ${Math.round(r.overdue_share * 100)}% of ongoing schemes are past their normal duration (${r.overdue_share_st}).` }); });
    return out;
  }
  const flt = px.ok('flt'); if (!flt) return [];
  const a = dc.agg(flt, dc.book()), out = [];
  if (a.clear != null && a.clear > 5) out.push({ sev: 'c', sevl: 'Critical', t: `Throw-forward of ${dc.bn(a.tf)} needs ${dc.f1(a.clear)} years of the ${dc.FY[dc.book()]} allocation.` });
  if (a.red > 0) out.push({ sev: 'c', sevl: 'Critical', t: `${dc.f0(a.red)} ongoing schemes are classed Red.` });
  if (a.on && a.stall / a.on >= 0.1) out.push({ sev: 'h', sevl: 'High', t: `${dc.f0(a.stall)} ongoing schemes (${Math.round(a.stall / a.on * 100)}%) recorded no spending in 2025-26.` });
  if (a.token > 0) out.push({ sev: 'h', sevl: 'High', t: `${dc.f0(a.token)} ongoing schemes received a token allocation (3.1% of cost or less).` });
  if (a.esc > 0) out.push({ sev: 'm', sevl: 'Moderate', t: `${dc.f0(a.esc)} ongoing schemes show cost escalation of 25% or more across the books.` });
  if (a.rep > 0) out.push({ sev: 'm', sevl: 'Moderate', t: `${dc.f0(a.rep)} schemes recur without documented closure.` });
  return out;
};

// ---------------- KPI ribbon ----------------
dc.spark = (host, vals, label) => {
  const v = vals.map((x) => (x == null || Number.isNaN(x) ? null : x)); if (v.filter((x) => x != null).length < 2) return;
  const W = 84, H = 26, x = d3.scalePoint().domain(d3.range(v.length)).range([3, W - 3]), ext = d3.extent(v.filter((q) => q != null));
  const y = d3.scaleLinear().domain(ext[0] === ext[1] ? [ext[0] - 1, ext[1] + 1] : ext).range([H - 4, 4]);
  const s = d3.select(host).append('svg').attr('class', 'dc-spark').attr('viewBox', `0 0 ${W} ${H}`).attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', label);
  s.append('path').attr('d', d3.line().defined((d) => d != null).x((d, i) => x(i)).y((d) => y(d))(v));
  v.forEach((d, i) => { if (d != null) s.append('circle').attr('cx', x(i)).attr('cy', y(d)).attr('r', i === v.length - 1 ? 2.6 : 1.6); });
};
dash.draw('dc-kpis', (el) => {
  const lv = dc.level(); el.replaceChildren();
  const tile = (label, value, sub, spark, tone, badge) => { const t = dc.el('div', 'dc-kpi' + (tone ? ' dc-t-' + tone : ''));
    const h = dc.el('p', 'dc-kpi-l', label); if (badge) h.append(dc.el('span', 'dc-badge', badge)); t.append(h, dc.el('p', 'dc-kpi-v', value));
    const f = dc.el('div', 'dc-kpi-f'); f.append(dc.el('span', 'dc-kpi-s', sub || '')); if (spark) dc.spark(f, spark[0], spark[1]); t.append(f); el.append(t); };
  if (lv === 'nation' || lv === 'province') {
    const H = px.ok('pvhead'); if (!H) return px.fail(el, 'pvhead');
    const R = lv === 'nation' ? H : H.filter((r) => r.province === dc.prov()), S = (k) => d3.sum(R, (r) => r[k] || 0), st = (k) => (R.length === 1 ? R[0][k + '_st'] : ''), of4 = R.length > 1 ? ', four provinces' : '';
    const sc = (k) => (R.some((r) => r[k] == null) ? null : S(k));
    tile('Portfolio cost', sc('cost') == null ? 'n/a' : 'PKR ' + dc.f0(sc('cost')) + ' Bn', '2026-27 scheme books' + of4, null, '', st('cost'));
    tile('Allocation', 'PKR ' + dc.f0(S('dev')) + ' Bn', 'development, 2026-27' + of4, null, '', st('dev'));
    tile('Schemes', dc.f0(S('schemes')), 'in the 2026-27 books' + of4, null, '', st('schemes'));
    tile('Throw-forward', 'PKR ' + dc.f0(S('tf_open')) + ' Bn', 'cost not yet spent' + of4, null, 'warn', st('tf_open'));
    const cl = S('alloc_ongoing') > 0 ? S('tf_open') / S('alloc_ongoing') : null;
    tile('Clearance horizon', cl == null ? 'n/a' : dc.f1(cl) + ' yrs', 'at the ongoing allocation', null, cl > 8 ? 'crit' : 'warn', R.length === 1 ? 'Calculated' : '');
    const rng = (k) => { const v = R.map((r) => r[k]).filter((x) => x != null); return v.length ? (v.length === 1 ? Math.round(v[0] * 100) + '%' : Math.round(d3.min(v) * 100) + '–' + Math.round(d3.max(v) * 100) + '%') : 'n/a'; };
    const nOf = (k) => R.filter((r) => r[k] != null).length;
    tile('Overdue schemes', rng('overdue_share'), R.length === 1 ? 'of ongoing, past normal duration' : 'range across the provinces', null, 'crit', R.length === 1 ? st('overdue_share') : '');
    tile('Utilisation', rng('util_2526'), R.length === 1 ? 'spent ÷ budgeted, 2025-26' : `2025-26 · ${nOf('util_2526')} of 4 provinces report it`, null, '', R.length === 1 ? st('util_2526') : '');
    return;
  }
  const flt = px.ok('flt'), all = dc.allBooks(); if (!flt) return px.fail(el, 'flt');
  const b = dc.book(), a = dc.agg(flt, b), per = dc.B.map((k) => dc.agg(all.filter((r) => r['in_' + k] === 1), k)), sl = (f) => [per.map(f), 'Trend across the three books'];
  tile('Portfolio cost', dc.bn(a.cost), `approved, ${dc.FY[b]}`, sl((x) => x.cost));
  tile('Allocation', dc.bn(a.alloc), 'annual, ' + dc.FY[b], sl((x) => x.alloc));
  tile('Schemes', dc.f0(a.n), `${dc.f0(a.on)} ongoing`, sl((x) => x.n));
  tile('Throw-forward', dc.bn(a.tf), 'cost not yet spent', sl((x) => x.tf), 'warn');
  tile('Clearance horizon', a.clear == null ? 'n/a' : dc.f1(a.clear) + ' yrs', 'of this allocation', sl((x) => x.clear), a.clear > 5 ? 'crit' : 'warn');
  tile('High-risk schemes', dc.f0(a.ro), `${dc.f0(a.red)} Red · ${dc.f0(a.ro - a.red)} Orange`, null, 'crit');
  tile('Utilisation', a.util == null ? 'n/a' : Math.round(a.util * 100) + '%', 'spent ÷ allocated, 2025-26 scheme records', null, '');
});

// ---------------- left panel ----------------
dash.draw('dc-tree', (el) => {
  el.replaceChildren(); const p = dc.p(), lv = dc.level(), D = dc.dist(), V = dc.divs(), k = dc.layerKey(), L = dc.lay(k);
  const node = (depth, label, sub, on, cur, color, dis) => { const b = dc.btn('dc-node dc-d' + depth + (cur ? ' on' : ''), '', dis ? null : on); if (cur) b.setAttribute('aria-current', 'true'); if (dis) { b.disabled = true; }
    if (color) { const i = dc.el('i', 'dc-pdot'); i.style.background = color; b.append(i); } b.append(dc.el('span', 'dc-nl', label)); if (sub) b.append(dc.el('small', /^[\d.,]+(\s?(Bn|M))?$/.test(String(sub).trim()) ? 'dc-num' : '', sub)); el.append(b); return b; };
  node(0, 'Pakistan', 'national', () => dc.geoSet({ dcp: 'Pakistan' }), lv === 'nation');
  dc.P.forEach((pr) => {
    node(1, pr, pr === 'Balochistan' ? 'districts loaded' : 'province level', () => dc.geoSet({ dcp: pr === 'Balochistan' ? '' : pr }), dc.prov() === pr && (pr !== 'Balochistan' || lv === 'balochistan'), pv.col[pr]);
    if (pr !== 'Balochistan' || lv === 'nation' || lv === 'province') return;
    const curDiv = p.division || dc.divOf(p.district);
    V.slice().sort((x, y) => (dc.val(y, k) || 0) - (dc.val(x, k) || 0)).forEach((v) => {
      node(2, v.division, dc.fs(dc.val(v, k), L[3]), () => dc.geoSet({ division: v.division }), lv === 'division' && p.division === v.division);
      if (curDiv !== v.division) return;
      v.list.slice().sort((x, y) => (dc.val(y, k) || 0) - (dc.val(x, k) || 0)).forEach((o) => {
        node(3, o.district, dc.fs(dc.val(o, k), L[3]), () => dc.geoSet({ district: o.district }), p.district === o.district);
        if (p.district === o.district) node(4, 'Tehsils', 'not in the books', null, false, null, true);
      });
    });
  });
});
dc.selDraw = (name, field, all, param, order) => dash.draw(name, (sel) => {
  const rows = px.ok('register') || []; let vals = Array.from(new Set(rows.map((r) => r[field]).filter((v) => v != null && v !== '')));
  vals = order ? order.filter((v) => vals.includes(v)) : vals.sort(d3.ascending);
  sel.replaceChildren(new Option(all, ''), ...vals.map((v) => new Option(v, v)));
  sel.value = dash.params()[param] || ''; sel.onchange = () => dash.setParams({ [param]: sel.value || '' });
});
dc.selDraw('dc-f-sector', 'sector', 'All sectors', 'sector');
dc.selDraw('dc-f-status', 'status', 'All statuses', 'status');
dc.selDraw('dc-f-risk', 'risk', 'All risk classes', 'risk', ['Red', 'Orange', 'Yellow', 'Green', 'Grey', 'Left PSDP']);
dc.selDraw('dc-f-costb', 'cost_band', 'All cost sizes', 'costb', ['< 50M', '50–250M', '250M–1Bn', '1–5Bn', '> 5Bn']);
dash.draw('dc-layers', (el) => {
  el.replaceChildren(); const lv = dc.level(), p = dc.p();
  if (lv === 'nation' || lv === 'province') {
    el.append(dc.el('p', 'dc-lg-h', 'Province indicators'));
    const cur = p.dcn || 'dev';
    iq.ind.forEach(([k, l]) => { const b = dc.btn('dc-layer' + (cur === k ? ' on' : ''), l, () => dash.setParams({ dcn: k })); b.setAttribute('aria-pressed', String(cur === k)); el.append(b); });
    return;
  }
  const cur = dc.layerKey(), m = p.dcm || 'bubbles';
  Object.keys(dc.G).forEach((g) => {
    el.append(dc.el('p', 'dc-lg-h', dc.G[g] + ' layers'));
    dc.L.filter((l) => l[2] === g).forEach((l) => { const lock = (m === 'liability' && l[0] !== 'tf') || (m === 'equity' && g !== 'eq') || (m === 'risk' && g !== 'risk');
      const b = dc.btn('dc-layer dc-g-' + g + (cur === l[0] ? ' on' : ''), l[1], () => dash.setParams({ dcl: l[0], dcm: lock ? 'bubbles' : m }));
      b.setAttribute('aria-pressed', String(cur === l[0])); if (lock) b.title = 'Switches the map to proportional symbols'; el.append(b); });
  });
  el.append(dc.el('p', 'dc-lg-h', 'Sector layers'), dc.el('p', 'dc-muted', 'Choose a sector in the filters above: every layer, figure and table then shows that sector only.'));
});
dash.draw('dc-list', (el) => {
  el.replaceChildren(); const lv = dc.level();
  if (lv === 'nation' || lv === 'province') { el.append(dc.el('p', 'dc-muted', 'Scheme lists are loaded for Balochistan. Choose Balochistan or one of its districts.')); return; }
  const flt = px.ok('flt'); if (!flt) return px.fail(el, 'flt');
  const q = (dc.p().dcq || '').toLowerCase(), b = dc.book();
  const L = flt.filter((r) => !q || (r.title || '').toLowerCase().includes(q) || String(r.id).toLowerCase().includes(q)).sort((x, y) => (y['cost_' + b] || y.cost_latest || 0) - (x['cost_' + b] || x.cost_latest || 0));
  el.append(dc.el('p', 'dc-muted', `${dc.f0(L.length)} schemes in ${dc.name()}${L.length > 40 ? ' · largest 40 shown' : ''}`));
  L.slice(0, 40).forEach((r) => { const b0 = dc.btn('dc-sch' + (dc.p().scheme === r.id ? ' on' : ''), '', () => dash.setParams({ scheme: r.id, dct: 'scheme' }));
    const i = dc.el('i', 'dc-rk dc-r-' + (r.risk || 'Grey').replace(/ /g, '')); b0.append(i, dc.el('span', 'dc-sch-t', r.title), dc.el('small', '', `${r.id} · ${r.district} · ${dc.bn(r['cost_' + b] != null ? r['cost_' + b] : r.cost_latest)}`)); el.append(b0); });
});

