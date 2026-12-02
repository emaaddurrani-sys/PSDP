// PSDP Pulse: Pakistan map, Balochistan-vs-provinces tab, command search, briefing mode, data assistant, collapsible sidebar
window.iq = {};
iq.RM = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
iq.dark = () => (dash.params().theme || 'dark') !== 'light';
iq.f0 = d3.format(',.0f'); iq.f1 = d3.format(',.1f');
iq.bn = (v) => (v == null ? 'n/a' : 'PKR ' + (Math.abs(v) >= 100 ? iq.f0(v) : iq.f1(v)) + ' Bn');
iq.ord = (n) => ['', '1st', '2nd', '3rd', '4th'][n] || n + 'th';
iq.esc = (s) => String(s || '').toLowerCase();
iq.G = ['Infrastructure', 'Social sectors', 'Production & environment', 'Governance & services', 'Local govt & multi-sector'];
iq.gcol = () => (iq.dark() ? ['#4286DE', '#198F60', '#D3B066', '#D55A5A', '#8BB5EB'] : ['#2B77DA', '#1C9C69', '#D6B773', '#E28B8B', '#4E8DE0']);
// Indicators offered on the map and in the benchmark table: key, label, unit, which end ranks first in words
iq.ind = [['dev', 'Development outlay', 'PKR Bn'], ['dev_pc', 'Development per person', 'PKR'], ['dev_share', 'Development share of budget', '%'], ['dev_km2', 'Development per sq km', 'PKR'],
  ['tf_open', 'Opening throw-forward', 'PKR Bn'], ['tf_ratio_open', 'Throw-forward ratio', 'years'], ['clearance', 'Funding clearance period', 'years'], ['tf_pc', 'Provincial throw-forward per person', 'PKR'],
  ['schemes', 'Schemes in the ADP', ''], ['schemes_per_bn', 'Schemes per PKR 1 Bn of allocation', 'dec'], ['median_cost', 'Median approved cost per scheme', 'PKR M'], ['alloc_new_share', 'Share of allocation to new schemes', '%'],
  ['overdue_share', 'Ongoing schemes past their normal duration', '%'], ['ext_share', 'Foreign and federal share of development', '%'], ['util_2526', 'Development utilisation, 2025-26', '%'], ['dev_own_rev', 'Development ÷ own-source revenue', 'times']];
iq.indOf = (k) => iq.ind.find((d) => d[0] === k) || iq.ind[1];
iq.fmt = (v, u) => (v == null ? 'n/a' : u === 'PKR Bn' ? iq.bn(v) : u === 'PKR M' ? 'PKR ' + iq.f1(v) + ' M' : u === 'PKR' ? 'PKR ' + iq.f0(v) : pv.fmt(v, u));
iq.short = (v, u) => (v == null ? 'n/a' : u === 'PKR Bn' ? iq.f0(v) : u === 'PKR M' ? iq.f0(v) + ' M' : u === 'PKR' ? (v >= 1e6 ? iq.f1(v / 1e6) + ' M' : iq.f0(v)) : pv.fmt(v, u));
iq.head = () => px.ok('pvhead');
iq.row = (H, p) => H.find((r) => r.province === p) || {};
iq.rank = (H, k, p) => { const v = H.filter((r) => r[k] != null).sort((a, b) => b[k] - a[k]); const i = v.findIndex((r) => r.province === p); return { pos: i < 0 ? null : i + 1, n: v.length, list: v }; };
iq.src = (k, p) => { const m = px.ok('pvmetrics') || []; return m.find((r) => r.metric === k && r.province === p) || null; };
iq.svg = (el, W, H, label) => d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('width', '100%').attr('height', H).attr('role', 'img').attr('aria-label', label);
iq.T = (sel) => (iq.RM() ? sel : sel.transition().duration(700).ease(d3.easeCubicOut));
iq.uid = 0;

// ---------------- Pakistan map ----------------
iq.geo = (rows) => rows.map((g) => { let geom = g.geometry; if (!geom && g.shape) { try { geom = JSON.parse(g.shape); } catch (e) { geom = null; } }
  return geom && geom.type ? { type: 'Feature', properties: { name: g.name, kind: g.kind }, geometry: geom } : null; }).filter(Boolean);
iq.mapNote = (el, t) => { el.replaceChildren(); const p = document.createElement('p'); p.className = 'px-note iq-maperr'; p.textContent = t; el.appendChild(p); };
dash.draw('iq-map', (el) => {
  const geo = px.ok('pkmap'), H0 = iq.head(); if (!geo || !H0) return px.fail(el, geo ? 'pvhead' : 'pkmap');
  const feats0 = iq.geo(Array.isArray(geo) ? geo : geo.rows || []);
  if (!feats0.length) return iq.mapNote(el, 'The map outlines could not be read. The figures are in the panel and the table below.');
  try { iq.drawMap(el, feats0, H0); } catch (e) { iq.mapNote(el, 'The map could not be drawn here. The figures are in the panel and the table below.'); }
});
iq.drawMap = (el, feats0, H0) => {
  el.replaceChildren();
  const p = dash.params(), [k, label, unit] = iq.indOf(p.iqind || 'dev_pc'), sel = p.iqp || 'Balochistan';
  const W = Math.max(300, el.clientWidth || 640), H = Math.round(Math.min(640, W * 0.95));
  const fc = { type: 'FeatureCollection', features: feats0 }, isP = (d) => d.properties.kind === 'province';
  const proj = d3.geoMercator().fitExtent([[8, 8], [W - 8, H - 8]], fc), path = d3.geoPath(proj);
  const vals = H0.map((r) => r[k]).filter((v) => v != null), lo = d3.min(vals), hi = d3.max(vals);
  const ramp = iq.dark() ? d3.interpolateRgb('#0E3A28', '#9CE9CA') : d3.interpolateRgb('#D9F2E8', '#126343');
  const col = (v) => (v == null ? null : ramp(hi > lo ? (v - lo) / (hi - lo) : 1));
  const svg = iq.svg(el, W, H, `Map of Pakistan’s four provinces coloured by ${label}. Jammu and Kashmir is shown as disputed territory and Islamabad in grey; neither is compared.`);
  const n0 = ++iq.uid, hid = 'iqh' + n0, did = 'iqd' + n0, gid = 'iqg' + n0, defs = svg.append('defs');
  defs.append('pattern').attr('id', hid).attr('width', 6).attr('height', 6).attr('patternUnits', 'userSpaceOnUse').attr('patternTransform', 'rotate(45)').append('line').attr('x1', 0).attr('y1', 0).attr('x2', 0).attr('y2', 6).attr('class', 'iq-hatch');
  const dp = defs.append('pattern').attr('id', did).attr('width', 7).attr('height', 7).attr('patternUnits', 'userSpaceOnUse').attr('patternTransform', 'rotate(-45)');
  dp.append('rect').attr('width', 7).attr('height', 7).attr('class', 'iq-disp-bg'); dp.append('line').attr('x1', 0).attr('y1', 0).attr('x2', 0).attr('y2', 7).attr('class', 'iq-disp-ln');
  const tip = px.tip(el);
  const feats = feats0.slice().sort((a, b) => (a.properties.name === sel) - (b.properties.name === sel));
  svg.append('g').selectAll('path').data(feats).join('path').attr('d', path)
    .attr('class', (d) => 'iq-geo ' + (isP(d) ? 'iq-prov' + (d.properties.name === sel ? ' iq-sel' : '') : d.properties.kind === 'disputed' ? 'iq-disp' : 'iq-other'))
    .style('fill', (d) => { if (d.properties.kind === 'disputed') return `url(#${did})`; if (!isP(d)) return null; const v = iq.row(H0, d.properties.name)[k]; return v == null ? `url(#${hid})` : col(v); })
    .attr('tabindex', (d) => (isP(d) ? 0 : null)).attr('role', (d) => (isP(d) ? 'button' : null))
    .attr('aria-label', (d) => (isP(d) ? `${d.properties.name}: ${label} ${iq.fmt(iq.row(H0, d.properties.name)[k], unit)}` : null))
    .on('mousemove', (ev, d) => { const n = d.properties.name;
      if (d.properties.kind === 'disputed') return tip.show(ev, `${n} · part of Jammu and Kashmir, disputed territory · not compared`);
      if (!isP(d)) return tip.show(ev, `${n} · not part of this comparison`);
      const r = iq.row(H0, n); tip.show(ev, `${n} · ${label}: ${iq.fmt(r[k], unit)} · ${r[k + '_st'] || 'Not available'}`); })
    .on('mouseleave', () => tip.hide())
    .on('click', (ev, d) => { if (isP(d)) dash.setParams({ iqp: d.properties.name }); })
    .on('keydown', (ev, d) => { if ((ev.key === 'Enter' || ev.key === ' ') && isP(d)) { ev.preventDefault(); dash.setParams({ iqp: d.properties.name }); } });
  const nudge = { 'Khyber Pakhtunkhwa': [10, 30], Punjab: [8, 8], Sindh: [6, 0], Balochistan: [-6, 0] };
  const lab = svg.append('g').attr('class', 'iq-maplab');
  feats0.filter(isP).forEach((d) => { const n = d.properties.name, c = path.centroid(d), o = nudge[n] || [0, 0], r = iq.row(H0, n);
    const g = lab.append('g').attr('transform', `translate(${c[0] + o[0]},${c[1] + o[1]})`);
    const fc0 = col(r[k]), ink = fc0 && d3.hsl(fc0).l > 0.6 ? '#091F16' : '#FFFFFF';
    g.append('text').attr('class', 'iq-ml-n').attr('text-anchor', 'middle').style('fill', ink).text(pv.short[n] || n);
    g.append('text').attr('class', 'iq-ml-v').attr('text-anchor', 'middle').attr('y', 17).style('fill', ink).text(iq.short(r[k], unit)); });
  const dis = feats0.filter((d) => d.properties.kind === 'disputed');
  if (dis.length) { const bb = dis.map((d) => path.bounds(d)), x1 = d3.max(bb, (b) => b[1][0]), y0 = d3.min(bb, (b) => b[0][1]);
    const t = lab.append('text').attr('class', 'iq-ml-d').attr('text-anchor', 'end').attr('x', Math.min(W - 8, x1)).attr('y', Math.max(14, y0 - 6));
    t.append('tspan').text('Jammu and Kashmir'); t.append('tspan').attr('x', Math.min(W - 8, x1)).attr('dy', 13).text('disputed territory'); }
  const lg = svg.append('g').attr('transform', `translate(${W - 206},${H - 82})`);
  const grad = defs.append('linearGradient').attr('id', gid); [0, 0.5, 1].forEach((t) => grad.append('stop').attr('offset', t).attr('stop-color', ramp(t)));
  lg.append('text').attr('class', 'iq-lg-t').attr('y', -6).text(label);
  lg.append('rect').attr('width', 190).attr('height', 10).attr('rx', 3).style('fill', `url(#${gid})`);
  lg.append('text').attr('class', 'iq-lg-v').attr('y', 24).text(iq.short(lo, unit));
  lg.append('text').attr('class', 'iq-lg-v').attr('x', 190).attr('y', 24).attr('text-anchor', 'end').text(iq.short(hi, unit));
  lg.append('rect').attr('class', 'iq-disp').attr('y', 34).attr('width', 14).attr('height', 10).attr('rx', 2).style('fill', `url(#${did})`);
  lg.append('text').attr('class', 'iq-lg-v').attr('x', 20).attr('y', 43).text('Disputed territory, not compared');
  lg.append('rect').attr('class', 'iq-other').attr('y', 52).attr('width', 14).attr('height', 10).attr('rx', 2);
  lg.append('text').attr('class', 'iq-lg-v').attr('x', 20).attr('y', 61).text('Islamabad, not compared');
};

