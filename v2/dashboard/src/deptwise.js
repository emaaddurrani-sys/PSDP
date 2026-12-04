// Department-wise portfolio: schemes, approved cost and 2026-27 allocation of every department, side by side,
// ranked by the chosen measure. Its own page (department-wise.html); every figure comes from the FIN engine.
(() => {
  if (!window.FIN || !window.FUI) return;
  const { $, f0, esc } = FUI;
  const unitSfx = () => (FUI.unit === 'B' ? 'Bn' : 'M');
  const pc = (x, d = 1) => (x == null || !isFinite(x) ? '–' : (x * 100).toFixed(d) + '%');
  const reg = (t, l, sub, o) => FUI.openRegister(t, sub || '', l, o || {});
  FUI.filterBar($('#filters'), { fixedFy: 'Departments in the 2026-27 book (allocation 2026-27, approved cost as printed).' });
  // ---- Department-wise portfolio: schemes, approved cost and allocation side by side, ranked by the chosen measure
  let dM = 'alloc', dAll = false;
  try { dM = localStorage.getItem('psdp-dept-m') || 'alloc'; } catch (e) { /* ignore */ }
  const DM = { alloc: ['Allocation 2026–27', '--pg-brand'], cost: ['Approved cost', '--pg-sapphire'], n: ['Schemes', '--pg-champagne'] };
  const depts = (c) => {
    const rows = Array.from(FIN.groupBy(c, 'dept')).map(([d, l]) => ({ d: d || 'Unspecified', l, n: l.length, cost: FIN.sum(l, 'cost'), alloc: FIN.sum(l, 'alloc') }));
    const T = { n: c.length, cost: FIN.sum(c, 'cost'), alloc: FIN.sum(c, 'alloc') };
    rows.sort((a, b) => b[dM] - a[dM] || b.alloc - a.alloc);
    const mx = { n: Math.max(1, ...rows.map((r) => r.n)), cost: Math.max(1e-9, ...rows.map((r) => r.cost)), alloc: Math.max(1e-9, ...rows.map((r) => r.alloc)) };
    document.querySelectorAll('.ov-seg button').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.m === dM)));
    const val = (m, x) => (m === 'n' ? f0(x) : FUI.money(x));
    const top5 = rows.slice(0, 5).reduce((s, r) => s + r[dM], 0);
    const lead = rows[0];
    $('#ov-dsum').innerHTML = `<span><b>${f0(rows.length)}</b> departments</span><span><b>${pc(T[dM] ? top5 / T[dM] : 0)}</b> of ${DM[dM][0].toLowerCase().replace(' 2026–27', '')} sits with the top five</span>`
      + (lead ? `<span>Largest: <b>${esc(lead.d)}</b> · ${val(dM, lead[dM])} (${pc(T[dM] ? lead[dM] / T[dM] : 0)})</span>` : '')
      + `<span>Allocation covers <b>${pc(T.cost ? T.alloc / T.cost : 0)}</b> of approved cost overall</span>`;
    const cell = (m, r) => `<span class="dc ${m === dM ? 'on' : ''}" role="cell" style="--c:var(${DM[m][1]})"><i style="width:${(r[m] / mx[m] * 100).toFixed(1)}%"></i><em data-l="${m === 'n' ? 'Schemes ' : m === 'cost' ? 'Cost ' : 'Allocation '}">${val(m, r[m])}</em></span>`;
    const shown = dAll ? rows : rows.slice(0, 12);
    $('#ov-dt').innerHTML = `<div class="dr dh" role="row"><span role="columnheader">#</span><span role="columnheader">Department</span>`
      + ['n', 'cost', 'alloc'].map((m) => `<button type="button" role="columnheader" data-m="${m}" class="${m === dM ? 'on' : ''}" aria-sort="${m === dM ? 'descending' : 'none'}">${DM[m][0]}${m === 'n' ? '' : ` <small>${unitSfx() === 'Bn' ? 'PKR Bn' : 'PKR M'}</small>`}</button>`).join('')
      + `<span role="columnheader" title="Allocation 2026–27 ÷ approved cost">Allocation ÷ cost</span></div>`
      + shown.map((r, i) => `<div class="dr" role="row" tabindex="0" data-i="${i}" title="Open the ${f0(r.n)} schemes of ${esc(r.d)}"><span class="rk" role="cell">${i + 1}</span><span class="dn" role="cell"><b>${esc(r.d)}</b><small>${pc(T[dM] ? r[dM] / T[dM] : 0)} of ${dM === 'n' ? 'schemes' : dM === 'cost' ? 'cost' : 'allocation'}</small></span>${cell('n', r)}${cell('cost', r)}${cell('alloc', r)}<span class="pace" role="cell">${pc(r.cost ? r.alloc / r.cost : 0)}</span></div>`).join('')
      + `<div class="dr df" role="row"><span role="cell"></span><span class="dn" role="cell"><b>All departments</b></span><span class="dc" role="cell"><em>${f0(T.n)}</em></span><span class="dc" role="cell"><em>${FUI.money(T.cost)}</em></span><span class="dc" role="cell"><em>${FUI.money(T.alloc)}</em></span><span class="pace" role="cell">${pc(T.cost ? T.alloc / T.cost : 0)}</span></div>`;
    $('#ov-dmore').textContent = dAll ? 'Show the top 12' : `Show all ${f0(rows.length)} departments`;
    $('#ov-dmore').hidden = rows.length <= 12;
    const open = (r) => reg(`${r.d}: schemes in FY 2026–27`, r.l, `${f0(r.n)} schemes · approved cost ${FUI.money(r.cost)} · allocation ${FUI.money(r.alloc)}`, { sort: ['alloc', 'desc'] });
    $('#ov-dt').onclick = (e) => { const h = e.target.closest('button[data-m]'); if (h) return setM(h.dataset.m); const row = e.target.closest('.dr[data-i]'); if (row) open(shown[Number(row.dataset.i)]); };
    $('#ov-dt').onkeydown = (e) => { const row = e.target.closest('.dr[data-i]'); if (row && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); open(shown[Number(row.dataset.i)]); } };
  };
  const setM = (m) => { dM = m; try { localStorage.setItem('psdp-dept-m', m); } catch (e) { /* ignore */ } draw(); };
  document.querySelectorAll('.ov-seg button').forEach((b) => b.addEventListener('click', () => setM(b.dataset.m)));
  $('#ov-dmore').addEventListener('click', () => { dAll = !dAll; draw(); });

  const draw = () => depts(FIN.cur(FIN.getF()));
  FIN.onF(draw); FUI.onUnit(draw); draw();
})();
