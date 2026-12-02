// Single values from one-row calcs; numbers count up to their new value
const pxCalm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const pxVal = (name, src, field, fmt) => dash.draw(name, (el) => {
  const d = dash.data(src);
  if (d.status !== 'ok' || !d.data || !d.data.length) { el.textContent = '\u2014'; el.classList.toggle('dash-skeleton', d.status === 'loading'); return; }
  el.classList.remove('dash-skeleton');
  const v = d.data[0][field]; if (v == null) { el.textContent = '\u2014'; return; }
  const from = Number(el.dataset.v || 0); el.dataset.v = v;
  if (pxCalm || from === v) { el.textContent = fmt(v); return; }
  const whole = fmt === px.f0;
  d3.select(el).interrupt().transition().duration(900).ease(d3.easeCubicOut)
    .tween('text', () => { const i = d3.interpolateNumber(from, v); return (t) => { el.textContent = t === 1 ? fmt(v) : fmt(whole ? Math.round(i(t)) : Math.round(i(t) * 10) / 10); }; });
});
// Rows inside the headline cards: one line per PSDP book
const pxRows = (el, rows) => { el.replaceChildren(); rows.forEach(([k, val, note]) => { const r = document.createElement('span'); r.className = 'px-r';
  const a = document.createElement('span'); a.textContent = k; const b = document.createElement('b'); b.textContent = val; r.append(a, b);
  if (note) { const n = document.createElement('i'); n.textContent = note; b.appendChild(n); } el.appendChild(r); }); };
// PSDP 2026-27 summary: printed Grand Total (books.json, 2026-27 row), GoB and FPA lines
const px27 = () => { const rows = px.ok('books'); return rows ? rows.find((r) => r.book === '2026-27') : null; };
const px2 = d3.format(',.2f');
[['s-tf', 'tf_total_bn'], ['s-alloc-gob', 'alloc_gob_bn'], ['s-alloc-all', 'alloc_total_bn'], ['s-exp', 'exp_bn']].forEach(([n, f]) => dash.draw(n, (el) => {
  const r = px27(); el.textContent = r && r[f] != null ? px.f1(r[f]) : '\u2014'; }));
const pxSumRows = (name, fn) => dash.draw(name, (el) => { const r = px27(); if (!r) { el.replaceChildren(); return; } pxRows(el, fn(r)); });
const pxPct = (a, b) => Math.round(a / b * 100) + '%';
pxSumRows('sr-tf', (r) => [['GoB', px2(r.tf_gob_bn) + ' Bn'], ['FPA', px2(r.tf_fpa_bn) + ' Bn'], ['Years at this year’s allocation', px.f1(r.tf_total_bn / r.alloc_total_bn)]]);
pxSumRows('sr-alloc-gob', (r) => [['GoB allocation', px2(r.alloc_gob_bn) + ' Bn'], ['Share of total allocation', pxPct(r.alloc_gob_bn, r.alloc_total_bn)], ['Share of GoB remaining cost funded', pxPct(r.alloc_gob_bn, r.tf_gob_bn + r.alloc_gob_bn)]]);
pxSumRows('sr-alloc-all', (r) => [['GoB', px2(r.alloc_gob_bn) + ' Bn'], ['FPA', px2(r.alloc_fpa_bn) + ' Bn'], ['GoB + FPA', px2(r.alloc_total_bn) + ' Bn']]);
pxSumRows('sr-exp', (r) => [['GoB', px2(r.exp_gob_bn) + ' Bn'], ['FPA', px2(r.exp_fpa_bn) + ' Bn'], ['Financial progress', Math.round(r.fin_achv * 100) + '% \u2192 ' + Math.round(r.fin_target * 100) + '% after 2026-27']]);
// Meters on the small cards
const pxMeter = (name, num, den, label) => dash.draw(name, (el) => {
  el.replaceChildren(); const k = px.ok('kpi'); if (!k || !k.length || !k[0][den]) return;
  const share = k[0][num] / k[0][den];
  const track = document.createElement('span'); track.className = 'px-mt'; const fill = document.createElement('span'); track.appendChild(fill);
  const t = document.createElement('span'); t.className = 'px-ml'; t.textContent = `${Math.round(share * 1000) / 10}% ${label}`;
  el.append(track, t); requestAnimationFrame(() => { fill.style.width = Math.min(100, share * 100) + '%'; });
});
pxMeter('m-on', 'ongoing', 'n27', 'of 2026-27 schemes');
pxMeter('m-new', 'newsch', 'n27', 'of 2026-27 schemes');
pxMeter('m-prob', 'problem', 'ongoing', 'of ongoing schemes');
pxMeter('m-p5', 'pending5', 'ongoing', 'of ongoing schemes');
[['o-rem', 'remaining_bn', px.f1], ['o-years', 'years', px.f1], ['o-prob', 'problem', px.f0], ['k-n27', 'n27', px.f0], ['k-new', 'newsch', px.f0],
 ['k-rem', 'remaining_bn', px.f1], ['k-on', 'ongoing', px.f0], ['k-prob', 'problem', px.f0], ['k-red', 'red', px.f0],
 ['k-dup', 'dup', px.f0], ['k-p5', 'pending5', px.f0], ['k-yrs', 'years', px.f1]].forEach(([n, f, fmt]) => pxVal(n, 'kpi', f, fmt));
[['f-incons', 'faccel', 'inconsistent', px.f0], ['a-n', 'faccel', 'schemes', px.f0], ['a-need', 'faccel', 'annual_need_bn', px.f1], ['a-now', 'faccel', 'alloc_now_bn', px.f1], ['a-extra', 'faccel', 'extra_bn', px.f1],
 ['c-fp', 'contk', 'fundedpoor', px.f0], ['c-inact', 'contk', 'alloc_inactive_bn', px.f1], ['s-n', 'simsum', 'funded', px.f0], ['s-used', 'simsum', 'used_bn', px.f1], ['s-val', 'simsum', 'value_bn', px.f1]]
  .forEach(([n, s, f, fmt]) => pxVal(n, s, f, fmt));