dash.draw('iq-map-panel', (el) => {
  const H = iq.head(); if (!H) return px.fail(el, 'pvhead');
  el.replaceChildren();
  const p = dash.params(), sel = p.iqp || 'Balochistan', r = iq.row(H, sel), b = iq.row(H, 'Balochistan'), cur = p.iqind || 'dev_pc';
  const h = document.createElement('h3'); h.className = 'iq-pn'; h.style.setProperty('--c', pv.col[sel]); h.textContent = sel; el.appendChild(h);
  const sub = document.createElement('p'); sub.className = 'iq-ps';
  sub.textContent = `Population ${iq.f1(r.pop / 1e6)} M (Census 2023) · area ${iq.f0(r.area)} sq km · ${iq.f0(r.districts)} districts`; el.appendChild(sub);
  const keys = [cur, 'dev', 'dev_pc', 'tf_open', 'tf_ratio_open', 'schemes', 'util_2526'].filter((x, i, a) => a.indexOf(x) === i).slice(0, 6);
  const ul = document.createElement('ul'); ul.className = 'iq-pl';
  keys.forEach((kk) => { const [, lab, u] = iq.indOf(kk), rk = iq.rank(H, kk, sel), li = document.createElement('li'); if (kk === cur) li.className = 'on';
    const a = document.createElement('span'); a.className = 'iq-pl-l'; a.textContent = lab;
    const v = document.createElement('b'); v.textContent = iq.fmt(r[kk], u); pv.stTag(v, r[kk + '_st']);
    const s = document.createElement('small'); s.textContent = (rk.pos ? (rk.pos === 1 ? `highest of ${rk.n}` : rk.pos === rk.n ? `lowest of ${rk.n}` : `${iq.ord(rk.pos)} highest of ${rk.n}`) : 'not ranked') + (sel !== 'Balochistan' ? ` · Balochistan ${iq.fmt(b[kk], u)}` : '');
    li.append(a, v, s); ul.appendChild(li); });
  el.appendChild(ul);
  const m = iq.src(cur, sel), f = document.createElement('p'); f.className = 'iq-psrc';
  if (m) { f.append('Source for the highlighted figure: '); if (m.url) { const a = document.createElement('a'); a.href = m.url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = m.source; f.appendChild(a); } else f.append(m.source || 'calculated in this dashboard'); if (m.page) f.append(', ' + m.page); }
  else f.textContent = 'No published figure for the highlighted indicator.';
  el.appendChild(f);
});

// ---------------- Where every PKR 100 goes ----------------
dash.draw('iq-c-100', (el) => {
  const mode = el.dataset.mode || 'grp', sec = px.ok('pvsector'), H = iq.head(); if (!sec || !H) return px.fail(el, 'pvsector');
  el.replaceChildren();
  const keys = mode === 'grp' ? iq.G : ['Ongoing schemes', 'New schemes'], cols = mode === 'grp' ? iq.gcol() : (iq.dark() ? ['#4286DE', '#DABD7E'] : ['#2B77DA', '#DDC38A']);
  const rows = pv.P.map((p) => { let v;
    if (mode === 'grp') v = iq.G.map((g) => { const r = sec.find((x) => x.province === p && x.group === g); return r ? r.share : 0; });
    else { const r = iq.row(H, p), t = (r.alloc_ongoing || 0) + (r.alloc_newsch || 0); v = t ? [r.alloc_ongoing / t, r.alloc_newsch / t] : [0, 0]; }
    const s = d3.sum(v) || 1; return { p, v: v.map((x) => x / s * 100) }; });
  const W = Math.max(320, el.clientWidth || 640), lw = 92, rh = 44, Hh = rows.length * rh + 26;
  const svg = iq.svg(el, W, Hh, mode === 'grp' ? 'Share of each PKR 100 of 2026-27 allocation by sector group, per province' : 'Share of each PKR 100 of allocation to ongoing and new schemes, per province');
  const x = d3.scaleLinear().domain([0, 100]).range([lw, W - 4]), tip = px.tip(el);
  rows.forEach((r, i) => { const y = i * rh + 6; let acc = 0;
    svg.append('text').attr('class', 'iq-rl' + (r.p === 'Balochistan' ? ' b' : '')).attr('x', 0).attr('y', y + 21).text(pv.short[r.p]);
    r.v.forEach((v, j) => { const x0 = x(acc), w = Math.max(0, x(acc + v) - x0 - 2); acc += v; if (v <= 0) return;
      svg.append('rect').attr('x', x0).attr('y', y).attr('height', 30).attr('rx', 4).attr('width', w).style('fill', cols[j])
        .on('mousemove', (ev) => tip.show(ev, `${r.p} · ${keys[j]}: PKR ${iq.f1(v)} of every PKR 100`)).on('mouseleave', () => tip.hide());
      if (w > 34) svg.append('text').attr('class', 'iq-in' + (cols[j] === '#D3B066' || cols[j] === '#D6B773' ? ' dk' : '')).attr('x', x0 + w / 2).attr('y', y + 20).attr('text-anchor', 'middle').text(Math.round(v)); });
  });
  [0, 25, 50, 75, 100].forEach((t) => svg.append('text').attr('class', 'iq-ax').attr('x', x(t)).attr('y', Hh - 4).attr('text-anchor', t === 0 ? 'start' : t === 100 ? 'end' : 'middle').text('PKR ' + t));
});

