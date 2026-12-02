// ---------------- map ----------------
dc.MODES = [['bubbles', 'Proportional'], ['choro', 'Choropleth'], ['heat', 'Heatmap'], ['towers', '3D towers'], ['clusters', 'Clusters'], ['liability', 'Liability'], ['equity', 'Equity'], ['risk', 'Risk'], ['sat', 'Satellite']];
dash.draw('dc-tools', (el) => {
  el.replaceChildren(); const lv = dc.level(); let m = dc.p().dcm || 'bubbles';
  if (lv === 'nation' && m !== 'towers') m = 'choro'; if (lv === 'province' && !['towers', 'choro'].includes(m)) m = 'choro'; if (lv !== 'nation' && lv !== 'province' && m === 'choro') m = 'bubbles';
  dc.MODES.forEach(([k, l]) => {
    const b = dc.btn('dc-mode' + (m === k ? ' on' : ''), l, k === 'sat' ? null : () => dash.setParams({ dcm: k, ...(dc.modeLayer[k] ? { dcl: dc.modeLayer[k] } : {}) }));
    b.setAttribute('aria-pressed', String(m === k));
    if (k === 'sat') { b.disabled = true; b.title = 'Not available: no authorised satellite or terrain imagery service is connected to this dashboard. Imagery would not show project progress either.'; }
    if (k === 'choro' && lv !== 'nation') b.title = 'District boundaries are not loaded, so the choropleth works at province level (Pakistan view).';
    el.append(b);
  });
});
dc.view = { key: null, t: null };
dash.draw('dc-map', (el) => {
  const geo = px.ok('pkmap'), H0 = px.ok('pvhead'), flt = px.ok('flt'), pts = dc.pts();
  if (!geo || !H0 || !flt || !pts.length) return px.fail(el, !geo ? 'pkmap' : !H0 ? 'pvhead' : !flt ? 'flt' : 'districts');
  try { dc.drawMap(el, iq.geo(dc.arr(geo)), H0); } catch (e) { el.replaceChildren(dc.el('p', 'px-note', 'The map could not be drawn here. The figures are in the panels and the dock.')); }
});
dc.drawMap = (el, feats0, H0) => {
  el.replaceChildren();
  const p = dc.p(), lv = dc.level(), pr = dc.prov(); let m = p.dcm || 'bubbles';
  const W = Math.max(320, el.clientWidth || 700), H = Math.max(360, el.clientHeight || 560);
  const fc = { type: 'FeatureCollection', features: feats0 }, isP = (d) => d.properties.kind === 'province';
  const notes = [];
  if (m === 'choro' && lv !== 'nation') { notes.push('District boundaries are not loaded, so a choropleth is shown at province level only (Pakistan view). Showing proportional symbols.'); m = 'bubbles'; }
  const national = lv === 'nation' || lv === 'province';
  if (national && !['choro', 'towers', 'bubbles'].includes(m)) { notes.push('At province level the map shows a choropleth; this mode works inside Balochistan, where district data are loaded.'); m = 'choro'; }
  if (lv === 'nation' && m === 'bubbles') m = 'choro';
  if (m === 'towers') return dc.drawTowers(el, feats0, H0, W, H, notes);
  const proj = d3.geoMercator().fitExtent([[10, 10], [W - 10, H - 10]], fc), path = d3.geoPath(proj);
  el.classList.remove(...Array.from(el.classList).filter((c) => c.startsWith('dc-mode-'))); el.classList.add('dc-mode-' + m);
  const svg = d3.select(el).append('svg').attr('class', 'dc-svg').attr('viewBox', `0 0 ${W} ${H}`).attr('width', W).attr('height', H).attr('role', 'img')
    .attr('aria-label', `Map of ${dc.name()}: ${m === 'choro' ? 'provinces coloured by ' + iq.indOf(p.dcn || 'dev')[1] : dc.lay(dc.layerKey())[1] + ' at district headquarters'}. The same figures are in the dock tables.`);
  const defs = svg.append('defs'), uid = 'dc' + (++iq.uid);
  const dp = defs.append('pattern').attr('id', uid + 'd').attr('width', 7).attr('height', 7).attr('patternUnits', 'userSpaceOnUse').attr('patternTransform', 'rotate(-45)');
  dp.append('rect').attr('width', 7).attr('height', 7).attr('class', 'iq-disp-bg'); dp.append('line').attr('x1', 0).attr('y1', 0).attr('x2', 0).attr('y2', 7).attr('class', 'iq-disp-ln');
  defs.append('pattern').attr('id', uid + 'h').attr('width', 6).attr('height', 6).attr('patternUnits', 'userSpaceOnUse').attr('patternTransform', 'rotate(45)').append('line').attr('x1', 0).attr('y1', 0).attr('x2', 0).attr('y2', 6).attr('class', 'iq-hatch');
  const grid = svg.append('g').attr('class', 'dc-grid');
  for (let x = 0; x < W; x += 48) grid.append('line').attr('x1', x).attr('x2', x).attr('y1', 0).attr('y2', H);
  for (let y = 0; y < H; y += 48) grid.append('line').attr('y1', y).attr('y2', y).attr('x1', 0).attr('x2', W);
  const g = svg.append('g').attr('class', 'dc-zoom');
  const tip = px.tip(el);
  // provinces
  const nk = p.dcn || 'dev', [nkk, nl, nu] = iq.indOf(nk), nv = H0.map((r) => r[nkk]).filter((v) => v != null), nlo = d3.min(nv), nhi = d3.max(nv);
  const nramp = dc.ramp('fin'), ncol = (v) => (v == null ? null : nramp(nhi > nlo ? 0.15 + 0.85 * (v - nlo) / (nhi - nlo) : 1));
  const focusP = lv === 'nation' ? null : pr;
  g.append('g').selectAll('path').data(feats0.slice().sort((a, b) => (a.properties.name === focusP) - (b.properties.name === focusP))).join('path').attr('d', path)
    .attr('class', (d) => 'dc-geo ' + (isP(d) ? 'dc-prov' + (d.properties.name === focusP ? ' dc-focus' : focusP ? ' dc-dimp' : '') : d.properties.kind === 'disputed' ? 'dc-disp' : 'dc-other'))
    .style('fill', (d) => { if (d.properties.kind === 'disputed') return `url(#${uid}d)`; if (!isP(d)) return null;
      if (m === 'choro' || lv === 'province') { const v = iq.row(H0, d.properties.name)[nkk]; return v == null ? `url(#${uid}h)` : ncol(v); } return null; })
    .style('--pc', (d) => (isP(d) ? pv.col[d.properties.name] : null))
    .attr('tabindex', (d) => (isP(d) ? 0 : null)).attr('role', (d) => (isP(d) ? 'button' : null))
    .attr('aria-label', (d) => (isP(d) ? `${d.properties.name}: ${nl} ${iq.fmt(iq.row(H0, d.properties.name)[nkk], nu)}. Open province.` : null))
    .on('mousemove', (ev, d) => { const n = d.properties.name;
      if (d.properties.kind === 'disputed') return tip.show(ev, `${n} · part of Jammu and Kashmir, disputed territory · not compared`);
      if (!isP(d)) return tip.show(ev, `${n} · not part of this comparison`);
      const r = iq.row(H0, n); tip.show(ev, `${n} · ${nl}: ${iq.fmt(r[nkk], nu)} · ${r[nkk + '_st'] || 'Not available'} · click to open`); })
    .on('mouseleave', () => tip.hide())
    .on('click', (ev, d) => { if (isP(d)) dc.geoSet({ dcp: d.properties.name === 'Balochistan' ? '' : d.properties.name }); })
    .on('keydown', (ev, d) => { if ((ev.key === 'Enter' || ev.key === ' ') && isP(d)) { ev.preventDefault(); dc.geoSet({ dcp: d.properties.name === 'Balochistan' ? '' : d.properties.name }); } });
  // province labels (Pakistan view)
  if (national) {
    const lab = g.append('g').attr('class', 'dc-plab');
    feats0.filter(isP).forEach((d) => { if (lv === 'province' && d.properties.name !== pr) return; const c = path.centroid(d), r = iq.row(H0, d.properties.name);
      const t = lab.append('g').attr('transform', `translate(${c[0]},${c[1]})`); t.append('text').attr('class', 'dc-pl-n').attr('text-anchor', 'middle').text(pv.short[d.properties.name]);
      t.append('text').attr('class', 'dc-pl-v').attr('text-anchor', 'middle').attr('dy', '1.35em').text(iq.short(r[nkk], nu)); });
    if (lv === 'province') notes.push(`District-level PSDP data for ${pr} are not loaded, so the map stays at province level. Figures: 2026-27 scheme books and budget.`);
    dc.legendRamp(el, nl + (nu && nu !== '%' && nu !== 'dec' ? ` (${nu})` : ''), nramp, iq.short(nlo, nu), iq.short(nhi, nu), 'Provinces, 2026-27. Hatched: not available.');
  } else {
    dc.drawSymbols(g, proj, m, tip, el, uid, defs, notes);
  }
  // focus and zoom
  const bf = feats0.find((d) => d.properties.name === 'Balochistan');
  let box = [[0, 0], [W, H]];
  if (lv === 'province') box = path.bounds(feats0.find((d) => d.properties.name === pr));
  else if (lv === 'balochistan') box = path.bounds(bf);
  else if (lv === 'division' || lv === 'district') {
    const list = dc.pts().filter((o) => (lv === 'district' ? o.district === p.district : o.division === p.division)).map((o) => proj([o.lon, o.lat]));
    if (list.length) { const pad = lv === 'district' ? 70 : 45; box = [[d3.min(list, (q) => q[0]) - pad, d3.min(list, (q) => q[1]) - pad], [d3.max(list, (q) => q[0]) + pad, d3.max(list, (q) => q[1]) + pad]]; }
    else box = path.bounds(bf);
  }
  const bw = box[1][0] - box[0][0], bh = box[1][1] - box[0][1], Hv = lv === 'nation' ? H : H - 90, k = Math.max(1, Math.min(18, 0.92 / Math.max(bw / W, bh / Hv)));
  const target = d3.zoomIdentity.translate(W / 2 - k * (box[0][0] + bw / 2), Hv / 2 + (lv === 'nation' ? 0 : 10) - k * (box[0][1] + bh / 2)).scale(k);
  const apply = (t) => { g.style('transform', `translate(${t.x}px,${t.y}px) scale(${t.k})`); svg.style('--k', t.k); el.classList.toggle('dc-zin', t.k >= k * 1.9); el.classList.toggle('dc-zmid', t.k >= k * 1.5); dc.view.t = t; };
  const zoom = d3.zoom().scaleExtent([1, 40]).translateExtent([[-W * 0.5, -H * 0.5], [W * 1.5, H * 1.5]]).on('zoom', (ev) => { if (ev.sourceEvent) dc.view.user = true; apply(ev.transform); });
  svg.call(zoom).on('dblclick.zoom', null);
  const key = [lv, pr, p.division, p.district, W, H].join('|');
  if (dc.view.key === key && dc.view.t) { svg.call(zoom.transform, dc.view.user ? dc.view.t : target); }
  else {
    dc.view.user = false;
    const from = dc.view.t && dc.view.W === W && dc.view.H === H ? dc.view.t : (lv === 'nation' ? target : d3.zoomIdentity);
    svg.call(zoom.transform, from);
    if (dc.RM()) svg.call(zoom.transform, target); else svg.transition().duration(850).ease(d3.easeCubicInOut).call(zoom.transform, target);
  }
  dc.view.key = key; dc.view.W = W; dc.view.H = H;
  // map chrome: focus chip, zoom buttons, notes
  const chip = dc.el('div', 'dc-chip'); chip.append(dc.el('b', '', dc.name()), dc.el('span', '', lv === 'nation' ? '4 provinces · click one to open it' : lv === 'province' ? 'province level' : lv === 'district' ? 'district headquarters marked' : 'symbols at district headquarters'));
  el.append(chip);
  const zb = dc.el('div', 'dc-zb');
  zb.append(dc.btn('dc-zbtn', '+', () => svg.transition().duration(dc.RM() ? 0 : 300).call(zoom.scaleBy, 1.6), 'Zoom in'), dc.btn('dc-zbtn', '−', () => svg.transition().duration(dc.RM() ? 0 : 300).call(zoom.scaleBy, 1 / 1.6), 'Zoom out'),
    dc.btn('dc-zbtn', '⟲', () => svg.transition().duration(dc.RM() ? 0 : 600).call(zoom.transform, target), 'Back to ' + dc.name()));
  if (lv !== 'nation') zb.append(dc.btn('dc-zbtn dc-up', '↑', () => (lv === 'district' ? dc.geoSet({ division: dc.divOf(p.district) }) : lv === 'division' ? dc.geoSet({}) : dc.geoSet({ dcp: 'Pakistan' })), 'Up one level'));
  el.append(zb);
  if (!national && lv === 'balochistan') { const pw = dc.agg(dc.base().filter((r) => dc.OUT.has(r.district)), dc.book()); if (pw.n) notes.push(`Province-wide schemes (${dc.f0(pw.n)}, allocation ${dc.bn(pw.alloc)}) have no single district, so they are counted in the totals but not mapped.`); }
  if (lv === 'district') { const n = (px.ok('flt') || []).length; notes.push(`${dc.f0(n)} schemes in ${p.district} across the three books. The PSDP books give no verified coordinates, so schemes are not plotted: they are listed in the dock and the scheme explorer.`); }
  if (notes.length) { const nb = dc.el('div', 'dc-mnote'); notes.forEach((t) => nb.append(dc.el('p', '', t))); el.append(nb); }
};
dc.legendRamp = (el, title, ramp, lo, hi, note) => {
  const lg = dc.el('div', 'dc-legend'); lg.append(dc.el('b', '', title)); const bar = dc.el('div', 'dc-lgbar'); bar.style.background = `linear-gradient(90deg, ${ramp(0.15)}, ${ramp(0.55)}, ${ramp(1)})`;
  const ends = dc.el('div', 'dc-lgends'); ends.append(dc.el('span', '', lo), dc.el('span', '', hi)); lg.append(bar, ends); if (note) lg.append(dc.el('small', '', note)); el.append(lg);
};
dc.legendSize = (el, title, items, note, fill) => {
  const lg = dc.el('div', 'dc-legend'); lg.append(dc.el('b', '', title));
  const row = dc.el('div', 'dc-lgsz'); items.forEach(([r, t]) => { const s = dc.el('span', ''); const i = dc.el('i', ''); i.style.width = i.style.height = 2 * r + 'px'; if (fill) i.style.background = fill; s.append(i, dc.el('em', '', t)); row.append(s); });
  lg.append(row); if (note) lg.append(dc.el('small', '', note)); el.append(lg);
};
dc.drawSymbols = (g, proj, m, tip, el, uid, defs, notes) => {
  const p = dc.p(), lv = dc.level(), k = dc.layerKey(), L = dc.lay(k), D = dc.dist(), V = dc.divs();
  const vals = D.map((o) => dc.val(o, k)).filter((v) => v != null && v > 0), mx = d3.max(vals) || 1;
  const RM = m === 'heat' ? 34 : 24, rs = d3.scaleSqrt().domain([0, mx]).range([0, RM]);
  const ramp = dc.ramp(L[2]), cs = d3.scaleLinear().domain([0, mx]).range([0.15, 1]);
  const curDiv = p.division || dc.divOf(p.district);
  const dim = (o) => (lv === 'division' && o.division !== p.division) || (lv === 'district' && o.district !== p.district);
  const xy = (o) => proj([o.lon, o.lat]);
  const tipText = (o) => { const a = o.a, e = o.eq;
    let t = `${o.district} (${o.division}) · ${L[1]}: ${dc.fv(dc.val(o, k), L[3])} · schemes ${dc.f0(a.n)} · allocation ${dc.bn(a.alloc)} · throw-forward ${dc.bn(a.tf)} · Red+Orange ${dc.f0(a.ro)}`;
    if (L[2] === 'eq' && e) t += ` · census unit: ${e.census}${e.shared ? ' (shared by ' + e.members.join(', ') + ')' : ''}`; return t + ' · click to open'; };
  const open = (o) => dc.geoSet({ district: o.district });
  const sg = g.append('g').attr('class', 'dc-syms dc-g-' + L[2] + ' dc-m-' + m);
  const hook = (sel) => sel.attr('tabindex', 0).attr('role', 'button').attr('aria-label', (o) => tipText(o))
    .on('mousemove', (ev, o) => tip.show(ev, tipText(o))).on('mouseleave', () => tip.hide()).on('click', (ev, o) => open(o))
    .on('keydown', (ev, o) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); open(o); } });
  const order = D.slice().sort((a, b) => (dc.val(b, k) || 0) - (dc.val(a, k) || 0));
  if (m === 'heat') {
    const gr = defs.append('radialGradient').attr('id', uid + 'g'); const col = ramp(1);
    gr.append('stop').attr('offset', 0).attr('stop-color', col).attr('stop-opacity', 0.95); gr.append('stop').attr('offset', 0.45).attr('stop-color', col).attr('stop-opacity', 0.35); gr.append('stop').attr('offset', 1).attr('stop-color', col).attr('stop-opacity', 0);
    sg.selectAll('circle.dc-heat').data(order.filter((o) => dc.val(o, k) > 0)).join('circle').attr('class', (o) => 'dc-heat dc-sym' + (dim(o) ? ' dc-dim' : ''))
      .attr('cx', (o) => xy(o)[0]).attr('cy', (o) => xy(o)[1]).style('--r', (o) => rs(dc.val(o, k)) * 1.6).style('fill', `url(#${uid}g)`).call(hook);
    dc.legendSize(el, L[1], [[8, dc.fs(mx * 0.1, L[3])], [16, dc.fs(mx * 0.45, L[3])], [26, dc.fs(mx, L[3])]], 'Glow size grows with the value at each district headquarters. It is not a measured surface.' + (L[2] !== 'eq' ? ' Pick Allocation per person for the per-capita view.' : ''), ramp(1));
  } else if (m === 'clusters' && lv === 'balochistan') {
    const vx = (v) => proj([v.lon, v.lat]), cv = V.map((v) => ({ ...v, val: dc.val(v, k) })), cmx = d3.max(cv, (v) => v.val) || 1, crs = d3.scaleSqrt().domain([0, cmx]).range([10, 34]);
    const cg = sg.append('g').attr('class', 'dc-clusters');
    const ct = (v) => `${v.division} division · ${v.list.length} districts · ${dc.f0(v.a.n)} schemes · allocation ${dc.bn(v.a.alloc)} · approved cost ${dc.bn(v.a.cost)} · throw-forward ${dc.bn(v.a.tf)} · Red+Orange ${dc.f0(v.a.ro)} · click to expand`;
    const cs0 = cg.selectAll('g').data(cv).join('g').attr('class', 'dc-cl').attr('transform', (v) => `translate(${vx(v)[0]},${vx(v)[1]})`).attr('tabindex', 0).attr('role', 'button').attr('aria-label', ct)
      .on('mousemove', (ev, v) => tip.show(ev, ct(v))).on('mouseleave', () => tip.hide()).on('click', (ev, v) => dc.geoSet({ division: v.division }))
      .on('keydown', (ev, v) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); dc.geoSet({ division: v.division }); } });
    cs0.append('circle').attr('class', 'dc-sym dc-clc').style('--r', (v) => crs(v.val || 0));
    cs0.append('text').attr('class', 'dc-cln').attr('text-anchor', 'middle').attr('dy', '0.35em').text((v) => dc.fs(v.val, L[3]));
    cs0.append('text').attr('class', 'dc-cll').attr('text-anchor', 'middle').attr('dy', '2.9em').text((v) => v.division);
    const dg = sg.append('g').attr('class', 'dc-clkids');
    dg.selectAll('circle').data(order).join('circle').attr('class', 'dc-sym dc-b').attr('cx', (o) => xy(o)[0]).attr('cy', (o) => xy(o)[1]).style('--r', (o) => Math.max(2.5, rs(dc.val(o, k) || 0))).call(hook);
    dc.legendSize(el, L[1] + ' by division', [[10, 'small'], [22, 'large']], 'Clusters group districts by division. Zoom in or click a cluster to expand it into districts.');
  } else if (m === 'liability') {
    const am = d3.max(D, (o) => Math.max(o.a.tf, o.a.alloc)) || 1, lr = d3.scaleSqrt().domain([0, am]).range([0, 28]);
    const lg = sg.selectAll('g').data(D.slice().sort((a, b) => b.a.tf - a.a.tf)).join('g').attr('class', (o) => 'dc-liab' + (dim(o) ? ' dc-dim' : '')).attr('transform', (o) => `translate(${xy(o)[0]},${xy(o)[1]})`).call(hook);
    lg.append('circle').attr('class', 'dc-sym dc-tfo').style('--r', (o) => Math.max(2, lr(o.a.tf)));
    lg.append('circle').attr('class', 'dc-sym dc-tfi').style('--r', (o) => lr(o.a.alloc));
    const leg = dc.el('div', 'dc-legend'); leg.append(dc.el('b', '', 'Future commitments'));
    const r1 = dc.el('div', 'dc-lgkey'); const a1 = dc.el('i', 'dc-k-tfo'), a2 = dc.el('i', 'dc-k-tfi'); r1.append(a1, dc.el('span', '', 'Ring: throw-forward (cost not yet spent)'));
    const r2 = dc.el('div', 'dc-lgkey'); r2.append(a2, dc.el('span', '', 'Disc: this book’s allocation, same scale')); leg.append(r1, r2, dc.el('small', '', 'The gap between ring and disc is the liability still unfunded. Book: PSDP ' + dc.FY[dc.book()] + '.')); el.append(leg);
  } else if (m === 'risk') {
    const share = (o) => (o.a.on ? (o.a[k] || 0) / o.a.on : null);
    const rr = d3.scaleSqrt().domain([0, d3.max(D, (o) => o.a[k] || 0) || 1]).range([3, 22]);
    sg.selectAll('circle').data(order).join('circle').attr('class', (o) => 'dc-sym dc-rk2' + (o.a.on ? '' : ' dc-nodata') + (dim(o) ? ' dc-dim' : ''))
      .attr('cx', (o) => xy(o)[0]).attr('cy', (o) => xy(o)[1]).style('--r', (o) => (o.a.on ? rr(o.a[k] || 0) : 5)).style('fill', (o) => (o.a.on ? ramp(0.1 + 0.9 * Math.min(1, share(o) / 0.5)) : null)).call(hook);
    dc.legendRamp(el, L[1] + ': share of ongoing schemes', ramp, '0%', '50%+', 'Size: number of schemes. Dashed grey: no ongoing schemes to assess (missing data, not low risk).');
  } else if (m === 'equity') {
    const ev = D.map((o) => dc.val(o, k)).filter((v) => v != null), elo = d3.min(ev), ehi = d3.max(ev);
    sg.selectAll('circle').data(order).join('circle').attr('class', (o) => 'dc-sym dc-eq' + (o.eq && o.eq.shared ? ' dc-shared' : '') + (dc.val(o, k) == null ? ' dc-nodata' : '') + (dim(o) ? ' dc-dim' : ''))
      .attr('cx', (o) => xy(o)[0]).attr('cy', (o) => xy(o)[1]).style('--r', 9).style('fill', (o) => { const v = dc.val(o, k); return v == null ? null : ramp(0.12 + 0.88 * (ehi > elo ? (v - elo) / (ehi - elo) : 1)); }).call(hook);
    dc.legendRamp(el, L[1], ramp, dc.fs(elo, L[3]), dc.fs(ehi, L[3]), 'Census 2023 population and area. Dashed ring: the census counted this district inside a larger one, so it shares that unit’s figure.');
  } else {
    sg.selectAll('circle').data(order.filter((o) => (dc.val(o, k) || 0) > 0)).join('circle').attr('class', (o) => 'dc-sym dc-b' + (dim(o) ? ' dc-dim' : '') + (p.district === o.district ? ' dc-cur' : ''))
      .attr('cx', (o) => xy(o)[0]).attr('cy', (o) => xy(o)[1]).style('--r', (o) => Math.max(2.5, rs(dc.val(o, k)))).style('fill', (o) => ramp(cs(dc.val(o, k)))).call(hook);
    dc.legendSize(el, L[1], [[rs(mx * 0.1), dc.fs(mx * 0.1, L[3])], [rs(mx * 0.5), dc.fs(mx * 0.5, L[3])], [rs(mx), dc.fs(mx, L[3])]], 'Circle area ∝ value, placed at each district headquarters (approximate). ' + (L[3] === 'bn' ? 'PKR Bn. ' : '') + 'Book: PSDP ' + dc.FY[dc.book()] + '.', ramp(0.7));
  }
  // HQ dots and labels
  const hq = g.append('g').attr('class', 'dc-hq');
  D.forEach((o) => { const c = xy(o); const cur = p.district === o.district;
    hq.append('circle').attr('class', 'dc-hqd' + (cur ? ' dc-cur' : '') + (dim(o) ? ' dc-dim' : '')).attr('cx', c[0]).attr('cy', c[1]);
    const t = hq.append('text').attr('class', 'dc-dl' + (cur || (lv === 'division' && o.division === p.division) ? ' dc-dl-on' : '') + (order.indexOf(o) < 8 ? ' dc-dl-top' : '')).attr('x', c[0]).attr('y', c[1]).attr('dy', '-0.9em').attr('text-anchor', 'middle').text(o.district);
    if (dim(o)) t.classed('dc-dim', true); });
  if (curDiv && lv !== 'balochistan') { /* focus handled by dimming */ }
};

