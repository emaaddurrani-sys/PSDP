pv.f0 = d3.format(',.0f');
// Provincial comparison views
pv.fmt = (v, unit) => {
  if (v == null) return 'n/a';
  if (unit === 'times') return px.f1(v) + '×';
  if (unit === 'dec') return px.f1(v);
  if (unit === '%' || unit === 'share') return (Math.round(v * 1000) / 10) + '%';
  if (unit === 'PKR' || unit === 'persons' || unit === 'schemes' || unit === '') return pv.f0(Math.round(v));
  if (unit === 'years') return px.f1(v) + ' yrs';
  return px.f1(v);
};
pv.stTag = (el, st) => { const s = document.createElement('span'); s.className = 'pv-st ' + (st || 'Not available').replace(/\s+/g, '-'); s.textContent = st || 'Not available'; el.appendChild(s); };
pv.empty = (el, t) => { el.replaceChildren(); const p = document.createElement('p'); p.className = 'px-note'; p.textContent = t; el.appendChild(p); };

// Province cards on the comparison overview
dash.draw('pv-cards', (el) => {
  const rows = px.ok('pvhead'); if (!rows) return px.fail(el, 'pvhead');
  el.replaceChildren(); const cmp = dash.params().cmp || 'Khyber Pakhtunkhwa';
  const grp = (cls, title, note) => { const w = document.createElement('div'); w.className = 'pv-grp ' + cls; const h = document.createElement('p'); h.className = 'pv-grp-h'; const t = document.createElement('b'); t.textContent = title; const n = document.createElement('span'); n.textContent = note; h.append(t, n); const body = document.createElement('div'); body.className = 'pv-grp-b'; w.append(h, body); el.appendChild(w); return body; };
  const benchEl = grp('bench', 'Benchmark', 'Balochistan, PSDP 2026-27'), peerEl = grp('peers', 'Comparator provinces', 'press a card to compare it with Balochistan');
  rows.forEach((r, i) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'pv-card' + (r.province === 'Balochistan' ? ' bench' : r.province === cmp ? ' on' : ''); b.style.setProperty('--pc', pv.col[r.province]); b.style.animationDelay = (i * 0.07) + 's';
    b.title = r.province === 'Balochistan' ? 'Benchmark province' : 'Compare Balochistan with ' + r.province;
    const h = document.createElement('span'); h.className = 'pv-cn'; h.textContent = r.province; if (r.province === 'Balochistan') { const t = document.createElement('i'); t.textContent = 'Benchmark'; h.appendChild(t); }
    const v = document.createElement('span'); v.className = 'pv-cv'; v.textContent = 'PKR ' + px.f1(r.dev) + ' Bn';
    const s = document.createElement('span'); s.className = 'pv-cs'; s.textContent = 'development outlay 2026-27';
    const g = document.createElement('span'); g.className = 'pv-cg';
    [['Total budget', 'PKR ' + pv.f0(r.budget) + ' Bn'], ['Share of budget', pv.fmt(r.dev_share, '%')], ['Per person', 'PKR ' + pv.fmt(r.dev_pc, 'PKR')], ['vs 2025-26', (r.dev_yoy > 0 ? '+' : '') + pv.fmt(r.dev_yoy, '%')],
     ['Schemes', pv.fmt(r.schemes, 'schemes')], ['New · ongoing', pv.fmt(r.new, '') + ' · ' + pv.fmt(r.ongoing, '')], ['Approved cost', 'PKR ' + pv.f0(r.cost) + ' Bn'], ['Avg allocation', 'PKR ' + pv.f0(r.alloc_per_scheme) + ' M'],
     ['Throw-forward', 'PKR ' + pv.f0(r.tf_open) + ' Bn'], ['Throw-forward ratio', px.f1(r.tf_ratio_open) + ' yrs'], ['Clearance period', px.f1(r.clearance) + ' yrs'], ['Utilisation 25-26', pv.fmt(r.util_2526, '%')]]
      .forEach(([k, val]) => { const a = document.createElement('span'); const x = document.createElement('small'); x.textContent = k; const y = document.createElement('b'); y.textContent = val; a.append(x, y); g.appendChild(a); });
    const bar = document.createElement('span'); bar.className = 'pv-cbar'; const f = document.createElement('span'); bar.appendChild(f);
    b.append(h, v, s, g, bar); requestAnimationFrame(() => { f.style.width = Math.min(100, (r.dev_share || 0) / 0.35 * 100) + '%'; });
    if (r.province !== 'Balochistan') b.addEventListener('click', () => dash.setParams({ cmp: r.province }));
    (r.province === 'Balochistan' ? benchEl : peerEl).appendChild(b);
  });
});

// Dumbbell: development outlay 2025-26 to 2026-27
dash.draw('pv-c-dev', (el) => {
  const rows = px.ok('pvhead'); if (!rows) return px.fail(el, 'pvhead');
  el.replaceChildren();
  const W = Math.max(320, el.clientWidth || 760), rowH = 46, m = { l: 130, r: 70, t: 22 }, H = m.t + rows.length * rowH + 22;
  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('height', H).attr('role', 'img').attr('aria-label', 'Development outlay by province, 2025-26 budget against 2026-27 budget');
  const x = d3.scaleLinear().domain([0, d3.max(rows, (r) => Math.max(r.dev, r.dev_prev)) * 1.05]).range([m.l, W - m.r]).nice();
  svg.append('g').attr('class', 'px-grid').attr('transform', `translate(0,${H - 22})`).call(d3.axisBottom(x).ticks(5).tickSize(-(H - 22 - m.t)).tickFormat((d) => pv.f0(d))).call((g) => g.select('.domain').remove());
  const tip = px.tip(el);
  rows.forEach((r, i) => { const y = m.t + i * rowH + rowH / 2;
    svg.append('text').attr('x', 0).attr('y', y + 4).style('font-weight', 600).style('fill', 'var(--color-fg)').text(r.province);
    svg.append('line').attr('x1', x(r.dev_prev)).attr('x2', x(r.dev_prev)).attr('y1', y).attr('y2', y).style('stroke', pv.col[r.province]).style('stroke-width', 3).style('stroke-opacity', 0.45)
      .transition().duration(800).ease(d3.easeCubicOut).attr('x2', x(r.dev));
    svg.append('circle').attr('cx', x(r.dev_prev)).attr('cy', y).attr('r', 7).style('fill', '#FFFFFF').style('stroke', 'var(--color-fg-muted)').style('stroke-width', 2)
      .on('mousemove', (ev) => tip.show(ev, `${r.province}, 2025-26 budget: PKR ${px.f1(r.dev_prev)} Bn`)).on('mouseleave', () => tip.hide());
    svg.append('circle').attr('cx', x(r.dev_prev)).attr('cy', y).attr('r', 8).style('fill', pv.col[r.province]).style('stroke', 'var(--color-panel)').style('stroke-width', 2)
      .on('mousemove', (ev) => tip.show(ev, `${r.province}, 2026-27 budget: PKR ${px.f1(r.dev)} Bn (${r.dev_yoy > 0 ? '+' : ''}${pv.fmt(r.dev_yoy, '%')})`)).on('mouseleave', () => tip.hide())
      .transition().duration(800).ease(d3.easeCubicOut).attr('cx', x(r.dev));
    svg.append('text').attr('class', 'px-val').attr('x', Math.max(x(r.dev), x(r.dev_prev)) + 14).attr('y', y + 4).text(`${pv.f0(r.dev)} · ${pv.fmt(r.dev_yoy, '%')}`);
  });
  svg.append('text').attr('x', W - m.r).attr('y', 12).attr('text-anchor', 'end').text('PKR Bn · ○ 2025-26 budget  ● 2026-27 budget');
});

// Head to head table
dash.draw('pv-t-h2h', (tb) => {
  const d = dash.data('pvh2h'); tb.replaceChildren(); if (d.status !== 'ok' || !d.data) return;
  d.data.forEach((r) => { const tr = tb.insertRow();
    tr.insertCell().textContent = r.label;
    const b = tr.insertCell(); b.className = 'n'; b.textContent = pv.fmt(r.bal, r.unit); pv.stTag(b, r.bal_st);
    const c = tr.insertCell(); c.className = 'n'; c.textContent = pv.fmt(r.other, r.unit); pv.stTag(c, r.other_st);
    const e = tr.insertCell(); e.className = 'n';
    if (r.diff == null) { e.textContent = 'cannot compare'; e.classList.add('na'); } else e.textContent = (r.diff > 0 ? '+' : '') + (r.unit === '%' ? (Math.round(r.diff * 1000) / 10) + ' pts' : pv.fmt(r.diff, r.unit));
    const f = tr.insertCell(); f.className = 'n';
    if (r.pct == null) { f.textContent = '—'; f.classList.add('na'); } else f.textContent = (r.pct > 0 ? '+' : '') + Math.round(r.pct * 100) + '%'; });
});
dash.draw('pv-h2h-name', (el) => { el.textContent = dash.params().cmp || 'Khyber Pakhtunkhwa'; });

// Budget page: one metric across provinces
pv.bm = { dev_share: ['Development share of total budget', '%'], dev_pc: ['Development outlay per person (PKR)', 'PKR'], dev_km2: ['Development outlay per sq km (PKR)', 'PKR'],
  ext_share: ['Share from foreign and federal funds', '%'], dev_yoy: ['Change vs 2025-26 budget', '%'], dev: ['Development outlay (PKR Bn)', 'PKR Bn'], budget: ['Total budget outlay (PKR Bn)', 'PKR Bn'],
  util_2526: ['Development budget utilisation, 2025-26 (revised ÷ budget)', '%'], dev_per_district: ['Development outlay per district (PKR Bn)', 'PKR Bn'], dev_own_rev: ['Development outlay ÷ own-source revenue', 'times'] };
dash.draw('pv-c-metric', (el) => {
  const rows = px.ok('pvhead'); if (!rows) return px.fail(el, 'pvhead');
  const k = dash.params().pvm || 'dev_share', [label, unit] = pv.bm[k] || pv.bm.dev_share;
  const s = rows.filter((r) => r[k] != null).sort((a, b) => Math.abs(b[k]) - Math.abs(a[k]));
  px.hbars(el, s, { aria: label + ' by province', label: (r) => r.province, value: (r) => Math.abs(r[k]), color: (r) => pv.col[r.province],
    valText: (r) => (k === 'dev_yoy' && r[k] > 0 ? '+' : '') + (unit === 'PKR Bn' ? px.f1(r[k]) : pv.fmt(r[k], unit)), tip: (r) => `${r.province} · ${label}: ${pv.fmt(r[k], unit)} (${r[k + '_st']})` });
});
dash.draw('pv-metric-label', (el) => { const k = dash.params().pvm || 'dev_share'; el.textContent = (pv.bm[k] || pv.bm.dev_share)[0]; });

