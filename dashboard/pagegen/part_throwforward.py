# Provincial Throw-Forward & Development Liability Analysis (E1-E5)
exec((HERE / 'fincommon.py').read_text(encoding='utf-8'))

METHOD = '''<div class="grid gap-3" style="grid-template-columns:repeat(auto-fit,minmax(300px,1fr))">
<div class="fin-note"><b>Opening throw-forward</b> = approved cost at the opening date − cumulative expenditure at the opening date (30 June before the year), from that year’s book.</div>
<div class="fin-note"><b>Current actual throw-forward</b> = latest approved cost − latest verified cumulative expenditure. The latest verified expenditure is to 30 June 2026, so today it equals the 2026-27 opening figure. No 2026-27 spending is reported yet.</div>
<div class="fin-note"><b>Projected year-end throw-forward</b> = current actual − forecast spending during the year. Two forecasts, both labelled estimates: <i>allocation-based</i> (every allocation fully used, never beyond what a scheme still needs; this equals the book’s printed throw-forward) and <i>utilisation-adjusted</i> (each department spends the share of its allocation it actually spent in FY 2025-26).</div>
<div class="fin-note"><b>No double deduction.</b> The 2026-27 allocation is deducted once, from liability measured with expenditure to 30 June 2026, which contains no 2026-27 spending. Revisions, new schemes, closures and re-entries are reconciled in the bridge below. Negative values are listed as data checks, not hidden.</div>
</div>'''

body = FILTERS + '\n' + panel('e3', 'Final provincial throw-forward', 'Headline liabilities for the filtered portfolio. Actual figures and projections are kept apart; scenario figures come from the Budget Optimisation simulator. Click a card for its schemes.',
    '<div id="e3-kpis"></div>') + '\n' + \
    panel('e3w', 'From opening to projected closing throw-forward', 'How the liability moved from the 2025-26 opening to the 2026-27 opening, then to the projected position on 30 June 2027. Hover a bar for its definition.',
          '<div id="e3-wf"></div><p class="fin-note mt-2" id="e3-wf-note"></p>') + '\n' + \
    panel('e1', 'Historical throw-forward by PSDP year', 'Year-wise position for every available book, read down each column. Each year counts the schemes in that book once.',
          '<div id="e1-table"></div>', '<button type="button" class="fin-btn" id="e1-x">Excel</button>') + '\n' + \
    panel('e2', 'How throw-forward is calculated', 'Methodology used everywhere on this page.', METHOD) + '\n' + \
    panel('e4', 'Throw-forward concentration (FY 2026–27)', 'Who carries the remaining liability. Each scheme is counted once (2026-27 book). Percentages are shares of the filtered provincial throw-forward. Click a bar for its schemes.',
          '''<div class="fin-fy mb-3" id="e4-tabs"><button type="button" class="fin-chip" data-t="dept">Department</button><button type="button" class="fin-chip" data-t="sector">Sector</button><button type="button" class="fin-chip" data-t="district">District</button>
<button type="button" class="fin-chip" data-t="type">New vs ongoing</button><button type="button" class="fin-chip" data-t="prob">Problematic vs not</button><button type="button" class="fin-chip" data-t="age">Project age</button></div>
<div class="fin-grid2"><div id="e4-bars"></div><div><div class="fin-fy mb-2" id="e4-top"><span class="fin-lab" style="margin:0 6px 0 0">Largest liabilities</span><button type="button" class="fin-chip" data-n="25">Top 25</button><button type="button" class="fin-chip" data-n="50">Top 50</button><button type="button" class="fin-chip" data-n="100">Top 100</button></div><div id="e4-topsum" class="fin-note mb-2"></div><div id="e4-toptab"></div></div></div>''') + '\n' + \
    panel('e5', 'Throw-forward after budget optimisation', 'The scenario chosen on the Strategic Completion & Budget Optimization page, recomputed for the current filters. Actual and scenario figures side by side.',
          '<div id="e5"></div>', '<a class="fin-btn" href="optimize.html#d7">Change scenario →</a>')

