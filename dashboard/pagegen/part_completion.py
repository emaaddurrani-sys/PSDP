# FY 2026-2027 Completion Potential (A2), Expected Completion (A3) and Less than 50% Throw-Forward (A4)
exec((HERE / 'fincommon.py').read_text(encoding='utf-8'))

THR = '''<div class="grid gap-3" style="grid-template-columns:repeat(auto-fill,minmax(170px,1fr))">
<label><span class="fin-lab">Minor top-up: up to</span><input class="fin-sel" type="number" min="1" max="100" step="1" data-t="minorPct" data-k100> <span class="fin-note">% of approved cost</span></label>
<label><span class="fin-lab">Moderate top-up: up to</span><input class="fin-sel" type="number" min="1" max="100" step="1" data-t="modPct" data-k100> <span class="fin-note">% of approved cost</span></label>
<label><span class="fin-lab">Substantial: up to</span><input class="fin-sel" type="number" min="1" max="100" step="1" data-t="substPct" data-k100> <span class="fin-note">% (above = unlikely)</span></label>
<label><span class="fin-lab">Execution concern if need exceeds</span><input class="fin-sel" type="number" min="1" max="10" step="0.1" data-t="capFactor"> <span class="fin-note">× best year of actual spending</span></label>
<label><span class="fin-lab">New scheme with no history from</span><input class="fin-sel" type="number" min="1" step="10" data-t="newLargeM"> <span class="fin-note">PKR M approved cost</span></label>
<div class="flex items-end gap-2"><button type="button" class="fin-btn pri" id="t-apply">Apply thresholds</button><button type="button" class="fin-btn" id="t-reset">Defaults</button></div>
</div>'''

METHOD = '''<div class="fin-note space-y-1.5">
<p><b>Remaining financial requirement</b> = latest approved cost − cumulative expenditure to 30 June 2026 (both from the 2026-27 book).</p>
<p><b>Additional allocation required</b> = max(0, remaining requirement − available unspent allocation). The available allocation is the full 2026-27 allocation: the 2026-27 book’s cumulative expenditure stops at 30 June 2026, so no 2026-27 spending is deducted from it and none is counted twice.</p>
<p><b>Execution evidence.</b> The books print no physical progress, procurement status or remaining scope. The only execution evidence is actual spending: the rise in cumulative expenditure for the same scheme in FY 2024-25 and FY 2025-26. A scheme that is financially feasible is marked <i>physical completion uncertain</i> when it spent nothing in FY 2025-26, when finishing needs more than the set multiple of its best year of spending, when it is a large new scheme with no spending history, or when it is in the Red risk class. Full funding is never taken as proof of completion.</p>
<p><b>Officially scheduled</b> means the 2026-27 book’s own financial target (expenditure + allocation ÷ cost) reaches 100%. The books print no completion dates.</p></div>'''

body = FILTERS + '\n' + panel('thresholds', 'Assumptions', 'Thresholds for the completion classes. They change every figure on this page and are kept in this browser.', THR, '<details class="fin-note"><summary class="cursor-pointer">How it is calculated</summary><div class="mt-2" style="max-width:820px">' + METHOD + '</div></details>') + '\n' + \
    panel('a2', 'FY 2026–2027 Completion Potential', 'Every scheme in the 2026-27 book, classified by what it would take to finish financially by 30 June 2027 and whether its spending record supports it. Click a card for its scheme register.',
          '<div id="a2-cards"></div><div class="fin-grid2 mt-4"><div><h3 class="fin-lab mb-2">Additional funding required by class (PKR M)</h3><div id="a2-bars"></div></div><div id="a2-table"></div></div>', '<a class="fin-btn" href="app.html#completion">Age & multi-year forecast →</a>') + '\n' + \
    panel('a3', 'Expected completion in FY 2026–27', 'Schemes genuinely expected to finish: fully funded by their 2026-27 allocation and with no execution concern in the books. The five groups below overlap by design; each answers a different question.',
          '<div id="a3-kpis"></div><h3 class="fin-lab mt-5 mb-2">Distinctions</h3><div id="a3-groups"></div>') + '\n' + \
    panel('a4', 'Schemes with less than 50% throw-forward', 'Throw-forward % = remaining financial liability ÷ latest approved cost. Under 50% means more than half of the approved cost has been spent; it is financial, not physical, completion. The register lists them cheapest to finish first.',
          '<div id="a4-cards"></div><div class="mt-4" id="a4-reg"></div>') + '\n' + \
    panel('reg', 'Completion register', 'All filtered schemes with their completion class and the execution evidence behind it.', '<div id="c-reg"></div>')