// Funding mix: provincial against foreign and federal (100% bars)
dash.draw('pv-c-mix', (el) => {
  const rows = px.ok('pvhead'); if (!rows) return px.fail(el, 'pvhead');
  el.replaceChildren();
  const W = Math.max(320, el.clientWidth || 760), rowH = 40, lw = 130, H = rows.length * rowH + 26;
  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('height', H).attr('role', 'img').attr('aria-label', 'Development funding mix by province');
  const x = d3.scaleLinear().domain([0, 1]).range([lw, W - 8]); const tip = px.tip(el);
  rows.forEach((r, i) => { const y = i * rowH + 4, own = (r.dev - r.dev_ext) / r.dev, ext = r.dev_ext / r.dev;
    svg.append('text').attr('x', 0).attr('y', y + 21).style('fill', 'var(--color-fg)').style('font-weight', 600).text(r.province);
    svg.append('rect').attr('x', x(0)).attr('y', y + 4).attr('height', 26).attr('rx', 4).attr('width', Math.max(1, x(own) - x(0) - 1)).style('fill', pv.col[r.province])
      .on('mousemove', (ev) => tip.show(ev, `${r.province}: provincial resources PKR ${px.f1(r.dev - r.dev_ext)} Bn (${pv.fmt(own, '%')})`)).on('mouseleave', () => tip.hide());
    svg.append('rect').attr('x', x(own) + 1).attr('y', y + 4).attr('height', 26).attr('rx', 4).attr('width', Math.max(1, x(1) - x(own) - 1)).style('fill', 'url(#pv-hatch)').style('stroke', pv.col[r.province]).style('stroke-width', 1)
      .on('mousemove', (ev) => tip.show(ev, `${r.province}: foreign and federal PKR ${px.f1(r.dev_ext)} Bn (${pv.fmt(ext, '%')})`)).on('mouseleave', () => tip.hide());
    svg.append('text').attr('x', x(0) + 8).attr('y', y + 21).style('fill', '#FFFFFF').style('font-weight', 600).text(pv.fmt(own, '%'));
    svg.append('text').attr('x', x(1) - 8).attr('y', y + 21).attr('text-anchor', 'end').style('fill', 'var(--color-fg)').style('font-weight', 600).text(pv.fmt(ext, '%'));
  });
  const defs = svg.append('defs').append('pattern').attr('id', 'pv-hatch').attr('width', 6).attr('height', 6).attr('patternUnits', 'userSpaceOnUse').attr('patternTransform', 'rotate(45)');
  defs.append('rect').attr('width', 6).attr('height', 6).style('fill', 'var(--color-bg)'); defs.append('line').attr('x1', 0).attr('y1', 0).attr('x2', 0).attr('y2', 6).style('stroke', '#99B3A9').style('stroke-width', 2);
  svg.append('text').attr('x', lw).attr('y', H - 4).text('Solid: provincial resources · Hatched: foreign-funded and federal projects');
});

// Portfolio page
dash.draw('pv-t-counts', (tb) => {
  const met = px.ok('pvmetrics'); tb.replaceChildren(); if (!met) return;
  const m = pv.idx(met);
  const L = [['schemes', 'Schemes in the ADP', 'schemes'], ['ongoing', 'Ongoing schemes', 'schemes'], ['new', 'New schemes', 'schemes'], ['approved', 'Approved schemes', 'schemes'], ['unapproved', 'Unapproved schemes', 'schemes'],
    ['to_complete', 'Targeted for completion', 'schemes'], ['token', 'On token allocation (≤ 3.1% of cost)', 'schemes'], ['zero', 'Zero allocation', 'schemes'], ['alloc_per_scheme', 'Average allocation per scheme (PKR M)', 'PKR M'],
    ['alloc_new_share', 'Allocation to new schemes', '%'], ['alloc_ongoing', 'Allocation to ongoing schemes (PKR Bn)', 'PKR Bn'], ['alloc_newsch', 'Allocation to new schemes (PKR Bn)', 'PKR Bn'], ['cost', 'Approved cost of schemes in the book (PKR Bn)', 'PKR Bn'],
    ['avg_cost', 'Average approved cost per scheme (PKR M)', 'PKR M'], ['median_cost', 'Median approved cost per scheme (PKR M)', 'PKR M'], ['exp', 'Spent to June 2026 (PKR Bn)', 'PKR Bn'], ['schemes_per_bn', 'Schemes per PKR 1 Bn allocated', 'dec'],
    ['schemes_per_m', 'Schemes per million people', 'dec'], ['completed', 'Schemes completed, latest year', 'schemes'], ['completion_rate', 'Annual completion rate', '%'], ['overdue_share', 'Ongoing schemes past their normal duration', '%']];
  L.forEach(([k, label, unit]) => { const tr = tb.insertRow(); tr.insertCell().textContent = label;
    pv.P.forEach((p) => { const r = m[k] && m[k][p]; const td = tr.insertCell(); td.className = 'n'; td.textContent = pv.fmt(r ? r.value : null, unit); pv.stTag(td, r ? r.status : 'Not available'); if (r && r.note) td.title = r.note; }); });
});
pv.cm = { sh_schemes: ['Share of schemes', 'schemes'], sh_cost: ['Share of approved cost', 'cost_bn'], sh_alloc: ['Share of 2026-27 allocation', 'alloc_bn'], sh_tf: ['Share of throw-forward', 'tf_bn'] };
dash.draw('pv-c-cat', (el) => {
  const rows = px.ok('pvcat'); if (!rows) return px.fail(el, 'pvcat');
  el.replaceChildren(); const k = dash.params().pvc || 'sh_schemes', [label, abs] = pv.cm[k] || pv.cm.sh_schemes;
  const provs = pv.B;
  const W = Math.max(340, el.clientWidth || 760), H = 300, m = { t: 26, r: 8, b: 56, l: 44 };
  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('height', H).attr('role', 'img').attr('aria-label', label + ' by cost category, four provinces');
  const x0 = d3.scaleBand().domain(pv.bands).range([m.l, W - m.r]).padding(0.2), x1 = d3.scaleBand().domain(provs).range([0, x0.bandwidth()]).padding(0.1);
  const y = d3.scaleLinear().domain([0, d3.max(rows, (r) => r[k]) * 1.15]).range([H - m.b, m.t]).nice();
  svg.append('g').attr('class', 'px-grid').attr('transform', `translate(${m.l},0)`).call(d3.axisLeft(y).ticks(4).tickSize(-(W - m.l - m.r)).tickFormat((d) => Math.round(d * 100) + '%')).call((g) => g.select('.domain').remove());
  const tip = px.tip(el);
  rows.forEach((r) => { const v = r[k];
    svg.append('rect').attr('class', 'px-bar').attr('x', x0(r.band) + x1(r.province)).attr('width', x1.bandwidth()).attr('y', y(0)).attr('height', 0).attr('rx', 3).style('fill', pv.col[r.province])
      .on('mousemove', (ev) => tip.show(ev, `${r.province} · ${r.band}: ${pv.f0(r.schemes)} schemes, cost PKR ${px.f1(r.cost_bn)} Bn, allocation ${px.f1(r.alloc_bn)} Bn, throw-forward ${px.f1(r.tf_bn)} Bn`)).on('mouseleave', () => tip.hide())
      .transition().duration(650).ease(d3.easeCubicOut).attr('y', y(v)).attr('height', y(0) - y(v));
    if (v >= 0.03) svg.append('text').attr('class', 'px-val').attr('x', x0(r.band) + x1(r.province) + x1.bandwidth() / 2).attr('y', y(v) - 4).attr('text-anchor', 'middle').style('font-size', '10px').text(Math.round(v * 100) + '%'); });
  svg.append('g').selectAll('text').data(pv.bands).join('text').attr('x', (b) => x0(b) + x0.bandwidth() / 2).attr('y', H - m.b + 16).attr('text-anchor', 'middle').text((b) => b.split(' ')[0]);
  svg.append('g').selectAll('text').data(pv.bands).join('text').attr('x', (b) => x0(b) + x0.bandwidth() / 2).attr('y', H - m.b + 30).attr('text-anchor', 'middle').style('font-size', '10px').text((b) => b.split(' ').slice(1).join(' '));
  provs.forEach((p, i) => { svg.append('rect').attr('x', m.l + i * 120).attr('y', 4).attr('width', 10).attr('height', 10).attr('rx', 2).style('fill', pv.col[p]); svg.append('text').attr('x', m.l + 16 + i * 120).attr('y', 13).text(pv.short[p]); });
});
dash.draw('pv-t-port', (tb) => {
  const rows = px.ok('pvport'); tb.replaceChildren(); if (!rows) return;
  const L = [['Largest 10 schemes: share of allocation', 'top10_alloc', '%'], ['Largest 20: share of allocation', 'top20_alloc', '%'], ['Largest 50: share of allocation', 'top50_alloc', '%'],
    ['Largest 10: share of approved cost', 'top10_cost', '%'], ['Largest 50: share of approved cost', 'top50_cost', '%'], ['Schemes allocated under PKR 10M', 'under_10m', 'schemes'],
    ['Token-funded schemes, share of all', 'token_share', '%'], ['Ongoing schemes 0–2 years old', 'age_0_2', 'schemes'], ['Ongoing 3–5 years', 'age_3_5', 'schemes'], ['Ongoing 6–10 years', 'age_6_10', 'schemes'], ['Ongoing over 10 years', 'age_10p', 'schemes']];
  L.forEach(([label, k, unit]) => { const tr = tb.insertRow(); tr.insertCell().textContent = label; rows.forEach((r) => { const td = tr.insertCell(); td.className = 'n'; td.textContent = pv.fmt(r[k], unit); }); });
});