// ---------------- Commitment towers ----------------
dash.draw('iq-c-tower', (el) => {
  const H = iq.head(); if (!H) return px.fail(el, 'pvhead');
  el.replaceChildren();
  const segs = [['exp', 'Spent to June 2026'], ['alloc_book', '2026-27 allocation'], ['tf_close', 'Still to fund after 2026-27']];
  const cols = iq.dark() ? ['#5A796D', '#E0C895', '#DABD7E'] : ['#99B3A9', '#D3B066', '#DDC38A'];
  const W = Math.max(320, el.clientWidth || 640), Hh = 360, m = { t: 34, b: 52, l: 8, r: 8 };
  const tot = (r) => segs.reduce((s, [k]) => s + (r[k] || 0), 0);
  const y = d3.scaleLinear().domain([0, d3.max(H, tot) * 1.08]).range([Hh - m.b, m.t]);
  const bw = Math.min(96, (W - m.l - m.r) / pv.P.length * 0.5), step = (W - m.l - m.r) / pv.P.length;
  const svg = iq.svg(el, W, Hh, 'Approved cost of each province’s schemes split into spending to date, this year’s allocation and the remainder still to fund'), tip = px.tip(el);
  pv.P.forEach((p, i) => { const r = iq.row(H, p), cx = m.l + step * i + step / 2; let acc = 0;
    segs.forEach(([k, lab], j) => { const v = r[k] || 0, y0 = y(acc), y1 = y(acc + v); acc += v; const hgt = Math.max(0, y0 - y1 - 2);
      const rect = svg.append('rect').attr('x', cx - bw / 2).attr('width', bw).attr('rx', 4).style('fill', cols[j]).attr('y', y0).attr('height', 0)
        .on('mousemove', (ev) => tip.show(ev, `${p} · ${lab}: ${iq.bn(r[k])} (${r[k + '_st'] || 'Not available'})`)).on('mouseleave', () => tip.hide());
      iq.T(rect).attr('y', y1).attr('height', hgt);
      if (hgt > 18) svg.append('text').attr('class', 'iq-in' + (j === 1 ? ' dk' : '')).attr('x', cx).attr('y', y1 + hgt / 2 + 4).attr('text-anchor', 'middle').text(iq.f0(v)); });
    svg.append('text').attr('class', 'iq-tt').attr('x', cx).attr('y', y(acc) - 8).attr('text-anchor', 'middle').text(iq.f0(acc));
    svg.append('text').attr('class', 'iq-rl' + (p === 'Balochistan' ? ' b' : '')).attr('x', cx).attr('y', Hh - m.b + 20).attr('text-anchor', 'middle').text(pv.short[p]);
    const yrs = r.alloc_book ? r.tf_close / r.alloc_book : null;
    svg.append('text').attr('class', 'iq-ax').attr('x', cx).attr('y', Hh - m.b + 38).attr('text-anchor', 'middle').text(yrs == null ? '' : `${iq.f1(yrs)} yrs left`); });
  svg.append('text').attr('class', 'iq-ax').attr('x', 0).attr('y', 14).text('PKR Bn');
});

// ---------------- Funding horizon ----------------
dash.draw('iq-c-horizon', (el) => {
  const H = iq.head(); if (!H) return px.fail(el, 'pvhead');
  el.replaceChildren();
  const rows = pv.P.map((p) => iq.row(H, p)), mx = Math.ceil(d3.max(rows, (r) => Math.max(r.clearance || 0, r.tf_ratio_open || 0))) + 1;
  const W = Math.max(340, el.clientWidth || 640), lw = 92, rw = 120, rh = 52, m = { t: 30 }, Hh = m.t + rows.length * rh + 30;
  const x = d3.scaleLinear().domain([0, mx]).range([lw, W - rw]), svg = iq.svg(el, W, Hh, 'Years needed to fund each province’s opening throw-forward at its 2026-27 allocation'), tip = px.tip(el);
  const stp = W < 760 ? 4 : 2; for (let t = 0; t <= mx; t += stp) { svg.append('line').attr('class', 'iq-gl').attr('x1', x(t)).attr('x2', x(t)).attr('y1', m.t - 6).attr('y2', Hh - 26);
    svg.append('text').attr('class', 'iq-ax').attr('x', x(t)).attr('y', Hh - 10).attr('text-anchor', 'middle').text(pv.fy(t)); }
  svg.append('line').attr('class', 'iq-ref').attr('x1', x(3)).attr('x2', x(3)).attr('y1', m.t - 12).attr('y2', Hh - 26);
  svg.append('text').attr('class', 'iq-reft').attr('x', x(3) + 6).attr('y', m.t - 14).text('3-year ratio target used in the simulator');
  rows.forEach((r, i) => { const y = m.t + i * rh + rh / 2, c = pv.col[r.province];
    svg.append('text').attr('class', 'iq-rl' + (r.province === 'Balochistan' ? ' b' : '')).attr('x', 0).attr('y', y + 4).text(pv.short[r.province]);
    const bar = svg.append('rect').attr('x', x(0)).attr('y', y - 9).attr('height', 18).attr('rx', 9).attr('width', 0).style('fill', c).style('fill-opacity', 0.28).style('stroke', c)
      .on('mousemove', (ev) => tip.show(ev, `${r.province} · clearance at the allocation to ongoing schemes: ${iq.f1(r.clearance)} years (${r.clearance_st})`)).on('mouseleave', () => tip.hide());
    iq.T(bar).attr('width', Math.max(0, x(r.clearance || 0) - x(0)));
    svg.append('circle').attr('cx', x(r.tf_ratio_open || 0)).attr('cy', y).attr('r', 7).style('fill', c).style('stroke', 'var(--color-panel)').style('stroke-width', 2)
      .on('mousemove', (ev) => tip.show(ev, `${r.province} · throw-forward ratio: ${iq.f1(r.tf_ratio_open)} years of total allocation (${r.tf_ratio_open_st})`)).on('mouseleave', () => tip.hide());
    const end = r.clearance ? pv.fy(Math.max(0, Math.ceil(r.clearance) - 1)) : 'n/a';
    svg.append('text').attr('class', 'iq-val').attr('x', x(r.clearance || 0) + 10).attr('y', y + 4).text(`${iq.f1(r.clearance)} yrs → ${end}`); });
});

// ---------------- Province × sector bubbles ----------------
dash.draw('iq-c-bubble', (el) => {
  const sec = px.ok('pvsector'); if (!sec) return px.fail(el, 'pvsector');
  el.replaceChildren();
  const W = Math.max(420, el.clientWidth || 760), lw = 96, top = 46, rh = 78, Hh = top + pv.P.length * rh + 8, cw = (W - lw) / iq.G.length;
  const R = d3.scaleSqrt().domain([0, d3.max(sec, (r) => r.alloc_bn) || 1]).range([0, Math.min(cw, rh) / 2 - 4]);
  const svg = iq.svg(el, W, Hh, 'Bubble chart: 2026-27 allocation by province and sector group; label shows PKR Bn and years of throw-forward'), tip = px.tip(el);
  iq.G.forEach((g, j) => { const t = svg.append('text').attr('class', 'iq-ch').attr('x', lw + cw * j + cw / 2).attr('y', 16).attr('text-anchor', 'middle');
    const w = g.split(' & '); t.append('tspan').attr('x', lw + cw * j + cw / 2).text(w[0] + (w[1] ? ' &' : '')); if (w[1]) t.append('tspan').attr('x', lw + cw * j + cw / 2).attr('dy', 14).text(w[1]); });
  pv.P.forEach((p, i) => { const cy = top + i * rh + rh / 2;
    svg.append('line').attr('class', 'iq-gl').attr('x1', lw).attr('x2', W).attr('y1', cy).attr('y2', cy);
    svg.append('text').attr('class', 'iq-rl' + (p === 'Balochistan' ? ' b' : '')).attr('x', 0).attr('y', cy + 4).text(pv.short[p]);
    iq.G.forEach((g, j) => { const r = sec.find((x) => x.province === p && x.group === g); if (!r) return; const cx = lw + cw * j + cw / 2;
      const c = svg.append('circle').attr('cx', cx).attr('cy', cy).attr('r', 0).style('fill', pv.col[p]).style('fill-opacity', 0.78).style('stroke', 'var(--color-panel)').style('stroke-width', 2)
        .on('mousemove', (ev) => tip.show(ev, `${p} · ${g}: ${iq.bn(r.alloc_bn)} allocation (${Math.round(r.share * 100)}%), ${iq.f0(r.schemes)} schemes, throw-forward ${iq.bn(r.tf_bn)} = ${r.years == null ? 'n/a' : iq.f1(r.years) + ' yrs'}`))
        .on('mouseleave', () => tip.hide());
      iq.T(c).attr('r', Math.max(2, R(r.alloc_bn)));
      svg.append('text').attr('class', 'iq-bv').attr('x', cx + Math.max(2, R(r.alloc_bn)) + 4).attr('y', cy - 2).text(iq.f0(r.alloc_bn));
      svg.append('text').attr('class', 'iq-ax').attr('x', cx + Math.max(2, R(r.alloc_bn)) + 4).attr('y', cy + 11).text(r.years == null ? '' : iq.f1(r.years) + ' yrs'); }); });
});

// ---------------- Benchmark table with inline bars ----------------
dash.draw('iq-t-bench', (tb) => {
  const H = iq.head(); if (!H) { tb.replaceChildren(); return; }
  tb.replaceChildren();
  iq.ind.forEach(([k, lab, u]) => { const tr = document.createElement('tr'), mx = d3.max(H, (r) => r[k]) || 1;
    const th = document.createElement('td'); th.className = 'iq-bl'; th.textContent = lab; tr.appendChild(th);
    pv.P.forEach((p) => { const r = iq.row(H, p), td = document.createElement('td'); td.className = 'iq-bc' + (p === 'Balochistan' ? ' b' : '');
      const v = document.createElement('span'); v.className = 'iq-bv2'; v.textContent = iq.short(r[k], u);
      const st = r[k + '_st'] || 'Not available'; v.title = st;
      const bar = document.createElement('i'); bar.className = 'iq-bar'; bar.style.setProperty('--w', r[k] == null ? '0%' : Math.max(2, r[k] / mx * 100) + '%'); bar.style.setProperty('--c', pv.col[p]);
      const s = document.createElement('small'); s.className = 'iq-bst ' + st.replace(/\s+/g, '-'); s.textContent = st === 'Not available' ? '' : st[0];
      td.append(v, s, bar); tr.appendChild(td); });
    const rk = iq.rank(H, k, 'Balochistan'), td = document.createElement('td'); td.className = 'iq-rk'; td.textContent = rk.pos ? `${iq.ord(rk.pos)} of ${rk.n}` : 'n/a'; tr.appendChild(td);
    tb.appendChild(tr); });
});