script = '''<script data-purpose="completion">
(() => {
  const { $, f0, f1, money, pct } = FUI;
  const T0 = { ...FIN.T };
  try { const s = JSON.parse(localStorage.getItem('psdp-thresholds') || 'null'); if (s) Object.assign(FIN.T, s); FIN.clearCache(); } catch (e) { /* ignore */ }
  FUI.filterBar($('#filters'), { fixedFy: 'This module analyses the 2026-27 book (expenditure to 30 Jun 2026, allocation 2026-27).' });
  const showT = () => document.querySelectorAll('[data-t]').forEach((i) => { const v = FIN.T[i.dataset.t]; i.value = i.hasAttribute('data-k100') ? Math.round(v * 100) : v; });
  $('#t-apply').onclick = () => { document.querySelectorAll('[data-t]').forEach((i) => { const v = parseFloat(i.value); if (isFinite(v) && v > 0) FIN.T[i.dataset.t] = i.hasAttribute('data-k100') ? v / 100 : v; });
    if (FIN.T.modPct < FIN.T.minorPct) FIN.T.modPct = FIN.T.minorPct; if (FIN.T.substPct < FIN.T.modPct) FIN.T.substPct = FIN.T.modPct;
    try { localStorage.setItem('psdp-thresholds', JSON.stringify(FIN.T)); } catch (e) { /* ignore */ } FIN.clearCache(); showT(); draw(); };
  $('#t-reset').onclick = () => { Object.assign(FIN.T, T0); try { localStorage.removeItem('psdp-thresholds'); } catch (e) { /* ignore */ } FIN.clearCache(); showT(); draw(); };
  showT();
  const reg = (t, list, sub, o) => () => FUI.openRegister(t, sub || '', list, { show: ['clsL'], extra: EXTRA, sort: ['addl', 'asc'], ...(o || {}) });
  const EXTRA = [
    { k: 'exec', title: 'Execution evidence (books)', text: true, w: 240, get: (v) => (v.execNote && v.execNote.length ? v.execNote.join('; ') : 'No concern in the books') },
    { k: 'best', title: 'Best year of actual spending', money: true, w: 110, get: (v) => v.best }
  ];
  const draw = () => {
    const f = FIN.getF();
    const vs = FIN.cur(f, 'comp'); const A = FIN.agg(vs);
    // A2
    const by = FIN.groupBy(vs, 'cls');
    const cls = FIN.CLS.map((c) => { const l = by.get(c.k) || []; return { c, l, a: FIN.agg(l) }; });
    FUI.kpis($('#a2-cards'), cls.map(({ c, l, a }) => ({ label: c.label, value: f0(a.n), sub: `${pct(A.n ? a.n / A.n : 0)} of schemes · extra ${money(a.addl)}`, tone: c.tone, go: reg(c.label, l, `${f0(a.n)} schemes · remaining requirement ${money(a.tf)} · additional allocation required ${money(a.addl)}`) })));
    FUI.hbars($('#a2-bars'), cls.map(({ c, l, a }) => ({ label: c.short, value: a.addl, right: money(a.addl), go: reg(c.label, l), segs: [{ v: a.addl, color: `var(--kt)`, name: c.label }] })), { fmt: money });
    $('#a2-bars').querySelectorAll('.t').forEach((t, i) => { t.classList.add('t-' + cls[i].c.tone); t.querySelector('b').style.background = 'var(--kt)'; });
    FUI.stat($('#a2-table'), [{ t: 'Class', k: 'label' }, { t: 'Schemes', k: 'n', n: true, fmt: f0 }, { t: 'Approved cost', k: 'cost', n: true }, { t: 'Exp. to Jun-26', k: 'exp', n: true }, { t: 'Allocation 26-27', k: 'alloc', n: true }, { t: 'Remaining', k: 'tf', n: true }, { t: 'Additional required', k: 'addl', n: true }],
      cls.map(({ c, l, a }) => ({ label: c.short, ...a, go: reg(c.label, l) })), { foot: { label: 'Total', ...A }, h: 360 });
    // A3
    const exp = vs.filter((v) => v.cls === 'full');
    const capable = vs.filter((v) => v.cls !== 'nodata' && v.addl <= 0.0005);
    const targeted = vs.filter((v) => v.cls === 'minor' || v.cls === 'moderate');
    const E = FIN.agg(exp);
    FUI.kpis($('#a3-kpis'), [
      { label: 'Schemes expected to complete', value: f0(E.n), sub: 'fully funded, no execution concern', tone: 'emerald', go: reg('Schemes expected to complete in FY 2026-27', exp) },
      { label: 'Approved cost of these schemes', value: money(E.cost, { bare: true }), unit: FUI.unitLabel(), tone: 'indigo', go: reg('Schemes expected to complete in FY 2026-27', exp) },
      { label: 'Cumulative expenditure', value: money(E.exp, { bare: true }), unit: FUI.unitLabel(), sub: 'to 30 Jun 2026', tone: 'sky', go: reg('Schemes expected to complete in FY 2026-27', exp) },
      { label: 'Current-year allocation', value: money(E.alloc, { bare: true }), unit: FUI.unitLabel(), sub: 'FY 2026-27', tone: 'orange', go: reg('Schemes expected to complete in FY 2026-27', exp) },
      { label: 'Remaining financial requirement', value: money(E.tf, { bare: true }), unit: FUI.unitLabel(), tone: 'amber', go: reg('Schemes expected to complete in FY 2026-27', exp) },
      { label: 'Additional funding required', value: money(E.addl, { bare: true }), unit: FUI.unitLabel(), sub: 'zero by definition of this group', tone: 'slate' },
      { label: 'Completable without additional allocation', value: f0(capable.length), sub: 'allocation covers the remaining cost (incl. uncertain)', tone: 'teal', go: reg('Schemes completable without additional allocation', capable) },
      { label: 'Need targeted financial intervention', value: f0(targeted.length), sub: `minor or moderate top-up · ${money(FIN.sum(targeted, 'addl'))}`, tone: 'yellow', go: reg('Schemes needing a targeted top-up (minor or moderate)', targeted) }
    ]);
    const G = [
      ['Officially scheduled for completion', 'The book’s financial target for 2026-27 reaches 100%', vs.filter((v) => v.sched), 'sky'],
      ['Expected to complete (spending record)', 'Fully funded and no execution concern in the books (physical progress is not reported)', exp, 'emerald'],
      ['Financially capable of completion', 'Allocation 2026-27 ≥ remaining requirement, whatever the spending record', capable, 'teal'],
      ['Require additional funding to complete', 'Minor, moderate or substantial top-up needed', vs.filter((v) => ['minor', 'moderate', 'substantial'].includes(v.cls)), 'amber'],
      ['Uncertain completion status', 'Financially feasible but the spending record raises doubt, or no data', vs.filter((v) => v.cls === 'uncertain' || v.cls === 'nodata'), 'purple']
    ];
    FUI.kpis($('#a3-groups'), G.map(([t, s, l, tone]) => ({ label: t, value: f0(l.length), sub: `${s}<br>cost ${money(FIN.sum(l, 'cost'))} · extra ${money(FIN.sum(l, 'addl'))}`, tone, go: reg(t, l, s) })));
    // A4
    const f2 = { ...f }; const all = FIN.cur(f2, 'tf');
    const bands = FIN.TFB.map((b) => ({ b, l: all.filter((v) => v.tfBand === b.k) }));
    const lt = all.filter((v) => v.tfPct != null && v.tfPct >= 0 && v.tfPct < 50);
    const anom = all.filter((v) => v.anomalies.length);
    FUI.kpis($('#a4-cards'), [
      { label: 'Less than 50% throw-forward', value: f0(lt.length), sub: `remaining ${money(FIN.sum(lt, 'tf'))} · extra ${money(FIN.sum(lt, 'addl'))}`, tone: 'emerald', go: reg('Schemes with less than 50% throw-forward', lt, 'Sorted by additional funding required, smallest first') },
      ...bands.map(({ b, l }, i) => ({ label: b.label, value: f0(l.length), sub: `remaining ${money(FIN.sum(l, 'tf'))}`, tone: ['emerald', 'teal', 'sky', 'yellow', 'amber', 'rose'][i], go: reg('Throw-forward ' + b.label, l) })),
      { label: 'Data anomalies to verify', value: f0(anom.length), sub: 'negative liability, zero cost, expenditure above cost or allocation above need', tone: 'slate', go: reg('Throw-forward data anomalies', anom) }
    ]);
    FUI.table($('#a4-reg'), lt, { name: 'Less than 50 percent throw-forward', sort: ['addl', 'asc'], show: ['clsL'], extra: EXTRA, height: '460px' });
    FUI.table($('#c-reg'), vs, { name: 'FY 2026-27 completion register', sort: ['addl', 'asc'], show: ['clsL'], extra: EXTRA });
  };
  FIN.onF(draw); FUI.onUnit(draw); draw();
})();
</script>'''
page('completion.html', 'FY 2026–2027 Completion · PSDP Pulse', 'completion', header('FY 2026–2027 Completion', 'Completion potential', 'Which schemes can be completed by 30 June 2027, with what money, and how sure we can be'), body, script)
