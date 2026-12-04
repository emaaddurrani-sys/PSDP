# Department & Sector Performance (D6 summaries) and the Data validation & reconciliation report (G)
exec((HERE / 'fincommon.py').read_text(encoding='utf-8'))

body = FILTERS + '\n' + panel('d6', 'Completion opportunities by department, sector and place', 'FY 2026-27 book. Which groups can finish the most schemes, with what money. Click a row for its schemes; sort by clicking a column header in the Excel export or the register.',
    '''<div class="fin-fy mb-3" id="g-tabs"><button type="button" class="fin-chip" data-g="dept">Department</button><button type="button" class="fin-chip" data-g="sector">Sector</button><button type="button" class="fin-chip" data-g="subsector">Subsector</button>
<button type="button" class="fin-chip" data-g="division">Division</button><button type="button" class="fin-chip" data-g="district">District</button><button type="button" class="fin-chip" data-g="type">New vs ongoing</button>
<select class="fin-sel" id="g-sort" style="width:240px"><option value="ready">Rank: schemes completable (existing allocation + minor)</option><option value="tf">Rank: throw-forward</option><option value="addl">Rank: additional funding required</option><option value="n">Rank: number of schemes</option><option value="util">Rank: FY 2025-26 spend ÷ allocation</option></select></div>
<div class="fin-grid2 mb-4"><div><h3 class="fin-lab mb-2">Greatest completion opportunities</h3><div id="g-bars"></div><div class="fin-legend mt-2"><span><i style="background:#34D399"></i>Completable with existing allocation</span><span><i style="background:#38BDF8"></i>Need a minor top-up</span></div></div>
<div><h3 class="fin-lab mb-2">Largest additional funding requirement</h3><div id="g-bars2"></div></div></div><div id="g-table"></div>''', '<a class="fin-btn" href="app.html#places">District map →</a><button type="button" class="fin-btn pri" id="g-x">Excel</button>')

