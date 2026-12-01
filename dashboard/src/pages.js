// Shared by projects.html and insights.html.
// Reads the scheme register and the printed book totals from data/bundle.js and gives one view of each scheme
// for a chosen PSDP book. Every amount is a printed column of that book (PKR million), or a direct sum of them.
window.PP = (() => {
  const D0 = window.__PSDP_DATA || {};
  const reg = D0.register;
  const books = (D0.books && D0.books.rows) || [];
  const rows = reg ? reg.data.map((a) => { const r = {}; reg.columns.forEach((c, j) => { const v = a[j]; r[c] = reg.dicts[c] && v !== null ? reg.dicts[c][v] : v; }); return r; }) : [];
  const BOOKS = [{ b: '2425', y: 2024, label: '2024-25' }, { b: '2526', y: 2025, label: '2025-26' }, { b: '2627', y: 2026, label: '2026-27' }];
  const book = (b) => BOOKS.find((x) => x.b === b) || BOOKS[2];
  const printed = (label) => books.find((r) => r.book === label) || null;
  const n = (x) => Number(x) || 0;

  // One scheme as printed in book B. "New" = Project ID of the book's own year (matches each book's abstract exactly).
  const view = (r, B) => {
    const b = B.b, cost = n(r['cost_' + b]), exp = n(r['exp_' + b]), alloc = n(r['alloc_' + b]);
    const tf = cost - exp - alloc; // the printed Thr: Fwd column is cost − expenditure − allocation
    const isNew = r.id_year === B.y;
    let stalled = false; // ongoing scheme whose spending did not move during the previous year (needs the previous book)
    if (!isNew && b === '2627') stalled = r.no_spend_2526 === 1;
    if (!isNew && b === '2526') stalled = r.in_2425 === 1 && r.spend_2425 === 0;
    return {
      id: r.id, title: r.title, district: r.district || '', division: r.division || '', dept: r.dept || '', sector: r.sector || '',
      status: isNew ? 'New' : 'Ongoing', isNew, cost, exp, alloc, tf: Math.max(0, tf),
      fp: cost > 0 ? exp / cost : 0, target: cost > 0 ? Math.min(1, (exp + alloc) / cost) : 0,
      age: isNew ? 0 : B.y - r.id_year, need: alloc > 0 ? Math.max(0, tf) / alloc : null,
      stalled, risk: b === '2627' ? (r.risk || '') : '', token: !isNew && cost > 0 && alloc / cost <= 0.031, raw: r
    };
  };
  const inBook = (B) => rows.filter((r) => r['in_' + B.b] === 1);

  // Formatting
  const f0 = (x) => Math.round(x).toLocaleString('en-US');
  const f1 = (x) => (x == null ? '—' : x.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 }));
  const bn = (m) => f1(m / 1000);
  const pc = (a, b) => (b ? Math.round(a / b * 1000) / 10 : 0);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sum = (a, f) => a.reduce((s, x) => s + (typeof f === 'function' ? f(x) : n(x[f])), 0);

  // Filters: fill a <select> with the values found in the given scheme views
  const fill = (sel, values, first) => {
    const cur = sel.value; const v = Array.from(new Set(values.filter(Boolean))).sort((a, b) => a.localeCompare(b));
    sel.replaceChildren(new Option(first, ''), ...v.map((x) => new Option(x, x)));
    sel.value = v.includes(cur) ? cur : '';
  };

  // Light / dark (same choice as the Overview page, kept in this browser)
  const themeBtn = document.getElementById('theme-toggle');
  if (themeBtn && !window.PP_NO_THEME) themeBtn.addEventListener('click', () => {
    const light = !document.documentElement.classList.contains('light');
    document.documentElement.classList.toggle('light', light); document.documentElement.classList.toggle('dark', !light);
    try { localStorage.setItem('psdp-theme', light ? 'light' : 'dark'); } catch (e) { /* private window */ }
    window.dispatchEvent(new Event('pp-theme'));
  });

  // Small SVG charts. Colours come from CSS variables so both themes work.
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs, text) => { const e = document.createElementNS(NS, tag); Object.entries(attrs || {}).forEach(([k, v]) => e.setAttribute(k, v)); if (text != null) e.textContent = text; return e; };
  const tipOf = (box) => {
    let t = box.querySelector('.pp-tip'); if (!t) { t = document.createElement('div'); t.className = 'pp-tip'; box.appendChild(t); }
    return { show: (ev, html) => { const r = box.getBoundingClientRect(); t.innerHTML = html; t.style.opacity = 1; t.style.left = Math.min(r.width - 220, ev.clientX - r.left + 12) + 'px'; t.style.top = (ev.clientY - r.top + 12) + 'px'; }, hide: () => { t.style.opacity = 0; } };
  };
  // Stacked columns: groups = [{ label, segs: [{ name, v, color }], note }]
  const columns = (box, groups, o = {}) => {
    box.replaceChildren(); box.style.position = 'relative';
    const W = Math.max(300, box.clientWidth || 520), H = o.h || 230, top = 26, bot = 34, left = 8;
    const mx = Math.max(1, ...groups.map((g) => g.segs.reduce((s, x) => s + Math.max(0, x.v), 0)));
    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, width: '100%', height: H, role: 'img', 'aria-label': o.aria || '' });
    const bw = Math.min(90, (W - left * 2) / groups.length * 0.46), step = (W - left * 2) / groups.length; const tip = tipOf(box);
    groups.forEach((g, i) => {
      const x = left + step * i + (step - bw) / 2; let y = H - bot; const tot = g.segs.reduce((s, x2) => s + Math.max(0, x2.v), 0);
      g.segs.forEach((s) => {
        const h = Math.max(0, s.v) / mx * (H - top - bot); y -= h;
        const r = el('rect', { x, y, width: bw, height: Math.max(0, h), rx: 3, fill: s.color, class: 'pp-bar' });
        r.addEventListener('mousemove', (ev) => tip.show(ev, `<b>${esc(g.label)}</b><br>${esc(s.name)}: ${esc(o.fmt ? o.fmt(s.v) : s.v)}`)); r.addEventListener('mouseleave', tip.hide);
        svg.appendChild(r);
      });
      svg.appendChild(el('text', { x: x + bw / 2, y: y - 7, 'text-anchor': 'middle', class: 'pp-val' }, o.fmt ? o.fmt(tot) : tot));
      svg.appendChild(el('text', { x: x + bw / 2, y: H - bot + 16, 'text-anchor': 'middle', class: 'pp-lab' }, g.label));
      if (g.note) svg.appendChild(el('text', { x: x + bw / 2, y: H - bot + 29, 'text-anchor': 'middle', class: 'pp-note' }, g.note));
    });
    box.appendChild(svg);
  };
  // Waterfall: steps = [{ label, v, kind: 'start'|'up'|'down'|'end' }]
  const waterfall = (box, steps, o = {}) => {
    box.replaceChildren(); box.style.position = 'relative';
    const W = Math.max(320, box.clientWidth || 600), H = o.h || 260, top = 24, bot = 46;
    let run = 0; const bars = steps.map((s) => { let a, b; if (s.kind === 'start' || s.kind === 'end') { a = 0; b = s.v; run = s.v; } else { a = run; b = run + s.v; run = b; } return { ...s, a, b }; });
    const mx = Math.max(...bars.map((x) => Math.max(x.a, x.b))), mn = Math.min(0, ...bars.map((x) => Math.min(x.a, x.b)));
    const y = (v) => top + (mx - v) / (mx - mn || 1) * (H - top - bot);
    const step = W / bars.length, bw = Math.min(74, step * 0.62); const tip = tipOf(box);
    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, width: '100%', height: H, role: 'img', 'aria-label': o.aria || '' });
    bars.forEach((s, i) => {
      const x = step * i + (step - bw) / 2, y1 = y(Math.max(s.a, s.b)), y2 = y(Math.min(s.a, s.b));
      const color = s.kind === 'up' ? 'var(--pp-up)' : s.kind === 'down' ? 'var(--pp-down)' : 'var(--pp-total)';
      const r = el('rect', { x, y: y1, width: bw, height: Math.max(1.5, y2 - y1), rx: 3, fill: color, class: 'pp-bar' });
      r.addEventListener('mousemove', (ev) => tip.show(ev, `<b>${esc(s.label)}</b><br>${esc(s.tip || '')}`)); r.addEventListener('mouseleave', tip.hide);
      svg.appendChild(r);
      if (i < bars.length - 1) svg.appendChild(el('line', { x1: x + bw, x2: x + step, y1: y(s.b), y2: y(s.b), class: 'pp-link' }));
      const vf = o.fmt || f1; // value format (defaults to one decimal)
      const val = s.kind === 'up' ? '+' + vf(s.v) : s.kind === 'down' ? '−' + vf(Math.abs(s.v)) : vf(s.v);
      svg.appendChild(el('text', { x: x + bw / 2, y: y1 - 6, 'text-anchor': 'middle', class: 'pp-val' }, val));
      const words = s.label.split(' '); const l1 = []; const l2 = [];
      words.forEach((w) => { (l1.join(' ').length + w.length < 15 && !l2.length ? l1 : l2).push(w); });
      svg.appendChild(el('text', { x: x + bw / 2, y: H - bot + 15, 'text-anchor': 'middle', class: 'pp-lab' }, l1.join(' ')));
      if (l2.length) svg.appendChild(el('text', { x: x + bw / 2, y: H - bot + 28, 'text-anchor': 'middle', class: 'pp-lab' }, l2.join(' ')));
    });
    box.appendChild(svg);
  };

  return { rows, BOOKS, book, printed, view, inBook, f0, f1, bn, pc, esc, sum, fill, columns, waterfall, ok: rows.length > 0 };
})();
