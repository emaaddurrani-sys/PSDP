#!/usr/bin/env python3
"""Adds the decision dashboard to the Executive Overview (summary.html): global filters, the 14 decision KPI cards
and live answers to the management questions. Idempotent: replaces whatever sits between its markers.
Run after nav.py:  python3 pagegen/landing.py"""
import pathlib, re
D = pathlib.Path(__file__).resolve().parent.parent
p = D / 'summary.html'; s = p.read_text(encoding='utf-8')
mk = pathlib.Path(__file__).with_name('make_pages.py').read_text(encoding='utf-8')
tokens = re.search(r"<style data-purpose=\"page-tokens\">.*?</style>", mk, re.S).group(0)

SECTION = '''<!-- BEGIN: DecisionDashboard -->
<link rel="stylesheet" href="src/tabs.css"><link rel="stylesheet" href="src/fin.css">
<style data-purpose="no-repeats">/* the global filter bar below replaces the older search-and-filter block */ section[data-purpose="streamlined-filters"]{display:none !important}</style>
''' + tokens + '''
<section class="fin-panel" id="filters" aria-label="Filters"></section>
<section class="fin-panel" data-purpose="decision-kpis"><header><div><h2>More decision figures</h2><p>The rest of the figures senior management asks for. Every card opens the scheme register behind it. PKR as selected; completion, duplicate and optimisation figures use the 2026-27 book.</p></div>
<div class="flex gap-2 flex-wrap"><a class="fin-btn" href="completion.html">FY 2026–27 Completion →</a><a class="fin-btn" href="optimize.html">Budget optimisation →</a><a class="fin-btn" href="throwforward.html">Throw-forward →</a></div></header>
<div id="dk"></div></section>
<section class="fin-panel" data-purpose="decision-questions"><header><div><h2>Answers in seconds</h2><p>Live answers from the PSDP books for the current filters. Click an answer to see the schemes, or go to the module for the detail.</p></div></header><div id="dq" class="grid gap-3" style="grid-template-columns:repeat(auto-fill,minmax(330px,1fr))"></div></section>
<!-- END: DecisionDashboard -->
'''
SCRIPTS = '''<!-- BEGIN: DecisionScripts -->
<script>window.PP_NO_THEME = true;</script>
<script src="src/tabulator.min.js"></script><script src="src/xlsx.full.min.js"></script><script src="src/pages.js"></script><script src="src/fin.js"></script><script src="src/finui.js"></script>
<script data-purpose="decision-dashboard">
(() => {
  const { $, f0, f1, money, pct, esc } = FUI;
  FUI.filterBar($('#filters'));
  const reg = (t, l, sub, o) => () => FUI.openRegister(t, sub || '', l, o || {});
  const draw = () => {
    const f = FIN.getF(); const vs = FIN.views(f), u = FIN.latest(vs), a = FIN.agg(u);
    const c = FIN.cur(f); const P = FIN.project(c);
    const prob = c.filter((v) => v.problematic), exp = c.filter((v) => v.cls === 'full'), cap = c.filter((v) => v.cls !== 'nodata' && v.addl <= 0.0005);
    const lt = u.filter((v) => v.tfPct != null && v.tfPct >= 0 && v.tfPct < 50), low = c.filter((v) => v.addl > 0.0005 && v.addl <= 10 && v.execOk);
    const pri = c.filter((v) => v.cls === 'minor' || v.cls === 'moderate'), sur = c.filter((v) => v.surplus > 0.005);
    const ids = new Set(c.map((v) => v.id)); const pairs = FIN.DC.pairs.filter((p) => p.cat < 5 && (ids.has(p.a) || ids.has(p.b)));
    const dupIds = new Set(pairs.map((p) => p.b)); const dup = c.filter((v) => dupIds.has(v.id));
    const yrs = f.fy.length > 1 ? 'latest selected year per scheme' : FIN.FY[f.fy[0]].long;
    const has27 = f.fy.includes('2627'); const n27 = has27 ? '' : ' · FY 2026-27';
    const C = [
      { label: 'Total PSDP schemes', value: f0(a.n), sub: `${f0(a.newN)} new · ${f0(a.n - a.newN)} ongoing · ${yrs}`, tone: 'sky', go: reg('All PSDP schemes', vs, '', { sort: ['tf', 'desc'] }) },
      { label: 'Total approved portfolio cost', value: money(a.cost, { bare: true }), unit: FUI.unitLabel(), sub: yrs, tone: 'indigo', go: reg('All PSDP schemes by approved cost', vs, '', { sort: ['cost', 'desc'] }) },
      { label: 'Current-year allocation', value: money(FIN.sum(c, 'alloc'), { bare: true }), unit: FUI.unitLabel(), sub: 'FY 2026-27 original allocation', tone: 'orange', go: reg('Allocation 2026-27', c, '', { sort: ['alloc', 'desc'] }) },
      { label: 'Cumulative expenditure', value: money(a.exp, { bare: true }), unit: FUI.unitLabel(), sub: `financial progress ${pct(a.cost ? a.exp / a.cost : 0)} (not physical)`, tone: 'emerald', go: reg('Cumulative expenditure', vs, '', { sort: ['exp', 'desc'] }) },
      { label: 'Current actual throw-forward', value: money(P.latest, { bare: true }), unit: FUI.unitLabel(), sub: 'cost − expenditure to 30 Jun 2026', tone: 'amber', go: reg('Current actual throw-forward', c, '', { sort: ['tf', 'desc'] }) },
      { label: 'Projected year-end throw-forward', value: money(P.projAlloc, { bare: true }), unit: FUI.unitLabel(), sub: `30 Jun 2027, estimate (full use of allocations); ${money(P.projUtil)} at FY 2025-26 utilisation`, tone: 'rose', go: () => { location.href = 'throwforward.html'; } },
      { label: 'Problematic schemes', value: f0(prob.length), sub: `Red/Orange · throw-forward ${money(FIN.sum(prob, 'tf'))}${n27}`, tone: 'rose', go: reg('Problematic schemes (Red/Orange)', prob, '', { show: ['risk'], sort: ['tf', 'desc'] }) },
      { label: 'Potential duplicate schemes', value: f0(dup.length), sub: `${f0(pairs.length)} candidate pairs from the workbook · to verify`, tone: 'purple', go: reg('Potential duplicate schemes (later ID of each workbook pair)', dup, 'Candidates to verify, not confirmed duplicates. Pair detail on the Duplicate & Repetitive Schemes page.') },
      { label: 'Expected to complete in FY 2026-27', value: f0(exp.length), sub: `fully funded, no execution concern · cost ${money(FIN.sum(exp, 'cost'))}`, tone: 'emerald', go: reg('Schemes expected to complete in FY 2026-27', exp, '', { show: ['clsL'] }) },
      { label: 'Completable with existing allocations', value: f0(cap.length), sub: 'allocation ≥ remaining cost (incl. execution doubts)', tone: 'teal', go: reg('Schemes financially completable with existing allocations', cap, '', { show: ['clsL'] }) },
      { label: 'Less than 50% throw-forward', value: f0(lt.length), sub: `remaining ${money(FIN.sum(lt, 'tf'))}`, tone: 'sky', go: reg('Schemes with less than 50% throw-forward', lt, 'Cheapest to finish first', { sort: ['addl', 'asc'] }) },
      { label: 'Low-cost completion opportunities', value: f0(low.length), sub: `need ≤ PKR 10 M each · ${money(FIN.sum(low, 'addl'))} in all`, tone: 'yellow', go: reg('Low-cost completion opportunities (≤ PKR 10 M, no execution concern)', low, '', { sort: ['addl', 'asc'], show: ['clsL'] }) },
      { label: 'Additional funding for priority completion', value: money(FIN.sum(pri, 'addl'), { bare: true }), unit: FUI.unitLabel(), sub: `${f0(pri.length)} schemes needing a minor or moderate top-up`, tone: 'orange', go: reg('Priority completions: minor or moderate top-up', pri, '', { sort: ['addl', 'asc'], show: ['clsL'] }) },
      { label: 'Potential allocation surplus', value: money(FIN.sum(sur, 'surplus'), { bare: true }), unit: FUI.unitLabel(), sub: `${f0(sur.length)} schemes · verify before reallocating`, tone: 'slate', go: reg('Potential allocation surplus (verify)', sur, '', { show: ['surplus'], sort: ['surplus', 'desc'] }) }
    ];
    // figures already shown in the Pulse Glass opening above are not repeated here
    const ABOVE = new Set(['Current-year allocation', 'Cumulative expenditure', 'Current actual throw-forward', 'Problematic schemes', 'Potential duplicate schemes', 'Expected to complete in FY 2026-27', 'Less than 50% throw-forward', 'Additional funding for priority completion']);
    FUI.kpis($('#dk'), document.querySelector('.ov-kpis') ? C.filter((k) => !ABOVE.has(k.label)) : C);
    // questions
    const o1 = FIN.optimize(1000, 'A', { feasibleOnly: true }, f), oc = FIN.optimize(1000, 'C', { feasibleOnly: true }, f);
    const by = (k) => Array.from(FIN.groupBy(c, k)).map(([g, l]) => ({ g, n: l.filter((v) => (v.cls !== 'nodata' && v.addl <= 0.0005) || v.cls === 'minor').length })).sort((x, y) => y.n - x.n)[0] || { g: '—', n: 0 };
    const d1 = by('dept'), s1 = by('sector');
    const le1 = c.filter((v) => v.addl > 0.0005 && v.addl <= 1), le5 = c.filter((v) => v.addl > 0.0005 && v.addl <= 5);
    const Q = [
      ['Which schemes can be completed during FY 2026–27?', `<b>${f0(exp.length)}</b> expected (fully funded, no execution concern); <b>${f0(cap.length)}</b> financially capable.`, reg('Schemes expected to complete in FY 2026-27', exp, '', { show: ['clsL'] }), 'completion.html#a3'],
      ['Which schemes can be completed with existing allocations?', `<b>${f0(cap.length)}</b> schemes: their 2026-27 allocation covers what remains.`, reg('Completable with existing allocations', cap), 'optimize.html#d3'],
      ['Which schemes require the least additional funding?', `<b>${f0(le1.length)}</b> need PKR 1 M or less; <b>${f0(le5.length)}</b> need PKR 5 M or less.`, reg('Least additional funding first', c.filter((v) => v.addl > 0.0005), '', { sort: ['addl', 'asc'] }), 'optimize.html#d2'],
      ['Which schemes have less than 50% throw-forward?', `<b>${f0(lt.length)}</b> schemes; ${money(FIN.sum(lt, 'addl'))} still needed after allocations.`, reg('Less than 50% throw-forward', lt, '', { sort: ['addl', 'asc'] }), 'completion.html#a4'],
      ['Which schemes have potentially excessive allocations?', `<b>${f0(sur.length)}</b> schemes with allocation above remaining cost (${money(FIN.sum(sur, 'surplus'))}); verify before any reallocation.`, reg('Potential allocation surplus', sur, '', { show: ['surplus'] }), 'optimize.html#d3'],
      ['How many schemes can be completed with an additional PKR 1 billion?', `<b>${f0(o1.n)}</b> (lowest cost first, no execution concern), using PKR ${f1(o1.used)} M.`, reg('Completed with an additional PKR 1 Bn (Strategy A)', o1.sel), 'optimize.html#d7'],
      ['Which departments and sectors offer the greatest completion opportunities?', `<b>${esc(d1.g)}</b> (${f0(d1.n)} schemes completable now or with a minor top-up); sector: <b>${esc(s1.g)}</b> (${f0(s1.n)}).`, () => { location.href = 'departments.html'; }, 'departments.html'],
      ['Which schemes are potentially duplicated?', `<b>${f0(pairs.length)}</b> workbook pairs (${f0(pairs.filter((p) => p.cat === 1).length)} same name in the same district), all awaiting verification.`, reg('Potential duplicate schemes', dup), 'duplicates.html'],
      ['What is Balochistan’s actual development throw-forward?', `<b>${money(P.latest)}</b> at 30 June 2026 (approved cost − expenditure).`, reg('Current actual throw-forward', c, '', { sort: ['tf', 'desc'] }), 'throwforward.html'],
      ['What will the projected throw-forward be on 30 June 2027?', `<b>${money(P.projAlloc)}</b> if allocations are fully used; <b>${money(P.projUtil)}</b> at FY 2025-26 utilisation. Estimates.`, () => { location.href = 'throwforward.html#e3w'; }, 'throwforward.html'],
      ['How can existing resources be optimised to complete the most projects?', `Fund cheapest completions first: PKR 1 Bn finishes <b>${f0(o1.n)}</b> schemes; aiming at investment unlocked finishes ${f0(oc.n)} schemes worth ${money(oc.cost)}.`, () => { location.href = 'optimize.html#d7'; }, 'optimize.html#d7']
    ];
    $('#dq').innerHTML = Q.map(([q, a2, , href], i) => `<div class="fin-kpi t-orange" style="min-height:0"><span class="k-l" style="text-transform:none;font-size:12.5px;color:var(--color-fg)">${esc(q)}</span>
      <button type="button" class="fin-note" data-q="${i}" style="cursor:pointer;text-align:left">${a2} <span style="color:var(--px-accent)">List →</span></button><a class="fin-note" href="${href}" style="color:var(--px-accent)">Open module →</a></div>`).join('');
    $('#dq').onclick = (e) => { const b = e.target.closest('[data-q]'); if (b) Q[Number(b.dataset.q)][2](); };
  };
  FIN.onF(draw); FUI.onUnit(draw); draw();
})();
</script>
<!-- END: DecisionScripts -->
'''
def put(s, begin, end, block, anchor, before=True):
    if begin in s:
        a = s.index(begin); b = s.index(end) + len(end) + 1
        return s[:a] + block + s[b:]
    i = s.index(anchor)
    return s[:i] + block + s[i:] if before else s[:i + len(anchor)] + '\n' + block + s[i + len(anchor):]
s = put(s, '<!-- BEGIN: DecisionDashboard -->', '<!-- END: DecisionDashboard -->', SECTION, '<!-- BEGIN: StreamlinedSearchAndFilterSection -->')
s = put(s, '<!-- BEGIN: DecisionScripts -->', '<!-- END: DecisionScripts -->', SCRIPTS, '</body>')
p.write_text(s, encoding='utf-8'); print('decision dashboard written to summary.html')