// Overview
dash.draw('c-classes', (el) => {
  const rows = px.ok('classes'); if (!rows) return px.fail(el, 'classes');
  px.hbars(el, rows, { aria: 'Schemes in the 2026-27 PSDP by risk class', label: (r) => r.risk, value: (r) => r.schemes, color: (r) => px.colors[r.risk],
    valText: (r) => `${px.f0(r.schemes)} · ${px.f1(r.need_bn)} Bn`, tip: (r) => `${r.risk}: ${px.f0(r.schemes)} schemes, PKR ${px.f1(r.need_bn)} Bn to fund`,
    click: (r) => { dash.setParams({ risk: r.risk, preset: '' }); px.show('problems'); } });
});
dash.draw('c-split', (el) => {
  const r = px27(); if (!r) return px.fail(el, 'books');
  el.replaceChildren();
  const rows = [['Approved cost', r.cost_gob_bn, r.cost_fpa_bn], ['Spent to June 2026', r.exp_gob_bn, r.exp_fpa_bn], ['Allocation 2026-27', r.alloc_gob_bn, r.alloc_fpa_bn], ['Throw-forward after 2026-27', r.tf_gob_bn, r.tf_fpa_bn]];
  const W = Math.max(280, el.clientWidth), lw = Math.min(190, W * 0.38), vw = 64, rh = 44, H = rows.length * rh + 6;
  const x = d3.scaleLinear().domain([0, d3.max(rows, (d) => d[1] + d[2])]).range([0, W - lw - vw]); const tip = px.tip(el);
  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('height', H).attr('role', 'img').attr('aria-label', 'PSDP 2026-27 Grand Total by GoB and FPA');
  rows.forEach(([lab, g, f], i) => { const y = i * rh + 8;
    svg.append('text').attr('x', 0).attr('y', y + 17).text(lab);
    [[0, g, 'GoB', 'var(--px-blue)'], [g, f, 'FPA', 'var(--px-orange)']].forEach(([x0, v, n, c]) => svg.append('rect').attr('class', 'px-bar').attr('x', lw + x(x0)).attr('y', y).attr('height', 24).attr('rx', 3).style('fill', c).attr('width', 0)
      .on('mousemove', (ev) => tip.show(ev, `${lab} · ${n}: PKR ${px2(v)} Bn (${Math.round(v / (g + f) * 100)}%)`)).on('mouseleave', () => tip.hide())
      .transition().duration(600).ease(d3.easeCubicOut).attr('width', x(v)));
    svg.append('text').attr('class', 'px-val').attr('x', lw + x(g + f) + 6).attr('y', y + 17).text(px.f1(g + f)); });
});

// Module 1: register
dash.draw('reg-count', (el) => { const rows = px.ok('regview'); el.textContent = rows ? px.f0(rows.length) : '—'; });
dash.draw('t-reg', (tb) => px.table(tb, 'regview', [
  { f: 'title', cell: px.scheme }, { f: 'district' }, { f: 'dept' }, { f: 'first_fy' }, { f: 'cost_latest', fmt: px.f1, cls: 'n' }, { f: 'exp_latest', fmt: px.f1, cls: 'n' },
  { cls: 'n na', cell: (td) => { td.textContent = 'Not reported'; } }, { f: 'delay_yrs', fmt: px.f1, cls: 'n' }, { f: 'pdi', fmt: px.f1, cls: 'n' },
  { f: 'risk', cell: (td, r) => px.pill(td, r.risk) }, { f: 'probable_cause' }], { key: 'id', open: (r) => r.id }));

// Module 2
dash.draw('c-repeats', (el) => {
  const rows = px.ok('repeats'); if (!rows) return px.fail(el, 'repeats');
  px.hbars(el, rows, { aria: 'Project IDs by recurrence pattern', label: (r) => r.repeat_class, value: (r) => r.schemes, valW: 110,
    color: (r) => (r.repeat_class.startsWith('Legitimate') || r.repeat_class.startsWith('Single') || r.repeat_class.startsWith('Carried') ? 'var(--px-muted)' : r.repeat_class.startsWith('Recurring') ? 'var(--px-orange)' : 'var(--px-blue)'),
    click: (r) => px.drill({ rep: r.repeat_class, preset: 'all' }),
    valText: (r) => `${px.f0(r.schemes)} · ${px.f1(r.alloc_bn)} Bn`, tip: (r) => `${r.repeat_class}: ${px.f0(r.schemes)} IDs, PKR ${px.f1(r.alloc_bn)} Bn allocated` });
});
dash.draw('c-dupsum', (el) => {
  const rows = px.ok('dupsum'); if (!rows) return px.fail(el, 'dupsum');
  px.hbars(el, rows, { aria: 'Similar-scheme pairs by class', label: (r) => r.class, value: (r) => r.pairs, valW: 110, color: (r, i) => (i === 0 ? 'var(--px-red)' : i === 1 ? 'var(--px-orange)' : 'var(--px-blue)'), click: (r) => px.drill({ dupc: r.class, preset: 'all' }),
    valText: (r) => `${px.f0(r.pairs)} · ${px.f1(r.exposure_bn)} Bn`, tip: (r) => `${r.class}: ${px.f0(r.pairs)} pairs, PKR ${px.f1(r.exposure_bn)} Bn` });
});
dash.draw('t-timeline', (tb) => px.table(tb, 'timeline', [{ f: 'title', cell: px.scheme }, { f: 'repeat_class' },
  { f: 'alloc_2425', fmt: px.f1, cls: 'n', blank: '' }, { f: 'alloc_2526', fmt: px.f1, cls: 'n', blank: '' }, { f: 'alloc_2627', fmt: px.f1, cls: 'n', blank: '' }, { f: 'dup_class', blank: '' }],
  { key: 'id', open: (r) => r.id }));