// ---------------- Strategic insights (written from the figures) ----------------
iq.facts = (H) => {
  const b = iq.row(H, 'Balochistan'), oth = H.filter((r) => r.province !== 'Balochistan');
  const rng = (k, u) => { const v = oth.filter((r) => r[k] != null).map((r) => r[k]); return v.length ? `${iq.fmt(d3.min(v), u)} to ${iq.fmt(d3.max(v), u)}` : 'n/a'; };
  const pos = (k) => iq.rank(H, k, 'Balochistan'), word = (k, hiWord, loWord) => { const r = pos(k); return r.pos === 1 ? `the ${hiWord} of the four` : r.pos === r.n ? `the ${loWord} of the four` : `${iq.ord(r.pos)} highest of ${r.n}`; };
  const areaSh = b.area / d3.sum(H, (r) => r.area || 0);
  return [
    { k: 'dev_pc', h: iq.fmt(b.dev_pc, 'PKR'), t: `of development per person in 2026-27, ${word('dev_pc', 'highest', 'lowest')} (others ${rng('dev_pc', 'PKR')}). Spread over ${Math.round(areaSh * 100)}% of the four provinces’ area, it is ${iq.fmt(b.dev_km2, 'PKR')} per sq km, ${word('dev_km2', 'highest', 'lowest')}.`, tab: 'compare' },
    { k: 'schemes_per_bn', h: pv.fmt(b.schemes_per_bn, 'dec') + ' schemes', t: `per PKR 1 Bn of allocation, ${word('schemes_per_bn', 'most', 'fewest')} (others ${rng('schemes_per_bn', 'dec')}). The median scheme costs ${iq.fmt(b.median_cost, 'PKR M')}, against ${rng('median_cost', 'PKR M')} elsewhere: the portfolio is thinly spread.`, tab: 'repeats' },
    { k: 'tf_ratio_open', h: pv.fmt(b.tf_ratio_open, 'years'), t: `of this year’s allocation is already committed in the opening throw-forward (${iq.bn(b.tf_open)}), ${word('tf_ratio_open', 'highest', 'lowest')}; others ${rng('tf_ratio_open', 'years')}. At the allocation to ongoing schemes it takes ${pv.fmt(b.clearance, 'years')} to clear.`, tab: 'completion' },
    { k: 'alloc_new_share', h: pv.fmt(b.alloc_new_share, '%'), t: `of the allocation goes to new schemes, ${word('alloc_new_share', 'highest share', 'lowest share')} (others ${rng('alloc_new_share', '%')}). Every new start adds to the throw-forward that the ongoing schemes already carry.`, tab: 'recovery' },
    { k: 'overdue_share', h: pv.fmt(b.overdue_share, '%'), t: `of ongoing schemes are older than the normal duration for their size, ${word('overdue_share', 'highest', 'lowest')} (others ${rng('overdue_share', '%')}).`, tab: 'legacy' },
    { k: 'ext_share', h: pv.fmt(b.ext_share, '%'), t: `of development is funded from foreign and federal sources, ${word('ext_share', 'highest', 'lowest')} (others ${rng('ext_share', '%')}), and development is ${pv.fmt(b.dev_own_rev, 'times')} the province’s own-source revenue.`, tab: 'funding' }
  ].map((f) => ({ ...f, st: b[f.k + '_st'] }));
};
dash.draw('iq-insights', (el) => {
  const H = iq.head(); if (!H) return px.fail(el, 'pvhead');
  el.replaceChildren();
  iq.facts(H).forEach((f, i) => { const d = document.createElement('div'); d.className = 'iq-ins';
    const n = document.createElement('span'); n.className = 'iq-ins-n'; n.textContent = String(i + 1).padStart(2, '0');
    const b = document.createElement('b'); b.textContent = f.h; pv.stTag(b, f.st);
    const p = document.createElement('p'); p.textContent = f.t;
    const a = document.createElement('button'); a.type = 'button'; a.className = 'iq-link'; a.textContent = 'See the detail →'; a.onclick = () => { iq.closeAll(); px.show(f.tab); };
    d.append(n, b, p, a); el.appendChild(d); });
});

// ---------------- Briefing drawings ----------------
dash.draw('iq-b-kpis', (el) => {
  const H = iq.head(); if (!H) return px.fail(el, 'pvhead');
  el.replaceChildren(); const b = iq.row(H, 'Balochistan');
  [['dev', 'Development outlay 2026-27', 'PKR Bn'], ['schemes', 'Schemes in the PSDP', ''], ['tf_open', 'Opening throw-forward', 'PKR Bn'], ['tf_ratio_open', 'Throw-forward ratio', 'years'], ['dev_pc', 'Development per person', 'PKR'], ['clearance', 'Funding clearance period', 'years']]
    .forEach(([k, l, u]) => { const d = document.createElement('div'); d.className = 'iq-bk'; const s = document.createElement('span'); s.textContent = l; const v = document.createElement('b'); v.textContent = iq.fmt(b[k], u);
      const st = document.createElement('small'); pv.stTag(st, b[k + '_st']); d.append(s, v, st); el.appendChild(d); });
});
dash.draw('iq-b-bars', (el) => {
  const H = iq.head(); if (!H) return px.fail(el, 'pvhead');
  const [k, lab, u] = iq.indOf(el.dataset.k), rows = H.filter((r) => r[k] != null).sort((a, b) => b[k] - a[k]);
  px.hbars(el, rows, { aria: `${lab} by province`, label: (r) => pv.short[r.province], value: (r) => r[k], valText: (r) => iq.fmt(r[k], u), color: (r) => pv.col[r.province], tip: (r) => `${r.province} · ${lab}: ${iq.fmt(r[k], u)} (${r[k + '_st']})` });
});
dash.draw('iq-b-risk', (el) => {
  const reg = px.ok('register'); if (!reg) return px.fail(el, 'register');
  const on = reg.filter((r) => r.status === 'Ongoing'), cls = [['Red', 'Red: act now'], ['Orange', 'Orange: high risk'], ['Yellow', 'Yellow: watch'], ['Green', 'Green: on track'], ['Grey', 'Grey: not assessable']];
  const rows = cls.map(([c, l]) => { const v = on.filter((r) => r.risk === c); return { c, l, n: v.length, tf: d3.sum(v, (r) => r.throw_fwd_m || 0) / 1000 }; });
  px.hbars(el, rows, { aria: 'Ongoing Balochistan schemes by risk class', label: (r) => r.l, value: (r) => r.n, valText: (r) => `${iq.f0(r.n)} schemes · ${iq.bn(r.tf)} still needed`, tip: (r) => `${r.l}: ${iq.f0(r.n)} ongoing schemes`, color: (r) => px.colors[r.c] });
});
dash.draw('iq-b-pol', (el) => {
  const s = px.ok('pvpolsum'); if (!s) return px.fail(el, 'pvpolsum');
  el.replaceChildren(); const r = s[0];
  [['Throw-forward in ' + pv.fy(5), iq.bn(r.tf_5), 'business as usual ' + iq.bn(r.bau_5)], ['Throw-forward ratio in ' + pv.fy(5), pv.fmt(r.ratio_5, 'years'), 'business as usual ' + pv.fmt(r.bau_ratio_5, 'years')],
    ['Ratio reaches 3 years or less', r.target_fy || 'not within 10 years', 'business as usual ' + (r.bau_target_fy || 'not within 10 years')], ['Existing schemes funded to completion within 5 years', iq.f0(r.closes_5), 'business as usual ' + iq.f0(r.bau_closes_5)]]
    .forEach(([l, v, c]) => { const d = document.createElement('div'); d.className = 'iq-bk'; const a = document.createElement('span'); a.textContent = l; const b = document.createElement('b'); b.textContent = v; const cc = document.createElement('small'); cc.textContent = c; d.append(a, b, cc); el.appendChild(d); });
});