// Throw-forward page
dash.draw('pv-c-fed', (el) => {
  const rows = px.ok('pvhead'); if (!rows) return px.fail(el, 'pvhead');
  px.hbars(el, rows.slice().sort((a, b) => b.fed_tf - a.fed_tf), { aria: 'Throw-forward of federally funded provincial projects', label: (r) => r.province, value: (r) => r.fed_tf, color: (r) => pv.col[r.province], valW: 150,
    valText: (r) => `${px.f1(r.fed_tf)} Bn · alloc ${px.f1(r.fed_alloc)}`, tip: (r) => `${r.province}: throw-forward PKR ${px.f1(r.fed_tf)} Bn against 2026-27 allocation PKR ${px.f1(r.fed_alloc)} Bn (${r.fed_alloc ? px.f1(r.fed_tf / r.fed_alloc) : '—'} years)` });
});
dash.draw('pv-c-baltrend', (el) => {
  const rows = px.ok('pvtrend'); if (!rows) return px.fail(el, 'pvtrend');
  el.replaceChildren();
  const tf = rows.filter((r) => r.province === 'Balochistan' && r.metric === 'tf'), al = rows.filter((r) => r.province === 'Balochistan' && r.metric === 'alloc');
  const yrs = tf.map((r) => r.fy), W = Math.max(300, el.clientWidth || 760), H = 230, m = { t: 20, b: 26, l: 8, r: 8 };
  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('height', H).attr('role', 'img').attr('aria-label', 'Balochistan throw-forward and allocation by PSDP book');
  const x0 = d3.scaleBand().domain(yrs).range([m.l, W - m.r]).padding(0.3), x1 = d3.scaleBand().domain(['tf', 'alloc']).range([0, x0.bandwidth()]).padding(0.08);
  const y = d3.scaleLinear().domain([0, d3.max(tf, (r) => r.value) * 1.15]).range([H - m.b, m.t]); const tip = px.tip(el);
  [[tf, 'tf', pv.col.Balochistan, 'Throw-forward'], [al, 'alloc', '#9FD9C2', 'Allocation']].forEach(([s, k, c, n]) => s.forEach((r) => {
    svg.append('rect').attr('x', x0(r.fy) + x1(k)).attr('width', x1.bandwidth()).attr('y', y(0)).attr('height', 0).attr('rx', 4).style('fill', c)
      .on('mousemove', (ev) => tip.show(ev, `${r.fy} · ${n}: PKR ${px.f1(r.value)} Bn`)).on('mouseleave', () => tip.hide()).transition().duration(650).attr('y', y(r.value)).attr('height', y(0) - y(r.value));
    svg.append('text').attr('class', 'px-val').attr('x', x0(r.fy) + x1(k) + x1.bandwidth() / 2).attr('y', y(r.value) - 4).attr('text-anchor', 'middle').text(pv.f0(Math.round(r.value))); }));
  svg.append('g').selectAll('text.y').data(yrs).join('text').attr('x', (d) => x0(d) + x0.bandwidth() / 2).attr('y', H - 6).attr('text-anchor', 'middle').text((d) => 'PSDP ' + d);
});
dash.draw('pv-c-util', (el) => {
  const rows = px.ok('pvtrend'); if (!rows) return px.fail(el, 'pvtrend');
  const s = rows.filter((r) => r.province === 'Balochistan' && r.metric === 'util');
  px.hbars(el, s, { aria: 'Balochistan development utilisation as stated by the government', label: (r) => r.fy, value: (r) => r.value, color: (r) => (r.value >= 0.9 ? pv.col.Balochistan : '#9FD9C2'),
    valText: (r) => Math.round(r.value * 100) + '%', tip: (r) => `${r.fy}: ${Math.round(r.value * 100)}% utilisation (government statement, not audited)` });
});

// Sectors: share matrix
dash.draw('pv-c-idx', (el) => {
  const rows = px.ok('pvindex'); if (!rows) return px.fail(el, 'pvindex');
  px.hbars(el, rows, { aria: 'Provincial development performance index', label: (r) => `${r.rank}. ${r.province}`, value: (r) => r.score || 0, color: (r) => pv.col[r.province], valW: 170,
    valText: (r) => `${px.f1(r.score)} · rank ${r.rank_best === r.rank_worst ? r.rank : r.rank_best + '–' + r.rank_worst}`, tip: (r) => `${r.province}: ${px.f1(r.score)} of 100; rank ${r.rank}, between ${r.rank_best} and ${r.rank_worst} across eight weightings` });
});
dash.draw('pv-t-idx', (tb) => px.table(tb, 'pvindex', [{ f: 'province' }, { f: 'p1', cls: 'n', blank: 'n/a' }, { f: 'p2', cls: 'n', blank: 'n/a' }, { f: 'p3', cls: 'n', blank: 'n/a' }, { f: 'p4', cls: 'n', blank: 'n/a' }, { f: 'p5', cls: 'n', blank: 'n/a' }, { f: 'p6', cls: 'n', blank: 'n/a' },
  { f: 'coverage', fmt: px.pct, cls: 'n' }, { f: 'score', fmt: px.f1, cls: 'n' }, { f: 'rank', cls: 'n', cell: (td, r) => { td.textContent = r.rank + (r.provisional ? ' (provisional)' : ''); } }, { cls: 'n', cell: (td, r) => { td.textContent = r.rank_best === r.rank_worst ? 'stable' : `${r.rank_best} to ${r.rank_worst}`; } }], { key: 'province' }));
// Weight sliders show their values
pv.plFmt = { pl_rat: (v) => v + '%', pl_ns: (v) => v + '% of allocation', pl_fy: (v) => v + '% of cost', pl_gate: (v) => (+v ? 'above ' + v + ' yrs' : 'off'), pl_du: (v) => '+' + v + ' pts', pl_b: (v) => '+' + v + '%', pl_de: (v) => '−' + v + ' pts', pl_h: (v) => v + ' yrs' };
['sw1', 'sw2', 'sw3', 'sw4', 'sw5', 'th1', 'th2', 'th3', 'pw1', 'pw2', 'pw3', 'pw4', 'pw5', 'pw6', 'sc_g', 'sc_e', 'sc_u', 'sc_b', 'sc_bud', 'pl_rat', 'pl_ns', 'pl_fy', 'pl_gate', 'pl_du', 'pl_b', 'pl_de'].forEach((k) => dash.draw('pv-v-' + k, (el) => {
  const d = { ...pv.sw0, ...pv.th0, ...pv.pw0, ...pv.sc0, ...pv.pl0 }; const v = pv.w(k, d); el.textContent = pv.plFmt[k] ? pv.plFmt[k](v) : k === 'sc_bud' ? 'PKR ' + v + ' Bn' : k.startsWith('sc_') ? v + '%' : String(v);
}));

// Scenarios
pv.sc = ['#74A5E6', '#DABE80', '#34D393', '#D6B773', '#E08686', '#23C484', '#E0C895'];
dash.draw('pv-c-scen', (el) => {
  const rows = px.ok('pvscen'); if (!rows) return px.fail(el, 'pvscen');
  el.replaceChildren(); if (!rows.length) return;
  const ser = d3.groups(rows, (r) => r.scenario).sort((a, b) => a[1][0].order - b[1][0].order);
  const W = Math.max(360, el.clientWidth || 760), H = 360, m = { t: 16, r: 190, b: 30, l: 56 };
  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('height', H).attr('role', 'img').attr('aria-label', 'Balochistan throw-forward path to 2036-37 under six scenarios');
  const x = d3.scaleLinear().domain([0, 10]).range([m.l, W - m.r]), y = d3.scaleLinear().domain([0, d3.max(rows, (r) => r.tf_bn) * 1.05]).range([H - m.b, m.t]).nice();
  svg.append('g').attr('class', 'px-grid').attr('transform', `translate(${m.l},0)`).call(d3.axisLeft(y).ticks(5).tickSize(-(W - m.l - m.r)).tickFormat((d) => pv.f0(d))).call((g) => g.select('.domain').remove());
  svg.append('g').attr('transform', `translate(0,${H - m.b})`).call(d3.axisBottom(x).ticks(5).tickFormat((t) => `${2026 + t}-${String(27 + t).slice(-2)}`)).call((g) => g.select('.domain').remove());
  const line = d3.line().x((r) => x(r.year)).y((r) => y(r.tf_bn)).curve(d3.curveMonotoneX);
  const ends = ser.map(([n, v], i) => ({ n, i, v: v[v.length - 1] })).sort((a, b) => b.v.tf_bn - a.v.tf_bn);
  let last = -Infinity; ends.forEach((e) => { e.ly = Math.max(y(e.v.tf_bn), last + 16); last = e.ly; });
  ser.forEach(([n, v], i) => { const p = svg.append('path').datum(v).attr('d', line).style('fill', 'none').style('stroke', pv.sc[i]).style('stroke-width', n === 'Your settings' ? 3 : 2.5);
    if (n === 'Your settings') { p.style('stroke-dasharray', '6 4'); return; }
    const L = p.node().getTotalLength(); p.attr('stroke-dasharray', `${L} ${L}`).attr('stroke-dashoffset', L).transition().duration(900).ease(d3.easeCubicOut).attr('stroke-dashoffset', 0); });
  ends.forEach((e) => { svg.append('circle').attr('cx', x(10)).attr('cy', y(e.v.tf_bn)).attr('r', 4).style('fill', pv.sc[e.i]).style('stroke', 'var(--color-panel)').style('stroke-width', 2);
    svg.append('text').attr('x', x(10) + 10).attr('y', e.ly + 4).style('fill', 'var(--color-fg)').style('font-weight', 600).text(`${e.n} · ${pv.f0(e.v.tf_bn)}`); });
  // crosshair
  const tip = px.tip(el), cross = svg.append('line').style('stroke', 'var(--color-fg-muted)').style('stroke-dasharray', '3 3').attr('y1', m.t).attr('y2', H - m.b).style('opacity', 0);
  svg.append('rect').attr('x', m.l).attr('y', m.t).attr('width', W - m.l - m.r).attr('height', H - m.t - m.b).style('fill', 'transparent')
    .on('mousemove', (ev) => { const t = Math.round(x.invert(d3.pointer(ev)[0])); cross.attr('x1', x(t)).attr('x2', x(t)).style('opacity', 1);
      tip.show(ev, `${2026 + t}-${String(27 + t).slice(-2)}: ` + ser.map(([n, v]) => `${n} ${pv.f0(v[t].tf_bn)}`).join(' · ')); })
    .on('mouseleave', () => { cross.style('opacity', 0); tip.hide(); });
  svg.append('text').attr('x', m.l).attr('y', 10).text('Throw-forward, PKR Bn (projected)');
});
dash.draw('pv-t-scen', (tb) => px.table(tb, 'pvscensum', [{ f: 'scenario', cell: (td, r) => { const k = document.createElement('span'); k.className = 'px-key'; k.style.background = pv.sc[r.order]; k.style.marginLeft = '0'; td.append(k, r.scenario); } },
  { f: 'tf_now', fmt: px.f0, cls: 'n' }, { f: 'tf_3', fmt: px.f0, cls: 'n' }, { f: 'tf_5', fmt: px.f0, cls: 'n' }, { f: 'tf_10', fmt: px.f0, cls: 'n' }, { f: 'change_pct', cls: 'n', fmt: (v) => (v > 0 ? '+' : '') + v + '%' },
  { f: 'cleared', cls: 'n', fmt: (v) => px.f1(v) + ' yrs', blank: 'Not in 40 yrs' }, { f: 'deficit_5', fmt: px.f0, cls: 'n' }, { f: 'space_5', fmt: px.f0, cls: 'n' },
  { f: 'closes_3', fmt: px.f0, cls: 'n' }, { f: 'closes_5', fmt: px.f0, cls: 'n' }, { f: 'new_share', fmt: px.pct, cls: 'n' }, { f: 'util', fmt: px.pct, cls: 'n' }], { key: 'scenario' }));