dash.draw('t-pairs', (tb) => px.table(tb, 'pairs', [{ f: 'class' }, { f: 'confidence', fmt: px.f1, cls: 'n' }, { f: 'district' },
  { f: 'id_a', cell: (td, r) => { const a = document.createElement('a'); a.href = '#'; a.textContent = r.id_a; a.addEventListener('click', (e) => { e.preventDefault(); px.open(r.id_a); }); td.appendChild(a); } },
  { f: 'title_a' }, { f: 'books_a' },
  { f: 'id_b', cell: (td, r) => { const a = document.createElement('a'); a.href = '#'; a.textContent = r.id_b; a.addEventListener('click', (e) => { e.preventDefault(); px.open(r.id_b); }); td.appendChild(a); } },
  { f: 'title_b' }, { f: 'books_b' }, { f: 'exposure_m', fmt: px.f1, cls: 'n' }], { key: 'key', limit: 150 }));

// Module 3
dash.draw('c-fcb', (el) => {
  const rows = px.ok('fcb'); if (!rows) return px.fail(el, 'fcb');
  const col = { 'Within 1 year': 'var(--px-green)', '1–3 years': '#9DB8F5', '3–5 years': '#3B6FE0', '5–10 years': '#2B55C4', 'Beyond 10 years': 'var(--px-red)', 'No reliable forecast': 'var(--px-grey)' };
  px.hbars(el, rows, { aria: 'Schemes by completion forecast', label: (r) => r.bucket, value: (r) => r.schemes, color: (r) => col[r.bucket],
    valText: (r) => `${px.f0(r.schemes)} · ${px.f1(r.need_bn)} Bn`, tip: (r) => `${r.bucket}: ${px.f0(r.schemes)} schemes, PKR ${px.f1(r.need_bn)} Bn`,
    click: (r) => { dash.setParams({ fc: r.bucket, preset: '' }); px.show('problems'); } });
});
dash.draw('t-fscen', (tb) => px.table(tb, 'fscen', [{ f: 'scenario' }, { f: 'within_1', fmt: px.f0, cls: 'n' }, { f: 'within_3', fmt: px.f0, cls: 'n' }, { f: 'within_5', fmt: px.f0, cls: 'n' }, { f: 'no_forecast', fmt: px.f0, cls: 'n' }], { key: 'scenario' }));

// Module 4
dash.draw('c-age', (el) => {
  const rows = px.ok('ageb'); if (!rows) return px.fail(el, 'ageb');
  px.hbars(el, rows, { aria: 'Ongoing schemes by age', label: (r) => r.band, value: (r) => r.schemes, valW: 150, color: (r, i) => px.blues(i / 4),
    valText: (r) => `${px.f0(r.schemes)} · ${px.f0(r.red)} Red · ${px.f1(r.need_bn)} Bn`, tip: (r) => `${r.band}: ${px.f0(r.schemes)} ongoing, ${px.f0(r.red)} Red, PKR ${px.f1(r.need_bn)} Bn`,
    click: (r) => { dash.setParams({ age: r.band, preset: 'ongoing' }); px.show('problems'); } });
});
dash.draw('t-why', (tb) => { px.table(tb, 'why', [{ f: 'cause' }, { f: 'basis' }, { f: 'schemes', fmt: px.f0, cls: 'n' }, { f: 'need_bn', fmt: px.f1, cls: 'n' }], { key: 'cause' });
  tb.querySelectorAll('tr').forEach((tr) => { const k = tr.dataset.key; if (k && !k.startsWith('No distress')) tr.addEventListener('click', () => px.drill({ cause: k, age: '', preset: 'pending5' })); }); });