script = '''<script data-purpose="departments">
(() => {
  const { $, f0, f1, money, pct, esc } = FUI;
  FUI.filterBar($('#filters'), { fixedFy: 'Completion figures use the 2026-27 book; FY 2025-26 utilisation uses actual spending of the same schemes.' });
  let g = 'dept';
  const rowsOf = (vs) => Array.from(FIN.groupBy(vs, g === 'type' ? 'type' : g)).map(([k, l]) => {
    const a = FIN.agg(l); const full = l.filter((v) => v.cls !== 'nodata' && v.addl <= FIN.T.zero), minor = l.filter((v) => v.cls === 'minor'), exp27 = l.filter((v) => v.cls === 'full');
    const s25 = l.filter((v) => v.raw.in_2526 === 1 && FIN.isNum(v.raw.spend_2526) && v.raw.spend_2526 >= 0 && v.raw.alloc_2526 > 0);
    const notDone = l.filter((v) => v.cls !== 'full');
    return { k, l, ...a, prob: l.filter((v) => v.problematic).length, full: full.length, minor: minor.length, minorAddl: FIN.sum(minor, 'addl'), exp27: exp27.length, ready: full.length + minor.length,
      after: FIN.sum(notDone, 'tf'), util: s25.length ? FIN.sum(s25.map((v) => ({ x: v.raw.spend_2526 })), 'x') / FIN.sum(s25.map((v) => ({ x: v.raw.alloc_2526 })), 'x') : null, fp: a.cost ? a.exp / a.cost : null,
      fullL: full, minorL: minor };
  });
  const draw = () => {
    const vs = FIN.cur(FIN.getF()); const sort = $('#g-sort').value;
    document.querySelectorAll('#g-tabs [data-g]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.g === g)));
    const R = rowsOf(vs).sort((a, b) => (b[sort] ?? -1) - (a[sort] ?? -1));
    const top = R.slice().sort((a, b) => b.ready - a.ready).slice(0, 15);
    FUI.hbars($('#g-bars'), top.map((r) => ({ label: r.k, value: r.ready, right: `${f0(r.full)} + ${f0(r.minor)} · ${money(r.minorAddl)}`, segs: [{ v: r.full, color: '#34D399', name: 'Existing allocation' }, { v: r.minor, color: '#38BDF8', name: 'Minor top-up' }],
      go: () => FUI.openRegister(`${r.k}: completable schemes`, 'Existing allocation covers them, or a minor top-up does', r.fullL.concat(r.minorL), { show: ['clsL'], sort: ['addl', 'asc'] }) })), { fmt: f0 });
    const top2 = R.slice().sort((a, b) => b.addl - a.addl).slice(0, 15);
    FUI.hbars($('#g-bars2'), top2.map((r) => ({ label: r.k, value: r.addl, right: money(r.addl), go: () => FUI.openRegister(`${r.k}: all schemes`, '', r.l, { show: ['clsL'], sort: ['addl', 'desc'] }) })), { fmt: money, color: '#FB7185' });
    const A = FIN.agg(vs);
    const C = [{ t: { dept: 'Department', sector: 'Sector', subsector: 'Subsector', division: 'Division', district: 'District', type: 'Scheme type' }[g], k: 'k' }, { t: 'Total schemes', k: 'n', n: true, fmt: f0 }, { t: 'New', k: 'newN', n: true, fmt: f0 },
      { t: 'Problematic', k: 'prob', n: true, fmt: f0 }, { t: 'Approved cost', k: 'cost', n: true }, { t: 'Allocation 26-27', k: 'alloc', n: true }, { t: 'Exp. to Jun-26', k: 'exp', n: true }, { t: 'Financial progress', k: 'fp', n: true, fmt: (v) => pct(v) },
      { t: 'Throw-forward', k: 'tf', n: true }, { t: 'Completable with existing allocation', k: 'full', n: true, fmt: f0 }, { t: 'Need minor top-up', k: 'minor', n: true, fmt: f0 },
      { t: 'Total additional funding required', k: 'addl', n: true }, { t: 'Potential allocation surplus', k: 'surplus', n: true }, { t: 'Potentially completable in FY 2026-27', k: 'exp27', n: true, fmt: f0, tip: 'The 2026-27 allocation covers the remaining cost' },
      { t: 'Remaining liability after completing those', k: 'after', n: true, tip: 'Throw-forward of the schemes not expected to complete in FY 2026-27' }, { t: 'FY 2025-26 spend ÷ allocation', k: 'util', n: true, fmt: (v) => pct(v), tip: 'Actual spending of the same schemes ÷ their 2025-26 allocation' }];
    const T = { k: 'Total', ...A, prob: vs.filter((v) => v.problematic).length, full: R.reduce((s, r) => s + r.full, 0), minor: R.reduce((s, r) => s + r.minor, 0), exp27: R.reduce((s, r) => s + r.exp27, 0), after: R.reduce((s, r) => s + r.after, 0), fp: A.cost ? A.exp / A.cost : null, util: null };
    FUI.stat($('#g-table'), C, R.map((r) => ({ ...r, go: () => FUI.openRegister(`${r.k}: all schemes`, `${f0(r.n)} schemes`, r.l, { show: ['clsL'], sort: ['addl', 'asc'] }) })), { foot: T, h: 640 });
    $('#g-x').onclick = () => { const H = C.map((c) => c.t); const rows = R.map((r) => C.map((c) => (c.k === 'fp' || c.k === 'util') ? (r[c.k] == null ? null : Math.round(r[c.k] * 1000) / 10) : r[c.k]));
      if (!FUI.xlsx(`PSDP_${g}_performance_2026-27.xlsx`, [{ name: 'Performance', header: H, rows }])) FUI.csv(`PSDP_${g}_performance_2026-27.csv`, H, rows); };
  };
  $('#g-tabs').addEventListener('click', (e) => { const b = e.target.closest('[data-g]'); if (b) { g = b.dataset.g; draw(); } });
  $('#g-sort').addEventListener('change', draw);
  FIN.onF(draw); FUI.onUnit(draw); draw();
})();
</script>'''
page('departments.html', 'Department & Sector Performance · PSDP Pulse', 'departments', header('Department & Sector Performance', 'FY 2026-27', 'Which departments and sectors offer the greatest completion opportunities'), body, script)