script = '''<script data-purpose="throw-forward">
(() => {
  const { $, f0, f1, money, pct, esc } = FUI;
  FUI.filterBar($('#filters'), { fixedFy: 'History covers all three books; headline, bridge and concentration use the 2026-27 book.' });
  let tab = 'dept', topN = 25;
  const reg = (t, l, sub) => () => FUI.openRegister(t, sub || '', l, { sort: ['tf', 'desc'] });
  const AGE = (v) => (v.isNew ? 'New in 2026-27' : v.age <= 3 ? '1–3 years' : v.age <= 5 ? '4–5 years' : v.age <= 10 ? '6–10 years' : v.age <= 15 ? '11–15 years' : 'Over 15 years');
  const draw = () => {
    const f = FIN.getF(); const vs = FIN.cur(f); const A = FIN.agg(vs); const P = FIN.project(vs);
    let sc = null; try { sc = JSON.parse(localStorage.getItem('psdp-scenario') || 'null'); } catch (e) { /* ignore */ }
    if (!sc) sc = { budget: 1000, k: 'A', label: 'A · Maximum number of schemes (default scenario: PKR 1 Bn)' };
    const S = sc ? FIN.optimize(sc.budget, sc.k, { feasibleOnly: true }, f) : null;
    const part = (fn) => vs.filter(fn); const tfOf = (l) => FIN.sum(l, 'tf');
    const nw = part((v) => v.isNew), on = part((v) => !v.isNew), pr = part((v) => v.problematic), lg = part((v) => v.legacy);
    const share = (x) => pct(A.tf ? x / A.tf : 0);
    FUI.kpis($('#e3-kpis'), [
      { label: 'Opening provincial throw-forward', value: money(P.opening, { bare: true }), unit: FUI.unitLabel(), sub: `1 Jul 2026 · ${f0(A.n)} schemes · approved cost − expenditure to 30 Jun 2026`, tone: 'amber', go: reg('Opening throw-forward, FY 2026-27', vs) },
      { label: 'Latest actual throw-forward', value: money(P.latest, { bare: true }), unit: FUI.unitLabel(), sub: 'latest verified expenditure is to 30 Jun 2026, so equal to opening', tone: 'orange', go: reg('Latest actual throw-forward', vs) },
      { label: 'Projected 30 Jun 2027 · allocation-based', value: money(P.projAlloc, { bare: true }), unit: FUI.unitLabel(), sub: 'estimate assuming full eligible use of allocations', tone: 'rose', title: 'Equals the throw-forward printed in the 2026-27 book' },
      { label: 'Projected 30 Jun 2027 · utilisation-adjusted', value: money(P.projUtil, { bare: true }), unit: FUI.unitLabel(), sub: `estimate at each department’s FY 2025-26 spend ÷ allocation (province ${pct(FIN.deptUtil._all)})`, tone: 'rose' },
      { label: 'After proposed budget optimisation', value: S ? money(S.tfAfter, { bare: true }) : '—', unit: S ? FUI.unitLabel() : '', sub: S ? `scenario: ${esc(sc.label)}, PKR ${f1(sc.budget)} M` : 'run a scenario on the optimisation page', tone: 'purple', go: () => { location.href = 'optimize.html#d7'; } },
      { label: 'Potential reduction (scenario)', value: S ? money(S.used, { bare: true }) : '—', unit: S ? FUI.unitLabel() : '', sub: S ? `${f0(S.n)} schemes financially completed · ${pct(P.projAlloc ? S.used / P.projAlloc : 0, 2)} of projection` : '', tone: 'emerald', go: S ? () => FUI.openRegister('Scenario schemes: ' + sc.label, '', S.sel) : null },
      { label: 'Attributable to new schemes', value: money(tfOf(nw), { bare: true }), unit: FUI.unitLabel(), sub: `${share(tfOf(nw))} · ${f0(nw.length)} schemes`, tone: 'yellow', go: reg('Throw-forward of new schemes', nw) },
      { label: 'Attributable to ongoing schemes', value: money(tfOf(on), { bare: true }), unit: FUI.unitLabel(), sub: `${share(tfOf(on))} · ${f0(on.length)} schemes`, tone: 'sky', go: reg('Throw-forward of ongoing schemes', on) },
      { label: 'Attributable to problematic schemes', value: money(tfOf(pr), { bare: true }), unit: FUI.unitLabel(), sub: `${share(tfOf(pr))} · Red/Orange`, tone: 'rose', go: reg('Throw-forward of problematic schemes', pr) },
      { label: 'Attributable to legacy schemes', value: money(tfOf(lg), { bare: true }), unit: FUI.unitLabel(), sub: `${share(tfOf(lg))} · ongoing > 5 years`, tone: 'slate', go: reg('Throw-forward of legacy schemes', lg) },
      { label: 'Annual development budget capacity', value: money(A.alloc, { bare: true }), unit: FUI.unitLabel(), sub: 'total 2026-27 allocation (filtered)', tone: 'teal' },
      { label: 'Throw-forward ÷ annual budget', value: A.alloc ? f1(P.opening / A.alloc) : '—', unit: 'years', sub: `opening liability in years of the 2026-27 allocation; ${A.alloc ? f1(P.projAlloc / A.alloc) : '—'} years after this year`, tone: 'indigo' }
    ]);
    // waterfall
    const B = FIN.bridge(f); const steps = B.steps.slice();
    if (S) steps.push({ label: 'Optimisation scenario', v: -S.used, kind: 'down', tip: `Scenario only: ${sc.label}` }, { label: 'After scenario', v: S.tfAfter, kind: 'end', tip: 'Scenario, not actual' });
    const inB = FUI.unit === 'B';
    PP.waterfall($('#e3-wf'), steps.map((s) => ({ ...s, v: inB ? s.v / 1000 : s.v, tip: `${s.tip || ''} · PKR ${f1(s.v)} M` })), { h: 300, aria: 'Throw-forward bridge, ' + (inB ? 'PKR billion' : 'PKR million'), fmt: inB ? f1 : f0 });
    $('#e3-wf-note').innerHTML = `${inB ? 'PKR billion' : 'PKR million'}. Of the ${f0(B.counts.p)} schemes in 2025-26: ${f0(B.counts.same)} carried into 2026-27 as the same scheme, ${f0(B.counts.reused)} PSDP IDs reused or re-scoped, ${f0(B.counts.left)} left. Added in 2026-27: ${f0(B.counts.newN)} new and ${f0(B.counts.reent)} re-entered or moved in. ` +
      (B.restated ? `“Spent in 2025-26” is net of PKR ${f1(-B.restSum)} M of expenditure the books restated downward in ${f0(B.restated)} schemes. ` : '') +
      (Math.abs(B.resid) > 0.5 ? `Other adjustments of PKR ${f1(B.resid)} M (restated expenditure, reused IDs) are shown as their own bar.` : 'The bridge closes exactly; no balancing figure was needed.') + ' Bars after “Opening 2026-27” are estimates.';
    // E1
    const Y = FIN.tfYears(f);
    // Years across, measures down: fits the panel without sideways scrolling
    const M = (v) => (v == null ? '—' : money(v, { bare: true }));
    const chg = (a, b) => (a == null || b == null || !a ? '' : `${b >= a ? '+' : ''}${((b - a) / a * 100).toFixed(1)}%`);
    const NA = (t) => `<span class="fin-note">${t}</span>`;
    const ROWS = [
      { g: 'Portfolio' },
      { t: 'Schemes in the book', d: 'each counted once', get: (r) => r.n, fmt: f0, ch: true },
      { t: 'of which new', d: 'PSDP ID of that year', get: (r) => r.newN, fmt: f0, ch: true },
      { t: 'Approved cost', get: (r) => r.cost, fmt: M, ch: true },
      { g: 'Opening position (1 July)' },
      { t: 'Cumulative expenditure at opening', d: 'to 30 June before the year', get: (r) => r.exp, fmt: M, ch: true },
      { t: 'Opening throw-forward', d: 'approved cost − expenditure', get: (r) => r.opening, fmt: M, ch: true, strong: true },
      { g: 'During the year' },
      { t: 'Annual allocation', d: 'original', get: (r) => r.alloc, fmt: M, ch: true },
      { t: 'Actual releases', d: 'not printed in the books', cell: () => NA('not reported') },
      { t: 'Actual expenditure in the year', d: 'same schemes in the next book; net of restatements', cell: (r) => (r.b === '2627' ? NA('not yet reported') : `${M(r.annual)}<span class="fin-note block">${f0(r.annualN)} schemes${r.restN ? ` · incl. ${M(r.restSum)} restated` : ''}</span>`) },
      { t: 'Net cost revisions', d: 'same schemes, vs previous book', cell: (r) => (r.revised == null ? NA('no earlier book') : (r.revised >= 0 ? '+' : '') + M(r.revised)) },
      { g: 'Closing position (30 June)' },
      { t: 'Closing throw-forward, actual', d: 'same schemes only, at the next book’s revised cost', cell: (r) => (r.closingCarried == null ? NA('year not closed') : `${M(r.closingCarried)}<span class="fin-note block">${f0(r.closingN)} same · ${f0(r.reusedN)} IDs reused · ${f0(r.leftN)} left</span>`) },
      { t: 'Projected closing throw-forward', d: 'all schemes, at that year’s cost, if allocations were fully used (the book’s printed throw-forward)', get: (r) => r.projected, fmt: M, ch: true, strong: true },
      { t: 'Throw-forward ÷ allocation', d: 'years of funding already committed', get: (r) => (r.alloc ? r.opening / r.alloc : null), fmt: (v) => (v == null ? '—' : f1(v) + ' yrs'), ch: true }
    ];
    const ncol = Y.length + 2;
    $('#e1-table').innerHTML = `<div class="fin-scroll" style="max-height:none"><table class="fin-st"><thead><tr><th style="width:34%">${esc(FUI.unitLabel())} unless stated</th>${Y.map((r) => `<th class="n">${esc(r.fy)}</th>`).join('')}<th class="n" title="${esc(Y[0].fy)} to ${esc(Y[Y.length - 1].fy)}">Change over the period</th></tr></thead><tbody>
      ${ROWS.map((x) => x.g ? `<tr><td colspan="${ncol}" style="padding-top:12px;font-size:10.5px;text-transform:uppercase;letter-spacing:.06em;color:var(--px-accent);font-weight:700">${esc(x.g)}</td></tr>`
        : `<tr><td><span style="${x.strong ? 'font-weight:700' : ''}">${esc(x.t)}</span>${x.d ? `<span class="fin-note block">${esc(x.d)}</span>` : ''}</td>${Y.map((r) => `<td class="n" style="${x.strong ? 'font-weight:700' : ''}">${x.cell ? x.cell(r) : x.fmt(x.get(r))}</td>`).join('')}<td class="n fin-note">${x.ch ? chg(x.get(Y[0]), x.get(Y[Y.length - 1])) : ''}</td></tr>`).join('')}
      </tbody></table></div>`;
    $('#e1-x').onclick = () => { const H = ['Financial year', 'Unique schemes', 'New schemes', 'Approved cost', 'Cumulative expenditure at opening', 'Opening throw-forward', 'Annual allocation', 'Actual releases', 'Actual annual expenditure', 'Schemes with actual expenditure', 'Revised approved costs (net)', 'Closing throw-forward (same schemes, actual)', 'Same schemes carried', 'PSDP IDs reused or re-scoped', 'Schemes that left', 'Projected closing (allocation-based)', 'Book printed throw-forward'];
      const R = Y.map((r) => [r.fy, r.n, r.newN, r.cost, r.exp, r.opening, r.alloc, 'Not reported', r.b === '2627' ? 'Not yet reported' : r.annual, r.annualN, r.revised, r.closingCarried, r.closingN, r.reusedN, r.leftN, r.projected, r.printedTf]);
      if (!FUI.xlsx('PSDP_throw_forward_history.xlsx', [{ name: 'Throw-forward history', header: H, rows: R }])) FUI.csv('PSDP_throw_forward_history.csv', H, R); };
    // E4
    document.querySelectorAll('#e4-tabs [data-t]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.t === tab)));
    const key = { dept: (v) => v.dept, sector: (v) => v.sector, district: (v) => v.district, type: (v) => v.type, prob: (v) => (v.problematic ? 'Problematic (Red/Orange)' : 'Not problematic'), age: AGE }[tab];
    const G = Array.from(FIN.groupBy(vs, key)).map(([k, l]) => ({ k, l, tf: tfOf(l) })).sort((a, b) => b.tf - a.tf);
    FUI.hbars($('#e4-bars'), G.slice(0, tab === 'district' || tab === 'dept' ? 25 : 40).map((g) => ({ label: g.k, value: g.tf, right: `${money(g.tf)} · ${share(g.tf)}`, go: reg(`Throw-forward: ${g.k}`, g.l, `${f0(g.l.length)} schemes · ${share(g.tf)} of the filtered provincial throw-forward`) })), { fmt: money });
    if (G.length > 25 && (tab === 'district' || tab === 'dept')) $('#e4-bars').insertAdjacentHTML('beforeend', `<span class="fin-note" style="grid-column:1/-1">Top 25 of ${G.length} shown.</span>`);
    document.querySelectorAll('#e4-top [data-n]').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.n) === topN)));
    const top = vs.slice().sort((a, b) => b.tf - a.tf).slice(0, topN); const tt = tfOf(top);
    $('#e4-topsum').innerHTML = `Top ${topN} schemes carry <b>${money(tt)}</b>, <b>${share(tt)}</b> of the filtered provincial throw-forward. <button type="button" class="fin-btn" id="e4-open">Open in register</button>`;
    $('#e4-open').onclick = reg(`Top ${topN} schemes by remaining liability`, top);
    FUI.stat($('#e4-toptab'), [{ t: '#', get: (r) => r.i, n: true, fmt: f0 }, { t: 'Scheme', get: (r) => r.v.title }, { t: 'Department', get: (r) => r.v.dept }, { t: 'Throw-forward', get: (r) => r.v.tf, n: true }, { t: 'Share', get: (r) => share(r.v.tf), n: true, u: false }],
      top.map((v, i) => ({ v, i: i + 1, go: () => { location.href = `scheme.html?id=${encodeURIComponent(v.id)}&fy=2627`; } })), { h: 430 });
    // E5
    if (!S) { $('#e5').innerHTML = '<p class="fin-note">No scenario yet. Open the optimisation page and choose a budget and strategy.</p>'; return; }
    const red = S.used;
    $('#e5').innerHTML = `<div class="fin-scroll" style="max-height:none"><table class="fin-st"><thead><tr><th>Indicator (PKR M)</th><th class="n">Actual</th><th class="n">Projection (estimate)</th><th class="n">Scenario: ${esc(sc.label)}</th></tr></thead><tbody>
      <tr><td>Existing provincial throw-forward</td><td class="n">${f1(P.latest)}</td><td class="n">—</td><td class="n">—</td></tr>
      <tr><td>Throw-forward on 30 Jun 2027</td><td class="n">not yet known</td><td class="n">${f1(P.projAlloc)}</td><td class="n">${f1(S.tfAfter)}</td></tr>
      <tr><td>Additional development funding</td><td class="n">—</td><td class="n">—</td><td class="n">${f1(S.budget)}</td></tr>
      <tr><td>Expected eligible expenditure</td><td class="n">—</td><td class="n">${f1(P.allocUse)} (allocations)</td><td class="n">+ ${f1(S.used)}</td></tr>
      <tr><td>Schemes financially completable</td><td class="n">—</td><td class="n">${f0(vs.filter((v) => v.addl <= FIN.T.zero && v.cls !== 'nodata').length)} (allocation covers them)</td><td class="n">+ ${f0(S.n)}</td></tr>
      <tr><td>Projected reduction in liabilities</td><td class="n">—</td><td class="n">${f1(P.allocUse)}</td><td class="n">+ ${f1(red)}</td></tr>
      <tr><td>Revised provincial throw-forward</td><td class="n">${f1(P.latest)}</td><td class="n">${f1(P.projAlloc)}</td><td class="n">${f1(S.tfAfter)}</td></tr>
      <tr><td>Percentage reduction in throw-forward</td><td class="n">—</td><td class="n">${pct(P.latest ? P.allocUse / P.latest : 0, 2)} of actual</td><td class="n">${pct(P.projAlloc ? red / P.projAlloc : 0, 2)} of projection</td></tr>
      </tbody></table></div><p class="fin-warn mt-2"><b>An extra allocation alone does not reduce the actual throw-forward.</b> It falls only when the money is released, spent and the expenditure is verified in the next book or in PMTS / AG records.</p>`;
  };
  $('#e4-tabs').addEventListener('click', (e) => { const b = e.target.closest('[data-t]'); if (b) { tab = b.dataset.t; draw(); } });
  $('#e4-top').addEventListener('click', (e) => { const b = e.target.closest('[data-n]'); if (b) { topN = Number(b.dataset.n); draw(); } });
  FIN.onF(draw); FUI.onUnit(draw); draw();
})();
</script>'''
page('throwforward.html', 'Throw-Forward Analysis · PSDP Pulse', 'throwforward', header('Provincial Throw-Forward & Development Liability Analysis', 'Actual and projected', 'What Balochistan still owes on its development schemes, and where it will stand on 30 June 2027'), body, script)