// Master table
dash.draw('pv-t-master', (tb) => px.table(tb, 'pvmaster', [{ f: 'group' }, { f: 'label' }, { f: 'province', cell: (td, r) => { const k = document.createElement('span'); k.className = 'px-key'; k.style.background = pv.col[r.province]; k.style.marginLeft = '0'; td.append(k, r.province); } },
  { f: 'value', cls: 'n', cell: (td, r) => { td.textContent = r.value == null ? '—' : pv.fmt(r.value, r.unit); } }, { f: 'unit' }, { f: 'status', cell: (td, r) => pv.stTag(td, r.status) }, { f: 'fy' },
  { f: 'source', cell: (td, r) => { if (r.url) { const a = document.createElement('a'); a.href = r.url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = r.source; td.appendChild(a); } else td.textContent = r.source; if (r.page) { const s = document.createElement('span'); s.className = 'px-id'; s.textContent = r.page; td.appendChild(s); } } },
  { f: 'note', blank: '' }], { key: 'key' }));
dash.draw('pv-c-quality', (el) => {
  const rows = px.ok('pvquality'); if (!rows) return px.fail(el, 'pvquality');
  el.replaceChildren();
  const cats = [['verified', 'Verified', '#15754F'], ['reported', 'Reported', '#5FB894'], ['calculated', 'Calculated', '#357DDB'], ['estimated', 'Estimated', '#CDAD68'], ['missing', 'Not available', '#C6D7D0']];
  const W = Math.max(320, el.clientWidth || 760), rowH = 34, lw = 140, H = rows.length * rowH + 30;
  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('height', H).attr('role', 'img').attr('aria-label', 'How each province’s figures are known');
  const x = d3.scaleLinear().domain([0, d3.max(rows, (r) => r.total)]).range([lw, W - 10]); const tip = px.tip(el);
  rows.forEach((r, i) => { let acc = 0; const y = i * rowH;
    svg.append('text').attr('x', 0).attr('y', y + 20).style('fill', 'var(--color-fg)').style('font-weight', 600).text(r.province);
    cats.forEach(([k, n, c]) => { const v = r[k]; if (!v) return; svg.append('rect').attr('x', x(acc) + 1).attr('y', y + 6).attr('height', 22).attr('width', Math.max(1, x(acc + v) - x(acc) - 2)).attr('rx', 3).style('fill', c)
      .on('mousemove', (ev) => tip.show(ev, `${r.province}: ${v} ${n.toLowerCase()} of ${r.total} figures`)).on('mouseleave', () => tip.hide());
      if (x(acc + v) - x(acc) > 22) svg.append('text').attr('x', x(acc) + (x(acc + v) - x(acc)) / 2).attr('y', y + 21).attr('text-anchor', 'middle').style('fill', k === 'missing' ? '#0C2A1E' : '#FFFFFF').style('font-size', '11px').style('pointer-events', 'none').text(v); acc += v; }); });
  cats.forEach(([k, n, c], i) => { svg.append('rect').attr('x', lw + i * 104).attr('y', H - 14).attr('width', 10).attr('height', 10).attr('rx', 2).style('fill', c); svg.append('text').attr('x', lw + 14 + i * 104).attr('y', H - 5).text(n); });
});

// Comparison pages do not use the scheme filters: hide the filter bar there
pv.filt = () => {};
document.querySelectorAll('.px-tab').forEach((b) => b.addEventListener('click', () => pv.filt(b.dataset.tab)));
document.querySelectorAll('[data-pvgo]').forEach((b) => b.addEventListener('click', () => { px.show(b.dataset.pvgo); pv.filt(b.dataset.pvgo); }));
pv.filt((location.hash || '').slice(1));
document.querySelectorAll('#pv-cmp').forEach((s) => s.addEventListener('change', () => dash.setParams({ cmp: s.value })));
document.querySelectorAll('#pvm-chips .px-chip').forEach((b) => b.addEventListener('click', () => dash.setParams({ pvm: b.dataset.pvm })));
document.querySelectorAll('#pvc-chips .px-chip').forEach((b) => b.addEventListener('click', () => dash.setParams({ pvc: b.dataset.pvc })));
document.querySelectorAll('#pvg-chips .px-chip').forEach((b) => b.addEventListener('click', () => dash.setParams({ pvg: b.dataset.pvg || '' })));
document.querySelectorAll('.pv-range').forEach((inp) => inp.addEventListener('change', () => dash.setParams({ [inp.dataset.k]: inp.value })));
document.querySelectorAll('#pv-wreset').forEach((b) => b.addEventListener('click', () => dash.setParams({ ...pv.pw0 })));
document.querySelectorAll('#pv-rreset').forEach((b) => b.addEventListener('click', () => dash.setParams({ ...pv.sw0, ...pv.th0 })));
document.querySelectorAll('#pv-sreset').forEach((b) => b.addEventListener('click', () => dash.setParams({ ...pv.sc0 })));
dash.onData(() => { const p = dash.params(); const d = { ...pv.sw0, ...pv.th0, ...pv.pw0, ...pv.sc0, ...pv.pl0 };
  document.querySelectorAll('#pv-cmp').forEach((s) => { s.value = p.cmp || 'Khyber Pakhtunkhwa'; });
  document.querySelectorAll('.pv-range').forEach((inp) => { if (document.activeElement !== inp) inp.value = pv.w(inp.dataset.k, d); });
  document.querySelectorAll('#pvm-chips .px-chip').forEach((b) => b.classList.toggle('on', b.dataset.pvm === (p.pvm || 'dev_share')));
  document.querySelectorAll('#pvc-chips .px-chip').forEach((b) => b.classList.toggle('on', b.dataset.pvc === (p.pvc || 'sh_schemes')));
  document.querySelectorAll('#pvg-chips .px-chip').forEach((b) => b.classList.toggle('on', (b.dataset.pvg || '') === (p.pvg || ''))); });

// ---- Executive insight, written from the figures (overview)
dash.draw('pv-insight', (el) => {
  const h = px.ok('pvhead'), ix = px.ok('pvindex'); if (!h || !ix) return px.fail(el, 'pvhead');
  el.replaceChildren(); const by = Object.fromEntries(h.map((r) => [r.province, r])), b = by.Balochistan, others = h.filter((r) => r.province !== 'Balochistan');
  const rank = (k, desc = true) => 1 + h.filter((r) => r[k] != null && (desc ? r[k] > b[k] : r[k] < b[k])).length;
  const mx = (k) => others.filter((r) => r[k] != null).sort((x, y) => y[k] - x[k])[0], mn = (k) => others.filter((r) => r[k] != null).sort((x, y) => x[k] - y[k])[0];
  const bi = ix.find((r) => r.province === 'Balochistan'), best = ix[0];
  const S = [
    `Balochistan puts ${pv.fmt(b.dev_share, '%')} of its budget into development, rank ${rank('dev_share')} of 4 (Punjab ${pv.fmt(by.Punjab.dev_share, '%')}), and spends PKR ${pv.f0(b.dev_pc)} per person, rank ${rank('dev_pc')} of 4.`,
    `Its ${pv.f0(b.schemes)} schemes average PKR ${pv.f0(b.alloc_per_scheme)} M of allocation each, against PKR ${pv.f0(mx('alloc_per_scheme').alloc_per_scheme)} M in ${mx('alloc_per_scheme').province}: ${px.f1(b.schemes_per_bn)} schemes for every PKR 1 Bn${rank('schemes_per_bn') === 1 ? ', the most fragmented of the four' : ', rank ' + rank('schemes_per_bn') + ' of 4 for fragmentation'}.`,
    `${pv.fmt(b.alloc_new_share, '%')} of this year’s allocation goes to new schemes, adding PKR ${pv.f0(b.new_cost)} Bn of commitments, ${px.f1(b.new_cost / (b.alloc_book || 1))} times this year’s allocation.`,
    `Opening throw-forward is PKR ${pv.f0(b.tf_open)} Bn, ${px.f1(b.tf_ratio_open)} years of allocation (${mn('tf_ratio_open').province} ${px.f1(mn('tf_ratio_open').tf_ratio_open)}, ${mx('tf_ratio_open').province} ${px.f1(mx('tf_ratio_open').tf_ratio_open)}); at today’s funding of ongoing schemes it would take ${px.f1(b.clearance)} years to clear.`,
    `On the performance index Balochistan scores ${px.f1(bi.score)} of 100, rank ${bi.rank} of 4${bi.rank_best !== bi.rank_worst ? ` (${bi.rank_best} to ${bi.rank_worst} under other weightings)` : ''}; ${best.province} leads with ${px.f1(best.score)}.`];
  const ul = document.createElement('ul'); ul.className = 'pv-ins'; S.forEach((t) => { const li = document.createElement('li'); li.textContent = t; ul.appendChild(li); }); el.appendChild(ul);
});

