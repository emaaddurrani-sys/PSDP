# All PSDP Schemes, Problematic Schemes and Legacy Schemes: the standard scheme register (section B)
exec((HERE / 'fincommon.py').read_text(encoding='utf-8'))

REG = [
    ('schemes.html', 'schemes', 'All PSDP Schemes', 'Standard register', 'Every scheme in the selected PSDP books, with the mandatory financial columns', 'null',
     'All PSDP schemes'),
    ('problematic.html', 'problematic-reg', 'Problematic Schemes', 'Red and Orange, FY 2026-27',
     'Ongoing schemes scored Red or Orange in the 2026-27 risk assessment (a screen for verification, not a finding of failure)', "{ group: 'problematic' }", 'Problematic schemes'),
    ('legacy.html', 'legacy-reg', 'Legacy Schemes', 'Ongoing more than 5 years',
     'Ongoing schemes whose PSDP ID year is more than five years before the selected book', "{ group: 'legacy' }", 'Legacy schemes'),
]
for fname, nav, title, badge, sub, lock, xname in REG:
    deeper = {'problematic-reg': '<a class="fin-btn" href="app.html#problems">Problem analysis →</a><a class="fin-btn" href="app.html#causes">Root causes →</a><a class="fin-btn" href="app.html#recovery">Recovery actions →</a>',
              'legacy-reg': '<a class="fin-btn" href="app.html#legacy">Legacy analysis →</a><a class="fin-btn" href="app.html#funding">Continuous funding →</a>'}.get(nav, '<a class="fin-btn" href="projects.html">Book explorer (one year at a time) →</a>')
    mx = panel('legacy-matrix', 'Legacy schemes at a glance', 'Rows: how long the scheme has been in the PSDP (from its PSDP ID year). Columns: choose below. Each cell shows the number of schemes and their remaining liability; darker = more. Click any cell, row or column total to open those schemes.',
        '''<div class="flex flex-wrap items-end gap-3 mb-3"><label><span class="fin-lab">Columns</span><select class="fin-sel" id="mx-c" style="width:190px"><option value="fp">Financial progress</option><option value="tfb">Throw-forward %</option><option value="sector">Sector</option><option value="division">Division</option><option value="dept">Department</option></select></label>
<label><span class="fin-lab">Cell value</span><select class="fin-sel" id="mx-m" style="width:230px"><option value="n">Number of schemes</option><option value="tf">Throw-forward (remaining liability)</option><option value="addl">Additional funding required</option><option value="cost">Approved cost</option></select></label></div><div id="mx"></div>''') + '\n' if nav == 'legacy-reg' else ''
    body = FILTERS + '\n<div id="lockmsg"></div>\n<section id="kpis" aria-label="Key figures"></section>\n' + mx + panel(
        'register', title + ' register',
        'One row per scheme and year. Approved cost, allocation and cumulative expenditure are as printed in each year’s PSDP book; throw-forward is the remaining financial liability (approved cost − cumulative expenditure); additional funding is what the year’s allocation leaves uncovered. Use “Columns” for annual expenditure, releases, surplus, completion potential and data checks.',
        '<div id="reg"></div>', deeper)
    script = '''<script data-purpose="register">
(() => {
  const LOCK = ''' + lock + ''';
  const { $ } = FUI;
  FUI.filterBar($('#filters'));
  if (LOCK) { const s = document.querySelector('#filters select[data-k="group"]'); if (s) { s.disabled = true; s.value = LOCK.group; s.title = 'Fixed on this page'; s.closest('.fin-fsel').classList.add('on', 'locked'); } }
  const draw = () => {
    const f = { ...FIN.getF(), ...(LOCK || {}) };
    const vs = FIN.views(f), u = FIN.latest(vs), a = FIN.agg(u);
    const warn = LOCK && LOCK.group === 'problematic' && !f.fy.includes('2627') ? '<p class="fin-warn"><b>Risk classes exist only for FY 2026-27.</b> Select FY 2026–27 to list problematic schemes; earlier books were not risk-scored.</p>' : '';
    $('#lockmsg').innerHTML = warn;
    const lt50 = u.filter((v) => v.tfPct != null && v.tfPct >= 0 && v.tfPct < 50).length, an = u.filter((v) => v.anomalies.length).length;
    const open = (t, list, sub) => () => FUI.openRegister(t, sub || '', list);
    FUI.kpis($('#kpis'), [
      { label: 'Schemes', value: FUI.f0(a.n), sub: `${FUI.f0(a.newN)} new · ${FUI.f0(a.n - a.newN)} ongoing` + (f.fy.length > 1 ? ' · each counted once' : ''), tone: 'sky' },
      { label: 'Approved cost', value: FUI.money(a.cost, { bare: true }), unit: FUI.unitLabel(), sub: 'latest selected book per scheme', tone: 'indigo' },
      { label: 'Allocation', value: FUI.money(a.alloc, { bare: true }), unit: FUI.unitLabel(), sub: 'that year’s original allocation', tone: 'orange' },
      { label: 'Cumulative expenditure', value: FUI.money(a.exp, { bare: true }), unit: FUI.unitLabel(), sub: `financial progress ${FUI.pct(a.cost ? a.exp / a.cost : null)}`, tone: 'emerald' },
      { label: 'Throw-forward (remaining liability)', value: FUI.money(a.tf, { bare: true }), unit: FUI.unitLabel(), sub: `${FUI.pct(a.cost ? a.tf / a.cost : null)} of approved cost`, tone: 'amber' },
      { label: 'Additional funding required', value: FUI.money(a.addl, { bare: true }), unit: FUI.unitLabel(), sub: 'after the year’s allocation', tone: 'rose' },
      { label: 'Less than 50% throw-forward', value: FUI.f0(lt50), sub: 'remaining liability under half of cost', tone: 'teal', go: open('Schemes with less than 50% throw-forward', u.filter((v) => v.tfPct != null && v.tfPct >= 0 && v.tfPct < 50)) },
      { label: 'Data checks to verify', value: FUI.f0(an), sub: 'missing values, allocation above need, restated expenditure', tone: 'slate', go: open('Schemes with data checks', u.filter((v) => v.anomalies.length), 'Open the Data Checks column to see each issue.') }
    ]);
    if (document.getElementById('mx')) drawMx(u);
    FUI.table($('#reg'), vs, { name: ''' + repr(xname) + ''', sort: ['tf', 'desc'], show: LOCK && LOCK.group === 'problematic' ? ['risk'] : LOCK ? ['age'] : [] });
  };
  function drawMx(u) {
    const AGE = [['6–10 years', 6, 10], ['11–15 years', 11, 15], ['16–20 years', 16, 20], ['Over 20 years', 21, 999]].map(([label, lo, hi]) => ({ k: label, label, fn: (v) => v.age >= lo && v.age <= hi }));
    const top = (key, n) => { const m = FIN.groupBy(u, key); const L = Array.from(m).sort((a, b) => FIN.sum(b[1], 'tf') - FIN.sum(a[1], 'tf')); const keep = L.slice(0, n).map((x) => x[0]);
      const cols = keep.map((k) => ({ k, label: k, fn: (v) => v[key] === k })); if (L.length > n) cols.push({ k: 'other', label: 'All others', fn: (v) => !keep.includes(v[key]) }); return cols; };
    const ck = document.getElementById('mx-c').value;
    const COLS = {
      fp: [['Nothing spent', -1, 0.000001], ['1–24%', 0.000001, 0.25], ['25–49%', 0.25, 0.5], ['50–79%', 0.5, 0.8], ['80–99%', 0.8, 0.99999], ['100% spent', 0.99999, 9]].map(([label, lo, hi]) => ({ k: label, label: label + (label.includes('%') && !label.includes('spent') ? ' spent' : ''), fn: (v) => v.fp != null && v.fp >= lo && v.fp < hi })),
      tfb: FIN.TFB.map((b) => ({ k: b.k, label: b.label.split(' — ')[0], fn: (v) => v.tfBand === b.k })),
      sector: top('sector', 8), division: top('division', 9), dept: top('dept', 8)
    }[ck];
    const lab = { fp: 'Financial progress (spent ÷ cost)', tfb: 'Throw-forward % of cost', sector: 'Sector', division: 'Division', dept: 'Department' }[ck];
    FUI.matrix(document.getElementById('mx'), u, { rows: AGE, cols: COLS, metric: document.getElementById('mx-m').value, corner: 'Age ↓ · ' + lab + ' →',
      onCell: (l, r, c) => FUI.openRegister(`Legacy schemes${r ? ' · ' + r.label : ''}${c ? ' · ' + c.label : ''}`, `${FUI.f0(l.length)} schemes · remaining ${FUI.money(FIN.sum(l, 'tf'))}`, l, { show: ['age'], sort: ['tf', 'desc'] }) });
  }
  ['mx-c', 'mx-m'].forEach((id) => { const e = document.getElementById(id); if (e) e.addEventListener('change', draw); });
  FIN.onF(draw); FUI.onUnit(draw); draw();
})();
</script>'''
    page(fname, f'{title} · PSDP Pulse', nav, header(title, badge, sub), body, script)
