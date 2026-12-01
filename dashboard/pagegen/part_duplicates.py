# Duplicate & Repetitive Scheme Identification (C1-C4)
exec((HERE / 'fincommon.py').read_text(encoding='utf-8'))

body = FILTERS + '\n' + panel('c4', 'Duplicate scheme dashboard', 'Candidate pairs from your duplicate-scheme workbook (Categories 1–4, PSDP 2026-27) and from the three-book history (Category 5). Matching is on scheme names only: the books give no location coordinates, so every pair is a candidate to verify. Click a card to filter the pairs below.',
    '<div id="c4-kpis"></div><div class="fin-grid2 mt-4"><div><h3 class="fin-lab mb-2">Potential financial exposure (kept apart from confirmed duplication)</h3><div id="c4-exp"></div></div><div><h3 class="fin-lab mb-2">Same PSDP ID across books (not duplicates unless unresolved)</h3><div id="c4-same"></div></div></div>') + '\n' + \
    panel('pairs', 'Candidate pairs', 'Scheme A = earlier Project ID, Scheme B = later. “How the names differ” marks the words only in A (red) and only in B (green): a different village, killi, union council, road end-point, school or facility usually means a separate scheme. Click a pair for the side-by-side comparison and to record its verification status.',
          '<div class="fin-fy mb-3" id="cat-chips"></div><div id="pair-grid"></div>', '<a class="fin-btn" href="app.html#repeats">Repeat patterns →</a><button type="button" class="fin-btn pri" id="px">Excel (pairs + verification)</button>') + '\n' + \
    '<section class="fin-panel" id="cmp" hidden></section>\n' + \
    panel('c1', 'Reconciliation with the workbook', 'How the workbook was imported and checked against the PSDP register.', '<div id="c1"></div>')

