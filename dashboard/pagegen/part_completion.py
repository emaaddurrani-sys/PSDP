# FY 2026-2027 Completion Potential (A2), Expected Completion (A3) and Less than 50% Throw-Forward (A4)
exec((HERE / 'fincommon.py').read_text(encoding='utf-8'))


METHOD = '''<div class="fin-note space-y-1.5">
<p><b>Remaining financial requirement</b> = latest approved cost − cumulative expenditure to 30 June 2026 (both from the 2026-27 book).</p>
<p><b>Additional allocation required</b> = max(0, remaining requirement − available unspent allocation). The available allocation is the full 2026-27 allocation: the 2026-27 book’s cumulative expenditure stops at 30 June 2026, so no 2026-27 spending is deducted from it and none is counted twice.</p>
<p><b>Spending record.</b> Not used to decide completion: if the allocation covers the remaining cost, the scheme is counted as expected to complete. Each scheme’s spending record (actual spending in FY 2024-25 and FY 2025-26) is shown separately on the Spending Record page.</p>
<p><b>Officially scheduled</b> means the 2026-27 book’s own financial target (expenditure + allocation ÷ cost) reaches 100%. The books print no completion dates.</p></div>'''

body = FILTERS + '\n' + \
    panel('a2', 'FY 2026–2027 Completion Potential', 'Every scheme in the 2026-27 book, classified by the money it would take to finish by 30 June 2027. The spending record is not used here; it is on the Spending Record page. Click a card for its scheme register.',
          '<details class="fin-note mb-4"><summary class="cursor-pointer" style="color:var(--px-accent)">How it is calculated</summary><div class="mt-2" style="max-width:900px">' + METHOD + '<p class="mt-1.5"><b>Thresholds:</b> minor top-up up to 10% of approved cost, moderate up to 25%, substantial up to 50% (above = unlikely); execution concern when finishing needs more than 1.5× the best year of actual spending, or for a new scheme of PKR 100 M or more with no spending history.</p></div></details><div id="a2-cards"></div><div class="fin-grid2 mt-4"><div><h3 class="fin-lab mb-2">Additional funding required by class</h3><div id="a2-bars"></div></div><div id="a2-table"></div></div>', '<a class="fin-btn" href="app.html#completion">Age & multi-year forecast →</a>') + '\n' + \
    panel('a3', 'Expected completion in FY 2026–27', 'Schemes expected to finish: their 2026-27 allocation covers the whole remaining cost. The groups below overlap by design; each answers a different question.',
          '<div id="a3-kpis"></div><h3 class="fin-lab mt-5 mb-2">Distinctions</h3><div id="a3-groups"></div>') + '\n' + \
    panel('yrs', 'Expected completion year', 'When each scheme in the 2026-27 book is expected to finish. FY 2026–27 comes from the completion assessment above. Later years assume the scheme keeps receiving its 2026-27 allocation every year (years = remaining requirement ÷ allocation, rounded up); real allocations change each year, so those years are indicative. Click a bar or row for its schemes.',
          '<div id="yrs-bars"></div><div class="mt-4" id="yrs-table"></div>') + '\n' + \
    panel('a4', 'Schemes with less than 50% throw-forward', 'Throw-forward % = remaining financial liability ÷ latest approved cost. Under 50% means more than half of the approved cost has been spent; it is financial, not physical, completion. The register lists them cheapest to finish first.',
          '<h3 class="fin-lab mb-2">At 30 June 2026 · opening, as printed in the 2026-27 book (expenditure to 30 Jun 2026)</h3><div id="a4-cards"></div>'
          '<h3 class="fin-lab mt-6 mb-2">At 30 June 2027 · after the 2026-27 allocation is spent in full</h3><p class="fin-note mb-3">Remaining liability after this year = approved cost − expenditure to 30 Jun 2026 − allocation 2026-27, never below zero. Zero means the allocation covers the whole remaining cost: the scheme can be financially completed this year. Whether it is physically completed is not reported in the books.</p><div id="a4-after"></div>'
          '<div class="mt-4" id="a4-reg"></div>') + '\n' + \
    panel('reg', 'Completion register', 'All filtered schemes with their completion class and the execution evidence behind it.', '<div id="c-reg"></div>')