// ---- Throw-forward page: comparison table and allocation against liabilities
dash.draw('pv-t-tf', (tb) => {
  const h = px.ok('pvhead'); tb.replaceChildren(); if (!h) return;
  const L = [['tf_open', 'Opening throw-forward (PKR Bn)', 'PKR Bn'], ['alloc_book', 'Annual allocation in the book (PKR Bn)', 'PKR Bn'], ['tf_close', 'Projected closing throw-forward (PKR Bn)', 'PKR Bn'],
    ['tf_ratio_open', 'Throw-forward ratio', 'years'], ['clearance', 'Funding clearance period', 'years'], ['tf_pct_budget', 'Throw-forward as share of total budget', '%'], ['tf_per_scheme', 'Throw-forward per scheme (PKR M)', 'PKR M'],
    ['tf_pc', 'Provincial throw-forward per person (PKR)', 'PKR'], ['funding_cov', 'Funding adequacy of ongoing schemes', '%'], ['new_cost', 'New commitments: cost of new schemes (PKR Bn)', 'PKR Bn'], ['fed_tf', 'Federal PSDP provincial projects: throw-forward (PKR Bn)', 'PKR Bn']];
  L.forEach(([k, label, unit]) => { const tr = tb.insertRow(); tr.insertCell().textContent = label;
    h.forEach((r) => { const td = tr.insertCell(); td.className = 'n'; td.textContent = pv.fmt(r[k], unit); pv.stTag(td, r[k + '_st']); }); });
});
dash.draw('pv-c-tfalloc', (el) => {
  const h = px.ok('pvhead'); if (!h) return px.fail(el, 'pvhead');
  el.replaceChildren();
  const ser = [['tf_open', 'Opening throw-forward', 1], ['new_cost', 'New commitments this year', 0.55], ['alloc_book', 'Allocation 2026-27', 0.3]];
  const W = Math.max(340, el.clientWidth || 760), H = 300, m = { t: 30, r: 8, b: 30, l: 50 };
  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('height', H).attr('role', 'img').attr('aria-label', 'Opening throw-forward, new commitments and annual allocation by province');
  const x0 = d3.scaleBand().domain(h.map((r) => r.province)).range([m.l, W - m.r]).padding(0.22), x1 = d3.scaleBand().domain(ser.map((s) => s[0])).range([0, x0.bandwidth()]).padding(0.1);
  const y = d3.scaleLinear().domain([0, d3.max(h, (r) => r.tf_open) * 1.1]).range([H - m.b, m.t]).nice(); const tip = px.tip(el);
  svg.append('g').attr('class', 'px-grid').attr('transform', `translate(${m.l},0)`).call(d3.axisLeft(y).ticks(4).tickSize(-(W - m.l - m.r)).tickFormat((d) => pv.f0(d))).call((g) => g.select('.domain').remove());
  h.forEach((r) => ser.forEach(([k, n, o]) => { const v = r[k]; if (v == null) return;
    svg.append('rect').attr('x', x0(r.province) + x1(k)).attr('width', x1.bandwidth()).attr('y', y(0)).attr('height', 0).attr('rx', 3).style('fill', pv.col[r.province]).style('fill-opacity', o)
      .on('mousemove', (ev) => tip.show(ev, `${r.province} · ${n}: PKR ${pv.f0(v)} Bn`)).on('mouseleave', () => tip.hide()).transition().duration(650).attr('y', y(v)).attr('height', y(0) - y(v));
    svg.append('text').attr('class', 'px-val').attr('x', x0(r.province) + x1(k) + x1.bandwidth() / 2).attr('y', y(v) - 4).attr('text-anchor', 'middle').style('font-size', '10px').text(pv.f0(v)); }));
  svg.append('g').selectAll('text.p').data(h).join('text').attr('x', (r) => x0(r.province) + x0.bandwidth() / 2).attr('y', H - 8).attr('text-anchor', 'middle').text((r) => pv.short[r.province]);
  ser.forEach(([k, n, o], i) => { svg.append('rect').attr('x', m.l + i * 190).attr('y', 4).attr('width', 10).attr('height', 10).attr('rx', 2).style('fill', '#4B655B').style('fill-opacity', o); svg.append('text').attr('x', m.l + 14 + i * 190).attr('y', 13).text(n); });
});

// ---- Sectors: switchable heat grid (share, schemes, throw-forward, years to clear)
pv.sm = { share: ['Share of allocation', (r) => Math.round(r.share * 100) + '%', (r) => r.share, 0.5], schemes: ['Schemes', (r) => pv.f0(r.schemes), (r) => r.schemes, null],
  tf_bn: ['Opening throw-forward (PKR Bn)', (r) => pv.f0(r.tf_bn), (r) => r.tf_bn, null], years: ['Years of throw-forward at this year’s allocation', (r) => (r.years == null ? 'n/a' : px.f1(r.years)), (r) => r.years, 10],
  avg_cost: ['Average cost per scheme (PKR M)', (r) => pv.f0(r.avg_cost), (r) => r.avg_cost, null] };
dash.draw('pv-c-sector', (el) => {
  const rows = px.ok('pvsector'); if (!rows) return px.fail(el, 'pvsector');
  el.replaceChildren(); const k = dash.params().pvsm || 'share', [label, txt, val, cap] = pv.sm[k] || pv.sm.share;
  const groups = ['Infrastructure', 'Social sectors', 'Local govt & multi-sector', 'Production & environment', 'Governance & services'];
  const by = new Map(rows.map((r) => [r.province + '|' + r.group, r])); const max = cap || d3.max(rows, val) || 1;
  const t = document.createElement('table'); t.className = 'px-heatgrid pv-sec'; const hr = t.createTHead().insertRow();
  const h0 = document.createElement('th'); h0.textContent = label; hr.appendChild(h0);
  pv.P.forEach((p) => { const th = document.createElement('th'); th.textContent = p; th.style.color = pv.col[p]; hr.appendChild(th); });
  const tb = t.createTBody(); const tip = px.tip(el);
  groups.forEach((g) => { const tr = tb.insertRow(); const d0 = tr.insertCell(); d0.className = 'px-hg-d'; d0.textContent = g;
    pv.P.forEach((p) => { const r = by.get(p + '|' + g); const td = tr.insertCell(); td.className = 'px-hg-c';
      if (!r) { td.textContent = '—'; td.classList.add('na'); return; }
      const v = val(r), a = v == null ? 0 : Math.min(1, v / max), base = k === 'years' ? '#A32929' : pv.col[p];
      td.textContent = txt(r); td.style.background = `color-mix(in srgb, ${base} ${Math.round(6 + a * 70)}%, var(--color-panel))`; if (a > 0.55) td.style.color = '#FFFFFF';
      td.addEventListener('mousemove', (ev) => tip.show(ev, `${p} · ${g}: ${pv.f0(r.schemes)} schemes, cost PKR ${pv.f0(r.cost_bn)} Bn, allocation ${px.f1(r.alloc_bn)} Bn (${Math.round(r.share * 100)}%), throw-forward ${pv.f0(r.tf_bn)} Bn, ${r.years == null ? 'n/a' : px.f1(r.years) + ' years'} to clear`));
      td.addEventListener('mouseleave', () => tip.hide()); }); });
  el.appendChild(t);
});

// ---- Problem schemes, four provinces
dash.draw('pv-c-rclass', (el) => {
  const rows = px.ok('pvrclass'); if (!rows) return px.fail(el, 'pvrclass');
  el.replaceChildren();
  const W = Math.max(340, el.clientWidth || 760), rowH = 44, lw = 140, H = pv.P.length * rowH + 34;
  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('height', H).attr('role', 'img').attr('aria-label', 'Share of schemes in each risk class, by province');
  const x = d3.scaleLinear().domain([0, 1]).range([lw, W - 8]); const tip = px.tip(el); const sel = dash.params();
  pv.P.forEach((p, i) => { let acc = 0; const y = i * rowH + 4;
    svg.append('text').attr('x', 0).attr('y', y + 22).style('fill', 'var(--color-fg)').style('font-weight', 600).text(p);
    pv.cls.forEach((c) => { const r = rows.find((z) => z.province === p && z.cls === c); if (!r || !r.schemes) return;
      const x0 = x(acc), x1 = x(acc + r.share); acc += r.share;
      svg.append('rect').attr('x', x0 + 1).attr('y', y + 6).attr('height', 26).attr('width', Math.max(1, x1 - x0 - 2)).attr('rx', 3).style('fill', pv.clsCol[c]).style('cursor', 'pointer')
        .style('stroke', sel.pvp === p && sel.pvcl === c ? '#0C2A1E' : 'none').style('stroke-width', 2)
        .on('mousemove', (ev) => tip.show(ev, `${p} · ${c}: ${pv.f0(r.schemes)} schemes (${Math.round(r.share * 100)}%), throw-forward PKR ${pv.f0(r.tf_bn)} Bn · click to list`)).on('mouseleave', () => tip.hide())
        .on('click', () => dash.setParams({ pvp: p, pvcl: c === 'Not scored' ? '' : c, pvv: c === 'Not scored' ? 'liability' : 'risk' }));
      if (x1 - x0 > 30) svg.append('text').attr('x', (x0 + x1) / 2).attr('y', y + 23).attr('text-anchor', 'middle').style('fill', c === 'Not scored' || c === 'Moderate' ? '#0C2A1E' : '#FFFFFF').style('font-size', '11px').style('pointer-events', 'none').text(Math.round(r.share * 100) + '%'); }); });
  pv.cls.forEach((c, i) => { svg.append('rect').attr('x', lw + i * 110).attr('y', H - 14).attr('width', 10).attr('height', 10).attr('rx', 2).style('fill', pv.clsCol[c]); svg.append('text').attr('x', lw + 14 + i * 110).attr('y', H - 5).text(c); });
});
dash.draw('pv-rcount', (el) => { const r = px.ok('pvrlist'); el.textContent = r ? (r.length ? pv.f0(r[0].total) : '0') : '—'; });
dash.draw('pv-rview', (el) => { el.textContent = (pv.views[dash.params().pvv || 'risk'] || pv.views.risk)[0]; });
dash.draw('pv-t-rlist', (tb) => px.table(tb, 'pvrlist', [{ f: 'prov', cell: (td, r) => { const k = document.createElement('span'); k.className = 'px-key'; k.style.background = pv.col[r.prov]; k.style.marginLeft = '0'; td.append(k, pv.short[r.prov]); } },
  { f: 'title', cell: (td, r) => { td.textContent = r.title; const s = document.createElement('span'); s.className = 'px-id'; s.textContent = `${r.id} · p.${r.page}`; td.appendChild(s); } }, { f: 'place' }, { f: 'sector' }, { f: 'start', cls: 'n' },
  { f: 'appr' }, { f: 'cost', fmt: px.f1, cls: 'n' }, { f: 'exp', fmt: px.f1, cls: 'n' }, { f: 'alloc', fmt: px.f1, cls: 'n' }, { f: 'tf_open', fmt: px.f1, cls: 'n' }, { f: 'fin', fmt: px.pct, cls: 'n' },
  { f: 'yrs', cls: 'n', fmt: (v) => (v > 99 ? '99+' : px.f1(v)), blank: 'no allocation' }, { f: 'score', cls: 'n', blank: '—' },
  { f: 'cls', cell: (td, r) => { const s = document.createElement('span'); s.className = 'px-pill ' + ({ Critical: 'Red', High: 'Orange', Moderate: 'Yellow', Low: 'Green' }[r.cls] || 'Grey'); s.textContent = r.cls; td.appendChild(s); } }],
  { key: 'key', empty: 'No scheme matches these filters.' }));