script = '''<script data-purpose="duplicates">
(() => {
  const { $, f0, f1, money, pct, esc } = FUI;
  FUI.filterBar($('#filters'), { fixedFy: 'Categories 1–4: PSDP 2026-27 (workbook). Category 5: across the 2024-25, 2025-26 and 2026-27 books.' });
  let cat = 0, ver = '';
  const CAT_TONE = { 1: 'rose', 2: 'orange', 3: 'yellow', 4: 'sky', 5: 'purple' };
  const diff = (p) => {
    const A = new Set(p.only_a), B = new Set(p.only_b);
    const mark = (name, set, tag) => esc(name).split(/(\\s+)/).map((w) => { const n = w.toUpperCase().replace(/[^A-Z0-9]/g, ''); return n && set.has(n) ? `<${tag}>${w}</${tag}>` : w; }).join('');
    if (!A.size && !B.size) return '<span class="fin-note">Identical after normalising</span>';
    return `<span class="fin-diff">A: ${A.size ? Array.from(A).map((w) => `<del>${esc(w)}</del>`).join(' ') : '—'} · B: ${B.size ? Array.from(B).map((w) => `<ins>${esc(w)}</ins>`).join(' ') : '—'}</span>`;
  };
  const passPair = (p, f) => { const g = { ...f, comp: '', tf: '', group: '' }; return [p.va, p.vb].some((v) => v && FIN.pass(v, g)); };
  let grid = null, list = [];
  const rowOf = (p) => ({ n: p.n, cat: p.cat, catL: FIN.CATS[p.cat - 1].short, sim: p.sim, sim_re: p.sim_re, a: p.a, name_a: p.title_a, b: p.b, name_b: p.title_b,
    dist_a: p.va ? p.va.district : '', dist_b: p.vb ? p.vb.district : '', dept_a: p.va ? p.va.dept : '', dept_b: p.vb ? p.vb.dept : '',
    sd: p.same_district ? 'Yes' : 'No', sdp: p.same_dept ? 'Yes' : 'No', sc: p.same_cost ? 'Yes' : 'No', sa: p.same_alloc == null ? 'n/a' : p.same_alloc ? 'Yes' : 'No',
    fy: p.fy_rel + (p.hist ? ' · ' + p.hist : ''), diffH: diff(p), diffT: `A only: ${p.only_a.join(' ') || '-'} | B only: ${p.only_b.join(' ') || '-'}`, xl: p.differ || '',
    cost_a: p.va ? p.va.cost : null, cost_b: p.vb ? p.vb.cost : null, alloc_a: p.va ? p.va.alloc : null, alloc_b: p.vb ? p.vb.alloc : null,
    ver: p.ver.status, note: p.ver.note || '', src: p.src, rec: [...p.rec_a.issues, ...p.rec_b.issues].join('; ') || 'Matched to register', _p: p });
  const yn = (c) => { const v = c.getValue(); return v === 'Yes' ? '<span class="fin-pill p-emerald">Yes</span>' : v === 'No' ? '<span class="fin-pill p-slate">No</span>' : '<span class="fin-note">n/a</span>'; };
  const COLS = [
    { title: '#', field: 'n', width: 56, hozAlign: 'right', sorter: 'number', frozen: true },
    { title: 'Category', field: 'catL', width: 130, frozen: true, formatter: (c) => `<span class="fin-pill p-${CAT_TONE[c.getRow().getData().cat]}">${esc(c.getValue())}</span>` },
    { title: 'Name similarity %', field: 'sim', width: 92, hozAlign: 'right', sorter: 'number', headerTooltip: 'From the workbook (Categories 1–4) or the register analysis (Category 5)' },
    { title: 'Scheme A', field: 'name_a', width: 260, formatter: (c) => `<b>${esc(c.getRow().getData().a)}</b> ${esc(c.getValue())}`, variableHeight: true },
    { title: 'Scheme B', field: 'name_b', width: 260, formatter: (c) => `<b>${esc(c.getRow().getData().b)}</b> ${esc(c.getValue())}` },
    { title: 'How the Names Differ', field: 'diffH', width: 230, formatter: (c) => c.getValue(), sorter: 'string', accessorDownload: (v, d) => d.diffT },
    { title: 'District A', field: 'dist_a', width: 100 }, { title: 'District B', field: 'dist_b', width: 100 },
    { title: 'Same district', field: 'sd', width: 76, formatter: yn }, { title: 'Same department', field: 'sdp', width: 86, formatter: yn },
    { title: 'Same cost', field: 'sc', width: 70, formatter: yn }, { title: 'Same allocation', field: 'sa', width: 80, formatter: yn },
    { title: 'Cost A (PKR M)', field: 'cost_a', width: 84, hozAlign: 'right', sorter: 'number', formatter: (c) => f1(c.getValue()) }, { title: 'Cost B (PKR M)', field: 'cost_b', width: 84, hozAlign: 'right', sorter: 'number', formatter: (c) => f1(c.getValue()) },
    { title: 'Financial year relationship', field: 'fy', width: 190 },
    { title: 'Verification status', field: 'ver', width: 170, formatter: (c) => { const v = c.getValue(); const t = /Confirmed/.test(v) ? 'rose' : /Pending/.test(v) ? 'slate' : /overlap|clarification/.test(v) ? 'amber' : 'emerald'; return `<span class="fin-pill p-${t}">${esc(v)}</span>`; } },
    { title: 'Source reference', field: 'src', width: 220 }, { title: 'Reconciliation', field: 'rec', width: 150 },
    { title: 'Department A', field: 'dept_a', visible: false, download: true }, { title: 'Department B', field: 'dept_b', visible: false, download: true },
    { title: 'Allocation A (PKR M)', field: 'alloc_a', visible: false, download: true }, { title: 'Allocation B (PKR M)', field: 'alloc_b', visible: false, download: true },
    { title: 'Workbook: how the names differ', field: 'xl', visible: false, download: true }, { title: 'Recomputed similarity %', field: 'sim_re', visible: false, download: true },
    { title: 'Verification note', field: 'note', visible: false, download: true }
  ];
  const cmp = (p) => {
    const box = $('#cmp'); box.hidden = false; const A = p.va, B = p.vb;
    const R = [['PSDP ID', (v) => `<a class="lnk" href="scheme.html?id=${encodeURIComponent(v.id)}&fy=${v.b}">${esc(v.id)} ↗</a>`], ['Financial year', (v) => esc(v.fy)], ['Scheme name', (v) => esc(v.title)], ['District', (v) => esc(v.district)], ['Department', (v) => esc(v.dept)],
      ['Approved cost (PKR M)', (v) => f1(v.cost)], ['Allocation (PKR M)', (v) => f1(v.alloc)], ['Expenditure to ' + (A ? A.expTo : ''), (v) => f1(v.exp)], ['Throw-forward (PKR M)', (v) => f1(v.tf)], ['Status', (v) => esc(v.status)], ['Books listed', (v) => ['2425', '2526', '2627'].filter((b) => v.raw['in_' + b] === 1).map((b) => FIN.FY[b].label).join(', ')]];
    box.innerHTML = `<header><div><h2>Pair ${p.n} · ${esc(FIN.CATS[p.cat - 1].label)}</h2><p>Similarity ${p.sim}% (recomputed ${p.sim_re}%). ${diff(p)}. ${esc(p.src)}</p></div><button type="button" class="fin-btn" id="cmp-x">Close ✕</button></header>
      <div class="fin-grid2"><div class="fin-scroll" style="max-height:none"><table class="fin-st"><thead><tr><th>Parameter</th><th>Scheme A</th><th>Scheme B</th></tr></thead><tbody>
      ${R.map(([t, fn]) => `<tr><td class="fin-note">${t}</td><td>${A ? fn(A) : '—'}</td><td>${B ? fn(B) : '—'}</td></tr>`).join('')}</tbody></table></div>
      <div><h3 class="fin-lab mb-2">Classify this candidate</h3><select class="fin-sel mb-2" id="cmp-s">${FIN.VER.map((x) => `<option ${x === p.ver.status ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select>
      <textarea class="fin-sel" id="cmp-n" rows="3" placeholder="Note: evidence, field visit, department reply…">${esc(p.ver.note || '')}</textarea>
      <div class="flex gap-2 mt-2"><button type="button" class="fin-btn pri" id="cmp-save">Save classification</button><span class="fin-note" id="cmp-msg"></span></div>
      <p class="fin-note mt-3">Same cost and same allocation raise confidence but never confirm a duplicate. Mark “Confirmed duplicate” only when verification is on record (field visit, department confirmation). Classifications are kept in this browser; use the Excel button to share them.</p>
      <div class="fin-warn mt-3"><b>Flags.</b> Same district: ${p.same_district ? 'yes' : 'no'} · same department: ${p.same_dept ? 'yes' : 'no'} · same cost: ${p.same_cost ? 'yes' : 'no'} · same allocation: ${p.same_alloc == null ? 'n/a' : p.same_alloc ? 'yes' : 'no'} · ${esc(p.fy_rel)}${p.hist ? ' · ' + esc(p.hist) : ''}</div></div></div>`;
    $('#cmp-x').onclick = () => { box.hidden = true; };
    $('#cmp-save').onclick = () => { FIN.setVer(p, $('#cmp-s').value, $('#cmp-n').value.trim()); $('#cmp-msg').textContent = 'Saved.'; draw(true); };
    box.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  const draw = (keep) => {
    const f = FIN.getF(); const all = FIN.pairs().filter((p) => passPair(p, f));
    const ids = new Set(); all.forEach((p) => { ids.add(p.a); ids.add(p.b); });
    const n = (k) => all.filter((p) => p.cat === k).length;
    const confirmed = all.filter((p) => /Confirmed/.test(p.ver.status)), pending = all.filter((p) => /Pending/.test(p.ver.status));
    const pick = (c, v) => () => { cat = c; ver = v || ''; draw(); $('#pairs').scrollIntoView({ behavior: 'smooth' }); };
    FUI.kpis($('#c4-kpis'), [
      { label: 'Total candidate pairs', value: f0(all.length), sub: `${f0(all.filter((p) => p.cat < 5).length)} from the workbook · ${f0(n(5))} historical`, tone: 'orange', go: pick(0) },
      { label: 'Unique schemes involved', value: f0(ids.size), sub: 'each scheme counted once', tone: 'indigo' },
      { label: 'Same name – same district', value: f0(n(1)), sub: 'strongest candidates', tone: 'rose', go: pick(1) },
      { label: 'Same name – different district', value: f0(n(2)), sub: 'may be legitimate', tone: 'orange', go: pick(2) },
      { label: 'Numbered series', value: f0(n(3)), sub: 'part / phase / package; often separate projects', tone: 'yellow', go: pick(3) },
      { label: 'Similar name (≥ 90%)', value: f0(n(4)), sub: 'same district', tone: 'sky', go: pick(4) },
      { label: 'Historical repetition', value: f0(n(5)), sub: 'different IDs across PSDP years', tone: 'purple', go: pick(5) },
      { label: 'Verified duplicates', value: f0(confirmed.length), sub: confirmed.length ? 'verification on record' : 'none recorded yet', tone: 'rose', go: pick(0, 'Confirmed') },
      { label: 'Awaiting verification', value: f0(pending.length), sub: 'pending', tone: 'slate', go: pick(0, 'Pending') }
    ]);
    // exposure: each scheme once; the later-ID scheme of a pair is the potential duplicate
    const expo = (pl) => { const m = new Map(); pl.forEach((p) => { if (p.vb) m.set(p.b, p.vb); }); const l = Array.from(m.values()); return { n: l.length, cost: FIN.sum(l, 'cost'), alloc: FIN.sum(l.filter((v) => v.b === '2627'), 'alloc'), tf: FIN.sum(l, 'tf'), l }; };
    const E = [['All candidates', expo(all)], ['Workbook categories 1–4 (2026-27)', expo(all.filter((p) => p.cat < 5))], ['Same name – same district only', expo(all.filter((p) => p.cat === 1))], ['Confirmed duplicates (verified)', expo(confirmed)]];
    FUI.stat($('#c4-exp'), [{ t: 'Basis', k: 'k' }, { t: 'Schemes (B side, unique)', k: 'n', n: true, fmt: f0 }, { t: 'Approved cost', k: 'cost', n: true }, { t: 'Allocation 2026-27', k: 'alloc', n: true }, { t: 'Throw-forward', k: 'tf', n: true }],
      E.map(([k, e]) => ({ k, ...e, go: e.n ? () => FUI.openRegister('Potential exposure: ' + k, 'Later-ID scheme of each pair, each counted once', e.l) : null })), { h: 260 });
    const S = FIN.DC.same_id || {};
    FUI.stat($('#c4-same'), [{ t: 'Same PSDP ID in consecutive books', k: 'k' }, { t: 'Transitions', k: 'v', n: true, fmt: f0 }, { t: 'Treatment', k: 't' }],
      [['Legitimate ongoing (same ID, same scheme)', 'Not a duplicate; not counted'], ['Renamed scheme (same ID, title edited)', 'Listed for spot-check'], ['Unresolved: same ID now carries a different or changed scheme', 'Needs P&D confirmation'], ['Recurring without documented closure', 'Repeat pattern, not a duplicate pair']]
        .map(([k, t]) => ({ k, v: S[k] || 0, t })), { h: 260 });
    // chips + grid
    $('#cat-chips').innerHTML = [[0, 'All categories'], ...FIN.CATS.map((c) => [c.k, c.short])].map(([k, l]) => `<button type="button" class="fin-chip" data-c="${k}" aria-pressed="${k === cat}">${esc(l)} (${f0(k ? n(k) : all.length)})</button>`).join('') +
      `<select class="fin-sel" id="ver-f" style="width:220px"><option value="">Any verification status</option>${FIN.VER.map((v) => `<option ${ver && v.startsWith(ver) ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select>`;
    list = all.filter((p) => (!cat || p.cat === cat) && (!ver || p.ver.status.startsWith(ver)));
    const data = list.map(rowOf);
    if (grid && keep) grid.replaceData(data);
    else { if (grid) grid.destroy(); const holder = document.createElement('div'); holder.className = 'tbz fin-tbl tbz-click'; $('#pair-grid').replaceChildren(holder);
      grid = new Tabulator(holder, { data, columns: COLS.map((c) => ({ headerWordWrap: true, resizable: true, ...c })), layout: 'fitDataFill', height: '560px', placeholder: 'No pairs match.' });
      grid.on('rowClick', (e, row) => cmp(row.getData()._p)); }
    // C1
    const M = FIN.DC.meta || {}; const ok = FIN.DC.pairs.filter((p) => p.cat < 5); const bad = ok.filter((p) => p.rec_a.issues.length || p.rec_b.issues.length);
    $('#c1').innerHTML = `<div class="fin-grid2"><div>${(M.workbook_checks || []).length ? `<table class="fin-st"><thead><tr><th>Workbook sheet</th><th class="n">Summary sheet</th><th class="n">Pairs in sheet</th><th class="n">In “All Pairs”</th><th>Check</th></tr></thead><tbody>
      ${M.workbook_checks.map((c) => `<tr><td>${esc(c.sheet)}</td><td class="n">${f0(c.summary_pairs)}</td><td class="n">${f0(c.sheet_pairs)}</td><td class="n">${f0(c.all_pairs_rows)}</td><td>${c.ok ? '<span class="fin-pill p-emerald">Agrees</span>' : '<span class="fin-pill p-rose">Differs</span>'}</td></tr>`).join('')}</tbody></table>` : ''}</div>
      <div class="fin-note space-y-1.5"><p><b>${f0(ok.length)}</b> workbook pairs imported; <b>${f0(ok.length - bad.length)}</b> matched to the register on PSDP ID, name, district, department, approved cost and 2026-27 allocation; <b>${f0(bad.length)}</b> with differences (shown in the Reconciliation column).</p>
      <p><b>Original names</b> are kept exactly as printed; a separate normalised name is used for matching. ${esc(M.normalisation || '')}</p>
      <p><b>Category 5</b> adds ${f0(M.category5_pairs || 0)} pairs of different PSDP IDs in different books from the register’s three-book history. Same-ID schemes carried from book to book are legitimate ongoing schemes and are not counted as duplicates.</p><p>${esc(M.method || '')}</p></div></div>`;
  };
  document.addEventListener('click', (e) => { const b = e.target.closest('#cat-chips [data-c]'); if (b) { cat = Number(b.dataset.c); draw(); } });
  document.addEventListener('change', (e) => { if (e.target.id === 'ver-f') { ver = e.target.value; draw(); } });
  $('#px').onclick = () => { if (grid) grid.download('xlsx', 'PSDP_duplicate_candidates.xlsx', { sheetName: 'Candidate pairs' }); };
  FIN.onF(() => draw()); FUI.onUnit(() => draw()); draw();
})();
</script>'''
page('duplicates.html', 'Duplicate & Repetitive Schemes · PSDP Pulse', 'duplicates', header('Duplicate & Repetitive Schemes', 'Candidates to verify', 'Same or similar schemes in PSDP 2026-27 and repeated schemes across years'), body, script)
