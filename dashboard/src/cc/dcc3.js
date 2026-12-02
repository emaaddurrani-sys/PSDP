// ---------------- right panel ----------------
dash.draw('dc-intel', (el) => {
  el.replaceChildren(); const lv = dc.level(), p = dc.p();
  const sec = (title) => { const s = dc.el('section', 'dc-sec'); s.append(dc.el('h3', '', title)); el.append(s); return s; };
  const kv = (host, rows) => { const d = dc.el('dl', 'dc-kv'); rows.forEach(([k, v, cls]) => { const dt = dc.el('dt', '', k), dd = dc.el('dd', cls || '', v); d.append(dt, dd); }); host.append(d); };
  const head = dc.el('header', 'dc-ih'); head.append(dc.el('p', 'dc-eyebrow', lv === 'nation' ? 'National intelligence' : lv === 'province' ? 'Provincial intelligence' : lv === 'district' ? 'District intelligence' : lv === 'division' ? 'Division intelligence' : 'Provincial intelligence'), dc.el('h2', '', dc.name()));
  el.append(head);
  if (lv === 'nation' || lv === 'province') {
    const H = px.ok('pvhead'); if (!H) return px.fail(el, 'pvhead');
    const R = lv === 'nation' ? H : H.filter((r) => r.province === dc.prov());
    if (lv === 'nation') {
      const s = sec('Four provinces, 2026-27');
      const t = dc.el('table', 'dc-mini'); const tr0 = dc.el('tr'); ['', 'Dev. PKR Bn', 'Per person', 'Clear (yrs)'].forEach((h) => tr0.append(dc.el('th', '', h))); t.append(tr0);
      H.forEach((r) => { const tr = dc.el('tr'); const td = dc.el('td'); const i = dc.el('i', 'dc-pdot'); i.style.background = pv.col[r.province]; td.append(i, document.createTextNode(pv.short[r.province])); tr.append(td, dc.el('td', '', iq.short(r.dev, 'PKR Bn')), dc.el('td', '', r.dev_pc == null ? 'n/a' : dc.f0(r.dev_pc)), dc.el('td', '', r.clearance == null ? 'n/a' : dc.f1(r.clearance))); tr.addEventListener('click', () => dc.geoSet({ dcp: r.province === 'Balochistan' ? '' : r.province })); t.append(tr); });
      s.append(t, dc.el('p', 'dc-muted', 'Select a province on the map or in the table to open it.'));
    } else {
      const r = R[0], s = sec('Financial profile');
      kv(s, [['Development outlay', iq.fmt(r.dev, 'PKR Bn')], ['Approved cost of schemes', r.cost == null ? 'n/a' : iq.fmt(r.cost, 'PKR Bn')], ['Throw-forward, opening', iq.fmt(r.tf_open, 'PKR Bn')], ['Clearance at ongoing allocation', r.clearance == null ? 'n/a' : dc.f1(r.clearance) + ' yrs'], ['Development per person', iq.fmt(r.dev_pc, 'PKR')], ['Utilisation 2025-26', r.util_2526 == null ? 'n/a' : Math.round(r.util_2526 * 100) + '%']]);
      const s2 = sec('Portfolio'); kv(s2, [['Schemes', dc.f0(r.schemes)], ['Ongoing', r.ongoing == null ? 'n/a' : dc.f0(r.ongoing)], ['New', r.new == null ? 'n/a' : dc.f0(r.new)], ['Past normal duration', r.overdue_share == null ? 'n/a' : Math.round(r.overdue_share * 100) + '%']]);
      const s3 = sec('Comparative performance'); ['dev_pc', 'clearance', 'overdue_share'].forEach((k) => { const rk = iq.rank(H, k, r.province), l = iq.indOf(k)[1] || 'Overdue share';
        s3.append(dc.el('p', 'dc-rankline', `${l === 'Ongoing schemes past their normal duration' ? 'Overdue ongoing share' : l}: ${rk.pos ? iq.ord(rk.pos) + ' of ' + rk.n + ' (highest first)' : 'not available'}`)); });
    }
    const s4 = sec('Risk alerts'); const A = dc.alerts(); if (!A.length) s4.append(dc.el('p', 'dc-muted', 'No alerts.')); A.forEach((a) => { const d = dc.el('div', 'dc-al dc-sev-' + a.sev); d.append(dc.el('b', '', a.sevl), dc.el('span', '', a.t)); s4.append(d); });
    el.append(dc.el('p', 'dc-src', 'Figures: province budget documents and scheme books, 2026-27, with how each is known (Verified, Reported, Calculated) on the Balochistan vs provinces page.'));
    return;
  }
  const flt = px.ok('flt'); if (!flt) return px.fail(el, 'flt');
  const b = dc.book(), a = dc.agg(flt, b), C = dc.census();
  let pop = null, area = null, shared = '';
  if (lv === 'district') { const o = dc.dist().find((x) => x.district === p.district); if (o && o.eq) { pop = o.eq.pop; area = o.eq.area; if (o.eq.shared) shared = `Census unit ${o.eq.census} (shared with ${o.eq.members.filter((x) => x !== p.district).join(', ')}): per-person figures use the whole unit.`; } }
  else if (lv === 'division') { const v = dc.divs().find((x) => x.division === p.division); if (v) { pop = v.eq.pop; area = v.eq.area; } }
  else { pop = d3.sum(C.rows, (r) => r.pop_2023); area = d3.sum(C.rows, (r) => r.area_km2); }
  const eqA = lv === 'district' && shared ? (() => { const o = dc.dist().find((x) => x.district === p.district); return o.eq.alloc; })() : a.alloc;
  const s1 = sec('Financial profile · PSDP ' + dc.FY[b]);
  kv(s1, [['Approved portfolio cost', dc.bn(a.cost)], ['Annual allocation', dc.bn(a.alloc)], ['Cumulative expenditure', dc.bn(a.exp)], ['Throw-forward', dc.bn(a.tf), 'dc-warn'],
    ['Years of allocation to clear', a.clear == null ? 'n/a' : dc.f1(a.clear) + ' yrs', a.clear > 5 ? 'dc-crit' : ''], ['Spending ÷ allocation 2025-26', a.util == null ? 'n/a' : Math.round(a.util * 100) + '%'],
    ['Allocation per person', pop ? 'PKR ' + dc.f0(eqA * 1e6 / pop) : 'n/a'], ['Population (Census 2023)', pop ? dc.f0(pop) : 'n/a'], ['Area', area ? dc.f0(area) + ' sq km' : 'n/a']]);
  if (shared) s1.append(dc.el('p', 'dc-muted', shared));
  if (lv !== 'balochistan' && p.dcp === '' && !dc.OUT.has(p.district || '')) { /* filters already scope the figures */ }
  const s2 = sec('Portfolio indicators');
  const bars = dc.el('div', 'dc-stack'); const tot = a.on + a.nw + a.done + a.left || 1;
  [['Ongoing', a.on, 'var(--dc-int)'], ['New 2026-27', a.nw, 'var(--dc-gold)'], ['Likely completed', a.done, 'var(--dc-low)'], ['Left, not fully funded', a.left, 'var(--dc-mut)']].forEach(([l, v, c]) => { const s = dc.el('span', ''); s.style.width = (v / tot * 100).toFixed(2) + '%'; s.style.background = c; s.title = `${l}: ${dc.f0(v)}`; bars.append(s); });
  s2.append(bars);
  kv(s2, [['Ongoing', dc.f0(a.on)], ['New in 2026-27', dc.f0(a.nw)], ['Left the PSDP, likely completed', dc.f0(a.done)], ['Left, not fully funded', dc.f0(a.left)], ['Past normal duration', dc.f0(a.delayed)], ['Average financial progress', a.prog == null ? 'n/a' : Math.round(a.prog * 100) + '%'], ['Physical progress', 'not in the books']]);
  // comparative performance among districts
  const s3 = sec('Comparative performance');
  const D = dc.dist().filter((o) => o.a.n > 0);
  const rankOf = (name, f, hi) => { const v = D.filter((o) => f(o) != null).sort((x, y) => (hi ? f(y) - f(x) : f(x) - f(y))); const i = v.findIndex((o) => o.district === name); return i < 0 ? null : [i + 1, v.length]; };
  if (lv === 'district') {
    [['Throw-forward', (o) => o.a.tf, true], ['Years to clear', (o) => o.a.clear, true], ['Red + Orange share', (o) => (o.a.on ? o.a.ro / o.a.on : null), true], ['Allocation per person', (o) => dc.eqv('pc', o.eq), true]].forEach(([l, f, hi]) => {
      const r = rankOf(p.district, f, hi); s3.append(dc.el('p', 'dc-rankline', `${l}: ${r ? iq.ord(r[0]) + ' of ' + r[1] + ' districts (highest first)' : 'not available'}`)); });
  } else if (lv === 'division') {
    const V = dc.divs().filter((v) => v.a.n > 0), rk = (f) => { const s = V.slice().sort((x, y) => f(y) - f(x)); return s.findIndex((v) => v.division === p.division) + 1; };
    s3.append(dc.el('p', 'dc-rankline', `Throw-forward: ${iq.ord(rk((v) => v.a.tf))} of ${V.length} divisions`), dc.el('p', 'dc-rankline', `Red + Orange schemes: ${iq.ord(rk((v) => v.a.ro))} of ${V.length} divisions`));
  } else {
    const H = px.ok('pvhead'); if (H) ['dev_pc', 'clearance', 'overdue_share'].forEach((k) => { const rk = iq.rank(H, k, 'Balochistan'); s3.append(dc.el('p', 'dc-rankline', `${k === 'overdue_share' ? 'Overdue ongoing share' : iq.indOf(k)[1]}: ${rk.pos ? iq.ord(rk.pos) + ' of ' + rk.n + ' provinces (highest first)' : 'n/a'}`)); });
  }
  const s4 = sec('Risk alerts'); const A = dc.alerts(); if (!A.length) s4.append(dc.el('p', 'dc-muted', 'No alerts for this selection.')); A.forEach((x) => { const d = dc.el('div', 'dc-al dc-sev-' + x.sev); d.append(dc.el('b', '', x.sevl), dc.el('span', '', x.t)); s4.append(d); });
  const s5 = sec('Development trend'); const all = dc.allBooks(), per = dc.B.map((k) => dc.agg(all.filter((r) => r['in_' + k] === 1), k));
  const tb = dc.el('table', 'dc-mini'); const h0 = dc.el('tr'); ['Book', 'Cost', 'Alloc.', 'Throw-fwd'].forEach((h) => h0.append(dc.el('th', '', h))); tb.append(h0);
  per.forEach((x, i) => { const tr = dc.el('tr'); tr.append(dc.el('td', '', dc.FY[dc.B[i]]), dc.el('td', '', dc.f1(x.cost / 1000)), dc.el('td', '', dc.f1(x.alloc / 1000)), dc.el('td', '', dc.f1(x.tf / 1000))); tb.append(tr); });
  s5.append(tb, dc.el('p', 'dc-muted', 'PKR Bn, as printed in each book.'));
  const s6 = sec('Policy observations');
  const obs = [];
  if (a.clear != null) obs.push(`At the ${dc.FY[b]} allocation, the throw-forward would take ${dc.f1(a.clear)} years to clear, before any new scheme is added.`);
  if (a.on) obs.push(`${Math.round(a.ro / a.on * 100)}% of ongoing schemes are Red or Orange; ${Math.round(a.stall / a.on * 100)}% recorded no spending in 2025-26.`);
  if (a.token) obs.push(`${dc.f0(a.token)} ongoing schemes hold token allocations, which keeps them on the books without moving them towards completion.`);
  if (a.nw && a.n) obs.push(`${dc.f0(a.nw)} new schemes entered in 2026-27, ${Math.round(a.nw / a.n * 100)}% of the book, while the backlog stands at ${dc.bn(a.tf)}.`);
  obs.forEach((t) => s6.append(dc.el('p', 'dc-obs', t))); s6.append(dc.el('p', 'dc-muted', 'Written from the figures above; not an official assessment.'));
  const s7 = sec('Recommended actions');
  const rec = d3.rollups(flt.filter((r) => r.status === 'Ongoing' && r.recovery && r.recovery !== 'Routine monitoring'), (v) => ({ n: v.length, tf: d3.sum(v, (r) => r.throw_fwd_m || 0) }), (r) => r.recovery).sort((x, y) => y[1].tf - x[1].tf).slice(0, 5);
  if (!rec.length) s7.append(dc.el('p', 'dc-muted', 'No recovery actions flagged for this selection.'));
  rec.forEach(([k, v]) => { const d = dc.btn('dc-act', '', () => { dash.setParams({ rec: k }); px.show('recovery'); }, 'Open these schemes on the Recovery page'); d.append(dc.el('b', '', k), dc.el('span', '', `${dc.f0(v.n)} schemes · ${dc.bn(v.tf)} still needed`)); s7.append(d); });
  el.append(dc.el('p', 'dc-src', 'Figures: Balochistan PSDP books 2024-25 to 2026-27 under the filters on the left. Population and area: PBS Census 2023, Table 1.'));
});