// 3D financial towers: oblique view with tilt and rotation; a synchronised 2D ranking sits beside it
dc.drawTowers = (el, feats0, H0, W, H, notes) => {
  const p = dc.p(), lv = dc.level(), national = lv === 'nation' || lv === 'province';
  const tilt = Number((document.getElementById('dc-tilt') || {}).value || 55) * Math.PI / 180, rot = Number((document.getElementById('dc-rot') || {}).value || 0) * Math.PI / 180;
  let items, label, unit, title;
  if (national) {
    const [kk, l, u] = iq.indOf(p.dcn || 'dev'); label = l; unit = u; title = l;
    items = feats0.filter((d) => d.properties.kind === 'province').map((d) => ({ name: d.properties.name, geo: d, v: iq.row(H0, d.properties.name)[kk], st: iq.row(H0, d.properties.name)[kk + '_st'], color: pv.col[d.properties.name] }));
  } else {
    const k = dc.layerKey(), L = dc.lay(k); label = L[1]; unit = L[3]; title = L[1];
    items = dc.dist().filter((o) => lv !== 'division' || o.division === p.division).filter((o) => lv !== 'district' || o.division === dc.divOf(p.district))
      .map((o) => ({ name: o.district, lon: o.lon, lat: o.lat, v: dc.val(o, k), cur: o.district === p.district }));
  }
  const fmt = (v) => (national ? iq.short(v, unit) : dc.fs(v, unit)), fmtL = (v) => (national ? iq.fmt(v, unit) : dc.fv(v, unit));
  const base = national ? { type: 'FeatureCollection', features: feats0 } : feats0.find((d) => d.properties.name === 'Balochistan');
  const cw = W >= 760 ? W - 250 : W, chH = W >= 760 ? H : H - 170;
  const proj0 = d3.geoMercator().fitExtent([[0, 0], [cw, chH]], base);
  const cosR = Math.cos(rot), sinR = Math.sin(rot), sq = Math.cos(tilt);
  const T0 = (x, y) => { const dx = x - cw / 2, dy = y - chH / 2; return [dx * cosR - dy * sinR, (dx * sinR + dy * cosR) * sq]; };
  const pre = d3.geoPath(d3.geoTransform({ point(lon, lat) { const q = proj0([lon, lat]); const t = T0(q[0], q[1]); this.stream.point(t[0], t[1]); } })).bounds(base);
  const topRoom = Math.min(chH * 0.42, 210) * Math.sin(tilt) + 30, bx = [24, topRoom + 10, cw - 24, chH - 24];
  const fs = Math.min((bx[2] - bx[0]) / (pre[1][0] - pre[0][0]), (bx[3] - bx[1]) / (pre[1][1] - pre[0][1]));
  const ox = bx[0] + ((bx[2] - bx[0]) - fs * (pre[1][0] - pre[0][0])) / 2 - fs * pre[0][0], oy = bx[1] + ((bx[3] - bx[1]) - fs * (pre[1][1] - pre[0][1])) / 2 - fs * pre[0][1];
  const T = (x, y) => { const t = T0(x, y); return [ox + fs * t[0], oy + fs * t[1]]; };
  const proj = d3.geoTransform({ point(lon, lat) { const q = proj0([lon, lat]); const t = T(q[0], q[1]); this.stream.point(t[0], t[1]); } });
  const path = d3.geoPath(proj);
  const svg = d3.select(el).append('svg').attr('class', 'dc-svg dc-3d').attr('viewBox', `0 0 ${W} ${H}`).attr('width', W).attr('height', H).attr('role', 'img')
    .attr('aria-label', `Three-dimensional towers for ${title}. Tower height is proportional to the value. The ranked chart beside it shows the same figures.`);
  const gb = svg.append('g');
  (national ? feats0 : [base]).forEach((d) => gb.append('path').attr('d', path(d)).attr('class', 'dc-geo dc-3dbase' + (d.properties.kind === 'disputed' ? ' dc-disp3' : '')));
  const vals = items.map((i) => i.v).filter((v) => v != null && v > 0), mx = d3.max(vals) || 1, Hmax = topRoom - 4;
  const hs = d3.scaleLinear().domain([0, mx]).range([0, Hmax]);
  const tip = px.tip(el), dk = dc.dark();
  const pos = (i) => { if (national) { const c = d3.geoPath(proj0).centroid(i.geo); return T(c[0], c[1]); } const q = proj0([i.lon, i.lat]); return T(q[0], q[1]); };
  const tw = items.filter((i) => i.v != null && i.v > 0).map((i) => ({ ...i, xy: pos(i) })).sort((a, b) => a.xy[1] - b.xy[1]);
  const rr = national ? 15 : 7, ry = rr * sq;
  const g = svg.append('g');
  tw.forEach((i) => {
    const [x, y] = i.xy, h = hs(i.v), col = i.color || (dk ? '#508EE0' : '#1E5BAB');
    const t = g.append('g').attr('class', 'dc-tower' + (i.cur ? ' dc-cur' : '')).attr('data-k', i.name).attr('tabindex', 0).attr('role', 'button')
      .attr('aria-label', `${i.name}: ${label} ${fmtL(i.v)}`);
    t.append('ellipse').attr('class', 'dc-tshadow').attr('cx', x).attr('cy', y).attr('rx', rr * 1.3).attr('ry', ry * 1.3);
    t.append('path').attr('class', 'dc-tbody').style('fill', col).attr('d', `M${x - rr},${y} L${x - rr},${y - h} A${rr},${ry} 0 0 0 ${x + rr},${y - h} L${x + rr},${y} A${rr},${ry} 0 0 1 ${x - rr},${y} Z`);
    t.append('path').attr('class', 'dc-tshade').attr('d', `M${x},${y + ry} L${x},${y - h + ry} A${rr},${ry} 0 0 0 ${x + rr},${y - h} L${x + rr},${y} A${rr},${ry} 0 0 1 ${x},${y + ry} Z`);
    t.append('ellipse').attr('class', 'dc-ttop').style('fill', col).attr('cx', x).attr('cy', y - h).attr('rx', rr).attr('ry', ry);
    t.on('mouseenter', (ev) => { el.querySelectorAll(`[data-k='${CSS.escape(i.name)}']`).forEach((n) => n.classList.add('hl')); tip.show(ev, `${i.name} · ${label}: ${fmtL(i.v)}${i.st ? ' · ' + i.st : ''}`); })
      .on('mouseleave', () => { el.querySelectorAll('.hl').forEach((n) => n.classList.remove('hl')); tip.hide(); })
      .on('click', () => (national ? dc.geoSet({ dcp: i.name === 'Balochistan' ? '' : i.name }) : dc.geoSet({ district: i.name })));
  });
  const top = tw.slice().sort((a, b) => b.v - a.v).slice(0, national ? 4 : 6);
  top.forEach((i) => g.append('text').attr('class', 'dc-tlab').attr('x', i.xy[0]).attr('y', i.xy[1] - hs(i.v) - ry - 6).attr('text-anchor', 'middle').text(`${national ? pv.short[i.name] : i.name} ${fmt(i.v)}`));
  // synchronised 2D ranking
  const side = dc.el('div', 'dc-rank'); side.append(dc.el('b', '', label), dc.el('small', '', 'Same values as the towers, ranked. Hover either to match them.'));
  const rk = items.filter((i) => i.v != null).sort((a, b) => b.v - a.v).slice(0, 14), rmx = d3.max(rk, (i) => i.v) || 1;
  rk.forEach((i) => { const r = dc.el('div', 'dc-rk-r'); r.dataset.k = i.name; const n = dc.el('span', 'dc-rk-n', national ? pv.short[i.name] : i.name); const tr = dc.el('span', 'dc-rk-t'); const f = dc.el('i', ''); f.style.width = (i.v / rmx * 100).toFixed(1) + '%'; if (i.color) f.style.background = i.color; tr.append(f);
    r.append(n, tr, dc.el('span', 'dc-rk-v', fmt(i.v)));
    r.addEventListener('mouseenter', () => el.querySelectorAll(`[data-k='${CSS.escape(i.name)}']`).forEach((q) => q.classList.add('hl')));
    r.addEventListener('mouseleave', () => el.querySelectorAll('.hl').forEach((q) => q.classList.remove('hl'))); side.append(r); });
  const miss = items.filter((i) => i.v == null).length; if (miss) side.append(dc.el('small', '', `${miss} not available, so no tower.`));
  el.append(side);
  const chip = dc.el('div', 'dc-chip'); chip.append(dc.el('b', '', dc.name()), dc.el('span', '', 'tower height ∝ value · use Tilt and Rotate')); el.append(chip);
  if (!national) notes.push('Towers stand at district headquarters (approximate). Heights are proportional to the figures in the ranking.');
  if (notes.length) { const nb = dc.el('div', 'dc-mnote dc-mnote-l'); notes.forEach((t) => nb.append(dc.el('p', '', t))); el.append(nb); }
};