# ---- Data validation & reconciliation (G)
vbody = '''<section class="fin-panel"><div class="flex flex-wrap items-center justify-between gap-3"><div><h2 class="text-base font-bold" style="color:var(--color-fg)">Data reconciliation report</h2>
<p class="fin-note mt-1" style="max-width:980px">Every check runs live in your browser on the same data and code as the dashboard (src/finchecks.js); the automated tests in <code>tests/test_fin.js</code> run the same checks. Source totals are the printed Grand Totals of each PSDP book.</p></div>
<div class="flex gap-2"><span id="v-sum" class="fin-note"></span><button type="button" class="fin-btn pri" id="v-x">Download report (Excel)</button></div></div></section>
''' + panel('v', 'Checks', 'Source totals, dashboard totals, differences and status.', '<div id="v-table"></div>') + '\n' + panel('vi', 'Unresolved issues and data limitations', 'What the source documents cannot tell us, and how each module handles it.', '<ul id="v-issues" class="fin-note space-y-1.5" style="list-style:disc;padding-left:18px"></ul>')
vscript = '''<script src="src/finchecks.js"></script>
<script data-purpose="validation">
(() => {
  const { $, f1, esc } = FUI;
  const R = FINCHECKS.run(); const tone = { pass: 'emerald', warn: 'amber', fail: 'rose', info: 'sky' };
  const fmt = (v) => (v == null ? '' : typeof v === 'number' ? (Number.isInteger(v) ? v.toLocaleString('en-US') : f1(v)) : esc(v));
  const c = (s) => R.filter((r) => r.status === s).length;
  $('#v-sum').innerHTML = `<span class="fin-pill p-emerald">${c('pass')} pass</span> <span class="fin-pill p-amber">${c('warn')} to verify</span> <span class="fin-pill p-rose">${c('fail')} fail</span> <span class="fin-pill p-sky">${c('info')} info</span>`;
  FUI.stat($('#v-table'), [{ t: 'Area', k: 'area' }, { t: 'Check', k: 'check' }, { t: 'Source', k: 'source', n: true, fmt }, { t: 'Dashboard', k: 'dashboard', n: true, fmt }, { t: 'Difference', k: 'diff', n: true, fmt: (v) => (v == null ? '' : (Math.abs(v) < 0.005 ? '0' : f1(v))) },
    { t: 'Status', k: 'status', fmt: (v) => `<span class="fin-pill p-${tone[v]}">${v}</span>` }, { t: 'Note', k: 'note' }], R, { h: 900 });
  $('#v-issues').innerHTML = FINCHECKS.issues.map((x) => `<li>${esc(x)}</li>`).join('');
  $('#v-x').onclick = () => { const H = ['Area', 'Check', 'Source', 'Dashboard', 'Difference', 'Status', 'Note']; const rows = R.map((r) => [r.area, r.check, r.source, r.dashboard, r.diff, r.status, r.note]);
    if (!FUI.xlsx('PSDP_data_reconciliation_report.xlsx', [{ name: 'Checks', header: H, rows }, { name: 'Limitations', header: ['Unresolved issue / limitation'], rows: FINCHECKS.issues.map((x) => [x]) }])) FUI.csv('PSDP_data_reconciliation_report.csv', H, rows); };
})();
</script>'''
page('validation.html', 'Data validation & reconciliation · PSDP Pulse', 'validation', header('Data validation & reconciliation', 'Section G', 'Source totals, dashboard totals, differences and unresolved issues'), vbody, vscript)