script = '''<script data-purpose="completion">
(() => {
  const { $, f0, f1, money, pct } = FUI;
  FUI.filterBar($('#filters'), { fixedFy: 'This module analyses the 2026-27 book (expenditure to 30 Jun 2026, allocation 2026-27).' });
  try { localStorage.removeItem('psdp-thresholds'); } catch (e) { /* ignore */ } // standard thresholds only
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
    // expected completion year
    const fy = FIN.finishYears(vs);
    const YT = { emerald: '--pp-ong', purple: '--pg-teal', sky: '--pg-sapphire', indigo: '--pg-sapphire', yellow: '--pg-amber', amber: '--pg-champagne', rose: '--pg-coral', slate: '--pg-faint' };
    FUI.hbars($('#yrs-bars'), fy.map((o) => ({ label: o.c.short, value: o.l.length, right: `${f0(o.l.length)} schemes · ${money(o.a.tf)} remaining`, go: reg('Expected to finish: ' + o.c.label, o.l, o.c.note, { sort: ['tf', 'asc'] }), segs: [{ v: o.l.length, color: `var(${YT[o.c.tone]})`, name: o.c.label }] })));
    FUI.stat($('#yrs-table'), [{ t: 'Expected to finish', k: 'label' }, { t: 'Basis', k: 'note' }, { t: 'Schemes', k: 'n', n: true, fmt: f0 }, { t: 'Remaining requirement', k: 'tf', n: true }, { t: 'Allocation 26-27', k: 'alloc', n: true }],
      fy.map((o) => ({ label: o.c.label, note: o.c.note, ...o.a, go: reg('Expected to finish: ' + o.c.label, o.l, o.c.note, { sort: ['tf', 'asc'] }) })), { foot: { label: 'Total', note: '', ...A }, h: 380 });
    // A3
    const exp = vs.filter((v) => v.cls === 'full');
    const capable = vs.filter((v) => v.cls !== 'nodata' && v.addl <= FIN.T.zero);
    const targeted = vs.filter((v) => v.cls === 'minor' || v.cls === 'moderate');
    const E = FIN.agg(exp);
    const gob = vs.filter((v) => v.gobDone), wait = gob.filter((v) => v.cls !== 'full');
    const FPAX = [{ k: 'cFpa', title: 'FPA cost', money: true, w: 110, get: (v) => v.costFpa }, { k: 'aFpa', title: 'FPA allocation 26-27', money: true, w: 120, get: (v) => v.allocFpa },
      { k: 'gNeed', title: 'GoB still needed', money: true, w: 110, get: (v) => v.gobAddl }, { k: 'fNeed', title: 'FPA still needed', money: true, w: 110, get: (v) => v.fpaAddl }];
    FUI.kpis($('#a3-kpis'), [
      { label: 'Schemes expected to complete', value: f0(E.n), sub: 'the 2026-27 allocation covers the remaining cost', tone: 'emerald', go: reg('Schemes expected to complete in FY 2026-27', exp) },
      { label: 'Approved cost of these schemes', value: money(E.cost, { bare: true }), unit: FUI.unitLabel(), tone: 'indigo', go: reg('Schemes expected to complete in FY 2026-27', exp) },
      { label: 'Cumulative expenditure', value: money(E.exp, { bare: true }), unit: FUI.unitLabel(), sub: 'to 30 Jun 2026', tone: 'sky', go: reg('Schemes expected to complete in FY 2026-27', exp) },
      { label: 'Current-year allocation', value: money(E.alloc, { bare: true }), unit: FUI.unitLabel(), sub: 'FY 2026-27', tone: 'orange', go: reg('Schemes expected to complete in FY 2026-27', exp) },
      { label: 'Remaining financial requirement', value: money(E.tf, { bare: true }), unit: FUI.unitLabel(), tone: 'amber', go: reg('Schemes expected to complete in FY 2026-27', exp) },
      { label: 'Additional funding required', value: money(E.addl, { bare: true }), unit: FUI.unitLabel(), sub: E.addl > 0.0005 ? 'only book rounding (PKR 0.01 M on a few schemes)' : 'zero by definition of this group', tone: 'slate' },
      { label: 'No provincial (GoB) liability left', value: f0(gob.length), sub: `the GoB allocation covers the GoB share · ${f0(E.n)} fully funded + ${f0(wait.length)} awaiting donor funds`, tone: 'teal', go: reg('Schemes with no GoB liability left after 2026-27', gob, 'GoB share fully funded; foreign project assistance (FPA) shown separately', { extra: FPAX }) },
      { label: 'Waiting on donor (FPA) funds', value: f0(wait.length), sub: `GoB share funded; FPA still needs ${money(FIN.sum(wait, 'fpaAddl'))}`, tone: 'sky', go: reg('GoB share funded, waiting on donor (FPA) funds', wait, 'Not counted as expected to complete: the foreign-funded share still has money to pay', { extra: FPAX, sort: ['addl', 'desc'] }) },
      { label: 'Need targeted financial intervention', value: f0(targeted.length), sub: `minor or moderate top-up · ${money(FIN.sum(targeted, 'addl'))}`, tone: 'yellow', go: reg('Schemes needing a targeted top-up (minor or moderate)', targeted) }
    ]);
    const G = [
      ['Officially scheduled for completion', 'The book’s financial target for 2026-27 reaches 100%', vs.filter((v) => v.sched), 'sky'],
      ['Expected to complete', 'Allocation 2026-27 covers the remaining cost (physical progress is not reported in the books)', exp, 'emerald'],
      ['Require additional funding to complete', 'Minor, moderate or substantial top-up needed', vs.filter((v) => ['minor', 'moderate', 'substantial'].includes(v.cls)), 'amber'],
      ['Insufficient data', 'Cost, expenditure or allocation missing', vs.filter((v) => v.cls === 'nodata'), 'slate']
    ];
    FUI.kpis($('#a3-groups'), G.map(([t, s, l, tone]) => ({ label: t, value: f0(l.length), sub: `${s}<br>cost ${money(FIN.sum(l, 'cost'))} · extra ${money(FIN.sum(l, 'addl'))}`, tone, go: reg(t, l, s) })));
    // A4
    const f2 = { ...f }; const all = FIN.cur(f2, 'tf');
    const bands = FIN.TFB.map((b) => ({ b, l: all.filter((v) => v.tfBand === b.k) }));
    const lt = all.filter((v) => v.tfPct != null && v.tfPct >= 0 && v.tfPct < 50);
    const anom = all.filter((v) => v.anomalies.length);
    FUI.kpis($('#a4-cards'), [
      { label: 'Less than 50% throw-forward at 30 Jun 2026', value: f0(lt.length), sub: `remaining ${money(FIN.sum(lt, 'tf'))} · extra ${money(FIN.sum(lt, 'addl'))}`, tone: 'emerald', go: reg('Schemes with less than 50% throw-forward', lt, 'Sorted by additional funding required, smallest first') },
      ...bands.map(({ b, l }, i) => ({ label: b.label, value: f0(l.length), sub: `remaining ${money(FIN.sum(l, 'tf'))}`, tone: ['emerald', 'teal', 'sky', 'yellow', 'amber', 'rose'][i], go: reg('Throw-forward ' + b.label, l) })),
      { label: 'Data anomalies to verify', value: f0(anom.length), sub: 'negative liability, zero cost, expenditure above cost or allocation above need', tone: 'slate', go: reg('Throw-forward data anomalies', anom) }
    ]);
    const tfa = (v) => Math.max(0, v.tfAfter || 0);
    const after = FIN.TFB.map((b) => ({ b, l: all.filter((v) => v.tfBandAfter === b.k) }));
    const lta = all.filter((v) => v.tfAfterPct != null && v.tfAfterPct < 50);
    const sumA = (l) => l.reduce((s, v) => s + tfa(v), 0);
    FUI.kpis($('#a4-after'), [
      { label: 'Less than 50% throw-forward at 30 Jun 2027', value: f0(lta.length), sub: `remaining after allocation ${money(sumA(lta))}`, tone: 'emerald', go: reg('Less than 50% throw-forward after the 2026-27 allocation', lta) },
      ...after.map(({ b, l }, i) => ({ label: b.label + (b.k === 'z' ? ' · financially completed if the allocation is spent' : ''), value: f0(l.length),
        sub: b.k === 'z' ? `allocation ${money(FIN.sum(l, 'alloc'))} covers remaining ${money(FIN.sum(l, 'tf'))} · ${f0(all.filter((v) => v.gobDone).length)} counting the GoB share only` : `remaining after allocation ${money(sumA(l))}`,
        tone: ['emerald', 'teal', 'sky', 'yellow', 'amber', 'rose'][i], go: reg('Throw-forward at 30 Jun 2027: ' + b.label, l) }))
    ]);
    FUI.table($('#a4-reg'), lt, { name: 'Less than 50 percent throw-forward', sort: ['addl', 'asc'], show: ['clsL'], extra: EXTRA, height: '460px' });
    FUI.table($('#c-reg'), vs, { name: 'FY 2026-27 completion register', sort: ['addl', 'asc'], show: ['clsL'], extra: EXTRA });
  };
  FIN.onF(draw); FUI.onUnit(draw); draw();
})();
</script>'''
page('completion.html', 'FY 2026–2027 Completion · PSDP Pulse', 'completion', header('FY 2026–2027 Completion', 'Completion potential', 'Which schemes can be completed by 30 June 2027, with what money, and how sure we can be'), body, script)
