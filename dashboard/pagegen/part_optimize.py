# Strategic Completion & Budget Optimization (D1-D7, with the post-optimisation throw-forward of E5)
exec((HERE / 'fincommon.py').read_text(encoding='utf-8'))

body = FILTERS + '''
<section class="fin-panel"><div class="fin-note" style="max-width:1100px"><b>Purpose.</b> Find the largest number of schemes that can be <b>financially</b> completed with the least additional development money.
Schemes are ranked by the absolute amount still needed, not only by progress percentages: a PKR 10 M scheme with nothing spent may need far less than a PKR 1,000 M scheme that is 90% spent.
Both kinds are shown, each subject to its spending record. All amounts PKR million, FY 2026-27 book (expenditure to 30 Jun 2026, allocation 2026-27). Physical progress is not reported in the books.</div></section>
''' + panel('d2', 'Low-cost completion opportunities', 'Schemes by the additional funding they need to finish financially, whatever their current progress. “Potentially completable” = no execution concern in the books.',
            '<div class="flex flex-wrap items-end gap-3 mb-3"><label><span class="fin-lab">Custom maximum additional funding (PKR M)</span><input class="fin-sel" style="width:160px" type="number" min="0" step="1" id="d2-max" value="10"></label><div id="d2-custom" class="fin-note"></div></div><div id="d2-table"></div>') + '\n' + \
    panel('d3', 'Potential Budget Savings and Reallocation Opportunities', 'Schemes whose 2026-27 allocation equals or exceeds what they still need. Potential surplus = max(0, allocation − remaining requirement).',
          '<div class="fin-warn mb-3"><b>Not automatically available.</b> A potential surplus is an indicator for verification only. Before any release is withheld or re-appropriated, check existing commitments, unpaid liabilities, revised PC-I costs, contractual obligations and the applicable government financial rules.</div><div id="d3-cards"></div><div class="mt-4" id="d3-reg"></div>') + '\n' + \
    panel('d4', 'Low allocation but affordable completion', 'Schemes whose allocation covers little of what remains, but where the money still missing is small in absolute terms. Not excluded for having under 50% financial progress.',
          '<div class="flex flex-wrap items-end gap-3 mb-3"><label><span class="fin-lab">Allocation coverage below (%)</span><input class="fin-sel" style="width:120px" type="number" id="d4-cov" value="25" min="1" max="100"></label><label><span class="fin-lab">Additional funding up to (PKR M)</span><input class="fin-sel" style="width:140px" type="number" id="d4-max" value="10" min="0"></label><span class="fin-note" id="d4-sum"></span></div><div id="d4-reg"></div>') + '\n' + \
    panel('d5', 'Completion opportunity matrix', 'Each bubble is a scheme: across = additional funding required (PKR M, log scale), up = financial progress, size = approved cost, colour = sector. Click a quadrant for its register.',
          '''<div class="flex flex-wrap items-end gap-3 mb-3"><label><span class="fin-lab">Low funding means up to (PKR M)</span><input class="fin-sel" style="width:130px" type="number" id="d5-x" value="25" min="0"></label>
<label><span class="fin-lab">High progress means at least (%)</span><input class="fin-sel" style="width:130px" type="number" id="d5-y" value="50" min="0" max="100"></label>
<label><span class="fin-lab">Colour by</span><select class="fin-sel" id="d5-c" style="width:150px"><option value="sector">Sector</option><option value="dept">Department</option></select></label>
<label class="fin-note flex items-center gap-1.5"><input type="checkbox" id="d5-zero"> include fully funded schemes (shown at the left edge)</label></div>
<div id="d5-q" class="mb-3"></div><div id="d5-chart" style="position:relative"></div><div id="d5-leg" class="fin-legend mt-2"></div>''') + '\n' + \
    panel('d7', 'Budget optimisation simulator', 'Enter an additional development budget. Each strategy picks the eligible schemes it can finish financially within it. Figures are a scenario, not actual expenditure.',
          '''<div class="grid gap-3 mb-3" style="grid-template-columns:repeat(auto-fill,minmax(200px,1fr))">
<div><span class="fin-lab">Additional budget</span><div class="fin-fy" id="d7-pre"><button type="button" class="fin-chip" data-b="100">PKR 100 M</button><button type="button" class="fin-chip" data-b="500">PKR 500 M</button><button type="button" class="fin-chip" data-b="1000">PKR 1 Bn</button><button type="button" class="fin-chip" data-b="5000">PKR 5 Bn</button></div></div>
<label><span class="fin-lab">Custom budget (PKR M)</span><input class="fin-sel" type="number" id="d7-b" value="1000" min="0" step="50"></label>
<label><span class="fin-lab">Strategy for the recommended list</span><select class="fin-sel" id="d7-s"></select></label>
<label class="fin-note flex items-center gap-1.5 self-end"><input type="checkbox" id="d7-feas" checked> Only schemes with no execution concern</label>
<label><span class="fin-lab">B · minimum financial progress (%)</span><input class="fin-sel" type="number" id="d7-fp" value="70" min="0" max="100"></label>
<label><span class="fin-lab">D · priority sectors</span><select class="fin-sel" id="d7-sec" multiple size="4"></select></label>
<label><span class="fin-lab">F · share budget by</span><select class="fin-sel" id="d7-by"><option value="dept">Department</option><option value="division">Division</option></select></label>
<label><span class="fin-lab">F · shares</span><select class="fin-sel" id="d7-w"><option value="equal">Equal</option><option value="tf">By throw-forward</option></select></label>
</div>
<h3 class="fin-lab mb-2">Strategies side by side</h3><div id="d7-cmp"></div>
<h3 class="fin-lab mt-5 mb-2">Throw-forward after this scenario (selected strategy)</h3><div id="d7-tf"></div>
<p class="fin-warn mt-3"><b>Scenario, not actual.</b> An extra allocation reduces the actual throw-forward only after the money is released, spent and the expenditure verified. Actual and projected figures are shown separately on the Throw-Forward Analysis page.</p>
<div class="flex flex-wrap items-center justify-between gap-2 mt-5 mb-2"><h3 class="fin-lab" id="d7-title">Recommended scheme list</h3><div class="flex gap-2"><button type="button" class="fin-btn pri" id="d7-x">Export for management review (Excel)</button></div></div>
<div id="d7-reg"></div>''', '<a class="fin-btn" href="app.html#recovery">Recovery & multi-year scenarios →</a>')