document.querySelectorAll('#pvp-chips .px-chip').forEach((b) => b.addEventListener('click', () => dash.setParams({ pvp: b.dataset.pvp || '' })));
document.querySelectorAll('#pvv-chips .px-chip').forEach((b) => b.addEventListener('click', () => dash.setParams({ pvv: b.dataset.pvv })));
document.querySelectorAll('#pvsm-chips .px-chip').forEach((b) => b.addEventListener('click', () => dash.setParams({ pvsm: b.dataset.pvsm })));
document.querySelectorAll('#pv-rcl').forEach((s) => s.addEventListener('change', () => dash.setParams({ pvcl: s.value })));
document.querySelectorAll('#pv-rgr').forEach((s) => s.addEventListener('change', () => dash.setParams({ pvgr: s.value })));
document.querySelectorAll('#pv-rq').forEach((inp) => { let t = null; inp.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => dash.setParams({ pvq: inp.value.trim() }), 350); }); });
dash.onData(() => { const p = dash.params();
  document.querySelectorAll('#pvp-chips .px-chip').forEach((b) => b.classList.toggle('on', (b.dataset.pvp || '') === (p.pvp || '')));
  document.querySelectorAll('#pvv-chips .px-chip').forEach((b) => b.classList.toggle('on', b.dataset.pvv === (p.pvv || 'risk')));
  document.querySelectorAll('#pvsm-chips .px-chip').forEach((b) => b.classList.toggle('on', b.dataset.pvsm === (p.pvsm || 'share')));
  document.querySelectorAll('#pv-rcl').forEach((s) => { s.value = p.pvcl || ''; }); document.querySelectorAll('#pv-rgr').forEach((s) => { s.value = p.pvgr || ''; });
  document.querySelectorAll('#pv-rq').forEach((i) => { if (document.activeElement !== i) i.value = p.pvq || ''; }); });

// ---- Mandatory master table
dash.draw('pv-t-spec', (tb) => {
  const rows = px.ok('pvspec'); tb.replaceChildren(); if (!rows) return;
  rows.forEach((r) => { const tr = tb.insertRow(); tr.insertCell().textContent = r.label;
    pv.P.forEach((p, j) => { const td = tr.insertCell(); td.className = 'n'; td.textContent = pv.fmt(r['v' + j], r.unit === '/100' ? 'PKR Bn' : r.unit); pv.stTag(td, r['s' + j]); td.title = [r['src' + j], r['n' + j]].filter(Boolean).join(' — '); }); });
});

// ---- CSV downloads (built when pressed)
pv.csv = (rows, cols) => [cols.map((c) => c[1]).join(','), ...rows.map((r) => cols.map(([k]) => { const v = typeof k === 'function' ? k(r) : r[k]; const s = v == null ? '' : String(v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }).join(','))].join('\n');
pv.dlBtn = (el, label, file, make) => { el.replaceChildren(); const b = document.createElement('button'); b.type = 'button'; b.className = 'px-btn pv-dl'; b.textContent = '⬇ ' + label;
  b.addEventListener('click', () => { const text = make(); if (!text) return; const url = URL.createObjectURL(new Blob(['﻿' + text], { type: 'text/csv;charset=utf-8' })); const a = document.createElement('a'); a.href = url; a.download = file; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000); });
  el.appendChild(b); };
dash.draw('pv-dl-spec', (el) => pv.dlBtn(el, 'Download master table (CSV)', 'provincial-master-table.csv', () => { const r = px.ok('pvspec'); if (!r) return '';
  return pv.csv(r, [['label', 'Indicator'], ['unit', 'Unit']].concat(pv.P.flatMap((p, j) => [['v' + j, p], ['s' + j, p + ' status'], ['src' + j, p + ' source'], ['u' + j, p + ' URL']]))); }));
dash.draw('pv-dl-metrics', (el) => pv.dlBtn(el, 'Download all figures with sources (CSV)', 'provincial-figures-sources.csv', () => { const r = px.ok('pvmetrics'); if (!r) return '';
  return pv.csv(r, [['province', 'Province'], ['group', 'Group'], ['label', 'Measure'], ['value', 'Value'], ['unit', 'Unit'], ['status', 'Status'], ['fy', 'Year'], ['source', 'Source'], ['page', 'Page'], ['url', 'URL'], ['note', 'Note']]); }));
dash.draw('pv-dl-reg', (el) => pv.dlBtn(el, 'Download these schemes (CSV)', 'scheme-register-four-provinces.csv', () => { const r = px.ok('pvrlist'); if (!r) return '';
  return pv.csv(r, [['prov', 'Province'], ['id', 'Scheme ID'], ['title', 'Scheme'], ['place', 'Location'], ['sector', 'Sector / department'], ['start', 'Start year'], ['appr', 'Approval'], ['cost', 'Approved cost (PKR M)'], ['exp', 'Spent to June 2026 (PKR M)'],
    ['alloc', 'Allocation 2026-27 (PKR M)'], ['tf_open', 'Opening throw-forward (PKR M)'], ['fin', 'Financial progress'], ['yrs', 'Years to clear at this allocation'], ['score', 'Risk score'], ['cls', 'Risk class'], ['page', 'Book page']]); }));

// ---- Policy package builder (Balochistan)
pv.plCol = { leg: '#1A9363', nw: '#86D5B5', bau: '#99B3A9', tgt: '#D65D5D', down: '#1EAB73', up: '#D65D5D', tot: '#69867A' };
pv.sgn = (d, f = pv.f0) => (d > 0.05 ? '+' : d < -0.05 ? '−' : '') + f(Math.abs(d));
pv.clrFy = (c) => (c == null ? 'Not within 40 years' : pv.fy(Math.ceil(c)));
document.querySelectorAll('#pvpl-presets [data-plp]').forEach((b) => b.addEventListener('click', () => { const p = pv.plPresets[b.dataset.plp]; dash.setParams(Object.fromEntries(Object.entries(p).map(([k, v]) => [k, String(v)]))); }));
document.querySelectorAll('#pvh-chips [data-plh]').forEach((b) => b.addEventListener('click', () => dash.setParams({ pl_h: b.dataset.plh })));
dash.onData(() => { const V = pv.plVals();
  document.querySelectorAll('#pvpl-presets [data-plp]').forEach((b) => { const p = pv.plPresets[b.dataset.plp]; b.classList.toggle('on', Object.keys(p).every((k) => Number(V[k]) === Number(p[k]))); });
  document.querySelectorAll('#pvh-chips [data-plh]').forEach((b) => b.classList.toggle('on', Number(b.dataset.plh) === pv.w('pl_h', pv.pl0))); });

dash.draw('pv-pl-kpis', (el) => {
  const r0 = px.ok('pvpolsum'); if (!r0) return px.fail(el, 'pvpolsum'); const r = r0[0]; el.replaceChildren();
  const tile = (label, val, sub, good) => { const d = document.createElement('div'); d.className = 'pv-kt' + (good === true ? ' good' : good === false ? ' bad' : '');
    const l = document.createElement('span'); l.className = 'pv-kt-l'; l.textContent = label; const v = document.createElement('b'); v.textContent = val; const s = document.createElement('span'); s.className = 'pv-kt-s'; s.textContent = sub;
    d.append(l, v, s); if (good != null) { const t = document.createElement('i'); t.textContent = good ? 'better than business as usual' : 'worse than business as usual'; d.appendChild(t); } el.appendChild(d); };
  const dh = r.tf_h - r.bau_h;
  tile(`Throw-forward in ${r.h_fy}`, 'PKR ' + pv.f0(r.tf_h) + ' Bn', `business as usual ${pv.f0(r.bau_h)} Bn · ${pv.sgn(dh)} Bn`, Math.abs(dh) < 0.5 ? null : dh < 0);
  tile('Throw-forward ratio, 2031-32', px.f1(r.ratio_5) + ' yrs', `now ${px.f1(r.ratio_now)} yrs · business as usual ${px.f1(r.bau_ratio_5)} yrs`, Math.abs(r.ratio_5 - r.bau_ratio_5) < 0.05 ? null : r.ratio_5 < r.bau_ratio_5);
  tile('Ratio at 3 years or less from', r.target_fy || 'not by 2036-37', 'business as usual: ' + (r.bau_target_fy || 'not by 2036-37'), r.target_fy === r.bau_target_fy ? null : !!r.target_fy && (!r.bau_target_fy || r.target_fy < r.bau_target_fy));
  tile('Whole backlog financed by', pv.clrFy(r.cleared), 'business as usual: ' + pv.clrFy(r.bau_cleared), r.cleared === r.bau_cleared ? null : r.cleared != null && (r.bau_cleared == null || r.cleared < r.bau_cleared));
  tile('Existing schemes closed in 5 years', pv.f0(r.closes_5), `financially, smallest balances first · business as usual ${pv.f0(r.bau_closes_5)}`, r.closes_5 === r.bau_closes_5 ? null : r.closes_5 > r.bau_closes_5);
  tile('Escalation avoided over 10 years', 'PKR ' + pv.f0(Math.max(0, r.bau_esc_10 - r.esc_10)) + ' Bn', `new commitments ${pv.f0(r.add_10)} Bn vs ${pv.f0(r.bau_add_10)} Bn in business as usual`, null);
});