// ---------------- Development Intelligence: answers written from the dashboard's own figures (no AI model) ----------------
iq.log = [];
iq.answer = (q) => {
  const H = iq.head(), reg = px.ok('register') || [], t = iq.esc(q), b = H ? iq.row(H, 'Balochistan') : {};
  const out = { h: '', p: [], li: [], tab: null, tabL: '', src: [], next: [] };
  if (!H) { out.h = 'The figures are still loading.'; return out; }
  const has = (...w) => w.some((x) => new RegExp('(^|[^a-z])' + x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).test(t));
  const prov = pv.P.find((p) => p !== 'Balochistan' && (t.includes(p.toLowerCase()) || (p === 'Khyber Pakhtunkhwa' && /\bkp\b|kpk|khyber/.test(t))));
  const id = (q.match(/Z\d{4}\.\d{3,4}/i) || [])[0];
  const dist = Array.from(new Set(reg.map((r) => r.district))).filter((d) => d && d.length > 2 && !['Provincial', 'Unspecified', 'Outside Balochistan'].includes(d)).find((d) => new RegExp('(^|[^a-z])' + d.toLowerCase() + '($|[^a-z])').test(t));
  const on27 = reg.filter((r) => r.status === 'Ongoing');
  if (id) { const r = reg.find((x) => x.id.toUpperCase() === id.toUpperCase());
    if (!r) { out.h = `No scheme with Project ID ${id} is in the 2024-25 to 2026-27 books.`; return out; }
    out.h = `${r.id}: ${r.title}`; out.p.push(`${r.district} · ${r.dept} · ${r.status}. Risk class ${r.risk}; first appeared ${r.first_fy}, age ${r.age == null ? 'n/a' : r.age + ' years'}.`);
    out.li.push(`Approved cost (latest book): PKR ${iq.f1(r.cost_latest)} M; spent to date PKR ${iq.f1(r.exp_latest)} M; still needed PKR ${iq.f1(r.throw_fwd_m)} M.`, `2026-27 allocation: PKR ${iq.f1(r.alloc_2627)} M. Forecast: ${r.forecast_bucket || 'n/a'}.`, `Probable cause: ${r.probable_cause || 'none identified'} (${r.cause_basis || 'n/a'}).`);
    out.tab = 'profile'; out.tabL = 'Open the scheme profile'; out.next = ['Which schemes are most at risk?', 'How old are the ongoing schemes?']; out.run = () => px.open(r.id); out.src.push('Balochistan PSDP books 2024-25 to 2026-27'); return out; }
  if (dist) { const v = reg.filter((r) => r.district === dist), o = v.filter((r) => r.status === 'Ongoing');
    out.h = `${dist}: ${iq.f0(v.length)} schemes across the three books`; out.p.push(`${iq.f0(o.length)} are ongoing in 2026-27, with ${iq.bn(d3.sum(o, (r) => r.throw_fwd_m || 0) / 1000)} still needed and ${iq.bn(d3.sum(o, (r) => r.alloc_2627 || 0) / 1000)} allocated this year.`);
    out.li.push(`${iq.f0(o.filter((r) => r.risk === 'Red' || r.risk === 'Orange').length)} ongoing schemes are Red or Orange.`, `${iq.f0(o.filter((r) => r.age > 5).length)} ongoing schemes are more than five years old.`);
    out.tab = 'problems'; out.tabL = `Filter the register to ${dist}`; out.next = ['Which districts carry the most unfunded cost?', 'Which schemes are most at risk?']; out.run = () => { dash.setParams({ district: dist }); px.show('problems'); }; out.src.push('Balochistan PSDP books 2024-25 to 2026-27'); return out; }
  const cmpRows = (p) => [['dev', 'Development outlay', 'PKR Bn'], ['dev_pc', 'Development per person', 'PKR'], ['tf_open', 'Opening throw-forward', 'PKR Bn'], ['tf_ratio_open', 'Throw-forward ratio', 'years'], ['schemes', 'Schemes', ''], ['median_cost', 'Median scheme cost', 'PKR M'], ['util_2526', 'Utilisation 2025-26', '%']]
    .map(([k, l, u]) => `${l}: Balochistan ${iq.fmt(b[k], u)} (${b[k + '_st']}) · ${pv.short[p]} ${iq.fmt(iq.row(H, p)[k], u)} (${iq.row(H, p)[k + '_st']})`);
  if (prov || has('compare', 'other province', 'provinces', 'rank')) {
    if (prov) { out.h = `Balochistan and ${prov}, 2026-27`; out.li = cmpRows(prov); }
    else { out.h = 'Where Balochistan stands among the four provinces'; out.li = iq.facts(H).map((f) => `${f.h} ${f.t}`); }
    out.tab = 'compare'; out.tabL = 'Open Balochistan vs provinces'; out.next = pv.P.filter((x) => x !== 'Balochistan' && x !== prov).map((x) => `How does Balochistan compare with ${x}?`); out.run = () => { if (prov) dash.setParams({ iqp: prov }); px.show('compare'); }; out.src.push('Provincial budget documents and scheme books 2026-27 (statuses as shown)'); return out; }
  if (has('throw', 'backlog', 'tf', 'commit', 'clear')) { const f = iq.facts(H)[2];
    out.h = `Opening throw-forward: ${iq.bn(b.tf_open)}`; out.p.push(`${f.h} ${f.t}`);
    out.li.push(`After the 2026-27 allocation, ${iq.bn(b.tf_close)} remains (${b.tf_close_st}).`, `${pv.fmt(b.alloc_new_share, '%')} of this year’s allocation goes to new schemes, which add their own future costs.`, `Federal PSDP projects in Balochistan carry a further ${iq.bn(b.fed_tf)} of throw-forward (${b.fed_tf_st}).`);
    out.tab = 'completion'; out.tabL = 'Open Age & completion'; out.next = ['What does the policy package achieve?', 'How many schemes are on token allocation?', 'How does Balochistan compare with Punjab?']; out.src.push('PSDP Balochistan 2026-27; federal PSDP 2026-27'); return out; }
  if (has('risk', 'problem', 'red', 'critical', 'stall', 'fail')) { const red = on27.filter((r) => r.risk === 'Red'), or = on27.filter((r) => r.risk === 'Orange');
    out.h = `${iq.f0(red.length + or.length)} ongoing schemes are Red or Orange`; out.p.push(`${iq.f0(red.length)} Red and ${iq.f0(or.length)} Orange of ${iq.f0(on27.length)} ongoing schemes, needing ${iq.bn(d3.sum(red.concat(or), (r) => r.throw_fwd_m || 0) / 1000)} to finish.`);
    red.slice().sort((a, c) => (c.throw_fwd_m || 0) - (a.throw_fwd_m || 0)).slice(0, 5).forEach((r) => out.li.push(`${r.id} · ${r.title.slice(0, 70)}${r.title.length > 70 ? '…' : ''} · ${r.district} · PKR ${iq.f0(r.throw_fwd_m)} M still needed`));
    out.tab = 'problems'; out.tabL = 'Open Problematic schemes'; out.next = ['Which districts carry the most unfunded cost?', 'How old are the ongoing schemes?', 'Why is Balochistan’s throw-forward so high?']; out.src.push('Balochistan PSDP books; risk classes as defined on the Problematic schemes tab'); return out; }
  if (has('district', 'where', 'place', 'location')) { const g = d3.rollups(on27.filter((r) => !['Provincial', 'Unspecified', 'Outside Balochistan'].includes(r.district)), (v) => ({ n: v.length, tf: d3.sum(v, (r) => r.throw_fwd_m || 0) / 1000 }), (r) => r.district).sort((a, c) => c[1].tf - a[1].tf);
    out.h = 'Districts carrying the most unfunded cost'; out.p.push('Ongoing schemes in 2026-27, by money still needed to finish them (province-wide schemes left out).');
    g.slice(0, 6).forEach(([d, v]) => out.li.push(`${d}: ${iq.bn(v.tf)} across ${iq.f0(v.n)} schemes`)); out.tab = 'places'; out.tabL = 'Open Districts & departments'; out.next = ['Tell me about Quetta', 'Tell me about Gwadar', 'Which schemes are most at risk?']; out.src.push('Balochistan PSDP 2026-27'); return out; }
  if (has('policy', 'package', 'simulat', 'reform', 'reduce', 'future', 'fix')) { const s = (px.ok('pvpolsum') || [])[0];
    if (s) { out.h = `With the current policy package, throw-forward in ${pv.fy(5)} is ${iq.bn(s.tf_5)}`; out.p.push(`Business as usual reaches ${iq.bn(s.bau_5)}. The ratio falls to ${pv.fmt(s.ratio_5, 'years')} (business as usual ${pv.fmt(s.bau_ratio_5, 'years')}).`);
      out.li.push(`Ratio reaches 3 years or less: ${s.target_fy || 'not within 10 years'} (business as usual: ${s.bau_target_fy || 'not within 10 years'}).`, `Existing schemes funded to completion within five years: ${iq.f0(s.closes_5)} (business as usual ${iq.f0(s.bau_closes_5)}).`, 'These are model results from the levers set on the Recovery tab, not forecasts.'); }
    out.tab = 'recovery'; out.tabL = 'Open the policy simulator'; out.next = ['Why is Balochistan’s throw-forward so high?', 'How many schemes are on token allocation?']; out.src.push('Policy simulator on the Recovery & simulator tab'); return out; }
  if (has('token', 'thin', 'fragment', 'small', 'spread')) { const f = iq.facts(H)[1];
    out.h = `${iq.f0(b.token)} schemes are on token allocation`; out.p.push(`They receive 3.1% or less of their cost this year (${b.token_st}). ${f.h} ${f.t}`); out.tab = 'funding'; out.tabL = 'Open Continuous funding'; out.src.push('PSDP Balochistan 2026-27; four provincial ADPs 2026-27'); out.next = ['What does the policy package achieve?', 'How old are the ongoing schemes?']; return out; }
  if (has('person', 'capita', 'per head', 'population', 'spend')) { const f = iq.facts(H)[0];
    out.h = `${f.h} of development per person`; out.p.push(f.t); out.tab = 'compare'; out.tabL = 'Open Balochistan vs provinces'; out.src.push('Provincial budgets 2026-27; Census 2023'); out.next = ['What is Balochistan’s development budget for 2026-27?', 'Where does Balochistan rank among the provinces?']; return out; }
  if (has('budget', 'outlay', 'adp', 'psdp size', 'how much money', 'development budget')) {
    out.h = `Development outlay 2026-27: ${iq.bn(b.dev)} (${b.dev_st})`; out.p.push(`${pv.fmt(b.dev_share, '%')} of a total provincial budget of ${iq.bn(b.budget)} (${b.budget_st}).`);
    out.li.push(`From provincial resources: ${iq.bn(b.dev_own)} (${b.dev_own_st}); foreign and federal funding: ${iq.bn(b.dev_ext)} (${b.dev_ext_st}).`, `Against the 2025-26 budget of ${iq.bn(b.dev_prev)}: ${b.dev_yoy > 0 ? '+' : ''}${pv.fmt(b.dev_yoy, '%')}.`, `Per person: ${iq.fmt(b.dev_pc, 'PKR')}; own-source revenue target ${iq.bn(b.own_rev)} (${b.own_rev_st}).`);
    out.tab = 'funding'; out.tabL = 'Open Continuous funding'; out.src.push('Balochistan budget 2026-27 as reported; PSDP Balochistan 2026-27'); out.next = ['How much development is there per person?', 'How does Balochistan compare with Punjab?', 'Why is Balochistan’s throw-forward so high?']; return out; }
  if (has('duplicate', 'repeat', 'same scheme')) { const d = reg.filter((r) => r.in_2627 === 1 && (r.dup_class || '').startsWith('Potential duplicate'));
    out.h = `${iq.f0(d.length)} schemes in the 2026-27 book look like potential duplicates`; out.p.push('They share location and scope with another scheme. These are leads to check, not findings.'); out.tab = 'repeats'; out.tabL = 'Open Repeats & duplicates'; out.next = ['Which schemes are most at risk?', 'How old are the ongoing schemes?']; out.src.push('Balochistan PSDP books'); return out; }
  if (has('old', 'legacy', 'age', 'oldest', 'year')) { const o = on27.filter((r) => r.age > 10);
    out.h = `${iq.f0(o.length)} ongoing schemes are more than ten years old`; out.p.push(`They still need ${iq.bn(d3.sum(o, (r) => r.throw_fwd_m || 0) / 1000)}. ${pv.fmt(b.overdue_share, '%')} of ongoing schemes are past the normal duration for their size.`); out.tab = 'legacy'; out.tabL = 'Open Legacy schemes'; out.next = ['Which schemes are most at risk?', 'How many potential duplicates are there?']; out.src.push('Balochistan PSDP books'); return out; }
  out.h = 'I can answer from the dashboard’s figures on these topics'; out.li = ['Throw-forward and how long it takes to clear', 'Risk: Red and Orange schemes', 'Districts, or a district by name (e.g. “Quetta”)', 'A scheme by Project ID (e.g. “Z2019.2101”)', 'Comparison with Punjab, Sindh or KP', 'The policy package', 'Token allocations, duplicates, old schemes'];
  out.p.push('Try one of the questions below, or press Ctrl+K to jump to a page, scheme or district.'); out.next = ['Why is Balochistan’s throw-forward so high?', 'Which schemes are most at risk?', 'How does Balochistan compare with Punjab?']; return out;
};
dash.draw('iq-ai-log', (el) => {
  el.replaceChildren();
  iq.log.forEach((e, i) => { const a = iq.answer(e.q);
    const q = document.createElement('p'); q.className = 'iq-q'; q.textContent = e.q;
    const d = document.createElement('div'); d.className = 'iq-a'; const h = document.createElement('h4'); h.textContent = a.h; d.appendChild(h);
    a.p.forEach((t) => { const p = document.createElement('p'); p.textContent = t; d.appendChild(p); });
    if (a.li.length) { const ul = document.createElement('ul'); a.li.forEach((t) => { const li = document.createElement('li'); li.textContent = t; ul.appendChild(li); }); d.appendChild(ul); }
    if (a.tab) { const bt = document.createElement('button'); bt.type = 'button'; bt.className = 'iq-link'; bt.textContent = a.tabL + ' →'; bt.onclick = () => { iq.closeAll(); (a.run || (() => px.show(a.tab)))(); }; d.appendChild(bt); }
    if (a.src.length) { const s = document.createElement('small'); s.textContent = 'Based on: ' + a.src.join('; '); d.appendChild(s); }
    if (a.next && a.next.length && i === iq.log.length - 1) { const w = document.createElement('div'); w.className = 'iq-next';
      const l = document.createElement('span'); l.textContent = 'Ask next'; w.appendChild(l);
      a.next.slice(0, 3).forEach((t) => { const bt = document.createElement('button'); bt.type = 'button'; bt.className = 'iq-sugg'; bt.textContent = t; bt.onclick = () => iq.ask(t); w.appendChild(bt); }); d.appendChild(w); }
    el.append(q, d); });
});