script = '''<script src="src/d3.min.js"></script>
<script data-purpose="optimisation">
(() => {
  const { $, f0, f1, money, pct, esc } = FUI;
  FUI.filterBar($('#filters'), { fixedFy: 'Completion and optimisation use the 2026-27 book.' });
  const EXTRA = [{ k: 'exec', title: 'Execution evidence (books)', text: true, w: 220, get: (v) => (v.execNote && v.execNote.length ? v.execNote.join('; ') : 'No concern in the books') }];
  const reg = (t, l, sub, o) => () => FUI.openRegister(t, sub || '', l, { show: ['clsL'], extra: EXTRA, sort: ['addl', 'asc'], ...(o || {}) });
  const SEC = Array.from(new Set(Object.values(FIN.SECTOR_OF))).sort();
  $('#d7-s').innerHTML = FIN.STRATS.map((s) => `<option value="${s.k}">${esc(s.label)}</option>`).join('');
  $('#d7-sec').innerHTML = SEC.map((s) => `<option ${/Education|Health|Roads|Water Supply/.test(s) ? 'selected' : ''}>${esc(s)}</option>`).join('');
  try { const s = JSON.parse(localStorage.getItem('psdp-scenario') || 'null'); if (s) { $('#d7-b').value = s.budget; $('#d7-s').value = s.k; } } catch (e) { /* ignore */ }
  const BR = [['No additional funding required', -1, 0.0005], ['Up to PKR 1 M', 0.0005, 1], ['Above 1 M to 5 M', 1, 5], ['Above 5 M to 10 M', 5, 10], ['Above 10 M to 25 M', 10, 25], ['Above 25 M to 50 M', 25, 50], ['Above 50 M to 100 M', 50, 100], ['Above PKR 100 M', 100, Infinity]];
  const drawD2 = (vs) => {
    const ok = vs.filter((v) => v.cls !== 'nodata');
    const rows = BR.map(([label, lo, hi]) => { const l = ok.filter((v) => v.addl > lo && v.addl <= hi); const a = FIN.agg(l); const ready = l.filter((v) => v.execOk).length;
      return { label, ...a, ready, unc: l.length - ready, go: reg(label, l, `${f0(l.length)} schemes · additional funding ${money(a.addl)}`) }; });
    FUI.stat($('#d2-table'), [{ t: 'Additional funding bracket', k: 'label' }, { t: 'Eligible schemes', k: 'n', n: true, fmt: f0 }, { t: 'Approved cost', k: 'cost', n: true }, { t: 'Cumulative exp.', k: 'exp', n: true },
      { t: 'Existing allocation', k: 'alloc', n: true }, { t: 'Remaining liability', k: 'tf', n: true }, { t: 'Additional funding', k: 'addl', n: true },
      { t: 'Potentially completable', k: 'ready', n: true, fmt: f0, tip: 'No execution concern in the books' }, { t: 'Readiness doubtful', k: 'unc', n: true, fmt: f0, tip: 'Spending record raises doubt (physical progress not reported)' }],
      rows, { foot: { label: 'Total', ...FIN.agg(ok), ready: ok.filter((v) => v.execOk).length, unc: ok.filter((v) => !v.execOk).length }, h: 420 });
    const mx = parseFloat($('#d2-max').value) || 0; const l = ok.filter((v) => v.addl <= mx + 1e-9); const ready = l.filter((v) => v.execOk);
    $('#d2-custom').innerHTML = `<b>${f0(l.length)}</b> schemes need PKR ${f1(mx)} M or less (total <b>${money(FIN.sum(l, 'addl'))}</b>); <b>${f0(ready.length)}</b> of them show no execution concern. <button type="button" class="fin-btn" id="d2-open">Open register</button>`;
    $('#d2-open').onclick = reg(`Schemes needing PKR ${f1(mx)} M or less`, l);
  };
  const drawD3 = (vs) => {
    const can = vs.filter((v) => v.cls !== 'nodata' && v.alloc >= Math.max(0, v.tf) - 0.0005 && v.alloc > 0);
    const half = can.filter((v) => Math.max(0, v.tf) <= 0.5 * v.alloc);
    const excess = can.filter((v) => v.surplus > 0.005);
    const release = excess.filter((v) => v.surplus >= 1);
    FUI.kpis($('#d3-cards'), [
      { label: 'Completable from existing allocation', value: f0(can.length), sub: `allocation ≥ remaining · ${money(FIN.sum(can, 'alloc'))} allocated`, tone: 'emerald', go: reg('Schemes completable from their existing allocation', can, '', { show: ['clsL', 'surplus', 'coverP'] }) },
      { label: 'Need half their allocation or less', value: f0(half.length), sub: 'remaining requirement ≤ 50% of allocation', tone: 'teal', go: reg('Schemes needing half their allocation or less', half, '', { show: ['surplus', 'coverP'] }) },
      { label: 'Allocation above remaining cost', value: f0(excess.length), sub: `potential surplus ${money(FIN.sum(excess, 'surplus'))}`, tone: 'amber', go: reg('Schemes with allocation above remaining cost', excess, '', { show: ['surplus', 'coverP'], sort: ['surplus', 'desc'] }) },
      { label: 'Could release funds (≥ PKR 1 M)', value: f0(release.length), sub: `${money(FIN.sum(release, 'surplus'))} subject to verification`, tone: 'orange', go: reg('Potential releases (surplus ≥ PKR 1 M)', release, '', { show: ['surplus'], sort: ['surplus', 'desc'] }) },
      { label: 'Require verification before further releases', value: f0(excess.length + vs.filter((v) => v.anomalies.length && !excess.includes(v)).length), sub: 'surplus or a data check', tone: 'rose', go: reg('Verify before further releases', vs.filter((v) => v.surplus > 0.005 || v.anomalies.length), '', { show: ['surplus', 'anom'] }) }
    ]);
    FUI.table($('#d3-reg'), can, { name: 'Potential Budget Savings and Reallocation Opportunities', show: ['surplus', 'coverP', 'clsL'], sort: ['surplus', 'desc'], height: '420px' });
  };
  const drawD4 = (vs) => {
    const cov = (parseFloat($('#d4-cov').value) || 25) / 100, mx = parseFloat($('#d4-max').value) || 10;
    const l = vs.filter((v) => v.cover != null && v.cover < cov && v.addl > 0.0005 && v.addl <= mx);
    $('#d4-sum').innerHTML = `<b>${f0(l.length)}</b> schemes · additional funding <b>${money(FIN.sum(l, 'addl'))}</b> · ${f0(l.filter((v) => v.fp < 0.5).length)} of them under 50% financial progress`;
    FUI.table($('#d4-reg'), l, { name: 'Low allocation affordable completion', show: ['coverP', 'clsL'], extra: EXTRA, sort: ['addl', 'asc'], height: '420px' });
  };
  const COLORS = ['#F97316', '#38BDF8', '#34D399', '#FBBF24', '#A78BFA', '#F472B6', '#22D3EE', '#A3E635', '#FB7185', '#818CF8', '#2DD4BF', '#E879F9', '#FCD34D', '#94A3B8'];
  const drawD5 = (vs) => {
    const X = parseFloat($('#d5-x').value) || 25, Y = (parseFloat($('#d5-y').value) || 50) / 100, by = $('#d5-c').value, zero = $('#d5-zero').checked;
    const pts = vs.filter((v) => v.cls !== 'nodata' && v.fp != null && (zero || v.addl > 0.0005));
    const Q = [['High progress, low funding', 'Immediate completion candidates', (v) => v.fp >= Y && v.addl <= X, 'emerald'], ['Low progress, low funding', 'Affordable completion opportunities', (v) => v.fp < Y && v.addl <= X, 'sky'],
      ['High progress, high funding', 'Strategic completion candidates', (v) => v.fp >= Y && v.addl > X, 'amber'], ['Low progress, high funding', 'Long-term or restructuring candidates', (v) => v.fp < Y && v.addl > X, 'rose']];
    FUI.kpis($('#d5-q'), Q.map(([t, s, fn, tone]) => { const l = pts.filter(fn); return { label: t, value: f0(l.length), sub: `${s} · extra ${money(FIN.sum(l, 'addl'))}`, tone, go: reg(`${t}: ${s}`, l) }; }));
    const box = $('#d5-chart'); box.innerHTML = ''; const W = Math.max(600, box.clientWidth || 900), H = 460, m = { l: 52, r: 16, t: 14, b: 42 };
    const x = d3.scaleSymlog().constant(1).domain([0, Math.max(X * 2, d3.max(pts, (v) => v.addl) || 1)]).range([m.l, W - m.r]);
    const y = d3.scaleLinear().domain([0, 1]).range([H - m.b, m.t]);
    const r = d3.scaleSqrt().domain([0, d3.max(pts, (v) => v.cost) || 1]).range([1.6, 22]);
    const cats = Array.from(new Set(pts.map((v) => v[by]))).sort(); const col = d3.scaleOrdinal(cats, COLORS);
    const svg = d3.select(box).append('svg').attr('class', 'fin-svg').attr('viewBox', `0 0 ${W} ${H}`).attr('width', '100%').attr('height', H).attr('role', 'img').attr('aria-label', 'Completion opportunity matrix');
    const tick = [0, 1, 5, 10, 25, 50, 100, 500, 1000, 5000, 10000, 50000].filter((t) => t <= x.domain()[1]);
    svg.append('g').attr('class', 'ax').attr('transform', `translate(0,${H - m.b})`).call(d3.axisBottom(x).tickValues(tick).tickFormat(d3.format(',')));
    svg.append('g').attr('class', 'ax').attr('transform', `translate(${m.l},0)`).call(d3.axisLeft(y).ticks(5).tickFormat(d3.format('.0%')));
    svg.append('text').attr('x', W / 2).attr('y', H - 6).attr('text-anchor', 'middle').text('Additional funding required (PKR M, log scale)');
    svg.append('text').attr('transform', `translate(12,${H / 2}) rotate(-90)`).attr('text-anchor', 'middle').text('Financial progress');
    const qx = [[m.l, x(X)], [x(X), W - m.r]], qy = [[m.t, y(Y)], [y(Y), H - m.b]];
    const qd = [[0, 0, 0], [0, 1, 1], [1, 0, 2], [1, 1, 3]]; // [x index, y index, Q index]: left-top = Q0
    qd.forEach(([i, j, k]) => svg.append('rect').attr('class', 'q').attr('x', qx[i][0]).attr('y', qy[j][0]).attr('width', qx[i][1] - qx[i][0]).attr('height', qy[j][1] - qy[j][0])
      .on('click', () => { const l = pts.filter(Q[k][2]); reg(`${Q[k][0]}: ${Q[k][1]}`, l)(); }).append('title').text(Q[k][1] + ' — click to list'));
    svg.append('line').attr('class', 'thr').attr('x1', x(X)).attr('x2', x(X)).attr('y1', m.t).attr('y2', H - m.b);
    svg.append('line').attr('class', 'thr').attr('x1', m.l).attr('x2', W - m.r).attr('y1', y(Y)).attr('y2', y(Y));
    [[0, 0, 'Immediate completion'], [1, 0, 'Strategic completion'], [0, 1, 'Affordable completion'], [1, 1, 'Long-term / restructuring']].forEach(([i, j, t]) => svg.append('text').attr('class', 'v').attr('x', i ? W - m.r - 6 : m.l + 6).attr('y', j ? H - m.b - 8 : m.t + 14).attr('text-anchor', i ? 'end' : 'start').style('pointer-events', 'none').text(t));
    const tip = document.createElement('div'); tip.className = 'pp-tip'; box.appendChild(tip);
    svg.append('g').selectAll('circle').data(pts.slice().sort((a, b) => b.cost - a.cost)).join('circle').attr('class', 'b').attr('cx', (v) => x(v.addl)).attr('cy', (v) => y(Math.min(1, v.fp))).attr('r', (v) => r(v.cost)).attr('fill', (v) => col(v[by]))
      .on('mousemove', (ev, v) => { const b = box.getBoundingClientRect(); tip.innerHTML = `<b>${esc(v.title)}</b><br>${esc(v.id)} · ${esc(v.district)}<br>${esc(v[by])}<br>Cost PKR ${f1(v.cost)} M · progress ${pct(v.fp)}<br>Additional PKR ${f1(v.addl)} M`; tip.style.opacity = 1; tip.style.left = Math.min(b.width - 230, ev.clientX - b.left + 12) + 'px'; tip.style.top = (ev.clientY - b.top + 12) + 'px'; })
      .on('mouseleave', () => { tip.style.opacity = 0; }).on('click', (ev, v) => { location.href = `scheme.html?id=${encodeURIComponent(v.id)}&fy=2627`; });
    $('#d5-leg').innerHTML = cats.map((c) => `<span><i style="background:${col(c)}"></i>${esc(c)}</span>`).join('');
  };
  let last = null;
  const opts = () => ({ feasibleOnly: $('#d7-feas').checked, fpMin: (parseFloat($('#d7-fp').value) || 0) / 100, sectors: Array.from($('#d7-sec').selectedOptions).map((o) => o.value), by: $('#d7-by').value, weight: $('#d7-w').value });
  const drawD7 = () => {
    const budget = Math.max(0, parseFloat($('#d7-b').value) || 0), k = $('#d7-s').value, o = opts(), f = FIN.getF();
    document.querySelectorAll('#d7-pre [data-b]').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.b) === budget)));
    const R = FIN.STRATS.map((s) => ({ s, r: FIN.optimize(budget, s.k, o, f) }));
    const rows = [['Available additional budget', (r) => f1(r.budget)], ['Budget utilised', (r) => f1(r.used)], ['Remaining budget', (r) => f1(r.left)], ['Schemes selected (financially completable)', (r) => f0(r.n)],
      ['Total approved cost of selected', (r) => f1(r.cost)], ['Historical expenditure on selected', (r) => f1(r.exp)], ['Their existing 2026-27 allocation', (r) => f1(r.alloc)], ['Additional funding required', (r) => f1(r.addl)],
      ['Financial liabilities addressed', (r) => f1(r.liab)], ['Potential allocation surplus (whole filtered portfolio)', (r) => f1(r.surplus)], ['Remaining provincial throw-forward, 30 Jun 2027 (scenario)', (r) => f1(r.tfAfter)],
      ['Physical completion confidence', (r) => (r.n ? `${pct(r.confPct, 0)} high · ${f0(r.conf.med)} medium · ${f0(r.conf.low)} low` : '—')]];
    $('#d7-cmp').innerHTML = `<div class="fin-scroll" style="max-height:none"><table class="fin-st"><thead><tr><th>PKR M</th>${R.map(({ s }) => `<th class="n" title="${esc(s.note)}" style="${s.k === k ? 'color:var(--px-accent)' : ''}">${esc(s.label)}</th>`).join('')}</tr></thead>
      <tbody>${rows.map(([t, fn]) => `<tr><td>${t}</td>${R.map(({ s, r }) => `<td class="n" style="${s.k === k ? 'font-weight:700' : ''}">${fn(r)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
      <p class="fin-note mt-1.5">${R.map(({ s }) => `<b>${s.k}</b>: ${esc(s.note)}`).join(' ')} Confidence: high = no execution concern and ≥ 50% spent (or a small new scheme); medium = no concern; low = concern in the spending record.</p>`;
    const cur = R.find((x) => x.s.k === k).r; last = { k, label: FIN.STRATS.find((s) => s.k === k).label, ...cur };
    try { localStorage.setItem('psdp-scenario', JSON.stringify({ budget, k, label: last.label, used: cur.used, n: cur.n, liab: cur.liab, at: new Date().toISOString().slice(0, 10) })); } catch (e) { /* ignore */ }
    const red = cur.used; // money spent on completions reduces the projected year-end liability once actually spent
    FUI.kpis($('#d7-tf'), [
      { label: 'Existing provincial throw-forward (actual)', value: money(cur.opening, { bare: true }), unit: FUI.unitLabel(), sub: 'remaining liability at 30 Jun 2026', tone: 'amber' },
      { label: 'Projected 30 Jun 2027 (allocation-based)', value: money(cur.tfBefore, { bare: true }), unit: FUI.unitLabel(), sub: 'estimate: allocations fully used', tone: 'orange' },
      { label: 'Additional development funding', value: money(budget, { bare: true }), unit: FUI.unitLabel(), sub: `${esc(last.label)}`, tone: 'sky' },
      { label: 'Expected eligible expenditure', value: money(cur.used, { bare: true }), unit: FUI.unitLabel(), sub: 'budget the selected schemes can absorb', tone: 'teal' },
      { label: 'Schemes financially completable', value: f0(cur.n), sub: `${f0(cur.conf.low)} with an execution concern`, tone: 'emerald', go: () => FUI.openRegister('Recommended schemes: ' + last.label, '', cur.sel, { show: ['clsL'], extra: EXTRA }) },
      { label: 'Projected reduction in liabilities', value: money(red, { bare: true }), unit: FUI.unitLabel(), sub: `${pct(cur.tfBefore ? red / cur.tfBefore : 0, 2)} of projected throw-forward`, tone: 'emerald' },
      { label: 'Revised throw-forward, 30 Jun 2027 (scenario)', value: money(cur.tfAfter, { bare: true }), unit: FUI.unitLabel(), sub: 'scenario only, not actual', tone: 'purple' }
    ]);
    $('#d7-title').textContent = `Recommended scheme list · ${last.label} · ${f0(cur.n)} schemes · PKR ${f1(cur.used)} M`;
    FUI.table($('#d7-reg'), cur.sel, { name: 'Recommended schemes ' + k, show: ['clsL'], extra: EXTRA, sort: ['addl', 'asc'], height: '480px' });
  };
  $('#d7-x').onclick = () => {
    if (!last) return; const H = ['Rank', 'PSDP ID', 'Scheme Name', 'Department', 'Sector', 'Subsector', 'District', 'Division', 'Scheme Type', 'Initiation Year', 'Approved Cost (PKR M)', 'Allocation 2026-27 (PKR M)', 'Cumulative Expenditure to 30 Jun 2026 (PKR M)', 'Financial Progress %', 'Throw-Forward (PKR M)', 'Throw-Forward %', 'Additional Funding Required (PKR M)', 'Cumulative additional funding (PKR M)', 'Completion Potential', 'Execution evidence (books)', 'Status'];
    let cum = 0; const rows = last.sel.map((v, i) => { cum += v.addl; return [i + 1, v.id, v.title, v.dept, v.sector, v.subsector, v.district, v.division, v.type, v.initFy, v.cost, v.alloc, v.exp, v.fp * 100, v.tf, v.tfPct, v.addl, cum, FIN.CLS_BY[v.cls].label, v.execNote.join('; ') || 'No concern in the books', v.status]; });
    const S = [['Strategy', last.label], ['Additional budget (PKR M)', last.budget], ['Budget utilised (PKR M)', last.used], ['Schemes selected', last.n], ['Approved cost of selected (PKR M)', last.cost], ['Liabilities addressed (PKR M)', last.liab],
      ['Projected throw-forward 30 Jun 2027 before (PKR M)', last.tfBefore], ['After scenario (PKR M)', last.tfAfter], ['Filters', JSON.stringify(FIN.getF())], ['Source', 'PSDP 2026-27 (Original), P&D Department GoB; PSDP Pulse analysis. Scenario, not actual expenditure.'], ['Prepared', new Date().toISOString().slice(0, 10)]];
    if (!FUI.xlsx(`PSDP_recommended_schemes_${last.k}.xlsx`, [{ name: 'Recommended schemes', header: H, rows }, { name: 'Scenario', header: ['Item', 'Value'], rows: S }])) FUI.csv(`PSDP_recommended_schemes_${last.k}.csv`, H, rows);
  };
  const draw = () => { const vs = FIN.cur(FIN.getF()); drawD2(vs); drawD3(vs); drawD4(vs); drawD5(vs); drawD7(); };
  $('#d2-max').addEventListener('change', () => drawD2(FIN.cur(FIN.getF())));
  ['#d4-cov', '#d4-max'].forEach((s) => $(s).addEventListener('change', () => drawD4(FIN.cur(FIN.getF()))));
  ['#d5-x', '#d5-y', '#d5-c', '#d5-zero'].forEach((s) => $(s).addEventListener('change', () => drawD5(FIN.cur(FIN.getF()))));
  ['#d7-b', '#d7-s', '#d7-feas', '#d7-fp', '#d7-sec', '#d7-by', '#d7-w'].forEach((s) => $(s).addEventListener('change', drawD7));
  $('#d7-pre').addEventListener('click', (e) => { const b = e.target.closest('[data-b]'); if (b) { $('#d7-b').value = b.dataset.b; drawD7(); } });
  FIN.onF(draw); FUI.onUnit(draw); draw();
})();
</script>'''
page('optimize.html', 'Strategic Completion & Budget Optimization · PSDP Pulse', 'optimize', header('Strategic Completion & Budget Optimization', 'Simulator', 'Complete the most schemes with the least additional money'), body, script)