dash.draw('pv-c-pl-path', (el) => {
  const rows = px.ok('pvpol'); if (!rows) return px.fail(el, 'pvpol'); el.replaceChildren();
  const P = rows.filter((r) => r.scenario === 'Your policy package'), Q = rows.filter((r) => r.scenario === 'Business as usual');
  const W = Math.max(360, el.clientWidth || 760), H = 340, m = { t: 26, r: 150, b: 30, l: 56 };
  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('height', H).attr('role', 'img').attr('aria-label', 'Balochistan throw-forward under the policy package, split into existing schemes and new commitments, against business as usual and the three-year target');
  const x = d3.scaleLinear().domain([0, 10]).range([m.l, W - m.r]);
  const y = d3.scaleLinear().domain([0, d3.max([...P, ...Q], (r) => Math.max(r.tf_bn, r.budget_bn * 3)) * 1.06]).range([H - m.b, m.t]).nice();
  svg.append('g').attr('class', 'px-grid').attr('transform', `translate(${m.l},0)`).call(d3.axisLeft(y).ticks(5).tickSize(-(W - m.l - m.r)).tickFormat((d) => pv.f0(d))).call((g) => g.select('.domain').remove());
  svg.append('g').attr('transform', `translate(0,${H - m.b})`).call(d3.axisBottom(x).ticks(5).tickFormat((t) => pv.fy(t))).call((g) => g.select('.domain').remove());
  const area = (lo, hi) => d3.area().x((r) => x(r.year)).y0((r) => y(lo(r))).y1((r) => y(hi(r))).curve(d3.curveMonotoneX);
  svg.append('path').datum(P).attr('d', area(() => 0, (r) => r.leg_bn)).style('fill', pv.plCol.leg).style('fill-opacity', 0.9);
  svg.append('path').datum(P).attr('d', area((r) => r.leg_bn, (r) => r.tf_bn)).style('fill', pv.plCol.nw).style('fill-opacity', 0.9);
  svg.append('path').datum(P).attr('d', d3.line().x((r) => x(r.year)).y((r) => y(r.tf_bn)).curve(d3.curveMonotoneX)).style('fill', 'none').style('stroke', 'var(--color-panel)').style('stroke-width', 2);
  svg.append('path').datum(Q).attr('d', d3.line().x((r) => x(r.year)).y((r) => y(r.tf_bn)).curve(d3.curveMonotoneX)).style('fill', 'none').style('stroke', pv.plCol.bau).style('stroke-width', 2.5).style('stroke-dasharray', '7 5');
  svg.append('path').datum(P).attr('d', d3.line().x((r) => x(r.year)).y((r) => y(r.budget_bn * 3))).style('fill', 'none').style('stroke', pv.plCol.tgt).style('stroke-width', 1.5).style('stroke-dasharray', '2 4');
  const lastP = P[P.length - 1], lastQ = Q[Q.length - 1];
  const lab = [[y(lastQ.tf_bn), `Business as usual ${pv.f0(lastQ.tf_bn)}`, pv.plCol.bau], [y(lastP.tf_bn), `Your package ${pv.f0(lastP.tf_bn)}`, pv.plCol.leg], [y(lastP.budget_bn * 3), `3-year target ${pv.f0(lastP.budget_bn * 3)}`, pv.plCol.tgt]].sort((a, b) => a[0] - b[0]);
  let last = -Infinity; lab.forEach((l) => { l[0] = Math.max(l[0], last + 15); last = l[0]; svg.append('text').attr('x', x(10) + 8).attr('y', l[0] + 4).style('fill', l[2]).style('font-weight', 600).text(l[1]); });
  const tip = px.tip(el), cross = svg.append('line').style('stroke', 'var(--color-fg-muted)').style('stroke-dasharray', '3 3').attr('y1', m.t).attr('y2', H - m.b).style('opacity', 0);
  svg.append('rect').attr('x', m.l).attr('y', m.t).attr('width', W - m.l - m.r).attr('height', H - m.t - m.b).style('fill', 'transparent')
    .on('mousemove', (ev) => { const t = Math.max(0, Math.min(10, Math.round(x.invert(d3.pointer(ev)[0])))), p = P[t], q = Q[t]; cross.attr('x1', x(t)).attr('x2', x(t)).style('opacity', 1);
      tip.show(ev, `${p.fy}: package ${pv.f0(p.tf_bn)} Bn (existing ${pv.f0(p.leg_bn)}, new ${pv.f0(p.new_bn)}) · business as usual ${pv.f0(q.tf_bn)} · target ${pv.f0(p.budget_bn * 3)}${p.gated ? ' · gate on: no new starts' : ''}`); })
    .on('mouseleave', () => { cross.style('opacity', 0); tip.hide(); });
  [[pv.plCol.leg, 'Existing schemes still to fund'], [pv.plCol.nw, 'New commitments from 2027-28']].forEach(([c, n], i) => { svg.append('rect').attr('x', m.l + i * 220).attr('y', 4).attr('width', 10).attr('height', 10).attr('rx', 2).style('fill', c); svg.append('text').attr('x', m.l + 14 + i * 220).attr('y', 13).text(n); });
});

dash.draw('pv-c-pl-ratio', (el) => {
  const rows = px.ok('pvpol'); if (!rows) return px.fail(el, 'pvpol'); el.replaceChildren();
  const P = rows.filter((r) => r.scenario === 'Your policy package'), Q = rows.filter((r) => r.scenario === 'Business as usual');
  const W = Math.max(300, el.clientWidth || 520), H = 230, m = { t: 14, r: 16, b: 28, l: 40 };
  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('height', H).attr('role', 'img').attr('aria-label', 'Throw-forward ratio in years of budget, policy package against business as usual');
  const x = d3.scaleLinear().domain([0, 10]).range([m.l, W - m.r]), y = d3.scaleLinear().domain([0, Math.max(5, d3.max([...P, ...Q], (r) => r.ratio)) * 1.08]).range([H - m.b, m.t]).nice();
  svg.append('rect').attr('x', m.l).attr('width', W - m.l - m.r).attr('y', y(3)).attr('height', y(0) - y(3)).style('fill', '#1EAB73').style('fill-opacity', 0.08);
  svg.append('g').attr('class', 'px-grid').attr('transform', `translate(${m.l},0)`).call(d3.axisLeft(y).ticks(5).tickSize(-(W - m.l - m.r))).call((g) => g.select('.domain').remove());
  svg.append('g').attr('transform', `translate(0,${H - m.b})`).call(d3.axisBottom(x).ticks(5).tickFormat((t) => pv.fy(t))).call((g) => g.select('.domain').remove());
  svg.append('text').attr('x', W - m.r - 4).attr('y', y(3) + 14).attr('text-anchor', 'end').style('fill', '#1EAB73').text('target zone: 3 years or less');
  [[Q, pv.plCol.bau, '7 5'], [P, pv.plCol.leg, null]].forEach(([v, c, dsh]) => { svg.append('path').datum(v).attr('d', d3.line().x((r) => x(r.year)).y((r) => y(r.ratio)).curve(d3.curveMonotoneX)).style('fill', 'none').style('stroke', c).style('stroke-width', 2.5).style('stroke-dasharray', dsh);
    svg.append('circle').attr('cx', x(10)).attr('cy', y(v[10].ratio)).attr('r', 4).style('fill', c); });
  const tip = px.tip(el);
  svg.append('rect').attr('x', m.l).attr('y', m.t).attr('width', W - m.l - m.r).attr('height', H - m.t - m.b).style('fill', 'transparent')
    .on('mousemove', (ev) => { const t = Math.max(0, Math.min(10, Math.round(x.invert(d3.pointer(ev)[0])))); tip.show(ev, `${P[t].fy}: package ${px.f1(P[t].ratio)} yrs · business as usual ${px.f1(Q[t].ratio)} yrs of budget`); })
    .on('mouseleave', () => tip.hide());
});

pv.plShort = { pl_rat: 'Rationalise', pl_ns: 'New-scheme cap', pl_fy: 'First-year financing', pl_gate: 'Throw-forward gate', pl_du: 'Utilisation', pl_b: 'Extra budget', pl_de: 'Escalation control' };
dash.draw('pv-c-pl-bridge', (el) => {
  const rows = px.ok('pvlevers'); if (!rows) return px.fail(el, 'pvlevers'); el.replaceChildren(); if (!rows.length) return;
  const bau = rows[0].bau_bn, end = rows[rows.length - 1].after_bn;
  const bars = [{ label: 'Business as usual', lo: 0, hi: bau, v: bau, kind: 'tot' }];
  let prev = bau; rows.forEach((r) => { bars.push({ label: pv.plShort[r.key], lo: Math.min(prev, r.after_bn), hi: Math.max(prev, r.after_bn), v: r.step_bn, kind: r.step_bn <= 0 ? 'down' : 'up', r }); prev = r.after_bn; });
  bars.push({ label: 'Your package', lo: 0, hi: end, v: end, kind: 'tot' });
  const W0 = Math.max(360, el.clientWidth || 760), tilt = (W0 - 66) / bars.length < 74;
  const W = W0, H = tilt ? 356 : 320, m = { t: 22, r: 10, b: tilt ? 92 : 54, l: 56 };
  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('height', H).attr('role', 'img').attr('aria-label', 'Waterfall from business-as-usual throw-forward to the policy package, lever by lever');
  const x = d3.scaleBand().domain(bars.map((b, i) => i)).range([m.l, W - m.r]).padding(0.25), y = d3.scaleLinear().domain([0, d3.max(bars, (b) => b.hi) * 1.1]).range([H - m.b, m.t]).nice();
  svg.append('g').attr('class', 'px-grid').attr('transform', `translate(${m.l},0)`).call(d3.axisLeft(y).ticks(5).tickSize(-(W - m.l - m.r)).tickFormat((d) => pv.f0(d))).call((g) => g.select('.domain').remove());
  const tip = px.tip(el);
  bars.forEach((b, i) => {
    if (i > 0 && i < bars.length) svg.append('line').attr('x1', x(i - 1) + x.bandwidth()).attr('x2', x(i)).attr('y1', y(b.kind === 'tot' ? b.hi : (b.v <= 0 ? b.hi : b.lo))).attr('y2', y(b.kind === 'tot' ? b.hi : (b.v <= 0 ? b.hi : b.lo))).style('stroke', '#99B3A9').style('stroke-dasharray', '2 2');
    svg.append('rect').attr('x', x(i)).attr('width', x.bandwidth()).attr('y', y(b.hi)).attr('height', Math.max(1, y(b.lo) - y(b.hi))).attr('rx', 3).style('fill', pv.plCol[b.kind])
      .on('mousemove', (ev) => tip.show(ev, b.kind === 'tot' ? `${b.label}: PKR ${pv.f0(b.v)} Bn in ${rows[0].horizon}` : `${b.r.lever}: ${pv.sgn(b.v)} Bn when added to the levers before it (alone: ${pv.sgn(b.r.alone_bn)} Bn)`)).on('mouseleave', () => tip.hide());
    svg.append('text').attr('class', 'px-val').attr('x', x(i) + x.bandwidth() / 2).attr('y', y(b.hi) - 5).attr('text-anchor', 'middle').style('font-size', '11px').text(b.kind === 'tot' ? pv.f0(b.v) : pv.sgn(b.v));
    if (tilt) { const cx = x(i) + x.bandwidth() / 2, cy = H - m.b + 12; svg.append('text').attr('transform', `translate(${cx},${cy}) rotate(-38)`).attr('text-anchor', 'end').attr('dy', '0.7em').style('font-size', '11px').style('font-weight', b.kind === 'tot' ? 700 : 400).text(b.label); }
    else { const words = b.label.split(' '), half = Math.ceil(words.length / 2);
    [words.slice(0, half).join(' '), words.slice(half).join(' ')].filter(Boolean).forEach((t, j) => svg.append('text').attr('x', x(i) + x.bandwidth() / 2).attr('y', H - m.b + 16 + j * 13).attr('text-anchor', 'middle').style('font-size', '11px').style('font-weight', b.kind === 'tot' ? 700 : 400).text(t)); }
  });
  svg.append('text').attr('x', m.l).attr('y', 12).text(`Throw-forward in ${rows[0].horizon}, PKR Bn`);
});