// ---------------- bottom dock ----------------
dc.TABS = [['trend', 'Historical trend'], ['compare', 'Comparison'], ['timeline', 'Allocation timeline'], ['tfw', 'Throw-forward'], ['sector', 'Sectors'], ['register', 'Risk register'], ['scheme', 'Selected scheme']];
dash.draw('dc-docktabs', (el) => { el.replaceChildren(); const t = dc.p().dct || 'trend';
  dc.TABS.forEach(([k, l]) => { const b = dc.btn('dc-dtab' + (t === k ? ' on' : ''), l, () => dash.setParams({ dct: k })); b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(t === k)); el.append(b); }); });
dc.bars = (host, rows, o = {}) => {
  const W = Math.max(320, host.clientWidth || 700), lw = o.lw || 150, rh = 22, H = rows.length * rh + 26, mx = d3.max(rows, (r) => r.v) || 1;
  const x = d3.scaleLinear().domain([0, mx]).range([0, W - lw - 90]);
  const s = d3.select(host).append('svg').attr('class', 'dc-hb').attr('viewBox', `0 0 ${W} ${H}`).attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', o.label || 'Bar chart');
  const tip = px.tip(host);
  rows.forEach((r, i) => { const y = i * rh + 4;
    s.append('text').attr('class', 'dc-hb-l').attr('x', lw - 8).attr('y', y + 13).attr('text-anchor', 'end').text(r.l.length > 24 ? r.l.slice(0, 23) + '…' : r.l);
    s.append('rect').attr('class', 'dc-hb-r').attr('x', lw).attr('y', y + 2).attr('height', rh - 8).attr('width', Math.max(1, x(r.v))).attr('rx', 3).style('fill', r.c || null)
      .on('mousemove', (ev) => tip.show(ev, `${r.l}: ${r.t || r.v}`)).on('mouseleave', () => tip.hide()).on('click', () => r.on && r.on());
    s.append('text').attr('class', 'dc-hb-v').attr('x', lw + x(r.v) + 6).attr('y', y + 13).text(r.t || r.v); });
  if (o.note) host.append(dc.el('p', 'dc-muted', o.note));
};
dc.cols = (host, groups, series, o = {}) => {
  const W = Math.max(320, host.clientWidth || 700), H = o.h || 210, m = { l: 48, r: 10, t: 12, b: 26 };
  const x0 = d3.scaleBand().domain(groups.map((g) => g.l)).range([m.l, W - m.r]).paddingInner(0.25).paddingOuter(0.1), x1 = d3.scaleBand().domain(series.map((s) => s[0])).range([0, x0.bandwidth()]).padding(0.08);
  const mx = d3.max(groups, (g) => d3.max(series, (s) => g[s[0]] || 0)) || 1, y = d3.scaleLinear().domain([0, mx]).nice().range([H - m.b, m.t]);
  const s = d3.select(host).append('svg').attr('class', 'dc-col').attr('viewBox', `0 0 ${W} ${H}`).attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', o.label || 'Column chart');
  y.ticks(4).forEach((t) => { s.append('line').attr('class', 'dc-gl').attr('x1', m.l).attr('x2', W - m.r).attr('y1', y(t)).attr('y2', y(t)); s.append('text').attr('class', 'dc-ax').attr('x', m.l - 6).attr('y', y(t) + 4).attr('text-anchor', 'end').text(o.tf ? o.tf(t) : dc.f0(t)); });
  const tip = px.tip(host);
  groups.forEach((g) => { s.append('text').attr('class', 'dc-ax').attr('x', x0(g.l) + x0.bandwidth() / 2).attr('y', H - 8).attr('text-anchor', 'middle').text(g.l);
    series.forEach(([k, l, c]) => { const v = g[k] || 0; s.append('rect').attr('x', x0(g.l) + x1(k)).attr('width', x1.bandwidth()).attr('y', y(v)).attr('height', Math.max(0, y(0) - y(v))).attr('rx', 3).style('fill', c)
      .on('mousemove', (ev) => tip.show(ev, `${g.l} · ${l}: ${o.vf ? o.vf(v) : dc.f0(v)}`)).on('mouseleave', () => tip.hide()); }); });
  const lg = dc.el('div', 'dc-lgrow'); series.forEach(([k, l, c]) => { const s0 = dc.el('span', ''); const i = dc.el('i', ''); i.style.background = c; s0.append(i, document.createTextNode(l)); lg.append(s0); }); host.append(lg);
};
dash.draw('dc-dock', (el) => {
  el.replaceChildren(); const t = dc.p().dct || 'trend', lv = dc.level(), p = dc.p();
  if ((lv === 'nation' || lv === 'province') && t !== 'scheme') {
    const H = px.ok('pvhead'); if (!H) return px.fail(el, 'pvhead');
    if (t === 'compare' || t === 'trend' || t === 'tfw') {
      dc.cols(el, H.map((r) => ({ l: pv.short[r.province], dev: r.dev, tf: r.tf_open, cost: r.cost })), [['dev', 'Development outlay', 'var(--dc-int)'], ['cost', 'Approved cost of schemes', 'var(--dc-gold)'], ['tf', 'Throw-forward', 'var(--dc-warnc)']],
        { label: 'Development outlay, approved cost and throw-forward by province, PKR Bn', tf: (v) => dc.f0(v), vf: (v) => 'PKR ' + dc.f0(v) + ' Bn' });
      el.append(dc.el('p', 'dc-muted', 'PKR Bn, 2026-27. One trend year is available for all four provinces; the multi-year Balochistan trend opens when you choose Balochistan.'));
    } else el.append(dc.el('p', 'dc-muted', 'This view needs scheme-level data, which is loaded for Balochistan. Choose Balochistan or one of its districts.'));
    return;
  }
  const flt = px.ok('flt'); if (!flt && t !== 'scheme') return px.fail(el, 'flt');
  const b = dc.book(), C = (v) => 'var(' + v + ')';
  if (t === 'trend') {
    const all = dc.allBooks(), per = dc.B.map((k) => ({ l: dc.FY[k], ...dc.agg(all.filter((r) => r['in_' + k] === 1), k) }));
    per.forEach((x) => { x.cost /= 1000; x.exp /= 1000; x.alloc /= 1000; x.tf /= 1000; });
    dc.cols(el, per, [['cost', 'Approved cost', C('--dc-gold')], ['exp', 'Spent to date', C('--dc-low')], ['tf', 'Throw-forward', C('--dc-warnc')], ['alloc', 'Allocation', C('--dc-int')]], { label: `Three PSDP books for ${dc.name()}, PKR Bn`, tf: (v) => dc.f0(v), vf: (v) => 'PKR ' + dc.f1(v) + ' Bn' });
    el.append(dc.el('p', 'dc-muted', `${dc.name()} · PKR Bn as printed in each book · filters other than the book apply.`));
  } else if (t === 'compare') {
    const sk = p.dcs || 'tf', lvD = lv === 'balochistan' ? dc.dist() : dc.dist().filter((o) => o.division === (p.division || dc.divOf(p.district)));
    const cols = [['district', 'District'], ['n', 'Schemes'], ['alloc', 'Allocation'], ['cost', 'Approved cost'], ['tf', 'Throw-forward'], ['clear', 'Years'], ['util', 'Spend ÷ alloc'], ['ro', 'Red+Orange'], ['pc', 'PKR / person']];
    const v = (o, k) => (k === 'district' ? o.district : k === 'pc' ? dc.eqv('pc', o.eq) : o.a[k]);
    const rows = lvD.slice().sort((x, y) => (sk === 'district' ? String(x.district).localeCompare(y.district) : (v(y, sk) ?? -1) - (v(x, sk) ?? -1)));
    const mx = d3.max(rows, (o) => v(o, sk === 'district' ? 'tf' : sk)) || 1;
    const tw = dc.el('div', 'dc-tw'), tb = dc.el('table', 'dc-tbl'), hr = dc.el('tr');
    cols.forEach(([k, l]) => { const th = dc.el('th', k === 'district' ? '' : 'num', l + (sk === k ? ' ↓' : '')); th.tabIndex = 0; th.setAttribute('role', 'button'); th.addEventListener('click', () => dash.setParams({ dcs: k })); th.addEventListener('keydown', (e) => { if (e.key === 'Enter') dash.setParams({ dcs: k }); }); hr.append(th); });
    const thead = dc.el('thead'); thead.append(hr); tb.append(thead); const tbd = dc.el('tbody');
    rows.forEach((o) => { const tr = dc.el('tr', p.district === o.district ? 'on' : ''); tr.tabIndex = 0; tr.addEventListener('click', () => dc.geoSet({ district: o.district })); tr.addEventListener('keydown', (e) => { if (e.key === 'Enter') dc.geoSet({ district: o.district }); });
      cols.forEach(([k]) => { const x = v(o, k); let s = k === 'district' ? x : k === 'n' || k === 'ro' ? dc.f0(x) : k === 'clear' ? (x == null ? 'n/a' : dc.f1(x)) : k === 'util' ? (x == null ? 'n/a' : Math.round(x * 100) + '%') : k === 'pc' ? (x == null ? 'n/a' : dc.f0(x)) : dc.f1((x || 0) / 1000);
        const td = dc.el('td', k === 'district' ? '' : 'num', s);
        if (k === sk && k !== 'district' && x != null) { const bar = dc.el('i', 'dc-cellbar'); bar.style.width = Math.max(2, (x / mx) * 60) + 'px'; td.prepend(bar); }
        if (k === 'district' && o.eq && o.eq.shared) td.title = 'Census unit shared with ' + o.eq.members.filter((m) => m !== o.district).join(', ');
        tr.append(td); }); tbd.append(tr); });
    tb.append(tbd); tw.append(tb); el.append(tw, dc.el('p', 'dc-muted', `Amounts PKR Bn, PSDP ${dc.FY[b]}. Select a heading to sort, a row to open the district. PKR per person uses Census 2023. A negative spend ÷ allocation means the books restated expenditure downwards.`));
  } else if (t === 'timeline') {
    const rows = flt.filter((r) => r['in_' + b] === 1), g = d3.rollups(rows, (v) => ({ a: d3.sum(v, (r) => r['alloc_' + b] || 0), n: v.length }), (r) => r.first_fy).sort((x, y) => d3.ascending(x[0], y[0]));
    const recent = g.slice(-16);
    dc.cols(el, recent.map(([k, v]) => ({ l: k.replace(/^20/, ''), a: v.a / 1000 })), [['a', `Allocation in PSDP ${dc.FY[b]}`, C('--dc-int')]], { label: 'Allocation by the year schemes were first financed', h: 220, tf: (v) => dc.f1(v), vf: (v) => 'PKR ' + dc.f1(v) + ' Bn' });
    const old = d3.sum(g.filter(([k]) => Number(k.slice(0, 4)) <= 2020), ([, v]) => v.a), tot = d3.sum(g, ([, v]) => v.a) || 1;
    el.append(dc.el('p', 'dc-muted', `Where the ${dc.FY[b]} allocation goes, by the year each scheme was first financed (PKR Bn). Schemes first financed in 2020-21 or earlier take ${Math.round(old / tot * 100)}% of it.${g.length > 16 ? ' Earlier years are grouped out of view; see the Legacy page.' : ''}`));
  } else if (t === 'tfw') {
    const all = dc.allBooks(), per = dc.B.map((k) => ({ l: dc.FY[k], tf: dc.agg(all.filter((r) => r['in_' + k] === 1), k).tf / 1000 }));
    const host = dc.el('div', 'dc-2col'); const a1 = dc.el('div'), a2 = dc.el('div'); host.append(a1, a2); el.append(host);
    dc.cols(a1, per, [['tf', 'Throw-forward', C('--dc-warnc')]], { label: 'Throw-forward by book, PKR Bn', h: 200, tf: (v) => dc.f0(v), vf: (v) => 'PKR ' + dc.f1(v) + ' Bn' });
    const order = ['< 2 yrs', '2–5 yrs', '5–10 yrs', '10–15 yrs', '> 15 yrs'], on = flt.filter((r) => r['in_' + b] === 1);
    dc.bars(a2, order.map((k) => { const v = d3.sum(on.filter((r) => r.age_band === k), (r) => (r['cost_' + b] || 0) - (r['exp_' + b] || 0)) / 1000; return { l: 'Age ' + k, v, t: 'PKR ' + dc.f1(v) + ' Bn', c: 'var(--dc-warnc)' }; }), { lw: 90, label: 'Throw-forward by scheme age', note: `Throw-forward in PSDP ${dc.FY[b]} by how long schemes have been on the books.` });
  } else if (t === 'sector') {
    const rows = flt.filter((r) => r['in_' + b] === 1), g = d3.rollups(rows, (v) => ({ a: d3.sum(v, (r) => r['alloc_' + b] || 0), tf: d3.sum(v, (r) => (r['cost_' + b] || 0) - (r['exp_' + b] || 0)), n: v.length }), (r) => r.sector).sort((x, y) => y[1].a - x[1].a).slice(0, 14);
    dc.bars(el, g.map(([k, v]) => ({ l: k, v: v.a / 1000, t: `PKR ${dc.f1(v.a / 1000)} Bn · ${dc.f0(v.n)} schemes · throw-forward ${dc.f1(v.tf / 1000)} Bn`, c: 'var(--dc-int)', on: () => dash.setParams({ sector: k }) })),
      { lw: 190, label: 'Allocation by sector', note: `Largest sectors by PSDP ${dc.FY[b]} allocation in ${dc.name()}. Select a bar to make it the sector layer.` });
  } else if (t === 'register') {
    const L = flt.filter((r) => r.status === 'Ongoing' && (r.risk === 'Red' || r.risk === 'Orange')).sort((x, y) => (y.throw_fwd_m || 0) - (x.throw_fwd_m || 0));
    el.append(dc.el('p', 'dc-muted', `${dc.f0(L.length)} Red and Orange ongoing schemes in ${dc.name()}, largest still-needed first${L.length > 40 ? ' (top 40)' : ''}. Risk classes show where to verify; they are not findings of failure.`));
    const tw = dc.el('div', 'dc-tw'), tb = dc.el('table', 'dc-tbl'), hr = dc.el('tr');
    ['Project ID', 'Scheme', 'District', 'Risk', 'Age', 'Progress', 'Still needed (PKR M)', 'Probable cause'].forEach((h, i) => hr.append(dc.el('th', i >= 4 && i <= 6 ? 'num' : '', h)));
    const th = dc.el('thead'); th.append(hr); tb.append(th); const bd = dc.el('tbody');
    L.slice(0, 40).forEach((r) => { const tr = dc.el('tr'); tr.tabIndex = 0; tr.addEventListener('click', () => dash.setParams({ scheme: r.id, dct: 'scheme' })); tr.addEventListener('keydown', (e) => { if (e.key === 'Enter') dash.setParams({ scheme: r.id, dct: 'scheme' }); });
      const rk = dc.el('td'); px.pill(rk, r.risk);
      tr.append(dc.el('td', 'dc-id', r.id), dc.el('td', '', r.title), dc.el('td', '', r.district), rk, dc.el('td', 'num', r.age == null ? '–' : String(r.age)), dc.el('td', 'num', r.fin_progress == null ? '–' : Math.round(r.fin_progress * 100) + '%'), dc.el('td', 'num', dc.f1(r.throw_fwd_m || 0)), dc.el('td', '', r.probable_cause || ''));
      bd.append(tr); });
    tb.append(bd); tw.append(tb); el.append(tw);
  } else if (t === 'scheme') {
    const reg = px.ok('register') || [], r = reg.find((x) => x.id === p.scheme);
    if (!r) { el.append(dc.el('p', 'dc-muted', 'Select a scheme in the explorer on the left or in the risk register to see it here.')); return; }
    const h = dc.el('div', 'dc-sch-h'); h.append(dc.el('p', 'dc-eyebrow', `${r.id} · ${r.district} · ${r.dept}`), dc.el('h3', '', r.title));
    const pl = dc.el('p', 'dc-muted', `${r.status} · ${r.sector} · first financed ${r.first_fy} · `); const pill = dc.el('span'); px.pill(pill, r.risk); pl.append(pill); h.append(pl); el.append(h);
    const g = dc.el('div', 'dc-sgrid'); const cell = (v, l) => { const d = dc.el('div'); d.append(dc.el('b', '', v), dc.el('small', '', l)); g.append(d); };
    cell(dc.f1(r.cost_latest || 0), 'approved cost, PKR M'); cell(dc.f1(r.exp_latest || 0), 'spent to date, PKR M'); cell(r.alloc_2627 == null ? '–' : dc.f1(r.alloc_2627), '2026-27 allocation, PKR M');
    cell(dc.f1(r.throw_fwd_m || r.remaining_m || 0), 'still needed, PKR M'); cell(r.fin_progress == null ? '–' : Math.round(r.fin_progress * 100) + '%', 'financial progress'); cell(r.forecast_bucket || '–', 'completion forecast');
    cell(r.cost_esc_pct == null ? '–' : dc.f1(r.cost_esc_pct) + '%', 'cost change across books'); cell(String(r.books || '–'), 'books it appears in'); cell('Not available', 'location: no verified coordinates');
    el.append(g, dc.el('p', 'dc-muted', `Probable cause: ${r.probable_cause || 'none identified'}. Recommended action: ${r.recovery || '–'}. Physical progress is not printed in the books.`));
    el.append(dc.btn('dc-cta', 'Open the full scheme profile', () => px.open(r.id)));
  }
});