// ---------------- Command search (Ctrl/⌘ + K) ----------------
iq.kItems = []; iq.kOn = 0;
dash.draw('iq-k-list', (el) => {
  el.replaceChildren();
  const inp = document.getElementById('iq-k-q'), q = iq.esc(inp ? inp.value : '').trim(), reg = px.ok('register') || [];
  const score = (s) => { s = iq.esc(s); return !q ? 1 : s.startsWith(q) ? 3 : s.includes(' ' + q) ? 2 : s.includes(q) ? 1 : 0; };
  const groups = [];
  const add = (g, items) => { const v = items.map((it) => ({ ...it, s: score(it.l) + (it.k ? score(it.k) : 0) })).filter((it) => it.s > 0).sort((a, b) => b.s - a.s); if (v.length) groups.push([g, v]); };
  add('Pages', Array.from(document.querySelectorAll('.px-tab')).map((b) => ({ l: b.textContent.trim(), run: () => px.show(b.dataset.tab) })));
  add('Actions', [{ l: 'Open the leadership briefing', k: 'presentation slides', run: () => iq.openBrief() }, { l: 'Ask the data', k: 'assistant question development intelligence', run: () => iq.openAi() },
    { l: iq.dark() ? 'Switch to light theme' : 'Switch to dark theme', k: 'theme mode', run: () => dash.setParams({ theme: iq.dark() ? 'light' : 'dark' }) }, { l: 'Collapse or expand the sidebar', k: 'menu navigation', run: () => iq.toggleSide() }]);
  add('Provinces', pv.P.map((p) => ({ l: p, k: 'province compare', run: () => { dash.setParams({ iqp: p }); px.show('compare'); } })));
  if (q.length >= 2) {
    const dist = Array.from(new Set(reg.map((r) => r.district))).filter(Boolean).sort();
    add('Districts', dist.map((d) => ({ l: d, k: 'district', run: () => { dash.setParams({ district: d }); px.show('problems'); } })).slice(0, 60));
    const sec = Array.from(new Set(reg.map((r) => r.sector))).filter(Boolean).sort();
    add('Sectors', sec.map((d) => ({ l: d, k: 'sector', run: () => { dash.setParams({ sector: d }); px.show('problems'); } })));
    const hits = []; for (const r of reg) { const s = iq.esc(r.id).startsWith(q) ? 3 : iq.esc(r.title).includes(q) ? 1 : 0; if (s) hits.push({ l: `${r.id} · ${r.title}`, d: r.district, run: () => px.open(r.id), s0: s }); if (hits.length > 400) break; }
    hits.sort((a, b) => b.s0 - a.s0); add('Schemes', hits.slice(0, 8));
  }
  iq.kItems = []; let n = 0;
  groups.forEach(([g, v]) => { const h = document.createElement('li'); h.className = 'iq-kg'; h.setAttribute('role', 'presentation'); h.textContent = g; el.appendChild(h);
    v.slice(0, g === 'Pages' ? 12 : 6).forEach((it) => { const li = document.createElement('li'); li.className = 'iq-ki'; li.setAttribute('role', 'option'); li.id = 'iq-k-' + n; li.dataset.i = n;
      const s = document.createElement('span'); s.textContent = it.l; li.appendChild(s); if (it.d) { const d = document.createElement('small'); d.textContent = it.d; li.appendChild(d); }
      const i = n; li.onclick = () => iq.kRun(i); li.onmousemove = () => iq.kSet(i); el.appendChild(li); iq.kItems.push(it); n++; }); });
  if (!n) { const li = document.createElement('li'); li.className = 'iq-kg'; li.textContent = 'Nothing matches. Try a district, sector, Project ID or page name.'; el.appendChild(li); }
  iq.kSet(0);
});
iq.kSet = (i) => { iq.kOn = Math.max(0, Math.min(i, iq.kItems.length - 1));
  document.querySelectorAll('.iq-ki').forEach((li) => { const on = Number(li.dataset.i) === iq.kOn; li.classList.toggle('on', on); li.setAttribute('aria-selected', on ? 'true' : 'false'); if (on && li.scrollIntoView) li.scrollIntoView({ block: 'nearest' }); });
  document.querySelectorAll('#iq-k-q').forEach((inp) => inp.setAttribute('aria-activedescendant', 'iq-k-' + iq.kOn)); };
iq.kRun = (i) => { const it = iq.kItems[i]; if (!it) return; iq.closeAll(); it.run(); };

