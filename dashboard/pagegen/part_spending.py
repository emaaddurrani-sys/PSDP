# Spending Record: actual spending of each FY 2026-27 scheme in the books, for information.
# Completion is judged on money alone (docs/decisions/2026-12-04-completion-money-only.md); this page holds the
# spending record that used to qualify it.
exec((HERE / 'fincommon.py').read_text(encoding='utf-8'))

sbody = FILTERS + '\n' + \
    panel('sr', 'Spending record of FY 2026–27 schemes', 'Actual spending is the rise in cumulative expenditure for the same scheme in FY 2024-25 and FY 2025-26, as printed in the books. It is shown for information only: it does not change the completion figures, which depend on whether the allocation covers the remaining cost. Physical progress is not reported in the books. Click a card for its schemes.',
          '<div id="sr-cards"></div>') + '\n' + \
    panel('srf', 'Fully funded schemes with something in their spending record', 'These schemes are counted as expected to complete in FY 2026–27 because their allocation covers the remaining cost. Their spending record is worth a look before the year ends.', '<div id="srf-reg"></div>') + '\n' + \
    panel('srr', 'Spending record register', 'All filtered FY 2026–27 schemes with their spending in the last two years.', '<div id="sr-reg"></div>')

sscript = '''<script data-purpose="spending">
(() => {
  const { $, f0, money } = FUI;
  FUI.filterBar($('#filters'), { fixedFy: 'This page reads the 2026-27 book and the two earlier books for actual spending.' });
  const EXTRA = [
    { k: 'exec', title: 'Spending record', text: true, w: 260, get: (v) => (v.execNote && v.execNote.length ? v.execNote.join('; ') : 'Nothing to note') },
    { k: 's2425', title: 'Spent FY 2024-25', money: true, w: 110, get: (v) => (v.raw && v.raw.spend_2425 != null ? v.raw.spend_2425 : null) },
    { k: 's2526', title: 'Spent FY 2025-26', money: true, w: 110, get: (v) => (v.raw && v.raw.spend_2526 != null ? v.raw.spend_2526 : null) },
    { k: 'best', title: 'Best year of spending', money: true, w: 110, get: (v) => v.best }
  ];
  const reg = (t, l, sub) => () => FUI.openRegister(t, sub || '', l, { show: ['clsL'], extra: EXTRA, sort: ['tf', 'desc'] });
  const has = (v, re) => (v.execNote || []).some((n) => re.test(n));
  const R = [
    ['Spent nothing in FY 2025-26', 'ongoing schemes with no rise in expenditure last year', (v) => v.stalled, 'amber'],
    ['Spent nothing for two years or more', 'ongoing schemes', (v) => v.stalled2, 'rose'],
    ['Must spend far more than its best year', 'to finish, needs over 1.5 × its best year of spending', (v) => has(v, /^needs PKR/), 'yellow'],
    ['No spending history to judge from', 'not in an earlier book under the same ID', (v) => has(v, /^no spending history/), 'slate'],
    ['New scheme of PKR 100 M or more', 'no spending history yet', (v) => has(v, /^new scheme of PKR/), 'sky'],
    ['Red risk class', 'as marked in the 2026-27 book', (v) => v.risk === 'Red', 'rose'],
    ['Nothing to note', 'spending record raises no question', (v) => !(v.execNote && v.execNote.length), 'emerald']
  ];
  const draw = () => {
    const f = FIN.getF(); const vs = FIN.cur(f);
    FUI.kpis($('#sr-cards'), R.map(([t, s, fn, tone]) => { const l = vs.filter(fn); const full = l.filter((v) => v.cls === 'full');
      return { label: t, value: f0(l.length), sub: `${s} · ${f0(full.length)} of them fully funded`, tone, go: reg(t, l, s) }; }));
    const ff = vs.filter((v) => v.cls === 'full' && v.execNote && v.execNote.length);
    FUI.table($('#srf-reg'), ff, { name: 'Fully funded schemes with a spending record note', sort: ['tf', 'desc'], show: ['clsL'], extra: EXTRA, height: '420px' });
    FUI.table($('#sr-reg'), vs, { name: 'Spending record register', sort: ['tf', 'desc'], show: ['clsL'], extra: EXTRA });
  };
  FIN.onF(draw); FUI.onUnit(draw); draw();
})();
</script>'''
page('spending.html', 'Spending Record · PSDP Pulse', 'spending', header('Spending Record', 'For information', 'Actual spending of each FY 2026–27 scheme in the last two years; it does not change the completion figures'), sbody, sscript)