dash.draw('c-heat', (el) => {
  const rows = px.ok('heat'); if (!rows) return px.fail(el, 'heat');
  el.replaceChildren();
  const cats = ['Red', 'Orange', 'Yellow', 'Green', 'Likely completed', 'Left, not funded', 'New'];
  const W = Math.max(320, el.clientWidth), lw = 64, top = 34, ch = 20, H = top + rows.length * ch + 4, cw = (W - lw) / cats.length;
  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('height', H).attr('role', 'img').attr('aria-label', 'Schemes by first PSDP year and current status');
  const max = d3.max(rows, (r) => d3.max(cats, (c) => r[c])) || 1;
  const col = d3.scaleSqrt().domain([0, max]).range([0, 1]);
  const tip = px.tip(el);
  cats.forEach((c, j) => svg.append('text').attr('x', lw + j * cw + cw / 2).attr('y', 14).attr('text-anchor', 'middle').text(c.length > 12 && cw < 90 ? c.split(' ')[0] : c));
  rows.forEach((r, i) => {
    svg.append('text').attr('x', 0).attr('y', top + i * ch + 14).text(r.first_fy);
    cats.forEach((c, j) => { const v = r[c];
      const base = c === 'Red' ? 'var(--px-red)' : c === 'Orange' ? 'var(--px-orange)' : c === 'Yellow' ? 'var(--px-gold)' : c === 'Likely completed' || c === 'Green' ? 'var(--px-green)' : c === 'New' ? 'var(--px-aqua)' : 'var(--px-blue)';
      const go = () => px.drill(['Red', 'Orange', 'Yellow', 'Green'].includes(c) ? { init: r.first_fy, status: 'Ongoing', risk: c, preset: 'all' }
        : { init: r.first_fy, risk: '', status: c === 'New' ? 'New in 2026-27' : c === 'Likely completed' ? 'Left PSDP: likely completed' : 'Left PSDP: not fully funded', preset: 'all' });
      svg.append('rect').attr('class', 'px-cell').style('cursor', v ? 'pointer' : null).on('click', () => v && go()).attr('x', lw + j * cw + 1).attr('y', top + i * ch + 1).attr('width', cw - 2).attr('height', ch - 2).attr('rx', 3).style('fill', v ? base : 'transparent').style('fill-opacity', v ? 0.12 + 0.88 * col(v) : 0)
        .style('stroke', 'var(--color-border-line)').on('mousemove', (ev) => tip.show(ev, `First year ${r.first_fy} · ${c}: ${px.f0(v)} schemes${v ? '  ·  click to list them' : ''}`)).on('mouseleave', () => tip.hide());
      if (v) svg.append('text').attr('class', 'px-val').attr('x', lw + j * cw + cw / 2).attr('y', top + i * ch + 14).attr('text-anchor', 'middle').style('pointer-events', 'none').text(px.f0(v)); });
  });
});
dash.draw('t-oldest', (tb) => px.table(tb, 'oldest', [{ f: 'title', cell: px.scheme }, { f: 'first_fy' }, { f: 'cost_first', fmt: px.f1, cls: 'n' }, { f: 'cost_latest', fmt: px.f1, cls: 'n' },
  { f: 'fin_progress', fmt: px.pct, cls: 'n' }, { f: 'remaining_m', fmt: px.f1, cls: 'n' }], { key: 'id', open: (r) => r.id }));
dash.draw('t-consumers', (tb) => px.table(tb, 'consumers', [{ f: 'title', cell: px.scheme }, { f: 'first_fy' }, { f: 'exp_latest', fmt: px.f1, cls: 'n' },
  { f: 'fin_progress', fmt: px.pct, cls: 'n' }, { f: 'remaining_m', fmt: px.f1, cls: 'n' }], { key: 'id', open: (r) => r.id }));

// Module 5
dash.draw('t-contsum', (tb) => { px.table(tb, 'contsum', [{ f: 'continuity' }, { f: 'schemes', fmt: px.f0, cls: 'n' }, { f: 'alloc_bn', fmt: px.f1, cls: 'n' }, { f: 'spend_bn', fmt: px.f1, cls: 'n' }, { f: 'need_bn', fmt: px.f1, cls: 'n' }],
  { key: 'continuity' });
  tb.querySelectorAll('tr').forEach((tr) => { const k = tr.dataset.key; if (k) tr.addEventListener('click', () => px.drill({ cont: k, preset: 'all' })); }); });
dash.draw('t-matrix', (tb) => {
  const metric = dash.params().metric || 'alloc';
  const cell = (k) => (td, r) => {
    td.className = 'n';
    if (metric === 'release' || metric === 'physical') { td.className = 'n na'; td.textContent = 'Not in books'; return; }
    if (k === '2627' && metric !== 'alloc') { td.className = 'n na'; td.textContent = 'year running'; return; }
    const v = r[(metric === 'alloc' ? 'alloc_' : metric === 'spend' ? 'spend_' : 'util_') + k];
    if (v == null) { td.textContent = ''; return; }
    td.textContent = metric === 'util' ? px.pct(v) : px.f1(v);
    const u = r['util_' + k];
    if (metric !== 'alloc' && u != null) td.className = u < 0.5 ? 'n hot' : u >= 0.8 ? 'n ok' : 'n';
    if (metric === 'alloc' && k !== '2627' && u != null && u < 0.5) td.className = 'n hot';
  };
  px.table(tb, 'matrix', [{ f: 'title', cell: px.scheme }, { f: 'continuity' }, { cell: cell('2425') }, { cell: cell('2526') }, { cell: cell('2627') },
    { f: 'fin_progress', fmt: px.pct, cls: 'n' }, { f: 'remaining_m', fmt: px.f1, cls: 'n' }], { key: 'id', open: (r) => r.id });
});