// ---------------- listeners on fixed controls (listen, then set params or class/style only) ----------------
document.querySelectorAll('#dc-fy').forEach((s) => s.addEventListener('change', () => dash.setParams({ fy: s.value || '' })));
document.querySelectorAll('#dc-prov').forEach((s) => s.addEventListener('change', () => dc.geoSet({ dcp: s.value === 'Balochistan' ? '' : s.value })));
document.querySelectorAll('#dc-clear').forEach((b) => b.addEventListener('click', () => dash.setParams({ fy: '', sector: '', status: '', risk: '', costb: '', dcq: '' })));
document.querySelectorAll('#dc-op').forEach((r) => { r.addEventListener('input', () => { const s = document.getElementById('dcc'); if (s) s.style.setProperty('--dco', String(r.value / 100)); }); r.addEventListener('change', () => dash.setParams({ dco: r.value })); });
document.querySelectorAll('#dc-sq').forEach((inp) => { let t = null; inp.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => dash.setParams({ dcq: inp.value.trim() }), 300); }); });
['dc-tilt', 'dc-rot'].forEach((id) => document.querySelectorAll('#' + id).forEach((r) => r.addEventListener('input', () => dash.draw('dc-map'))));
document.querySelectorAll('#dc-fs').forEach((b) => b.addEventListener('click', () => {
  const s = document.getElementById('dcc'); if (!s) return;
  if (document.fullscreenElement) { document.exitFullscreen().catch(() => {}); return; }
  if (s.classList.contains('dc-max')) { s.classList.remove('dc-max'); b.setAttribute('aria-pressed', 'false'); return; }
  const fb = () => { s.classList.add('dc-max'); b.setAttribute('aria-pressed', 'true'); };
  if (s.requestFullscreen) s.requestFullscreen().catch(fb); else fb();
}));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { const s = document.getElementById('dcc'); if (s && s.classList.contains('dc-max')) s.classList.remove('dc-max'); } });
document.querySelectorAll('input[name=dcz]').forEach((r) => r.addEventListener('change', () => { const s = document.getElementById('dcc'); if (s) s.style.removeProperty('--dockh'); }));
document.querySelectorAll('.dc-grip').forEach((h) => {
  const setH = (v) => { const s = document.getElementById('dcc'); if (s) s.style.setProperty('--dockh', Math.round(Math.max(46, Math.min(window.innerHeight * 0.8, v))) + 'px'); };
  h.addEventListener('pointerdown', (e) => { const d = document.querySelector('.dc-dock'); if (!d) return; e.preventDefault(); h.setPointerCapture(e.pointerId); const y0 = e.clientY, h0 = d.getBoundingClientRect().height;
    const mv = (ev) => setH(h0 + (y0 - ev.clientY));
    const up = () => { h.removeEventListener('pointermove', mv); h.removeEventListener('pointerup', up); };
    h.addEventListener('pointermove', mv); h.addEventListener('pointerup', up); });
  h.addEventListener('keydown', (e) => { const d = document.querySelector('.dc-dock'); if (!d) return; const cur = d.getBoundingClientRect().height;
    if (e.key === 'ArrowUp') { e.preventDefault(); setH(cur + 40); } if (e.key === 'ArrowDown') { e.preventDefault(); setH(cur - 40); } });
});
// Redraw the map when its box changes size (panels collapse, dock resizes, full screen)
dc.ro = null;
document.querySelectorAll('.dc-map').forEach((m) => { if (!window.ResizeObserver) return; let t = null, w0 = 0, h0 = 0;
  dc.ro = new ResizeObserver((ents) => { const r = ents[0].contentRect; if (Math.abs(r.width - w0) < 4 && Math.abs(r.height - h0) < 4) return; w0 = r.width; h0 = r.height; clearTimeout(t); t = setTimeout(() => { if (r.width > 0) { dash.draw('dc-map'); dash.draw('dc-dock'); } }, 160); });
  dc.ro.observe(m); });
dash.onData(() => {
  const p = dash.params(), set = (sel, v) => document.querySelectorAll(sel).forEach((el) => { if (document.activeElement !== el) el.value = v; });
  set('#dc-fy', p.fy || ''); set('#dc-prov', p.dcp || 'Balochistan'); set('#dc-sq', p.dcq || ''); set('#dc-op', p.dco || '85');
  const s = document.getElementById('dcc'); if (s) s.style.setProperty('--dco', String(Number(p.dco || 85) / 100));
  document.querySelectorAll('.dc-3dctl').forEach((el) => { el.hidden = (p.dcm || 'bubbles') !== 'towers'; });
});
