# Individual Scheme Intelligence: complete historical financial and project profile of one scheme
exec((HERE / 'fincommon.py').read_text(encoding='utf-8'))

body = '''<section class="fin-panel"><div class="flex flex-wrap items-end gap-3"><label class="flex-1" style="min-width:280px"><span class="fin-lab">Find a scheme by PSDP ID, name, district or department</span>
<input class="fin-sel" id="s-q" type="search" placeholder="e.g. Z2019.0352 or hospital Nawa Killi" autocomplete="off"></label><span class="fin-note" id="s-n"></span></div><div id="s-res" class="mt-3"></div></section>
<div id="prof"></div>'''

script = '''<script data-purpose="scheme-profile">
(() => {
  const { $, f0, f1, money, pct, esc, pill } = FUI;
  const q = $('#s-q'); let t = 0;
  q.addEventListener('input', () => { clearTimeout(t); t = setTimeout(search, 180); });
  const search = () => {
    const w = q.value.toLowerCase().split(/\\s+/).filter(Boolean); if (!w.length) { $('#s-res').innerHTML = ''; $('#s-n').textContent = ''; return; }
    const hits = FIN.rows.filter((r) => { const s = (r.id + ' ' + r.title + ' ' + r.district + ' ' + r.dept).toLowerCase(); return w.every((x) => s.includes(x)); });
    $('#s-n').textContent = `${f0(hits.length)} matches` + (hits.length > 40 ? ' (first 40 shown)' : '');
    FUI.stat($('#s-res'), [{ t: 'PSDP ID', k: 'id' }, { t: 'Scheme', k: 'title' }, { t: 'District', k: 'district' }, { t: 'Department', k: 'dept' }, { t: 'Books', get: (r) => ['2425', '2526', '2627'].filter((b) => r['in_' + b] === 1).map((b) => FIN.FY[b].label).join(', ') }],
      hits.slice(0, 40).map((r) => ({ ...r, go: () => open(r.id) })), { h: 320 });
  };
  const open = (id, fy) => { history.replaceState(null, '', `?id=${encodeURIComponent(id)}${fy ? '&fy=' + fy : ''}`); $('#s-res').innerHTML = ''; render(id, fy); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const render = (id, fy) => {
    const r = FIN.byId.get(id); const box = $('#prof');
    if (!r) { box.innerHTML = id ? `<p class="fin-warn">No scheme with PSDP ID ${esc(id)} in the three books.</p>` : '<p class="fin-note px-2">Search above, or click any scheme in a register.</p>'; return; }
    const books = ['2425', '2526', '2627'].filter((b) => r['in_' + b] === 1); const V = books.map((b) => FIN.view(r, b)); const L = V[V.length - 1];
    const sel = fy && books.includes(fy) ? FIN.view(r, fy) : L;
    const pairs = FIN.pairs().filter((p) => p.a === id || p.b === id);
    const title = (b) => r['title_' + b] && r['title_' + b] !== r.title ? r['title_' + b] : null;
    const kp = [
      { label: 'Approved cost', value: f1(L.cost), unit: 'PKR M', sub: `${L.fy} book`, tone: 'indigo' },
      { label: 'Cumulative expenditure', value: f1(L.exp), unit: 'PKR M', sub: `to ${L.expTo} · financial progress ${pct(L.fp)}`, tone: 'emerald' },
      { label: `Allocation ${L.fy}`, value: f1(L.alloc), unit: 'PKR M', sub: L.cover != null ? `covers ${pct(L.cover)} of what remains` : '', tone: 'orange' },
      { label: 'Throw-forward (remaining liability)', value: f1(L.tf), unit: 'PKR M', sub: `${L.tfPct == null ? '—' : L.tfPct.toFixed(1) + '%'} of approved cost`, tone: 'amber' },
      { label: 'Additional funding required', value: f1(L.addl), unit: 'PKR M', sub: L.surplus > 0.005 ? `potential surplus PKR ${f1(L.surplus)} M (verify)` : 'after the year’s allocation', tone: 'rose' },
      { label: 'Completion potential FY 2026-27', value: L.cls ? esc(FIN.CLS_BY[L.cls].short) : '—', sub: L.cls ? (L.execNote.length ? 'Spending record: ' + esc(L.execNote.join('; ')) : 'Spending record: nothing to note') : 'not in the 2026-27 book', tone: L.cls ? FIN.CLS_BY[L.cls].tone : 'slate' }
    ];
    const hist = V.map((v, i) => { const prev = i ? V[i - 1] : null; return { fy: v.fy, page: r['page_' + v.b], ttl: title(v.b), type: v.type, cost: v.cost, chg: prev ? v.cost - prev.cost : null, exp: v.exp, expTo: v.expTo, alloc: v.alloc, annual: v.annual, tf: v.tf, tfPct: v.tfPct, addl: v.addl, status: v.status }; });
    box.innerHTML = `<section class="fin-panel"><header><div><h2>${esc(r.title)}</h2><p><b>${esc(r.id)}</b> · ${esc(L.dept)} · ${esc(L.sector)} / ${esc(L.subsector)} · ${esc(L.district)} (${esc(L.division)} division) · ${esc(L.type)} in ${esc(L.fy)}</p>
      <p class="fin-note">Initiation year (PSDP ID): <b>${esc(L.initFy)}</b> · first verified appearance in the available books: <b>${esc(r.first_book)}</b> · listed in ${books.length} of 3 books · age ${L.isNew ? 'new' : f0(L.age) + ' years'}</p></div>
      <div class="flex gap-2 flex-wrap">${pill(L.status, FUI.statusTone(L.status))}${L.problematic && !/Problematic/.test(L.status) ? pill('Problematic', 'rose') : ''}${L.legacy ? pill('Legacy', 'slate') : ''}<a class="fin-btn" href="app.html?scheme=${encodeURIComponent(r.id)}">Detailed profile (Command Center) →</a></div></header>
      <div id="p-kpi"></div></section>
      <section class="fin-panel"><header><div><h2>Financial history, year by year</h2><p>As printed in each PSDP book (PKR million). Annual expenditure is the actual spending in that year, from the next book; FY 2026-27 spending is not yet reported. Actual releases are not printed in the books.</p></div></header>
      <div id="p-hist"></div><div id="p-chart" class="mt-4"></div></section>
      <section class="fin-grid2"><div class="fin-panel"><header><div><h2>Completion forecast (analytical)</h2><p>Forecasts appear only here and in the forecast module; they are estimates, not official completion dates (the books print none).</p></div></header><div id="p-fc"></div></div>
      <div class="fin-panel"><header><div><h2>Diagnosis and data checks</h2><p>Risk screen for verification (2026-27), not a finding of failure.</p></div></header><div id="p-dx"></div></div></section>
      <section class="fin-panel"><header><div><h2>Duplicate and repetition candidates involving this scheme</h2><p>${pairs.length ? `${pairs.length} candidate pair(s). Verify before acting.` : 'None found.'}</p></div></header><div id="p-dup"></div></section>`;
    FUI.kpis($('#p-kpi'), kp);
    FUI.stat($('#p-hist'), [{ t: 'Financial year', k: 'fy' }, { t: 'Book page', k: 'page', n: true, u: false, fmt: (v) => (v == null ? '—' : f0(v)) }, { t: 'Type', k: 'type' }, { t: 'Approved cost', k: 'cost', n: true }, { t: 'Cost change vs previous book', k: 'chg', n: true, u: true, fmt: (v) => (v == null ? '—' : (v > 0 ? '+' : '') + f1(v)) },
      { t: 'Cumulative expenditure', k: 'exp', n: true, u: true, fmt: (v, x) => `${f1(v)}<br><span class="fin-note">to ${esc(x.expTo)}</span>` }, { t: 'Allocation', k: 'alloc', n: true }, { t: 'Actual expenditure in the year', k: 'annual', n: true, u: true, fmt: (v, x) => (v == null ? `<span class="fin-note">${x.fy === '2026-27' ? 'not yet reported' : 'not observable'}</span>` : f1(v)) },
      { t: 'Actual releases', k: 'rel', n: true, u: false, fmt: () => '<span class="fin-note">not reported</span>' }, { t: 'Throw-forward', k: 'tf', n: true }, { t: 'Throw-forward %', k: 'tfPct', n: true, fmt: (v) => (v == null ? '—' : v.toFixed(1) + '%') },
      { t: 'Additional funding', k: 'addl', n: true }, { t: 'Status', k: 'status', fmt: (v) => pill(v, FUI.statusTone(v)) }, { t: 'Title as printed (if different)', k: 'ttl', fmt: (v) => (v ? esc(v) : '') }], hist, { h: 300 });
    PP.columns($('#p-chart'), V.map((v) => ({ label: v.fy, note: `TF ${f1(v.tf)}`, segs: [{ name: 'Cumulative expenditure', v: v.exp, color: '#34D399' }, { name: 'Allocation', v: v.alloc, color: '#F97316' }, { name: 'Remaining after allocation', v: Math.max(0, v.tfAfter), color: '#475569' }] })), { fmt: (x) => f1(x), h: 240, aria: 'Cost split by year' });
    $('#p-chart').insertAdjacentHTML('beforeend', '<div class="fin-legend mt-1"><span><i style="background:#34D399"></i>Cumulative expenditure</span><span><i style="background:#F97316"></i>Allocation</span><span><i style="background:#475569"></i>Remaining after allocation</span></div>');
    const fc = [['Forecast completion year', r.forecast_year || '—'], ['Forecast window', r.forecast_bucket || '—'], ['Basis', r.forecast_basis || '—'], ['Years to finish at 2026-27 allocation', r.yrs_by_alloc == null ? '—' : f1(r.yrs_by_alloc)],
      ['Years at actual spending rate', r.yrs_by_spend == null ? '—' : f1(r.yrs_by_spend)], ['Years with full funding (capped by execution)', r.yrs_fullfund == null ? '—' : f1(r.yrs_fullfund)], ['Best year of actual spending', L.best == null ? '—' : 'PKR ' + f1(L.best) + ' M'], ['Check', r.forecast_gap || '—']];
    $('#p-fc').innerHTML = `<table class="fin-st"><tbody>${fc.map(([k, v]) => `<tr><td class="fin-note">${k}</td><td>${esc(v)}</td></tr>`).join('')}</tbody></table>`;
    const dx = [['Risk class (2026-27)', r.risk || '—'], ['Distress index (PDI)', r.pdi == null ? '—' : f1(r.pdi)], ['Probable cause', r.probable_cause || '—'], ['Basis of cause', r.cause_basis || '—'], ['Recommended action', r.recovery || '—'], ['Intervention', r.intervention || '—'],
      ['Responsible', r.responsible || '—'], ['Target date', r.target_date || '—'], ['Repeat pattern', r.repeat_class || '—'], ['ID check between books', r.idcheck || '—'], ['Data checks', V.flatMap((v) => v.anomalies.map((a) => v.fy + ': ' + a)).join('; ') || 'None']];
    $('#p-dx').innerHTML = `<table class="fin-st"><tbody>${dx.map(([k, v]) => `<tr><td class="fin-note">${k}</td><td>${esc(v)}</td></tr>`).join('')}</tbody></table>`;
    if (pairs.length) FUI.stat($('#p-dup'), [{ t: 'Category', get: (p) => FIN.CATS[p.cat - 1].short }, { t: 'Other scheme', get: (p) => (p.a === id ? p.b + ' ' + p.title_b : p.a + ' ' + p.title_a) }, { t: 'Similarity %', k: 'sim', n: true, u: false }, { t: 'Same cost', get: (p) => (p.same_cost ? 'Yes' : 'No') }, { t: 'Years', k: 'fy_rel' }, { t: 'Verification', get: (p) => p.ver.status }],
      pairs.map((p) => ({ ...p, go: () => open(p.a === id ? p.b : p.a) })), { h: 300 });
    document.title = r.title.slice(0, 60) + ' · PSDP Pulse';
  };
  const P = new URLSearchParams(location.search); render(P.get('id'), P.get('fy'));
  // the browser may refill the box after a reload or Back; run that search instead of showing an empty list
  if (P.get('q')) q.value = P.get('q');
  const resume = () => { if (q.value.trim() && !$('#s-res').innerHTML) search(); };
  resume(); setTimeout(resume, 60); window.addEventListener('pageshow', resume);
  q.addEventListener('search', search);
  q.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); clearTimeout(t); search(); const first = $('#s-res tr[data-go]'); if (first && $('#s-res').querySelectorAll('tr[data-go]').length === 1) first.click(); } });
})();
</script>'''
page('scheme.html', 'Individual Scheme Intelligence · PSDP Pulse', 'scheme', header('Individual Scheme Intelligence', 'Scheme profile', 'Complete historical financial and project profile of a scheme'), body, script)