dash.draw('pv-t-pl-levers', (tb) => {
  const rows = px.ok('pvlevers'); tb.replaceChildren(); if (!rows) return;
  const total = rows.reduce((a, r) => a + Math.min(0, r.step_bn), 0);
  rows.forEach((r) => { const tr = tb.insertRow();
    tr.insertCell().textContent = r.lever;
    const c1 = tr.insertCell(); c1.className = 'n'; c1.textContent = pv.plFmt[r.key](r.value);
    const c2 = tr.insertCell(); c2.className = 'n na'; c2.textContent = pv.plFmt[r.key](r.bau_value);
    [r.alone_bn, r.step_bn].forEach((v) => { const c = tr.insertCell(); c.className = 'n' + (v < -0.5 ? ' ok' : v > 0.5 ? ' hot' : ''); c.textContent = Math.abs(v) < 0.5 ? '0' : pv.sgn(v); });
    const c5 = tr.insertCell(); c5.className = 'n'; c5.textContent = total < 0 && r.step_bn < 0 ? Math.round(r.step_bn / total * 100) + '%' : '—'; });
});

dash.draw('pv-t-pl-flow', (tb) => {
  const rows = px.ok('pvpol'); tb.replaceChildren(); if (!rows) return;
  const P = rows.filter((r) => r.scenario === 'Your policy package'), Q = rows.filter((r) => r.scenario === 'Business as usual');
  P.forEach((r, i) => { const tr = tb.insertRow(); tr.insertCell().textContent = r.fy + (r.gated ? ' (gate on)' : '');
    [r.budget_bn, i ? r.spend_leg_bn : null, i ? r.new_alloc_bn : null, i ? r.add_bn : null, i ? r.esc_bn : null, r.leg_bn, r.new_bn, r.tf_bn, Q[i].tf_bn].forEach((v) => { const c = tr.insertCell(); c.className = 'n'; c.textContent = v == null ? '—' : pv.f0(v); });
    const c = tr.insertCell(); c.className = 'n' + (r.ratio <= 3 ? ' ok' : ''); c.textContent = px.f1(r.ratio) + ' yrs'; });
});

dash.draw('pv-pl-insight', (el) => {
  const s0 = px.ok('pvpolsum'), L = px.ok('pvlevers'), rows = px.ok('pvpol'); if (!s0 || !L || !rows) return px.fail(el, 'pvpolsum'); el.replaceChildren(); const r = s0[0];
  const best = L.filter((x) => x.step_bn < -0.5).sort((a, b) => a.step_bn - b.step_bn), worse = L.filter((x) => x.step_bn > 0.5);
  const P = rows.filter((x) => x.scenario === 'Your policy package');
  const S = [
    `Business as usual: new schemes keep taking ${Math.round(r.ns0 * 100)}% of the allocation and each brings about ${px.f1(r.k0)} times its first-year allocation in total cost, so new commitments (PKR ${pv.f0(r.bau_add_10)} Bn over ten years) outrun spending and throw-forward goes from PKR ${pv.f0(r.bau_now)} Bn to ${pv.f0(r.bau_5)} Bn by 2031-32 and ${pv.f0(r.bau_10)} Bn by 2036-37 (${px.f1(r.bau_ratio_5)} years of budget in 2031-32).`,
    `Your package: PKR ${pv.f0(r.tf_5)} Bn by 2031-32 and ${pv.f0(r.tf_10)} Bn by 2036-37, ${pv.sgn(r.tf_5 - r.bau_5)} Bn against business as usual at five years; the ratio is ${px.f1(r.ratio_5)} years in 2031-32 and ${r.target_fy ? 'reaches the three-year target in ' + r.target_fy : 'does not reach the three-year target by 2036-37'}.`,
    best.length ? `What does the work at ${L[0].horizon}: ${best.slice(0, 3).map((x) => `${x.lever.toLowerCase()} (${pv.sgn(x.step_bn)} Bn)`).join(', ')}.` + (['pl_ns', 'pl_fy', 'pl_gate'].includes(best[0].key) ? ` Controlling new commitments does more than adding money, because each rupee allocated to a new scheme brings about ${px.f1(r.k0)} rupees of total cost onto the books.` : '') : 'No lever is set beyond business as usual yet: pick the recommended package or move the sliders.',
    worse.length ? `${worse.map((x) => x.lever).join(' and ')} raise${worse.length === 1 ? 's' : ''} throw-forward at this setting.` : null,
    r.gated_years ? `The throw-forward gate stops new starts in ${r.gated_years} of the next ten years, until the backlog falls below ${pv.w('pl_gate', pv.pl0)} years of budget.` : null,
    r.cut > 0 ? `Rationalisation takes PKR ${pv.f0(r.cut)} Bn of the PKR ${pv.f0(r.flagged_bn)} Bn held by the ${pv.f0(r.flagged_n)} schemes flagged for suspension, closure or duplicate review; each needs field verification and competent-authority approval.` : null,
    `Existing schemes closed financially within five years: ${pv.f0(r.closes_5)} (business as usual ${pv.f0(r.bau_closes_5)}). Existing liabilities left in 2031-32: PKR ${pv.f0(r.legacy_left_5)} Bn (business as usual ${pv.f0(r.bau_legacy_left_5)} Bn).`,
    r.free_10 > 0.5 ? `Once the backlog is financed, PKR ${pv.f0(r.free_10)} Bn of budget is freed for new priorities by 2036-37.` : null
  ].filter(Boolean);
  const ul = document.createElement('ul'); ul.className = 'pv-ins'; S.forEach((t) => { const li = document.createElement('li'); li.textContent = t; ul.appendChild(li); }); el.appendChild(ul);
});

// ---- Balochistan overview: province headline from the 2026-27 budget, with rank among the four provinces
dash.draw('ov-prov', (el) => {
  const h = px.ok('pvhead'); if (!h) return px.fail(el, 'pvhead'); el.replaceChildren();
  const b = h.find((r) => r.province === 'Balochistan'); if (!b) return;
  const T = [
    ['Total budget 2026-27', 'PKR ' + pv.f0(b.budget) + ' Bn', b.budget_st, 'provincial budget outlay'],
    ['Development outlay', 'PKR ' + px.f1(b.dev) + ' Bn', b.dev_st, 'PSDP, foreign-funded and federal projects'],
    ['Development share of budget', pv.fmt(b.dev_share, '%'), b.dev_share_st, 'PKR ' + Math.round(b.dev_share * 100) + ' of every PKR 100'],
    ['Development per person', 'PKR ' + pv.f0(b.dev_pc), b.dev_pc_st, 'Census 2023 population'],
    ['Opening throw-forward', 'PKR ' + pv.f0(b.tf_open) + ' Bn', b.tf_open_st, 'approved cost not yet spent, June 2026'],
    ['Throw-forward ratio', px.f1(b.tf_ratio_open) + ' years', b.tf_ratio_open_st, 'of this year’s PSDP allocation'],
    ['Funding clearance period', px.f1(b.clearance) + ' years', b.clearance_st, 'at this year’s funding of ongoing schemes'],
    ['Funding adequacy', pv.fmt(b.funding_cov, '%'), b.funding_cov_st, 'of ongoing schemes’ remaining cost funded this year']
  ];
  T.forEach(([label, val, st, sub]) => { const d = document.createElement('div'); d.className = 'pv-kt';
    const l = document.createElement('span'); l.className = 'pv-kt-l'; l.textContent = label; const v = document.createElement('b'); v.textContent = val; pv.stTag(v, st);
    const s = document.createElement('span'); s.className = 'pv-kt-s'; s.textContent = sub; d.append(l, v, s); el.appendChild(d); });
});

// ---- Profile: this scheme against similar schemes in the four provinces
dash.draw('pv-profcmp-note', (el) => { const r = px.ok('pvprofcmp'); el.textContent = r && r.length ? `Sector group: ${r[0].group}. This scheme: PKR ${px.f1(r[0].my_cost)} M approved, ${r[0].my_age ?? '—'} years old, ${r[0].my_yrs == null ? 'no allocation this year' : px.f1(r[0].my_yrs) + ' years to finish at this year’s allocation'}.` : 'Open a scheme from any table to compare it with similar schemes in the other provinces.'; });
dash.draw('pv-t-profcmp', (tb) => px.table(tb, 'pvprofcmp', [{ f: 'province', cell: (td, r) => { const k = document.createElement('span'); k.className = 'px-key'; k.style.background = pv.col[r.province]; k.style.marginLeft = '0'; td.append(k, r.province); } },
  { f: 'schemes', fmt: pv.f0, cls: 'n' }, { f: 'med_cost', fmt: px.f1, cls: 'n' }, { f: 'med_age', fmt: px.f1, cls: 'n' }, { f: 'med_yrs', fmt: px.f1, cls: 'n' },
  { f: 'pct_cost', cls: 'n', cell: (td, r) => { td.textContent = r.pct_cost == null ? '—' : `costs more than ${Math.round(r.pct_cost * 100)}%`; } }], { key: 'province', empty: 'No scheme selected, or no matching ongoing schemes.' }));

// ---- Light / dark theme switch (a dashboard setting, so it is kept with the view)
dash.draw('px-theme', (el) => { el.replaceChildren(); const lab = document.createElement('label'); lab.className = 'px-theme';
  const inp = document.createElement('input'); inp.type = 'checkbox'; inp.id = 'px-theme-cb'; inp.checked = dash.params().theme === 'light'; inp.setAttribute('aria-label', 'Light mode');
  inp.addEventListener('change', () => dash.setParams({ theme: inp.checked ? 'light' : 'dark' }));
  const tr = document.createElement('span'); tr.className = 'px-theme-t'; const t = document.createElement('span'); t.className = 'px-theme-l'; t.textContent = inp.checked ? 'Light theme' : 'Dark theme';
  lab.append(inp, tr, t); el.appendChild(lab); });