// ---------------- Opening and closing the overlays (listeners only: they set open, hidden, checked, class and aria) ----------------
iq.dlg = (id) => document.getElementById(id);
iq.openK = () => { const d = iq.dlg('iq-k'); if (!d) return; const i = iq.dlg('iq-k-q'); if (i) i.value = ''; if (!d.open) d.showModal(); dash.draw('iq-k-list'); if (i) i.focus(); };
iq.aiSync = () => { const d = iq.dlg('iq-ai'), on = !!(d && d.open); document.querySelectorAll('#iq-fab').forEach((f) => { f.setAttribute('aria-expanded', on ? 'true' : 'false'); f.classList.toggle('on', on); }); };
iq.openAi = () => { const d = iq.dlg('iq-ai'); if (!d) return; if (!d.open) d.show(); iq.aiSync(); const i = iq.dlg('iq-ai-q'); if (i) i.focus(); };
iq.closeAi = () => { const d = iq.dlg('iq-ai'); if (d && d.open) d.close(); iq.aiSync(); };
iq.toggleAi = () => { const d = iq.dlg('iq-ai'); if (d && d.open) iq.closeAi(); else iq.openAi(); };
iq.ask = (q) => { q = String(q || '').trim(); if (!q) return; iq.openAi(); iq.log.push({ q }); if (iq.log.length > 20) iq.log.shift();
  document.querySelectorAll('#iq-qs').forEach((x) => { x.open = false; }); document.querySelectorAll('#iq-ai').forEach((x) => x.classList.add('has-log'));
  dash.draw('iq-ai-log');
  const bd = document.querySelector('.iq-ai-body'); if (bd) requestAnimationFrame(() => { const qs = bd.querySelectorAll('.iq-q'); const last = qs[qs.length - 1]; if (last && last.scrollIntoView) last.scrollIntoView({ block: 'start', behavior: iq.RM() ? 'auto' : 'smooth' }); }); };
iq.clearAi = () => { iq.log = []; dash.draw('iq-ai-log'); document.querySelectorAll('#iq-qs').forEach((x) => { x.open = true; }); document.querySelectorAll('#iq-ai').forEach((x) => x.classList.remove('has-log')); };
iq.slide = 1;
// Slides skipped for the chosen year / province (no data in the sources) carry data-skip
iq.active = () => Array.from(document.querySelectorAll('.iq-slide')).filter((s) => !s.dataset.skip);
iq.go = (n) => { const all = document.querySelectorAll('.iq-slide'), S = iq.active(); if (!S.length) return; iq.slide = Math.max(1, Math.min(S.length, n));
  all.forEach((s) => { s.hidden = s !== S[iq.slide - 1]; });
  const nav = document.querySelector('.iq-dots');
  if (nav && nav.children.length !== S.length) nav.replaceChildren(...S.map((s, i) => { const d = document.createElement('button'); d.type = 'button'; d.className = 'iq-dot'; d.setAttribute('aria-label', 'Slide ' + (i + 1)); d.addEventListener('click', () => iq.go(i + 1)); return d; }));
  document.querySelectorAll('.iq-dot').forEach((d, i) => { if (i + 1 === iq.slide) d.setAttribute('aria-current', 'step'); else d.removeAttribute('aria-current'); });
  document.querySelectorAll('#iq-b-prev').forEach((b) => { b.disabled = iq.slide === 1; }); document.querySelectorAll('#iq-b-next').forEach((b) => { b.disabled = iq.slide === S.length; });
  const cur = S[iq.slide - 1]; if (cur) cur.querySelectorAll('[data-draw]').forEach((e) => dash.draw(e.dataset.draw)); };
// Briefing setup: year, province and Balochistan filters, asked before the slides. The dashboard's own filters are
// saved when the briefing starts and put back when it closes.
iq.B_KEYS = ['fy', 'division', 'district', 'dept', 'sector', 'iqp'];
iq.present = (on) => { if (px.embed) { try { window.parent.postMessage({ psdp: 1, present: on }, '*'); } catch (e) { /* no shell */ } } };
iq.bChoice = () => { const v = (id) => (iq.dlg(id) || {}).value || '';
  return { year: v('iq-b-year'), prov: v('iq-b-prov') || 'Balochistan', division: v('iq-b-division'), district: v('iq-b-district'), dept: v('iq-b-dept'), sector: v('iq-b-sector') }; };
// Which slides have data for a choice: province figures exist for 2026-27 only; risk, policy and the year slide use the Balochistan books
iq.bSkip = (c) => { const other = c.year === '2425' || c.year === '2526', notB = c.prov !== 'all' && c.prov !== 'Balochistan';
  return { '1': other || notB, y: notB, '2': other, '3': other, '4': other, '5': other, '6': other, '7': other, '8': other || notB, '9': other || notB, '10': other }; };
iq.bFill = () => {
  const reg = px.ok('register') || [], c = iq.bChoice();
  ['division', 'district', 'dept', 'sector'].forEach((k) => { const s = iq.dlg('iq-b-' + k); if (!s) return; const cur = s.value;
    const vals = Array.from(new Set(reg.filter((r) => ['division', 'district', 'dept', 'sector'].every((j) => j === k || !c[j] || r[j] === c[j])).map((r) => r[k]).filter(Boolean))).sort();
    s.replaceChildren(new Option('All', ''), ...vals.map((x) => new Option(x, x))); s.value = vals.includes(cur) ? cur : '';
    s.disabled = c.prov !== 'all' && c.prov !== 'Balochistan'; });
  const sk = iq.bSkip(iq.bChoice()), n = Object.values(sk).filter((x) => !x).length, st = iq.dlg('iq-b-start'), note = iq.dlg('iq-b-setnote'), cc = iq.bChoice();
  const yl = { '': 'all three years', 2425: '2024-25', 2526: '2025-26', 2627: '2026-27' }[cc.year];
  if (st) st.disabled = n === 0;
  if (note) note.textContent = n === 0 ? `The sources have no ${yl} figures for ${cc.prov}: province figures exist for 2026-27 only.` :
    `${n} slides. ` + ((cc.year === '2425' || cc.year === '2526') ? 'Province comparisons, risk classes and the policy package exist for 2026-27 only, so this briefing shows the year in numbers.' : cc.prov !== 'all' && cc.prov !== 'Balochistan' ? `Scheme-level slides use the Balochistan books, so ${cc.prov} is shown in the province comparisons.` : 'Area and department filters apply to the Balochistan scheme slides; province figures are province-wide.');
};
iq.bSetup = (on) => { const b = iq.dlg('iq-brief'), s = iq.dlg('iq-b-setup'); if (!b || !s) return; s.hidden = !on; b.classList.toggle('iq-setup', on); if (on) { iq.bFill(); const y = iq.dlg('iq-b-year'); if (y) y.focus(); } };
iq.bStart = () => {
  const c = iq.bChoice(), sk = iq.bSkip(c);
  if (!iq.bPrev) { const p = dash.params(); iq.bPrev = Object.fromEntries(iq.B_KEYS.map((k) => [k, p[k] || ''])); }
  const notB = c.prov !== 'all' && c.prov !== 'Balochistan';
  dash.setParams({ fy: c.year, division: notB ? '' : c.division, district: notB ? '' : c.district, dept: notB ? '' : c.dept, sector: notB ? '' : c.sector, iqp: notB ? c.prov : 'Balochistan' });
  document.querySelectorAll('.iq-slide').forEach((s) => { if (sk[s.dataset.n]) s.dataset.skip = '1'; else delete s.dataset.skip; });
  const yl = { '': 'All years', 2425: '2024-25', 2526: '2025-26', 2627: '2026-27' }[c.year];
  const parts = [yl, c.prov === 'all' ? 'All provinces' : c.prov].concat(notB ? [] : [c.division, c.district, c.dept, c.sector].filter(Boolean));
  const sc = iq.dlg('iq-b-scope'); if (sc) sc.textContent = ' · ' + parts.join(' · ');
  iq.bSetup(false); iq.go(1); const f = iq.dlg('iq-brief').querySelector('.iq-b-stage'); if (f) f.focus();
};
iq.openBrief = () => { const b = iq.dlg('iq-brief'); if (!b) return; b.hidden = false; document.querySelectorAll('.px').forEach((p) => p.classList.add('iq-briefing')); iq.present(true);
  const p = dash.params(); const set = (id, v) => { const e = iq.dlg(id); if (e) e.value = v; };
  set('iq-b-year', p.fy || '2627'); set('iq-b-prov', 'Balochistan'); ['division', 'district', 'dept', 'sector'].forEach((k) => set('iq-b-' + k, p[k] || ''));
  iq.bSetup(true); };
iq.closeBrief = () => { const b = iq.dlg('iq-brief'); if (!b || b.hidden) return; if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen(); b.hidden = true; document.querySelectorAll('.px').forEach((p) => p.classList.remove('iq-briefing'));
  if (iq.bPrev) { dash.setParams(iq.bPrev); iq.bPrev = null; } iq.bSetup(false); iq.present(false); };