// Module 6
dash.draw('c-pareto', (el) => {
  const rows = px.ok('pareto'); if (!rows) return px.fail(el, 'pareto');
  el.replaceChildren(); if (!rows.length) { el.textContent = 'No delayed schemes under these filters.'; return; }
  const W = Math.max(320, el.clientWidth), H = 300, m = { t: 16, r: 40, b: 92, l: 40 };
  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('height', H).attr('role', 'img').attr('aria-label', 'Pareto chart of probable causes of delay');
  const x = d3.scaleBand().domain(rows.map((r) => r.cause)).range([m.l, W - m.r]).padding(0.2);
  const y = d3.scaleLinear().domain([0, d3.max(rows, (r) => r.schemes) * 1.1]).range([H - m.b, m.t]), y2 = d3.scaleLinear().domain([0, 100]).range([H - m.b, m.t]);
  const tip = px.tip(el);
  svg.append('g').selectAll('rect').data(rows).join('rect').attr('x', (r) => x(r.cause)).attr('width', x.bandwidth()).attr('y', (r) => y(r.schemes)).attr('height', (r) => y(0) - y(r.schemes))
    .attr('rx', 4).attr('class', 'px-bar').style('cursor', 'pointer').style('fill', (r) => (r.basis === 'Documented in books' ? 'var(--px-blue)' : 'var(--px-blue-l)'))
    .on('mousemove', (ev, r) => tip.show(ev, `${r.cause}: ${px.f0(r.schemes)} schemes (${r.basis})  ·  click to list them`)).on('mouseleave', () => tip.hide())
    .on('click', (ev, r) => px.drill({ cause: r.cause, preset: 'ongoing' }));
  svg.append('g').selectAll('text').data(rows).join('text').attr('class', 'px-val').attr('x', (r) => x(r.cause) + x.bandwidth() / 2).attr('y', (r) => y(r.schemes) - 4).attr('text-anchor', 'middle').text((r) => px.f0(r.schemes));
  svg.append('path').datum(rows).attr('d', d3.line().x((r) => x(r.cause) + x.bandwidth() / 2).y((r) => y2(r.cum_pct))).style('fill', 'none').style('stroke', 'var(--px-orange)').style('stroke-width', 2);
  svg.append('g').selectAll('circle').data(rows).join('circle').attr('cx', (r) => x(r.cause) + x.bandwidth() / 2).attr('cy', (r) => y2(r.cum_pct)).attr('r', 4).style('fill', 'var(--px-orange)').style('stroke', 'var(--color-panel)').style('stroke-width', 2);
  svg.append('g').attr('transform', `translate(${W - m.r},0)`).call(d3.axisRight(y2).ticks(4).tickFormat((d) => d + '%')).call((g) => g.select('.domain').remove());
  svg.append('g').selectAll('text.lbl').data(rows).join('text').attr('class', 'lbl').attr('text-anchor', 'end')
    .attr('transform', (r) => `translate(${x(r.cause) + x.bandwidth() / 2},${H - m.b + 12}) rotate(-35)`).text((r) => (r.cause.length > 34 ? r.cause.slice(0, 32) + '…' : r.cause));
});
dash.draw('t-pareto', (tb) => { px.table(tb, 'pareto', [{ f: 'cause' }, { f: 'basis' }, { f: 'schemes', fmt: px.f0, cls: 'n' }, { f: 'cost_bn', fmt: px.f1, cls: 'n' }, { f: 'exp_bn', fmt: px.f1, cls: 'n' },
  { f: 'need_bn', fmt: px.f1, cls: 'n' }, { f: 'avg_delay', fmt: px.f1, cls: 'n' }, { f: 'authority' }, { f: 'action' }], { key: 'cause' });
  tb.querySelectorAll('tr').forEach((tr) => { const k = tr.dataset.key; if (k) tr.addEventListener('click', () => px.drill({ cause: k, preset: 'ongoing' })); }); });

// Module 7
dash.draw('c-map', (el) => {
  const perf = px.ok('dperf'), pts = px.ok('districts'); if (!perf || !pts) return px.fail(el, perf ? 'districts' : 'dperf');
  el.replaceChildren();
  const by = new Map(perf.map((r) => [r.district, r]));
  const data = pts.map((p) => ({ ...p, ...(by.get(p.district) || {}) }));
  const W = Math.max(320, el.clientWidth), H = Math.min(560, Math.max(380, W * 0.75));
  const proj = d3.geoEquirectangular().fitExtent([[40, 30], [W - 40, H - 30]], { type: 'MultiPoint', coordinates: data.map((d) => [d.lon, d.lat]) });
  const r = d3.scaleSqrt().domain([0, d3.max(data, (d) => d.red_need_bn || 0) || 1]).range([4, 30]);
  const col = d3.scaleLinear().domain([0, 50]).range(['#F9D4CC', '#A31B1B']).interpolate(d3.interpolateRgb).clamp(true);
  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('height', H).attr('role', 'img').attr('aria-label', 'Schematic map of district risk');
  const tip = px.tip(el); const sel = dash.params().district;
  const g = svg.append('g').selectAll('g').data(data.sort((a, b) => (b.red_need_bn || 0) - (a.red_need_bn || 0))).join('g').attr('transform', (d) => `translate(${proj([d.lon, d.lat])})`).style('cursor', 'pointer')
    .on('mousemove', (ev, d) => tip.show(ev, `${d.district} (${d.division}): ${px.f0(d.problematic || 0)} problematic of ${px.f0(d.ongoing || 0)} ongoing (${d.problem_pct ?? 0}%), Red need PKR ${px.f1(d.red_need_bn || 0)} Bn  ·  click to filter`))
    .on('mouseleave', () => tip.hide()).on('click', (ev, d) => dash.setParams({ district: sel === d.district ? '' : d.district }));
  g.append('circle').attr('class', 'px-dot').attr('r', (d) => r(d.red_need_bn || 0)).style('fill', (d) => col(d.problem_pct || 0)).style('fill-opacity', 0.88).style('stroke', (d) => (d.district === sel ? 'var(--color-fg)' : 'var(--color-panel)')).style('stroke-width', (d) => (d.district === sel ? 3 : 1));
  g.append('text').attr('y', (d) => -r(d.red_need_bn || 0) - 3).attr('text-anchor', 'middle').text((d) => d.district);
});
const pxPerfCols = (key) => [{ f: key }, { f: 'schemes', fmt: px.f0, cls: 'n' }, { f: 'completed', fmt: px.f0, cls: 'n' }, { f: 'completion_rate', fmt: px.f0, cls: 'n' }, { f: 'problematic', fmt: px.f0, cls: 'n' },
  { f: 'problem_pct', fmt: px.f0, cls: 'n' }, { f: 'avg_age', fmt: px.f1, cls: 'n' }, { f: 'cost_bn', fmt: px.f1, cls: 'n' }, { f: 'exp_bn', fmt: px.f1, cls: 'n' }, { f: 'need_bn', fmt: px.f1, cls: 'n' },
  { f: 'utilisation', fmt: px.f0, cls: 'n' }, { f: 'legacy', fmt: px.f0, cls: 'n' }, { f: 'dups', fmt: px.f0, cls: 'n' }, { f: 'fundedpoor', fmt: px.f0, cls: 'n' }];
