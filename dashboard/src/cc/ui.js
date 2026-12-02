// Formatting
window.px = {};
px.f1 = d3.format(',.1f');
px.f0 = d3.format(',');
px.pct = (v) => (v == null ? '—' : Math.round(v * 100) + '%');
px.m = (v) => (v == null ? '—' : px.f1(v));
px.ok = (src) => { const d = dash.data(src); return d.status === 'ok' && d.data ? d.data : null; };
px.fail = (el, src) => { const d = dash.data(src); el.textContent = d.status === 'error' ? 'This part could not load.' : '—'; };

// Pages
px.show = (tab) => {
  document.querySelectorAll('.px-page').forEach((s) => { s.hidden = s.id !== tab; });
  document.querySelectorAll('.px-tab').forEach((b) => { if (b.dataset.tab === tab) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  dash.setLink(tab);
};
document.querySelectorAll('.px-tab').forEach((b) => b.addEventListener('click', () => px.show(b.dataset.tab)));
// Shown inside app.html (the design shell): hide this page's own sidebar, tell the shell which page is open,
// and follow the shell's page and theme choices. Messages are accepted from the parent window only.
px.embed = window.parent !== window && /[?&]embed\b/.test(location.search);
if (px.embed) {
  document.documentElement.classList.add('px-embed');
  const tell = (msg) => { try { window.parent.postMessage(Object.assign({ psdp: 1 }, msg), '*'); } catch (e) { /* no shell */ } };
  const show0 = px.show;
  px.show = (tab) => { show0(tab); tell({ page: tab }); };
  window.addEventListener('message', (e) => {
    if (e.source !== window.parent || !e.data || !e.data.psdp) return;
    if (e.data.show && document.getElementById(e.data.show)) px.show(e.data.show);
    if (e.data.scheme) px.open(String(e.data.scheme));
    if (e.data.open === 'brief' && window.iq && iq.openBrief) iq.openBrief();
    if (e.data.open === 'ai' && window.iq && iq.openAi) iq.openAi();
    if (e.data.theme && e.data.theme !== dash.params().theme) dash.setParams({ theme: e.data.theme === 'light' ? 'light' : 'dark' });
  });
  let theme = null;
  // "ready" goes out after the first render with data, so a scheme sent by the shell opens only once the data exists
  let ready = false;
  dash.onData(() => {
    if (!ready) { ready = true; tell({ ready: true }); }
    const t = dash.params().theme === 'light' ? 'light' : 'dark'; if (t !== theme) { theme = t; tell({ theme: t }); }
  });
}
const start = (location.hash || '').slice(1);
if (start && document.getElementById(start) && document.getElementById(start).classList.contains('px-page')) px.show(start);

// Open a scheme anywhere
px.open = (id) => { if (!id) return; dash.setParams({ scheme: id }); px.show('profile'); };

// KPI cards and register chips set the register view
document.querySelectorAll('.px-kpi').forEach((b) => b.addEventListener('click', () => { dash.setParams({ preset: b.dataset.preset || '' }); px.show('problems'); }));
document.querySelectorAll('#reg-chips .px-chip').forEach((b) => b.addEventListener('click', () => dash.setParams({ preset: b.dataset.preset || '' })));
document.querySelectorAll('#metric-chips .px-chip').forEach((b) => b.addEventListener('click', () => dash.setParams({ metric: b.dataset.metric })));
document.querySelectorAll('.px-table th[data-sort]').forEach((th) => th.addEventListener('click', () => {
  const p = dash.params(); const k = th.dataset.sort;
  dash.setParams({ sort: k, dir: p.sort === k && p.dir !== 'asc' ? 'asc' : 'desc' });
}));

document.querySelectorAll('#sim-budget').forEach((inp) => inp.addEventListener('change', () => { if (inp.value === '' || inp.validity.valid) dash.setParams({ budget: inp.value || '0' }); }));
document.querySelectorAll('#sim-rule').forEach((s) => s.addEventListener('change', () => dash.setParams({ rule: s.value })));
dash.onData(() => {
  const p = dash.params();
  const set = (sel, v) => document.querySelectorAll(sel).forEach((el) => { if (document.activeElement !== el) el.value = v; });
  set('#sim-budget', p.budget || ''); set('#sim-rule', p.rule || 'near');
  document.querySelectorAll('#reg-chips .px-chip').forEach((b) => b.classList.toggle('on', (b.dataset.preset || '') === (p.preset || '')));
  document.querySelectorAll('#metric-chips .px-chip').forEach((b) => b.classList.toggle('on', b.dataset.metric === (p.metric || 'alloc')));
  document.querySelectorAll('.px-table th[data-sort]').forEach((th) => th.classList.toggle('sorted', th.dataset.sort === (p.sort || 'pdi')));
  document.querySelectorAll('#p-empty').forEach((el) => { el.hidden = !!p.scheme; });
  document.querySelectorAll('.px-pl').forEach((el) => { el.hidden = el.dataset.pl !== (p.preset || ''); });
});

// Print every page
const pxWasHidden = new Set();
window.addEventListener('beforeprint', () => document.querySelectorAll('.px-page').forEach((s) => { if (s.hidden) pxWasHidden.add(s); s.hidden = false; }));
window.addEventListener('afterprint', () => { pxWasHidden.forEach((s) => { s.hidden = true; }); pxWasHidden.clear(); });

// Tooltip inside a chart
px.tip = (el) => {
  const tip = document.createElement('div'); tip.className = 'px-tip'; tip.hidden = true; el.appendChild(tip);
  return {
    show: (ev, text) => { tip.textContent = text; tip.hidden = false; const b = el.getBoundingClientRect();
      let x = ev.clientX - b.left + 12, y = ev.clientY - b.top - 32; x = Math.max(0, Math.min(x, el.clientWidth - tip.offsetWidth - 4)); y = Math.max(0, y);
      tip.style.left = x + 'px'; tip.style.top = y + 'px'; },
    hide: () => { tip.hidden = true; }
  };
};

// Horizontal bars
px.colors = { Red: 'var(--px-red)', Orange: 'var(--px-orange)', Yellow: 'var(--px-gold)', Green: 'var(--px-green)', Grey: 'var(--px-grey)' };
px.blues = d3.interpolateRgb('#AFCCF1', '#1F5499');
px.hbars = (el, rows, o) => {
  el.replaceChildren();
  if (!rows.length) { const p = document.createElement('p'); p.className = 'px-note'; p.textContent = 'Nothing under these filters.'; el.appendChild(p); return; }
  const W = Math.max(280, el.clientWidth || 720), rowH = 28, H = rows.length * rowH + 8;
  const svg = d3.select(el).append('svg').attr('viewBox', `0 0 ${W} ${H}`).attr('height', H).attr('role', 'img').attr('aria-label', o.aria);
  const labels = svg.append('g').selectAll('text').data(rows).join('text').attr('x', 0).attr('y', (d, i) => i * rowH + rowH / 2 + 6).text((d) => o.label(d));
  let lw = 0; labels.each(function () { lw = Math.max(lw, this.getComputedTextLength()); });
  if (!lw) lw = d3.max(rows, (d) => String(o.label(d)).length) * 7; // drawn while hidden: estimate
  lw = Math.min(lw, W * 0.42);
  labels.each(function (d) { let t = o.label(d); while (this.getComputedTextLength() > lw && t.length > 4) { t = t.slice(0, -2); this.textContent = t + '…'; } });
  const probe = svg.append('text').attr('class', 'px-val');
  let vw = 0; rows.forEach((d) => { probe.text(o.valText(d)); vw = Math.max(vw, probe.node().getComputedTextLength()); }); probe.remove();
  if (!vw) vw = d3.max(rows, (d) => String(o.valText(d)).length) * 7;
  const x0 = lw + 10, valW = Math.max(o.valW || 0, vw + 14);
  const x = d3.scaleLinear().domain([0, d3.max(rows, o.value) || 1]).range([0, Math.max(40, W - x0 - valW)]);
  const tip = px.tip(el);
  const g = svg.append('g').selectAll('g').data(rows).join('g').attr('class', 'px-row').style('cursor', o.click ? 'pointer' : null)
    .on('mousemove', (ev, d) => tip.show(ev, o.tip(d) + (o.click ? '  ·  click to see schemes' : ''))).on('mouseleave', () => tip.hide()).on('click', (ev, d) => o.click && o.click(d));
  g.append('rect').attr('class', 'px-track').attr('x', x0).attr('y', (d, i) => i * rowH + 5).attr('height', rowH - 8).attr('rx', 4).attr('width', Math.max(40, W - x0 - valW));
  g.append('rect').attr('class', 'px-bar').attr('x', x0).attr('y', (d, i) => i * rowH + 5).attr('height', rowH - 8).attr('rx', 4).attr('width', 1)
    .style('fill', (d, i) => (o.color ? o.color(d, i) : 'var(--px-blue)'))
    .transition().duration(550).ease(d3.easeCubicOut).attr('width', (d) => Math.max(1, x(o.value(d))));
  g.append('text').attr('class', 'px-val').attr('x', (d) => x0 + x(o.value(d)) + 6).attr('y', (d, i) => i * rowH + rowH / 2 + 5).text((d) => o.valText(d));
  labels.style('cursor', o.click ? 'pointer' : null).on('click', (ev, d) => o.click && o.click(d));
};

// Drill down: set filters, then open a page (the register by default)
px.drill = (params, page = 'problems') => { dash.setParams({ preset: '', ...params }); px.show(page); };

// Card tools: expand a card to full width
document.querySelectorAll('.px-exp').forEach((b) => b.addEventListener('click', () => {
  const card = b.closest('.px-card'); if (!card) return;
  const on = card.classList.toggle('px-wide'); b.classList.toggle('on', on); b.title = on ? 'Back to normal size' : 'Expand';
}));
document.querySelectorAll('.px-qa li[data-go]').forEach((li) => li.addEventListener('click', () => px.show(li.dataset.go)));

// Active filters, each removable
const pxLabels = { fy: 'Book', division: 'Division', district: 'District', dept: 'Department', sector: 'Sector', status: 'Status', risk: 'Class', init: 'Start year', age: 'Age',
  costb: 'Cost', fpb: 'Progress', fc: 'Forecast', cont: 'Funding', cause: 'Cause', rec: 'Action', rep: 'Pattern', dupc: 'Duplication', q: 'Search' };
const pxBooks = { 2425: 'In 2024-25', 2526: 'In 2025-26', 2627: 'In 2026-27' };
dash.draw('f-active', (el) => {
  el.replaceChildren(); const p = dash.params();
  const on = Object.keys(pxLabels).filter((k) => p[k]);
  if (!on.length) return;
  const n = px.ok('kpi'); const lead = document.createElement('span'); lead.textContent = (n && n.length ? px.f0(n[0].unique) + ' schemes match' : 'Filtered') + ':'; el.appendChild(lead);
  on.forEach((k) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'px-af'; b.title = 'Remove this filter';
    const t = document.createElement('span'); const lb = document.createElement('b'); lb.textContent = pxLabels[k] + ': '; t.append(lb, k === 'fy' ? pxBooks[p[k]] || p[k] : p[k]);
    const x = document.createElement('span'); x.className = 'x'; x.textContent = '×'; b.append(t, x);
    b.addEventListener('click', () => dash.setParams({ [k]: '' })); el.appendChild(b); });
  if (on.length > 1) { const c = document.createElement('button'); c.type = 'button'; c.className = 'px-af clear'; c.textContent = 'Clear all';
    c.addEventListener('click', () => dash.setParams(Object.fromEntries(on.map((k) => [k, ''])))); el.appendChild(c); }
});

// Tables: cols = [{f, fmt, cls, cell(td, r)}]
px.table = (tb, src, cols, o = {}) => {
  const d = dash.data(src);
  const tbl = tb.closest('table'); if (tbl) tbl._tbzFeed = null;
  tb.replaceChildren();
  const msg = (t) => { const tr = tb.insertRow(); const td = tr.insertCell(); td.colSpan = cols.length; td.textContent = t; };
  if (d.status !== 'ok' || !d.data) { msg(d.status === 'error' ? 'This table could not load.' : '—'); return; }
  // Year filter: scheme lists keep only schemes in the chosen PSDP book
  const fy = dash.params().fy; let data = d.data;
  if (fy && data.length && ('in_' + fy) in data[0]) data = data.filter((r) => r['in_' + fy] === 1);
  const rows = o.limit ? data.slice(0, o.limit) : data;
  if (!rows.length) { msg(o.empty || 'Nothing under these filters.'); return; }
  // Large tables go straight to the table grid (tabs.js), which draws only the rows on screen
  if (tbl && window.pxGrid && rows.length > 400) { window.pxGrid.feed(tbl, rows, cols, o.open ? (r) => px.open(o.open(r)) : null); return; }
  rows.forEach((r) => {
    const tr = tb.insertRow(); if (o.key) tr.dataset.key = r[o.key];
    if (o.open) tr.addEventListener('click', () => px.open(o.open(r)));
    cols.forEach((c) => {
      const td = tr.insertCell(); if (c.cls) td.className = c.cls;
      if (c.cell) c.cell(td, r); else { const v = r[c.f]; td.textContent = v == null || v === '' ? (c.blank ?? '—') : (c.fmt ? c.fmt(v) : String(v)); }
    });
  });
};
px.pill = (td, risk) => { const s = document.createElement('span'); s.className = 'px-pill ' + (risk === 'Left PSDP' ? 'Left' : (risk || 'Grey')); s.textContent = risk || '—'; td.appendChild(s); };
px.scheme = (td, r) => { td.textContent = r.title || ''; const s = document.createElement('span'); s.className = 'px-id'; s.textContent = r.id; td.appendChild(s); };