// The year in numbers (Balochistan books): one book, or the three side by side
dash.draw('iq-b-year', (el) => {
  const flt = px.ok('flt'), books = px.ok('books') || []; if (!flt) { el.textContent = '—'; return; }
  const p = dash.params(), B = [['2425', 2024, '2024-25', '2526'], ['2526', 2025, '2025-26', '2627'], ['2627', 2026, '2026-27', null]];
  const filtered = ['division', 'district', 'dept', 'sector'].some((k) => p[k]);
  const n = (x) => Number(x) || 0, bn = (m) => px.f1(m / 1000);
  const st = (b, y, nxt, lab) => { const s = flt.filter((r) => r['in_' + b] === 1), nw = s.filter((r) => r.id_year === y);
    const both = nxt ? s.filter((r) => r['in_' + nxt] === 1) : [];
    return { lab, n: s.length, nw: nw.length, alloc: s.reduce((a, r) => a + n(r['alloc_' + b]), 0), tf: s.reduce((a, r) => a + n(r['cost_' + b]) - n(r['exp_' + b]) - n(r['alloc_' + b]), 0),
      spent: nxt ? both.reduce((a, r) => a + n(r['exp_' + nxt]) - n(r['exp_' + b]), 0) : 0, pr: books.find((x) => x.book === lab) }; };
  const S = B.filter((x) => !p.fy || x[0] === p.fy).map((x) => st(x[0], x[1], x[3], x[2]));
  const e = iq.dlg('iq-b-ye'), t = iq.dlg('iq-b-yt');
  if (e) e.textContent = 'PSDP Balochistan · ' + (S.length === 1 ? S[0].lab : '2024-25 to 2026-27') + (filtered ? ' · filtered' : '');
  if (t) t.textContent = S.length === 1 ? `${S[0].lab} in numbers` : 'Three years in numbers';
  el.replaceChildren();
  if (S.length === 1) { const s = S[0], g = document.createElement('div'); g.className = 'iq-bks iq-bks4';
    const tile = (l, v, sub) => { const d = document.createElement('div'); d.className = 'iq-bk'; const a = document.createElement('span'); a.textContent = l; const b = document.createElement('b'); b.textContent = v; const c = document.createElement('small'); c.textContent = sub; d.append(a, b, c); g.appendChild(d); };
    tile('Schemes', px.f0(s.n), `${px.f0(s.nw)} new · ${px.f0(s.n - s.nw)} ongoing`);
    tile(`Allocation ${s.lab}`, 'PKR ' + bn(s.alloc) + ' Bn', !filtered && s.pr && s.pr.alloc_gob_bn != null ? `GoB ${px.f1(s.pr.alloc_gob_bn)} · FPA ${px.f1(s.pr.alloc_fpa_bn)} (printed)` : 'sum of the scheme rows');
    tile(`Throw-forward after ${s.lab}`, 'PKR ' + bn(s.tf) + ' Bn', `${s.alloc ? px.f1(s.tf / s.alloc) : '—'} years of this allocation`);
    tile(`Spent during ${s.lab}`, 'PKR ' + bn(s.spent) + ' Bn', s.lab === '2026-27' ? 'not yet reported in the books' : 'from the next book');
    el.appendChild(g); return; }
  const tb = document.createElement('table'); tb.className = 'iq-b-ytab'; // a plain slide table, not a searchable grid
  tb.innerHTML = '<thead><tr><th></th>' + S.map((s) => `<th class="n">${s.lab}</th>`).join('') + '</tr></thead>';
  const body = tb.createTBody(), row = (l, f) => { const tr = body.insertRow(); tr.insertCell().textContent = l; S.forEach((s) => { const c = tr.insertCell(); c.className = 'n'; c.textContent = f(s); }); };
  row('Schemes', (s) => px.f0(s.n)); row('New / ongoing', (s) => `${px.f0(s.nw)} / ${px.f0(s.n - s.nw)}`); row('Allocation (PKR Bn)', (s) => bn(s.alloc));
  row('Spent during the year (PKR Bn)', (s) => (s.lab === '2026-27' ? '0.0 (not yet reported)' : bn(s.spent))); row('Throw-forward after the year (PKR Bn)', (s) => bn(s.tf));
  row('Years of throw-forward at that allocation', (s) => (s.alloc ? px.f1(s.tf / s.alloc) : '—'));
  el.appendChild(tb);
});
iq.closeAll = () => { const k = iq.dlg('iq-k'); if (k && k.open) k.close(); iq.closeBrief(); };
iq.mobile = () => window.matchMedia && matchMedia('(max-width: 900px)').matches;
iq.toggleSide = () => { const c = iq.dlg(iq.mobile() ? 'iq-nav' : 'iq-side'); if (c) c.checked = !c.checked; };
document.querySelectorAll('.px-tab').forEach((b) => b.addEventListener('click', () => { const n = iq.dlg('iq-nav'); if (n) n.checked = false; }));

document.querySelectorAll('#iq-open-k').forEach((b) => b.addEventListener('click', iq.openK));
document.querySelectorAll('#iq-open-ai').forEach((b) => b.addEventListener('click', iq.openAi));
document.querySelectorAll('#iq-fab').forEach((b) => b.addEventListener('click', iq.toggleAi));
document.querySelectorAll('#iq-ai-clear').forEach((b) => b.addEventListener('click', iq.clearAi));
document.querySelectorAll('#iq-ai').forEach((d) => d.addEventListener('close', iq.aiSync));
document.querySelectorAll('#iq-open-b').forEach((b) => b.addEventListener('click', iq.openBrief));
document.querySelectorAll('.iq-close').forEach((b) => b.addEventListener('click', () => { const d = b.closest('dialog'); if (d) d.close(); iq.aiSync(); }));
document.querySelectorAll('dialog.iq-dlg').forEach((d) => d.addEventListener('click', (e) => { if (e.target === d) d.close(); }));
document.querySelectorAll('#iq-k-q').forEach((inp) => {
  inp.addEventListener('input', () => dash.draw('iq-k-list'));
  inp.addEventListener('keydown', (e) => { if (e.key === 'ArrowDown') { e.preventDefault(); iq.kSet(iq.kOn + 1); } else if (e.key === 'ArrowUp') { e.preventDefault(); iq.kSet(iq.kOn - 1); } else if (e.key === 'Enter') { e.preventDefault(); iq.kRun(iq.kOn); } });
});
document.querySelectorAll('#iq-ai-f').forEach((f) => f.addEventListener('submit', (e) => { e.preventDefault(); const i = iq.dlg('iq-ai-q'); if (i) { iq.ask(i.value); i.value = ''; } }));
document.querySelectorAll('.iq-sugg').forEach((b) => b.addEventListener('click', () => iq.ask(b.textContent)));
document.querySelectorAll('#iq-b-prev').forEach((b) => b.addEventListener('click', () => iq.go(iq.slide - 1)));
document.querySelectorAll('#iq-b-next').forEach((b) => b.addEventListener('click', () => iq.go(iq.slide + 1)));
document.querySelectorAll('.iq-dot').forEach((d, i) => d.addEventListener('click', () => iq.go(i + 1)));
document.querySelectorAll('#iq-b-close').forEach((b) => b.addEventListener('click', iq.closeBrief));
document.querySelectorAll('#iq-b-set').forEach((b) => b.addEventListener('click', () => iq.bSetup(true)));
document.querySelectorAll('#iq-b-start').forEach((b) => b.addEventListener('click', iq.bStart));
document.querySelectorAll('#iq-b-cancel').forEach((b) => b.addEventListener('click', () => { if (iq.active().length && iq.bPrev) iq.bSetup(false); else iq.closeBrief(); }));
document.querySelectorAll('#iq-b-setup select').forEach((s) => s.addEventListener('change', iq.bFill));
document.querySelectorAll('#iq-b-fs').forEach((b) => b.addEventListener('click', () => { const el = iq.dlg('iq-brief'); if (!el) return; if (document.fullscreenElement) document.exitFullscreen(); else if (el.requestFullscreen) el.requestFullscreen().catch(() => {}); }));
document.querySelectorAll('#iq-ind button').forEach((b) => b.addEventListener('click', () => dash.setParams({ iqind: b.dataset.ind })));
document.addEventListener('keydown', (e) => {
  const typing = /^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || '');
  if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) { e.preventDefault(); iq.openK(); return; }
  const br = iq.dlg('iq-brief');
  if (br && !br.hidden) {
    if (br.classList.contains('iq-setup')) { if (e.key === 'Escape') iq.closeBrief(); return; } // setup form: keys go to the form
    if (['ArrowRight', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); iq.go(iq.slide + 1); }
    else if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); iq.go(iq.slide - 1); }
    else if (e.key === 'Home') iq.go(1); else if (e.key === 'End') iq.go(99);
    else if (e.key === 'Escape' && !document.fullscreenElement) iq.closeBrief();
    else if ((e.key === 'f' || e.key === 'F') && !typing) { const fs = iq.dlg('iq-b-fs'); if (fs) fs.click(); }
    return;
  }
  if (e.key === 'Escape') { const d = iq.dlg('iq-ai'); if (d && d.open) { iq.closeAi(); const f = iq.dlg('iq-fab'); if (f) f.focus(); return; } const n = iq.dlg('iq-nav'); if (n && n.checked) { n.checked = false; return; } }
  if (!typing && e.key === '[') { e.preventDefault(); iq.toggleSide(); }
});
dash.onData(() => {
  const p = dash.params();
  document.querySelectorAll('#iq-ind button').forEach((b) => { const on = b.dataset.ind === (p.iqind || 'dev_pc'); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
});

// Greeting and date for the overview hero (the viewer's clock decides them, so they are drawings)
dash.draw('iq-greet', (el) => { const h = new Date().getHours(); el.textContent = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; });
dash.draw('iq-today', (el) => { el.textContent = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); });
document.querySelectorAll('[data-iq]').forEach((b) => b.addEventListener('click', () => { const k = b.dataset.iq; if (k === 'brief') iq.openBrief(); else if (k === 'ai') iq.openAi(); else if (k === 'k') iq.openK(); else if (k) px.show(k); }));