dash.draw('t-dist', (tb) => { px.table(tb, 'dperf', pxPerfCols('district'), { key: 'district' });
  tb.querySelectorAll('tr').forEach((tr) => tr.addEventListener('click', () => { const k = tr.dataset.key; if (k) dash.setParams({ district: dash.params().district === k ? '' : k }); })); });
dash.draw('t-dept', (tb) => { px.table(tb, 'deptperf', pxPerfCols('dept'), { key: 'dept' });
  tb.querySelectorAll('tr').forEach((tr) => tr.addEventListener('click', () => { const k = tr.dataset.key; if (k) dash.setParams({ dept: dash.params().dept === k ? '' : k }); })); });

// Recovery
dash.draw('c-rec', (el) => {
  const rows = px.ok('recsum'); if (!rows) return px.fail(el, 'recsum');
  px.hbars(el, rows, { aria: 'Schemes by recommended intervention', label: (r) => r.recovery, value: (r) => r.schemes, valW: 110,
    color: (r) => (['Consider suspension or closure', 'Resolve administrative bottlenecks', 'Independent financial review', 'Conduct technical investigation'].includes(r.recovery) ? 'var(--px-red)' : r.recovery.startsWith('Fast') || r.recovery.startsWith('Prioritise') ? 'var(--px-green)' : r.recovery.startsWith('Routine') || r.recovery.startsWith('Track') ? 'var(--px-muted)' : 'var(--px-blue)'),
    click: (r) => px.drill({ rec: r.recovery }),
    valText: (r) => `${px.f0(r.schemes)} · ${px.f1(r.need_bn)} Bn`, tip: (r) => `${r.recovery}: ${px.f0(r.schemes)} schemes, PKR ${px.f1(r.need_bn)} Bn to fund` });
});
dash.draw('t-sim', (tb) => px.table(tb, 'sim', [{ f: 'title', cell: px.scheme }, { f: 'district' }, { f: 'fin_progress', fmt: px.pct, cls: 'n' }, { f: 'throw_fwd_m', fmt: px.f1, cls: 'n' }],
  { key: 'id', open: (r) => r.id, empty: 'Enter a budget above.' }));
dash.draw('t-near', (tb) => px.table(tb, 'near', [{ f: 'title', cell: px.scheme }, { f: 'district' }, { f: 'dept' }, { f: 'fin_progress', fmt: px.pct, cls: 'n' }, { f: 'alloc_2627', fmt: px.f1, cls: 'n' }, { f: 'throw_fwd_m', fmt: px.f1, cls: 'n' }],
  { key: 'id', open: (r) => r.id }));

// Profile
dash.draw('p-title', (el) => { const rows = px.ok('prof'); el.textContent = rows && rows.length ? rows[0].title : '—'; });
const pxDl = (name, fields) => dash.draw(name, (dl) => {
  dl.replaceChildren(); const rows = px.ok('prof'); if (!rows || !rows.length) return;
  const r = rows[0];
  fields.forEach(([label, f]) => { const v = f(r); const dt = document.createElement('dt'); dt.textContent = label; const dd = document.createElement('dd'); dd.textContent = v == null || v === '' ? '—' : v; dl.append(dt, dd); });
});
pxDl('p-id', [['Project ID', (r) => r.id], ['District', (r) => r.district], ['Division', (r) => r.division], ['Department', (r) => r.dept], ['Sector', (r) => r.sector], ['Executing agency', () => 'Not printed in the PSDP books'],
  ['First PSDP year (ID)', (r) => r.first_fy], ['Age', (r) => r.age + ' years'], ['Books it appears in', (r) => `${r.books} (${r.first_book} to ${r.last_book})`], ['Earliest cost seen (PKR M)', (r) => px.m(r.cost_first)],
  ['Latest cost (PKR M)', (r) => px.m(r.cost_latest)], ['Cost escalation', (r) => (r.cost_esc_pct == null ? null : px.f1(r.cost_esc_pct) + '%')], ['Cost revisions seen', (r) => r.cost_revisions], ['ID check', (r) => r.idcheck],
  ['Source pages', (r) => [['24-25', r.page_2425], ['25-26', r.page_2526], ['26-27', r.page_2627]].filter((x) => x[1]).map((x) => `${x[0]} p.${x[1]}`).join(' · ')]]);
pxDl('p-health', [['Status', (r) => r.status], ['Risk class', (r) => r.risk + (r.risk_grey_reason ? ` (${r.risk_grey_reason})` : '')], ['Distress score', (r) => px.m(r.pdi)], ['Main distress driver', (r) => r.driver],
  ['Financial progress', (r) => px.pct(r.fin_progress)], ['Physical progress', () => 'Not reported in the PSDP books'], ['Remaining need (PKR M)', (r) => px.m(r.remaining_m)], ['Unfunded after 2026-27 (PKR M)', (r) => px.m(r.throw_fwd_m)],
  ['Forecast completion', (r) => (r.forecast_year ? `${r.forecast_year} (${r.forecast_bucket})` : r.forecast_bucket)], ['Forecast basis', (r) => r.forecast_basis], ['Forecast check', (r) => r.forecast_gap],
  ['Funding pattern', (r) => r.continuity], ['Probable cause of delay', (r) => (r.probable_cause ? `${r.probable_cause} (${r.cause_basis})` : null)], ['Duplication alert', (r) => (r.dup_class ? `${r.dup_class}, with ${r.dup_with} (confidence ${px.f1(r.dup_confidence)})` : null)],
  ['Recommended intervention', (r) => r.intervention || r.recovery], ['Responsible', (r) => r.responsible], ['Target date', (r) => r.target_date]]);
