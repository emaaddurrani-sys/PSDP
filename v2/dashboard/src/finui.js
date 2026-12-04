// Shared page parts for the finance modules: the global filter bar, PKR unit switch, KPI cards, the standard scheme
// register (Tabulator: sortable, column chooser, frozen name and header, filtered totals, Excel/CSV export), a
// drawer that opens any register from a KPI card, and two small charts. Every value comes from FIN (src/fin.js).
window.FUI = (() => {
  const F = window.FIN, PP = window.PP;
  const $ = (s, r = document) => r.querySelector(s);
  const esc = PP.esc;
  const f0 = (x) => (x == null ? '—' : Math.round(x).toLocaleString('en-US'));
  const f1 = (x) => (x == null ? '—' : x.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 }));
  const f2 = (x) => (x == null ? '—' : x.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
  const pct = (x, d = 1) => (x == null || !isFinite(x) ? '—' : (x * 100).toFixed(d) + '%');

  // ---- PKR million / billion switch for summary figures (tables always show PKR million)
  // PKR million is the standard unit: every page opens in millions; the switch to billions lasts for that page only
  // PKR million by default; a page can start in billions with <body data-unit="B"> (the Executive Overview does)
  let unit = (document.body && document.body.dataset.unit === 'B') ? 'B' : 'M'; try { localStorage.removeItem('psdp-unit'); } catch (e) { /* ignore */ }
  const unitSubs = new Set();
  const money = (m, o = {}) => (m == null ? '—' : o.bare ? (unit === 'B' ? f2(m / 1000) : f1(m)) : unit === 'B' ? `PKR ${f2(m / 1000)} Bn` : `PKR ${f1(m)} M`);
  const unitLabel = () => (unit === 'B' ? 'PKR Bn' : 'PKR M');
  const unitSwitch = (box) => {
    box.innerHTML = `<div class="fin-fy" role="group" aria-label="Units"><span class="fin-lab" style="margin:0 4px 0 0">Units</span>
      <button type="button" class="fin-chip" data-u="M">PKR million</button><button type="button" class="fin-chip" data-u="B">PKR billion</button></div>`;
    const mark = () => box.querySelectorAll('[data-u]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.u === unit)));
    box.addEventListener('click', (e) => { const b = e.target.closest('[data-u]'); if (!b) return; unit = b.dataset.u; mark(); unitSubs.forEach((fn) => fn(unit)); });
    mark();
  };
  const onUnit = (fn) => unitSubs.add(fn);

  // ---- Global filter bar: a slim bar (year, search, Filters ▾, units, reset) with a drop-down panel of filters.
  //      Active filters show as removable chips, so the selection stays visible when the panel is closed.
  //      opts.fixedFy: module analyses one book only (FY 2026-27)
  const ICON = {
    dept: '<path d="M3 21h18M5 21V7l7-4 7 4v14M9 9h1m4 0h1M9 13h1m4 0h1M9 17h1m4 0h1"/>',
    sector: '<path d="M4 5h7v7H4zM13 5h7v7h-7zM4 14h7v6H4zM13 14h7v6h-7z"/>',
    sub: '<path d="M4 6h16M7 12h13M10 18h10"/>',
    division: '<path d="M9 20l-5.5-2.7V5.6L9 8m0 12 6-3m-6 3V8m6 9 5.5 2.7V7.6L15 5m0 12V5m0 0L9 8"/>',
    district: '<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    group: '<path d="M4 7h16M4 12h16M4 17h10"/><circle cx="19" cy="17" r="2"/>',
    comp: '<path d="M9 12l2 2 4-4"/><circle cx="12" cy="12" r="9"/>',
    tf: '<path d="M4 19h16M7 16V9m5 7V5m5 11v-4"/>'
  };
  const LABEL = { dept: 'Department', sector: 'Sector', sub: 'Subsector', division: 'Division', district: 'District', group: 'Scheme group', comp: 'Completion potential', tf: 'Throw-forward %' };
  const filterBar = (box, opts = {}) => {
    const all = F.rows; const uniq = (k) => Array.from(new Set(all.map(k).filter(Boolean))).sort((a, b) => a.localeCompare(b));
    const depts = uniq((r) => r.dept), subs = uniq((r) => r.sector), dists = uniq((r) => r.district), divs = uniq((r) => r.division);
    const secs = Array.from(new Set(subs.map(F.sectorOf))).sort();
    const opt = (list, first) => `<option value="">${first}</option>` + list.map((x) => `<option value="${esc(x)}">${esc(x)}</option>`).join('');
    const sel = (k, html) => `<label class="fin-fsel"><span class="fin-flab"><svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>${LABEL[k]}</span><select data-k="${k}">${html}</select></label>`;
    const fyChips = opts.fixedFy
      ? `<span class="fin-chip" aria-pressed="true">FY 2026–27</span>`
      : F.FYS.map((B) => `<button type="button" class="fin-chip" data-fy="${B.b}">${B.long}</button>`).join('') + '<button type="button" class="fin-chip" data-fy="all">All years</button>';
    box.classList.add('fin-filter');
    box.innerHTML = `<div class="fin-fbar">
        <div class="fin-fy" role="group" aria-label="Financial year"><span class="fin-fy-lab">Financial year</span>${fyChips}</div>
        <label class="fin-fsearch"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/></svg><input data-k="q" type="search" placeholder="Search by PSDP ID, scheme, district…" autocomplete="off" aria-label="Search schemes"></label>
        <button type="button" class="fin-ftoggle" data-k="toggle" aria-expanded="false" aria-controls="fin-fdrop"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18l-7 8v6l-4 2v-8z"/></svg>Filters<b data-k="count" hidden></b><i class="chev" aria-hidden="true"></i></button>
        <span data-unit></span><button type="button" class="fin-btn ghost" data-k="reset">Reset</button>
      </div>
      <div class="fin-fchips" data-k="chips"></div>
      <div class="fin-fdrop" id="fin-fdrop" data-k="drop" aria-hidden="true"><div class="fin-fdrop-in">
        <div class="fin-fgrid">
        ${sel('dept', opt(depts, 'All departments'))}${sel('sector', opt(secs, 'All sectors'))}${sel('sub', opt(subs, 'All subsectors'))}
        ${sel('division', opt(divs, 'All divisions'))}${sel('district', opt(dists, 'All districts'))}
        ${sel('group', F.GROUPS.map(([v, l]) => `<option value="${v}">${l}</option>`).join(''))}
        ${sel('comp', '<option value="">Any (FY 2026-27)</option>' + F.CLS.map((c) => `<option value="${c.k}">${esc(c.label)}</option>`).join(''))}
        ${sel('tf', F.TFF.map(([v, l]) => `<option value="${v}">${esc(l)}</option>`).join(''))}
        </div>
        <div class="fin-fdrop-ft"><span class="fin-note" data-k="hint"></span><span class="grow"></span><button type="button" class="fin-btn ghost" data-k="clear">Clear filters</button><button type="button" class="fin-btn pri" data-k="done">Done</button></div>
      </div></div>
      <p class="fin-note fin-fnote" data-k="note"></p>`;
    if (!opts.noUnit) unitSwitch($('[data-unit]', box)); else $('[data-unit]', box).remove();
    $('[data-k="hint"]', box).textContent = opts.fixedFy ? opts.fixedFy + ' Filters apply to every card, chart and table on this page.' : 'Filters apply to every card, chart and table and are kept as you move between modules. Ctrl/Shift-click a year to pick several.';
    const drop = $('[data-k="drop"]', box), tog = $('[data-k="toggle"]', box);
    const open = (on) => { box.classList.toggle('open', on); tog.setAttribute('aria-expanded', String(on)); drop.setAttribute('aria-hidden', String(!on)); };
    const KEYS = Object.keys(LABEL);
    const sync = () => {
      const f = F.getF();
      box.querySelectorAll('[data-fy]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.fy === 'all' ? f.fy.length === 3 : f.fy.length < 3 && f.fy.includes(b.dataset.fy))));
      box.querySelectorAll('select[data-k]').forEach((s) => { if (!s.disabled) s.value = f[s.dataset.k] || ''; s.closest('.fin-fsel').classList.toggle('on', !!s.value); });
      const q = $('input[data-k="q"]', box); if (document.activeElement !== q) q.value = f.q || '';
      // only the subsectors of the chosen sector
      const ss = $('select[data-k="sub"]', box); Array.from(ss.options).forEach((o) => { o.hidden = !!(o.value && f.sector && F.sectorOf(o.value) !== f.sector); });
      // active filter chips + count on the button
      const act = KEYS.filter((k) => { const s = $(`select[data-k="${k}"]`, box); return s && !s.disabled && f[k]; });
      const cnt = $('[data-k="count"]', box); cnt.hidden = !act.length; cnt.textContent = act.length;
      $('[data-k="chips"]', box).innerHTML = act.map((k) => { const s = $(`select[data-k="${k}"]`, box); const txt = s.options[s.selectedIndex] ? s.options[s.selectedIndex].text : f[k];
        return `<button type="button" class="fin-fchip" data-rm="${k}" title="Remove this filter"><span>${esc(LABEL[k])}:</span> ${esc(txt)}<i aria-hidden="true">✕</i></button>`; }).join('') +
        (f.q ? `<button type="button" class="fin-fchip" data-rm="q"><span>Search:</span> “${esc(f.q)}”<i aria-hidden="true">✕</i></button>` : '');
      $('[data-k="note"]', box).textContent = !opts.fixedFy && f.fy.length > 1 ? 'Several years selected: each scheme is counted once (its latest selected year) in totals.' : '';
    };
    box.addEventListener('click', (e) => {
      const b = e.target.closest('[data-fy]'); if (b) {
        const f = F.getF(); let fy;
        if (b.dataset.fy === 'all') fy = ['2425', '2526', '2627'];
        else if (e.ctrlKey || e.metaKey || e.shiftKey || f.fy.length > 1 && f.fy.length < 3) { const s = new Set(f.fy); s.has(b.dataset.fy) ? s.delete(b.dataset.fy) : s.add(b.dataset.fy); fy = Array.from(s).sort(); }
        else fy = [b.dataset.fy];
        F.setF({ fy: fy.length ? fy : ['2627'] });
      }
      if (e.target.closest('[data-k="toggle"]')) open(!box.classList.contains('open'));
      if (e.target.closest('[data-k="done"]')) open(false);
      if (e.target.closest('[data-k="reset"]')) F.resetF(false);
      if (e.target.closest('[data-k="clear"]')) { const p = {}; KEYS.forEach((k) => { const s = $(`select[data-k="${k}"]`, box); if (s && !s.disabled) p[k] = ''; }); F.setF(p); }
      const rm = e.target.closest('[data-rm]'); if (rm) F.setF(rm.dataset.rm === 'sector' ? { sector: '', sub: '' } : { [rm.dataset.rm]: '' });
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && box.classList.contains('open')) open(false); });
    box.addEventListener('change', (e) => { const s = e.target.closest('select[data-k]'); if (s) { const p = { [s.dataset.k]: s.value }; if (s.dataset.k === 'sector') p.sub = ''; F.setF(p); } });
    let t = 0; $('input[data-k="q"]', box).addEventListener('input', (e) => { clearTimeout(t); t = setTimeout(() => F.setF({ q: e.target.value.trim() }), 250); });
    F.onF(sync); sync();
    box._finSync = sync;
  };

  // ---- KPI cards: items [{ id, label, value, unit, sub, tone, go: fn }]
  const kpis = (box, items) => {
    box.classList.add('fin-kpis');
    box.innerHTML = items.map((k, i) => `<${k.go ? 'button type="button"' : 'div'} class="fin-kpi t-${k.tone || 'orange'}" ${k.go ? `data-go="${i}"` : ''} ${k.title ? `title="${esc(k.title)}"` : ''}>
      <span class="k-l">${esc(k.label)}</span><span class="k-v">${k.value}${k.unit ? `<small>${esc(k.unit)}</small>` : ''}</span><span class="k-s">${k.sub || ''}</span>${k.go ? '<span class="k-go">open register →</span>' : ''}</${k.go ? 'button' : 'div'}>`).join('');
    box.onclick = (e) => { const b = e.target.closest('[data-go]'); if (b) items[Number(b.dataset.go)].go(); };
  };

  // ---- Standard scheme register columns (B). Amounts PKR million.
  const num = (d = 1) => (cell) => { const v = cell.getValue(); return v == null ? '<span class="na">—</span>' : (v < 0 ? `<span class="neg">${d ? f1(v) : f0(v)}</span>` : d ? f1(v) : f0(v)); };
  const pc = (cell) => { const v = cell.getValue(); return v == null ? '<span class="na">—</span>' : v.toFixed(1) + '%'; };
  const sumCalc = (vals) => vals.reduce((s, v) => s + (typeof v === 'number' ? v : 0), 0);
  const calcFmt = (cell) => { const v = cell.getValue(); return v == null ? '' : f1(v); };
  const pill = (txt, tone) => `<span class="fin-pill p-${tone}">${esc(txt)}</span>`;
  const statusTone = (s) => /Problematic \(Red/.test(s) ? 'rose' : /Problematic/.test(s) ? 'orange' : /Fully funded|likely completed/.test(s) ? 'emerald' : /not fully/.test(s) ? 'amber' : /Carried/.test(s) ? 'sky' : /New/.test(s) ? 'yellow' : 'slate';
  const COLS = [
    { k: 'id', title: 'PSDP ID', vis: true, w: 108, frozen: true, text: true },
    { k: 'title', title: 'Scheme Name', vis: true, w: 300, frozen: true, text: true, fmt: (c) => `<span class="lnk">${esc(c.getValue())}</span>` },
    { k: 'fy', title: 'Financial Year', vis: true, w: 92, text: true },
    { k: 'dept', title: 'Department', vis: true, w: 160, text: true },
    { k: 'sector', title: 'Sector', vis: true, w: 150, text: true, tip: 'Broad sector (analytical grouping of the subsectors printed in the books)' },
    { k: 'subsector', title: 'Subsector', vis: false, w: 150, text: true, tip: 'Subsector as printed in the PSDP book' },
    { k: 'district', title: 'District', vis: true, w: 112, text: true },
    { k: 'division', title: 'Division', vis: false, w: 100, text: true },
    { k: 'type', title: 'Scheme Type', vis: true, w: 86, text: true },
    { k: 'initFy', title: 'Initiation Year', vis: true, w: 92, text: true, tip: 'Year in the permanent PSDP ID (year of first PSDP inclusion; a proxy). The first appearance verified in the three available books is in the next column.' },
    { k: 'firstBook', title: 'First Verified Appearance', vis: true, w: 96, text: true, tip: 'First of the three available PSDP books (2024-25, 2025-26, 2026-27) that lists the scheme' },
    { k: 'cost', title: 'Approved Cost', vis: true, w: 108, money: true, tip: 'Approved cost printed in the selected year’s book (PKR million)' },
    { k: 'alloc', title: 'Allocation', vis: true, w: 100, money: true, tip: 'Original allocation for the selected financial year (PKR million)' },
    { k: 'exp', title: 'Cumulative Expenditure', vis: true, w: 118, money: true, tip: 'Cumulative actual expenditure up to 30 June before the selected year, as printed (PKR million)',
      fmt: (c) => { const v = c.getValue(); return v == null ? '<span class="na">—</span>' : `${f1(v)}<span class="sub">to ${esc(c.getRow().getData().expTo)}</span>`; } },
    { k: 'expTo', title: 'Expenditure reported to', vis: false, w: 104, text: true, download: true },
    { k: 'annual', title: 'Annual Expenditure (in year, actual)', vis: false, w: 120, money: true, tip: 'Actual expenditure during the selected year = next book’s cumulative expenditure − this book’s. Not yet reported for FY 2026-27.' },
    { k: 'releases', title: 'Actual Releases', vis: false, w: 96, money: true, tip: 'Releases are not printed in the PSDP books', fmt: () => '<span class="na">Not reported</span>' },
    { k: 'fpP', title: 'Financial Progress', vis: true, w: 90, pct: true, tip: 'Cumulative expenditure ÷ approved cost. Financial, not physical, progress.' },
    { k: 'tf', title: 'Throw-Forward', vis: true, w: 112, money: true, tip: 'Remaining financial liability = approved cost − cumulative expenditure (PKR million)' },
    { k: 'tfPct', title: 'Throw-Forward %', vis: true, w: 92, pct: true, tip: 'Remaining liability ÷ approved cost' },
    { k: 'addl', title: 'Additional Funding Required', vis: true, w: 120, money: true, tip: 'Funding gap for financial completion = max(0, remaining liability − allocation)' },
    { k: 'surplus', title: 'Potential Allocation Surplus', vis: false, w: 112, money: true, tip: 'max(0, allocation − remaining liability). Not automatically available for reallocation.' },
    { k: 'coverP', title: 'Allocation Coverage of Remaining', vis: false, w: 104, pct: true, tip: 'Allocation ÷ remaining liability' },
    { k: 'clsL', title: 'Completion Potential (FY 2026-27)', vis: false, w: 170, text: true },
    { k: 'risk', title: 'Risk Class (2026-27)', vis: false, w: 90, text: true },
    { k: 'age', title: 'Age (years)', vis: false, w: 74, int: true },
    { k: 'flags', title: 'Flags', vis: false, w: 140, text: true },
    { k: 'status', title: 'Status', vis: true, w: 170, text: true, fmt: (c) => pill(c.getValue(), statusTone(c.getValue())) },
    { k: 'anom', title: 'Data Checks', vis: false, w: 170, text: true }
  ];
  const rowOf = (v) => ({
    key: v.key, id: v.id, title: v.title, fy: v.fy, b: v.b, dept: v.dept, sector: v.sector, subsector: v.subsector, district: v.district, division: v.division,
    type: v.type, initFy: v.initFy, firstBook: v.firstBook, cost: v.cost, alloc: v.alloc, exp: v.exp, expTo: v.expTo, annual: v.annual, releases: null,
    fpP: v.fp == null ? null : v.fp * 100, tf: v.tf, tfPct: v.tfPct, addl: v.addl, surplus: v.surplus, coverP: v.cover == null ? null : v.cover * 100,
    clsL: v.cls ? F.CLS_BY[v.cls].label : '', risk: v.risk, age: v.age,
    flags: [v.problematic ? 'Problematic' : '', v.legacy ? 'Legacy' : '', v.completed ? 'Likely completed' : ''].filter(Boolean).join(', '),
    status: v.status, anom: v.anomalies.join('; ')
  });
  const colDef = (c, opts) => {
    const d = { title: c.money ? c.title + ' (PKR M)' : c.pct ? c.title + ' (%)' : c.title, field: c.k, visible: (opts.show || []).includes(c.k) ? true : (opts.hide || []).includes(c.k) ? false : c.vis, width: c.w, minWidth: Math.min(c.w, 70),
      headerSort: true, headerWordWrap: true, headerTooltip: c.tip || false, resizable: true, frozen: !!c.frozen, download: c.download };
    if (c.money) Object.assign(d, { hozAlign: 'right', headerHozAlign: 'right', sorter: 'number', formatter: c.fmt || num(1), bottomCalc: c.k === 'releases' ? undefined : sumCalc, bottomCalcFormatter: calcFmt });
    else if (c.pct) Object.assign(d, { hozAlign: 'right', headerHozAlign: 'right', sorter: 'number', formatter: pc });
    else if (c.int) Object.assign(d, { hozAlign: 'right', headerHozAlign: 'right', sorter: 'number', formatter: num(0) });
    else Object.assign(d, { formatter: c.fmt || ((cell) => esc(cell.getValue() ?? '')), sorter: 'string' });
    if (c.k === 'title') { d.bottomCalc = () => 'Total (filtered rows)'; d.formatter = c.fmt; d.variableHeight = true; }
    if (c.k === 'fpP') { d.bottomCalc = (v, data) => { const c2 = sumCalc(data.map((x) => x.cost)); return c2 ? sumCalc(data.map((x) => x.exp)) / c2 * 100 : null; }; d.bottomCalcFormatter = (x) => (x.getValue() == null ? '' : x.getValue().toFixed(1) + '%'); }
    if (c.k === 'tfPct') { d.bottomCalc = (v, data) => { const c2 = sumCalc(data.map((x) => x.cost)); return c2 ? sumCalc(data.map((x) => x.tf)) / c2 * 100 : null; }; d.bottomCalcFormatter = (x) => (x.getValue() == null ? '' : x.getValue().toFixed(1) + '%'); }
    if (c.k === 'releases') { d.accessorDownload = () => 'Not reported'; }
    return d;
  };
  // table(box, views, { name, show:[], hide:[], extra:[{k,title,get,money,pct,text}], height, latestToggle, sort })
  const table = (box, vs, opts = {}) => {
    box.classList.add('fin-tblwrap');
    const multiYear = new Set(vs.map((v) => v.b)).size > 1;
    let perScheme = multiYear && opts.latestToggle !== false;
    box.innerHTML = `<div class="fin-tbl-bar"><span class="cnt" data-k="cnt"></span>${multiYear ? '<label class="fin-note flex items-center gap-1.5"><input type="checkbox" data-k="latest"' + (perScheme ? ' checked' : '') + '> One row per scheme (latest selected year)</label>' : ''}
      <span class="grow"></span><label class="tbz-search" style="order:0;flex:0 1 220px"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/></svg><input type="search" placeholder="Search this table…" data-k="q" aria-label="Search this table"></label>
      <button type="button" class="fin-btn" data-k="cols">Columns ▾</button><button type="button" class="fin-btn" data-k="csv">CSV</button><button type="button" class="fin-btn pri" data-k="xlsx">Excel</button></div>
      <div class="tbz fin-tbl tbz-click" data-k="grid"></div><p class="fin-note mt-1.5">All amounts in PKR million. Totals row adds the rows currently shown (after filters and search). Click a scheme for its full history and profile.</p>`;
    const extra = (opts.extra || []).map((x) => ({ ...x, vis: true }));
    const cols = COLS.slice(0, COLS.findIndex((c) => c.k === 'status')).concat(extra, COLS.slice(COLS.findIndex((c) => c.k === 'status')));
    const data = () => { const list = perScheme ? F.latest(vs) : vs; return list.map((v) => { const r = rowOf(v); extra.forEach((x) => { r[x.k] = x.get(v); }); return r; }); };
    const tab = new Tabulator($('[data-k="grid"]', box), {
      data: data(), layout: 'fitDataFill', height: opts.height || '600px', columnCalcs: 'table', renderHorizontal: 'virtual',
      columns: cols.map((c) => colDef(c, opts)), placeholder: opts.empty || 'No schemes match the filters.',
      initialSort: opts.sort ? [{ column: opts.sort[0], dir: opts.sort[1] || 'desc' }] : undefined
    });
    const say = () => { const n = tab.getDataCount('active'), all = tab.getDataCount(); $('[data-k="cnt"]', box).textContent = (n === all ? `${f0(all)} ` : `${f0(n)} of ${f0(all)} `) + (perScheme || !multiYear ? 'schemes' : 'scheme-years'); };
    tab.on('dataFiltered', () => setTimeout(say, 0)); tab.on('tableBuilt', say); tab.on('dataProcessed', () => setTimeout(say, 0));
    tab.on('rowClick', (e, row) => { if (e.target.closest('a,button,input')) return; const d = row.getData(); if (opts.onRow) opts.onRow(d); else location.href = `scheme.html?id=${encodeURIComponent(d.id)}&fy=${d.b}`; });
    let t = 0; $('[data-k="q"]', box).addEventListener('input', (e) => { clearTimeout(t); t = setTimeout(() => { const w = e.target.value.toLowerCase().split(/\s+/).filter(Boolean); if (w.length) tab.setFilter((d) => w.every((x) => (d.id + ' ' + d.title + ' ' + d.district + ' ' + d.dept + ' ' + d.status).toLowerCase().includes(x))); else tab.clearFilter(); }, 150); });
    const lt = $('[data-k="latest"]', box); if (lt) lt.addEventListener('change', () => { perScheme = lt.checked; tab.replaceData(data()); });
    const name = (opts.name || 'PSDP schemes').replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '_');
    $('[data-k="csv"]', box).onclick = () => tab.download('csv', name + '.csv', { bom: true });
    $('[data-k="xlsx"]', box).onclick = () => { if (!window.XLSX) return alertBox(box, 'The Excel library did not load; use CSV.'); tab.download('xlsx', name + '.xlsx', { sheetName: name.slice(0, 30) || 'Schemes' }); };
    $('[data-k="cols"]', box).onclick = (e) => colPicker(e.currentTarget, tab, cols);
    return { tab, set: (nvs) => { vs = nvs; tab.replaceData(data()); } };
  };
  const alertBox = (box, msg) => { const p = document.createElement('p'); p.className = 'fin-warn mt-2'; p.textContent = msg; box.appendChild(p); setTimeout(() => p.remove(), 5000); };
  const colPicker = (btn, tab, cols) => {
    document.querySelectorAll('.fin-pop').forEach((p) => p.remove());
    const pop = document.createElement('div'); pop.className = 'fin-pop';
    pop.innerHTML = '<h4>Show columns</h4>' + cols.filter((c) => !c.frozen).map((c) => { const col = tab.getColumn(c.k); return `<label><input type="checkbox" data-c="${c.k}" ${col && col.isVisible() ? 'checked' : ''}> ${esc(c.title)}</label>`; }).join('');
    document.body.appendChild(pop); const r = btn.getBoundingClientRect();
    pop.style.top = (r.bottom + window.scrollY + 6) + 'px'; pop.style.left = Math.max(8, r.right + window.scrollX - 260) + 'px';
    pop.addEventListener('change', (e) => { const k = e.target.dataset.c; if (!k) return; e.target.checked ? tab.showColumn(k) : tab.hideColumn(k); tab.redraw(); });
    setTimeout(() => document.addEventListener('click', function off(ev) { if (!pop.contains(ev.target)) { pop.remove(); document.removeEventListener('click', off); } }), 0);
  };

  // ---- Drawer: a filtered register opened from a KPI card or chart
  let drawer;
  const openRegister = (title, sub, vs, opts = {}) => {
    if (!drawer) {
      drawer = document.createElement('div'); drawer.className = 'fin-drawer'; drawer.setAttribute('role', 'dialog'); drawer.setAttribute('aria-modal', 'true');
      drawer.innerHTML = '<div class="bg" data-x></div><div class="pane"><div class="hd"><div><h3></h3><p class="fin-note mt-1"></p></div><button type="button" class="fin-btn" data-x aria-label="Close">Close ✕</button></div><div class="bd"></div></div>';
      document.body.appendChild(drawer);
      drawer.addEventListener('click', (e) => { if (e.target.closest('[data-x]')) close(); });
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && drawer.classList.contains('open')) close(); });
    }
    const close = () => { drawer.classList.remove('open'); $('.bd', drawer).innerHTML = ''; };
    $('h3', drawer).textContent = title; $('.hd p', drawer).innerHTML = sub || '';
    drawer.classList.add('open');
    const holder = document.createElement('div'); $('.bd', drawer).replaceChildren(holder);
    if (opts.before) { const b = document.createElement('div'); b.className = 'mb-3'; b.innerHTML = opts.before; $('.bd', drawer).prepend(b); }
    table(holder, vs, { name: title, height: 'calc(100vh - 210px)', ...opts });
  };

  // ---- Horizontal bars: items [{ label, value, segs:[{v,color,name}], right, go }]
  const hbars = (box, items, o = {}) => {
    const mx = Math.max(1e-9, ...items.map((x) => (x.segs ? x.segs.reduce((s, g) => s + Math.max(0, g.v), 0) : Math.max(0, x.value))));
    box.className = 'fin-hbar';
    box.innerHTML = items.map((x, i) => {
      const segs = x.segs || [{ v: x.value, color: o.color || 'var(--px-accent)', name: '' }];
      return `<span class="l" ${x.go ? `data-go="${i}"` : ''} title="${esc(x.label)}">${esc(x.label)}</span><span class="t" ${x.go ? `data-go="${i}"` : ''}>${segs.map((g) => `<b style="width:${Math.max(0, g.v) / mx * 100}%;background:${g.color}" title="${esc(g.name)}: ${esc(o.fmt ? o.fmt(g.v) : f1(g.v))}"></b>`).join('')}</span><span class="r">${x.right ?? (o.fmt ? o.fmt(x.value) : f1(x.value))}</span>`;
    }).join('');
    box.onclick = (e) => { const g = e.target.closest('[data-go]'); if (g) items[Number(g.dataset.go)].go(); };
  };

  // ---- Clickable matrix (heat grid): rows × columns of schemes. o: { rows:[{k,label,fn}], cols:[{k,label,fn}], metric:'n'|'tf'|'addl'|'cost', title(r,c), onCell(list, r, c) }
  const matrix = (box, vs, o) => {
    o = { ...o, cols: o.cols.filter((c) => vs.some(c.fn)) }; // no empty columns
    const val = (l) => (o.metric === 'n' ? l.length : FIN.sum(l, o.metric));
    const fmtV = (x) => (o.metric === 'n' ? f0(x) : money(x, { bare: true }));
    const nS = (n) => `${f0(n)} scheme${n === 1 ? '' : 's'}`;
    const cells = o.rows.map((r) => o.cols.map((c) => vs.filter((v) => r.fn(v) && c.fn(v))));
    const rowL = o.rows.map((r) => vs.filter(r.fn)), colL = o.cols.map((c) => vs.filter(c.fn));
    const mx = Math.max(1e-9, ...cells.flat().map(val));
    const tone = (x) => { const a = Math.sqrt(x / mx); return `background:color-mix(in srgb, var(--px-accent) ${Math.round(6 + a * 62)}%, var(--color-panel));${a > .55 ? 'color:#fff' : ''}`; };
    const sub = (l) => (o.metric === 'n' ? money(FIN.sum(l, 'tf')) : nS(l.length));
    box.innerHTML = `<div class="fin-scroll" style="max-height:none"><table class="fin-mx"><thead><tr><th class="c0">${esc(o.corner || '')}${o.metric === 'n' ? '' : `<br><span style="color:var(--px-accent)">Values in ${esc(unitLabel())}</span>`}</th>${o.cols.map((c) => `<th>${esc(c.label)}</th>`).join('')}<th class="tot">Total</th></tr></thead><tbody>
      ${o.rows.map((r, i) => `<tr><th class="c0">${esc(r.label)}</th>${o.cols.map((c, j) => { const l = cells[i][j]; return l.length ? `<td data-i="${i}" data-j="${j}" style="${tone(val(l))}" title="${esc(r.label)} · ${esc(c.label)}: ${nS(l.length)}, remaining ${money(FIN.sum(l, 'tf'))}"><b>${fmtV(val(l))}</b><span>${sub(l)}</span></td>` : '<td class="z">–</td>'; }).join('')}
        <td class="tot" data-i="${i}" data-j="-1"><b>${fmtV(val(rowL[i]))}</b><span>${sub(rowL[i])}</span></td></tr>`).join('')}
      <tr class="tot"><th class="c0">Total</th>${o.cols.map((c, j) => `<td class="tot" data-i="-1" data-j="${j}"><b>${fmtV(val(colL[j]))}</b><span>${sub(colL[j])}</span></td>`).join('')}<td class="tot" data-i="-1" data-j="-1"><b>${fmtV(val(vs))}</b><span>${sub(vs)}</span></td></tr>
      </tbody></table></div>`;
    box.onclick = (e) => { const td = e.target.closest('td[data-i]'); if (!td) return; const i = +td.dataset.i, j = +td.dataset.j;
      const l = i < 0 && j < 0 ? vs : i < 0 ? colL[j] : j < 0 ? rowL[i] : cells[i][j]; if (l.length) o.onCell(l, i < 0 ? null : o.rows[i], j < 0 ? null : o.cols[j]); };
  };

  // Small summary table: cols [{t, k|get, n:true, fmt}], rows; rows may have go()
  const stat = (box, cols, rows, o = {}) => {
    const cell = (c, r) => { const v = c.get ? c.get(r) : r[c.k]; return c.fmt ? c.fmt(v, r) : v == null ? '—' : typeof v === 'number' ? f1(v) : esc(v); };
    const head = (c) => c.t + ((c.u || (c.n && !c.fmt && c.u !== false)) ? ' (PKR M)' : '');
    box.innerHTML = `<div class="fin-scroll" style="max-height:${o.h || 520}px"><table class="fin-st"><thead><tr>${cols.map((c) => `<th class="${c.n ? 'n' : ''}" ${c.tip ? `title="${esc(c.tip)}"` : ''}>${esc(head(c))}</th>`).join('')}</tr></thead><tbody>
      ${rows.map((r, i) => `<tr ${r.go ? `data-go="${i}" tabindex="0"` : ''}>${cols.map((c) => `<td class="${c.n ? 'n' : ''}">${cell(c, r)}</td>`).join('')}</tr>`).join('')}</tbody>
      ${o.foot ? `<tfoot><tr>${cols.map((c) => `<td class="${c.n ? 'n' : ''}">${o.foot[c.k] != null ? (c.fmt ? c.fmt(o.foot[c.k], o.foot) : typeof o.foot[c.k] === 'number' ? f1(o.foot[c.k]) : esc(o.foot[c.k])) : ''}</td>`).join('')}</tr></tfoot>` : ''}</table></div>`;
    box.onclick = (e) => { const tr = e.target.closest('tr[data-go]'); if (tr) rows[Number(tr.dataset.go)].go(); };
    box.onkeydown = (e) => { const tr = e.target.closest('tr[data-go]'); if (tr && e.key === 'Enter') rows[Number(tr.dataset.go)].go(); };
  };

  const csv = (name, header, rows) => {
    const q = (v) => { const s = v == null ? '' : String(v); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    const blob = new Blob(['﻿' + [header, ...rows].map((r) => r.map(q).join(',')).join('\n')], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  };
  const xlsx = (name, sheets) => { // sheets: [{ name, header, rows }]
    if (!window.XLSX) return false;
    const wb = XLSX.utils.book_new(); sheets.forEach((s) => XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([s.header, ...s.rows]), s.name.slice(0, 30)));
    XLSX.writeFile(wb, name); return true;
  };

  return { $, esc, f0, f1, f2, pct, money, matrix, unitLabel, unitSwitch, onUnit, get unit() { return unit; }, filterBar, kpis, table, openRegister, hbars, stat, pill, statusTone, csv, xlsx, COLS };
})();