dash.draw('c-prof', (el) => {
  const rows = px.ok('profbooks'); el.replaceChildren(); if (!rows || !rows.length) return;
  const W = Math.max(300, el.clientWidth), H = 220, m = { t: 16, r: 10, b: 24, l: 56 };
  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('height', H).attr('role', 'img').attr('aria-label', 'Cost, cumulative spending and allocation by PSDP book');
  const x = d3.scaleBand().domain(rows.map((r) => r.book)).range([m.l, W - m.r]).padding(0.3);
  const max = d3.max(rows, (r) => Math.max(r.cost || 0, (r.exp || 0) + (r.alloc || 0))) || 1;
  const y = d3.scaleLinear().domain([0, max * 1.08]).range([H - m.b, m.t]); const tip = px.tip(el);
  svg.append('g').attr('transform', `translate(${m.l},0)`).call(d3.axisLeft(y).ticks(4).tickFormat(d3.format(',.0f'))).call((g) => g.select('.domain').remove());
  rows.forEach((r) => {
    if (r.present !== 'Yes') { svg.append('text').attr('x', x(r.book) + x.bandwidth() / 2).attr('y', H - m.b - 8).attr('text-anchor', 'middle').text('not in book'); return; }
    svg.append('rect').attr('x', x(r.book)).attr('width', x.bandwidth()).attr('y', y(r.exp)).attr('height', y(0) - y(r.exp)).style('fill', 'var(--px-blue)')
      .on('mousemove', (ev) => tip.show(ev, `${r.book}: spent ${px.f1(r.exp)} M to 30 June before`)).on('mouseleave', () => tip.hide());
    svg.append('rect').attr('x', x(r.book)).attr('width', x.bandwidth()).attr('y', y(r.exp + r.alloc)).attr('height', y(r.exp) - y(r.exp + r.alloc)).style('fill', 'var(--px-muted)')
      .on('mousemove', (ev) => tip.show(ev, `${r.book}: allocated ${px.f1(r.alloc)} M`)).on('mouseleave', () => tip.hide());
    svg.append('line').attr('x1', x(r.book) - 6).attr('x2', x(r.book) + x.bandwidth() + 6).attr('y1', y(r.cost)).attr('y2', y(r.cost)).style('stroke', 'var(--color-fg-muted)').style('stroke-width', 2);
  });
  svg.append('g').selectAll('text.b').data(rows).join('text').attr('class', 'b').attr('x', (r) => x(r.book) + x.bandwidth() / 2).attr('y', H - 6).attr('text-anchor', 'middle').text((r) => r.book);
});
dash.draw('t-prof', (tb) => px.table(tb, 'profbooks', [{ f: 'book' }, { f: 'present' }, { f: 'title', blank: '' }, { f: 'cost', fmt: px.f1, cls: 'n', blank: '' }, { f: 'exp', fmt: px.f1, cls: 'n', blank: '' },
  { f: 'alloc', fmt: px.f1, cls: 'n', blank: '' }, { f: 'spend', fmt: px.f1, cls: 'n', blank: '' }, { f: 'util', fmt: px.pct, cls: 'n', blank: '' }, { f: 'page', cls: 'n', blank: '' }], { key: 'book', empty: '' }));
dash.draw('t-profdups', (tb) => px.table(tb, 'profdups', [{ f: 'other' }, { f: 'other_title' }, { f: 'class' }, { f: 'confidence', fmt: px.f1, cls: 'n' }], { key: 'key', open: (r) => r.other, empty: 'No similar schemes found.' }));

// Root causes, for decisions: priority matrix (how many x how late x how much money)
dash.draw('c-cause-matrix', (el) => {
  const rows = px.ok('pareto'); if (!rows) return px.fail(el, 'pareto');
  el.replaceChildren(); if (!rows.length) { el.textContent = 'No delayed schemes under these filters.'; return; }
  const W = Math.max(340, el.clientWidth), H = 380, m = { t: 26, r: 24, b: 44, l: 52 };
  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('height', H).attr('role', 'img').attr('aria-label', 'Priority matrix of causes of delay: schemes affected against average delay, bubble size is money still needed');
  const x = d3.scaleLinear().domain([0, d3.max(rows, (r) => r.schemes) * 1.12]).range([m.l, W - m.r]).nice();
  const y = d3.scaleLinear().domain([0, (d3.max(rows, (r) => r.avg_delay) || 1) * 1.18]).range([H - m.b, m.t]).nice();
  const rr = d3.scaleSqrt().domain([0, d3.max(rows, (r) => r.need_bn) || 1]).range([7, 42]);
  const mx = d3.median(rows, (r) => r.schemes), my = d3.median(rows, (r) => r.avg_delay);
  // quadrants
  const q = [[mx, x.domain()[1], my, y.domain()[1], 'Act now', 'var(--px-red)'], [0, mx, my, y.domain()[1], 'Targeted fixes', 'var(--px-orange)'],
    [mx, x.domain()[1], 0, my, 'System rules', 'var(--px-blue)'], [0, mx, 0, my, 'Monitor', 'var(--px-grey)']];
  q.forEach(([x0, x1, y0, y1, label, col]) => {
    svg.append('rect').attr('x', x(x0)).attr('y', y(y1)).attr('width', x(x1) - x(x0)).attr('height', y(y0) - y(y1)).style('fill', col).style('fill-opacity', 0.06);
    svg.append('text').attr('class', 'px-qlabel').attr('x', label === 'Act now' || label === 'System rules' ? x(x1) - 8 : x(x0) + 8).attr('y', label === 'Act now' || label === 'Targeted fixes' ? y(y1) + 16 : y(y0) - 8)
      .attr('text-anchor', label === 'Act now' || label === 'System rules' ? 'end' : 'start').style('fill', col).text(label);
  });
  svg.append('line').attr('x1', x(mx)).attr('x2', x(mx)).attr('y1', m.t).attr('y2', H - m.b).style('stroke', 'var(--color-border-line)').style('stroke-dasharray', '4 4');
  svg.append('line').attr('x1', m.l).attr('x2', W - m.r).attr('y1', y(my)).attr('y2', y(my)).style('stroke', 'var(--color-border-line)').style('stroke-dasharray', '4 4');
  svg.append('g').attr('transform', `translate(0,${H - m.b})`).call(d3.axisBottom(x).ticks(5).tickFormat(d3.format(','))).call((g) => g.select('.domain').remove());
  svg.append('g').attr('transform', `translate(${m.l},0)`).call(d3.axisLeft(y).ticks(5)).call((g) => g.select('.domain').remove());
  svg.append('text').attr('x', W - m.r).attr('y', H - 8).attr('text-anchor', 'end').text('Schemes affected →');
  svg.append('text').attr('x', 4).attr('y', 14).text('↑ Average projected delay (years)');
  const tip = px.tip(el);
  const g = svg.append('g').selectAll('g').data(rows.slice().sort((a, b) => b.need_bn - a.need_bn)).join('g').attr('class', 'px-bub').style('cursor', 'pointer')
    .attr('transform', (r) => `translate(${x(r.schemes)},${y(r.avg_delay)})`)
    .on('mousemove', (ev, r) => tip.show(ev, `${r.cause}: ${px.f0(r.schemes)} schemes, avg delay ${px.f1(r.avg_delay)} yrs, PKR ${px.f1(r.need_bn)} Bn still needed · Owner: ${r.authority} · click to list`))
    .on('mouseleave', () => tip.hide()).on('click', (ev, r) => px.drill({ cause: r.cause, preset: 'ongoing' }));
  g.append('circle').attr('class', 'px-dot').attr('r', 0).style('fill', (r) => (r.basis === 'Documented in books' ? 'var(--px-accent)' : 'var(--px-violet)')).style('fill-opacity', 0.78)
    .style('stroke', 'var(--color-panel)').style('stroke-width', 2).transition().duration(700).ease(d3.easeBackOut).attr('r', (r) => rr(r.need_bn));
  g.append('text').attr('class', 'px-bl').attr('text-anchor', 'middle').attr('y', (r) => -rr(r.need_bn) - 5).text((r) => window.pdShortCause[r.cause] || r.cause);
});

// Root causes: money still needed, with owner and action
dash.draw('c-cause-money', (el) => {
  const rows = px.ok('pareto'); if (!rows) return px.fail(el, 'pareto');
  const s = rows.slice().sort((a, b) => b.need_bn - a.need_bn);
  px.hbars(el, s, { aria: 'Money still needed by cause of delay', label: (r) => window.pdShortCause[r.cause] || r.cause, value: (r) => r.need_bn,
    color: (r) => (r.basis === 'Documented in books' ? 'var(--px-accent)' : 'var(--px-violet)'),
    valText: (r) => `PKR ${px.f1(r.need_bn)} Bn · ${px.f0(r.schemes)} schemes`,
    tip: (r) => `${r.cause}: PKR ${px.f1(r.need_bn)} Bn to fund · Owner: ${r.authority} · Action: ${r.action}`,
    click: (r) => px.drill({ cause: r.cause, preset: 'ongoing' }) });
});

// Root causes by department: heat grid
dash.draw('c-cause-dept', (el) => {
  const rows = px.ok('causedept'); if (!rows) return px.fail(el, 'causedept');
  el.replaceChildren(); if (!rows.length) { el.textContent = 'No delayed schemes under these filters.'; return; }
  const depts = Array.from(new Set(rows.map((r) => r.dept)));
  const causes = Object.keys(window.pdShortCause).filter((c) => rows.some((r) => r.cause === c));
  const max = d3.max(rows, (r) => r.schemes) || 1; const by = new Map(rows.map((r) => [r.key, r]));
  const t = document.createElement('table'); t.className = 'px-heatgrid';
  const hr = t.createTHead().insertRow(); const h0 = document.createElement('th'); h0.textContent = 'Department'; hr.appendChild(h0);
  causes.forEach((c) => { const th = document.createElement('th'); th.textContent = window.pdShortCause[c]; th.title = c; hr.appendChild(th); });
  const tot = document.createElement('th'); tot.textContent = 'Total'; hr.appendChild(tot);
  const tb = t.createTBody(); const tip = px.tip(el);
  depts.forEach((d) => { const tr = tb.insertRow(); const td0 = tr.insertCell(); td0.textContent = d; td0.className = 'px-hg-d';
    causes.forEach((c) => { const r = by.get(d + '|' + c); const td = tr.insertCell(); td.className = 'px-hg-c';
      if (r) { const a = r.schemes / max; td.textContent = px.f0(r.schemes); td.style.background = `color-mix(in srgb, var(--px-accent) ${Math.round(8 + a * 80)}%, var(--color-panel))`; if (a > 0.55) td.style.color = '#FFFFFF';
        td.addEventListener('mousemove', (ev) => tip.show(ev, `${d} · ${c}: ${px.f0(r.schemes)} schemes, PKR ${px.f1(r.need_bn)} Bn · click to list`)); td.addEventListener('mouseleave', () => tip.hide());
        td.addEventListener('click', () => px.drill({ dept: d, cause: c, preset: 'ongoing' })); }
    });
    const tt = tr.insertCell(); tt.className = 'px-hg-t'; tt.textContent = px.f0(rows.find((r) => r.dept === d).dept_total); });
  el.appendChild(t);
});
