def card(id_, tone, label, sub, icon=''):
    T = {'sky': ('sky', 'text-sky-400'), 'emerald': ('emerald', 'text-emerald-400'), 'amber': ('amber', 'text-amber-400'), 'orange': ('orange', 'text-orange-400'),
         'rose': ('rose', 'text-rose-400'), 'slate': ('slate', 'text-slate-400'), 'purple': ('purple', 'text-purple-400'), 'yellow': ('yellow', 'text-yellow-300'), 'indigo': ('indigo', 'text-indigo-300')}
    c, tc = T[tone]
    return f'''<button type="button" class="pp-card bg-navy-950/70 border border-{c}-500/30 rounded-xl p-4 flex flex-col justify-between hover:border-{c}-500/60 transition group" data-card="{id_}" aria-pressed="false">
<span class="flex items-center justify-between w-full"><span class="text-[11px] font-bold {tc} tracking-wider uppercase">{label}</span><span class="text-xs {tc}">{icon}</span></span>
<span class="block my-2"><span class="block text-2xl font-black text-white" data-v="{id_}">—</span><span class="block text-xs text-slate-400 mt-0.5" data-s="{id_}">{sub}</span></span>
<span class="block w-full pt-2 border-t border-navy-800"><span class="flex justify-between text-[11px] text-slate-400"><span data-l="{id_}"></span><span class="text-white font-semibold" data-r="{id_}"></span></span>
<span class="block w-full h-1.5 bg-navy-800 rounded-full overflow-hidden mt-1.5"><span class="block h-full bg-{c}-400 rounded-full" style="width:0%" data-b="{id_}"></span></span></span>
</button>
'''

SEL = 'pp-f bg-navy-950 border border-navy-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:border-orange-500 focus:outline-none w-full'
body = f'''<!-- Book and filters -->
<section class="bg-navy-900/80 border border-navy-750/70 rounded-2xl p-4 md:p-5 space-y-3.5" data-purpose="filters">
<div class="flex flex-wrap items-center justify-between gap-3">
<div class="flex items-center gap-3 flex-wrap">
<span class="text-[11px] uppercase tracking-wider font-semibold text-slate-400">PSDP book</span>
<div class="pp-seg flex gap-1.5 p-1 bg-navy-950 rounded-xl border border-navy-750 text-xs" role="group" aria-label="PSDP book" id="book-seg">
<button type="button" class="px-3 py-1 rounded-lg border border-transparent text-slate-300" data-book="2425" aria-pressed="false">2024-25</button>
<button type="button" class="px-3 py-1 rounded-lg border border-transparent text-slate-300" data-book="2526" aria-pressed="false">2025-26</button>
<button type="button" class="px-3 py-1 rounded-lg border border-transparent text-slate-300" data-book="2627" aria-pressed="true">2026-27</button>
</div>
</div>
<div class="flex items-center gap-3 text-[11px] text-slate-400"><span id="match-note">—</span>
<button type="button" class="px-3 py-1.5 rounded-xl bg-navy-850 hover:bg-navy-800 border border-navy-700 text-xs text-slate-300 hover:text-white transition" id="reset">Reset filters</button></div>
</div>
<div class="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5 text-xs">
<label class="block"><span class="block text-[10px] uppercase font-semibold text-slate-400 mb-1">Year</span><select class="{SEL}" id="year-sel" aria-label="Year (PSDP book)"><option value="2425">2024-25</option><option value="2526">2025-26</option><option value="2627" selected>2026-27</option></select></label>
<label class="block"><span class="block text-[10px] uppercase font-semibold text-slate-400 mb-1">Division</span><select class="{SEL}" data-f="division"></select></label>
<label class="block"><span class="block text-[10px] uppercase font-semibold text-slate-400 mb-1">District</span><select class="{SEL}" data-f="district"></select></label>
<label class="block"><span class="block text-[10px] uppercase font-semibold text-slate-400 mb-1">Department</span><select class="{SEL}" data-f="dept"></select></label>
<label class="block"><span class="block text-[10px] uppercase font-semibold text-slate-400 mb-1">Sector</span><select class="{SEL}" data-f="sector"></select></label>
<label class="block"><span class="block text-[10px] uppercase font-semibold text-slate-400 mb-1">Status in this book</span><select class="{SEL}" data-f="status"><option value="">New and ongoing</option><option>New</option><option>Ongoing</option></select></label>
<label class="block"><span class="block text-[10px] uppercase font-semibold text-slate-400 mb-1">Risk class (2026-27)</span><select class="{SEL}" data-f="risk"><option value="">All classes</option><option>Red</option><option>Orange</option><option>Yellow</option><option>Green</option><option>Grey</option></select></label>
</div>
</section>

<!-- Financial progress -->
<section class="bg-navy-900/90 border border-navy-750/80 rounded-2xl p-6 space-y-4" data-purpose="progress">
<div class="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-navy-750/70 pb-3">
<div><h3 class="text-base font-bold text-white">How far have the schemes got?</h3>
<p class="text-xs text-slate-400 mt-0.5">Financial progress = expenditure up to June ÷ approved cost (the book’s “Fin: Achv %” column). Press a card to list those schemes.</p></div>
<p class="text-[11px] text-slate-400" id="alloc-note"></p>
</div>
<div class="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3.5">
{card('all', 'sky', 'All schemes', 'in this book', '▦')}
{card('b75', 'emerald', '75% or more spent', 'closest to completion', '✓')}
{card('b50', 'yellow', '50–74% spent', 'past the halfway mark', '◑')}
{card('b25', 'amber', '25–49% spent', 'under way', '◔')}
{card('b1', 'orange', '1–24% spent', 'early stage', '◌')}
{card('b0', 'slate', 'Nothing spent yet', 'no expenditure to June', '○')}
</div>
<div class="rounded-xl border border-navy-750/70 bg-navy-950/60 px-4 py-3 text-xs text-slate-400 flex items-start gap-3">
<span class="text-amber-400 font-bold">Physical progress</span>
<span>is not printed in the PSDP books (2024-25, 2025-26 and 2026-27 all give cost, expenditure, allocation, financial achievement, financial target and throw-forward only), so physical progress is shown as 0 (no data). Financial progress above is the closest measure the books give; physical progress would need field or department reports.</span>
</div>
</section>

<!-- Attention -->
<section class="bg-navy-900/90 border border-navy-750/80 rounded-2xl p-6 space-y-4" data-purpose="attention">
<div class="border-b border-navy-750/70 pb-3"><h3 class="text-base font-bold text-white">Which schemes need attention?</h3>
<p class="text-xs text-slate-400 mt-0.5" id="attn-note">Risk classes are scored for the 2026-27 book. Stalled = an ongoing scheme whose expenditure did not move in the previous year.</p></div>
<div class="grid grid-cols-2 md:grid-cols-4 gap-3.5">
{card('red', 'rose', 'Red · critical', 'ongoing, highest risk', '⚠')}
{card('orange', 'orange', 'Orange · high', 'ongoing, high risk', '▲')}
{card('yellow', 'yellow', 'Yellow · moderate', 'ongoing', '●')}
{card('green', 'emerald', 'Green · on track', 'ongoing', '●')}
{card('stalled', 'purple', 'Stalled (dead)', 'no spending in the year before', '⏸')}
{card('long', 'amber', 'Over 5 years old', 'ongoing, ID older than 5 years', '◷')}
{card('need5', 'indigo', 'Need 5+ more years', 'at this year’s allocation', '⏱')}
{card('token', 'rose', 'Token allocation', '≤ 3.1% of cost this year', '↓')}
</div>
</section>

<!-- Scheme list -->
<section class="bg-navy-900/90 border border-navy-750/80 rounded-2xl p-6 space-y-4" data-purpose="schemes">
<div class="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
<div><h3 class="text-base font-bold text-white" id="list-title">All schemes</h3>
<p class="text-xs text-slate-400 mt-0.5">PKR million as printed. Press a row to open the scheme profile. Use the box above the table to search it.</p></div>
<div class="flex flex-wrap gap-1.5" role="tablist" aria-label="Scheme lists" id="tabs">
<button type="button" role="tab" class="pp-tab px-3 py-1 rounded-lg text-xs text-slate-300 bg-navy-850 border border-navy-700" data-tab="all" aria-selected="true">All</button>
<button type="button" role="tab" class="pp-tab px-3 py-1 rounded-lg text-xs text-slate-300 bg-navy-850 border border-navy-700" data-tab="b75" aria-selected="false">75%+ spent</button>
<button type="button" role="tab" class="pp-tab px-3 py-1 rounded-lg text-xs text-slate-300 bg-navy-850 border border-navy-700" data-tab="stalled" aria-selected="false">Stalled</button>
<button type="button" role="tab" class="pp-tab px-3 py-1 rounded-lg text-xs text-slate-300 bg-navy-850 border border-navy-700" data-tab="problem" aria-selected="false">Problematic (Red + Orange)</button>
<button type="button" role="tab" class="pp-tab px-3 py-1 rounded-lg text-xs text-slate-300 bg-navy-850 border border-navy-700" data-tab="long" aria-selected="false">Over 5 years old</button>
<button type="button" role="tab" class="pp-tab px-3 py-1 rounded-lg text-xs text-slate-300 bg-navy-850 border border-navy-700" data-tab="need5" aria-selected="false">Need 5+ years</button>
<button type="button" role="tab" class="pp-tab px-3 py-1 rounded-lg text-xs text-slate-300 bg-navy-850 border border-navy-700" data-tab="token" aria-selected="false">Token allocation</button>
</div>
</div>
<div id="list-box"></div>
</section>

<footer class="pt-4 pb-10 text-xs text-slate-400 border-t border-navy-750/60">
<p class="font-medium text-slate-300">Sources: PSDP Balochistan 2024-25, 2025-26 and 2026-27 (Original), P&amp;D Department, Government of Balochistan; each scheme row as printed (PKR million). New / ongoing follows each book’s abstract (new = Project ID of that year).</p>
<p class="text-[11px] mt-0.5">Throw-forward = approved cost − expenditure − allocation (the book’s Thr: Fwd column). Years needed = throw-forward ÷ this year’s allocation. Where a book gives no data for a measure, 0 is shown with a note.</p>
</footer>
'''

script = r'''<script data-purpose="all-projects">
(() => {
  if (!PP.ok) { document.getElementById('match-note').textContent = 'The data file could not load (data/bundle.js).'; return; }
  const $ = (s) => document.querySelector(s), $$ = (s) => Array.from(document.querySelectorAll(s));
  const st = { book: '2627', tab: 'all', band: '', f: {} };
  // #problem, #stalled, #b75 … pick a list; #2025-26 / #2024-25 pick a book
  const hash = decodeURIComponent((location.hash || '').slice(1));
  const HB = { '2024-25': '2425', '2025-26': '2526', '2026-27': '2627' };
  hash.split('&').forEach((h) => { if (HB[h]) st.book = HB[h]; else if (h) st.tab = h; });
  if (['ongoing', 'new'].includes(st.tab)) { st.f.status = st.tab === 'new' ? 'New' : 'Ongoing'; st.tab = 'all'; }

  const BANDS = { b75: (v) => v.fp >= 0.75, b50: (v) => v.fp >= 0.5 && v.fp < 0.75, b25: (v) => v.fp >= 0.25 && v.fp < 0.5, b1: (v) => v.exp > 0 && v.fp < 0.25, b0: (v) => v.exp <= 0 };
  const TABS = { all: () => true, b75: BANDS.b75, stalled: (v) => v.stalled, problem: (v) => !v.isNew && (v.risk === 'Red' || v.risk === 'Orange'), long: (v) => !v.isNew && v.age > 5,
    need5: (v) => !v.isNew && v.need != null && v.need > 5, token: (v) => v.token };
  const TITLES = { all: 'All schemes', b75: 'Schemes with 75% or more of their cost spent', stalled: 'Stalled (dead) schemes', problem: 'Problematic schemes (Red + Orange, 2026-27)',
    long: 'Ongoing schemes more than 5 years old', need5: 'Schemes needing 5 or more years at this year’s allocation', token: 'Ongoing schemes on a token allocation' };

  const filters = $$('select[data-f]');
  const views = () => { const B = PP.book(st.book); return PP.inBook(B).map((r) => PP.view(r, B)); };
  const pass = (v, skip) => filters.every((s) => { const k = s.dataset.f, x = st.f[k]; return !x || k === skip || String(v[k]) === x; });

  const set = (id, v, s, l, r, bar) => {
    const q = (a) => document.querySelector(`[data-${a}="${id}"]`);
    if (v != null) q('v').textContent = v; if (s != null) q('s').textContent = s; if (l != null) q('l').textContent = l; if (r != null) q('r').textContent = r;
    if (bar != null) q('b').style.width = Math.max(0, Math.min(100, bar)) + '%';
  };

  const cols = [
    { f: 'title', cell: (td, v) => { td.innerHTML = `<span class="block text-white font-medium leading-snug">${PP.esc(v.title)}</span><span class="block text-[11px] text-slate-400 mt-0.5">${PP.esc(v.id)} · ${PP.esc(v.district)} · ${PP.esc(v.dept)}</span>`; } },
    { f: 'status' },
    { f: 'cost', fmt: PP.f1, cls: 'n' }, { f: 'exp', fmt: PP.f1, cls: 'n' },
    { f: 'fp', cls: 'n', cell: (td, v) => { const p = Math.round(v.fp * 100); const c = p >= 75 ? '#22C55E' : p >= 50 ? '#EAB308' : p >= 25 ? '#F59E0B' : p > 0 ? '#F97316' : '#64748B';
        td.innerHTML = `<span class="pp-bar-cell"><i><b style="width:${Math.min(100, p)}%;background:${c}"></b></i>${p}%</span>`; } },
    { f: 'alloc', fmt: PP.f1, cls: 'n' }, { f: 'target', cls: 'n', cell: (td, v) => { td.textContent = Math.round(v.target * 100) + '%'; } },
    { f: 'tf', fmt: PP.f1, cls: 'n' }, { f: 'age', cls: 'n', cell: (td, v) => { td.textContent = v.isNew ? 'new' : v.age; } },
    { f: 'risk', cell: (td, v) => { td.innerHTML = v.risk ? `<span class="pp-pill pp-r-${v.risk}">${v.risk}</span>` : '<span class="text-slate-400">—</span>'; } }
  ];
  const open = (v) => { location.href = 'app.html?scheme=' + encodeURIComponent(v.id) + '#profile'; };

  const draw = () => {
    const B = PP.book(st.book), all = views();
    // filter options follow the other filters
    filters.forEach((s) => { const k = s.dataset.f; if (k === 'status' || k === 'risk') return; const firsts = { division: 'All divisions', district: 'All districts', dept: 'All departments', sector: 'All sectors' };
      PP.fill(s, all.filter((v) => pass(v, k)).map((v) => v[k]), firsts[k]); s.value = st.f[k] || ''; });
    const riskSel = $('select[data-f="risk"]'); riskSel.disabled = st.book !== '2627'; if (riskSel.disabled) { riskSel.value = ''; delete st.f.risk; }
    const base = all.filter((v) => pass(v));
    const on = base.filter((v) => !v.isNew), alloc = PP.sum(base, 'alloc');
    $('#match-note').textContent = `${PP.f0(base.length)} of ${PP.f0(all.length)} schemes in PSDP ${B.label}`;
    $('#alloc-note').textContent = `Allocation ${B.label}: PKR ${PP.bn(alloc)} Bn to these schemes`;
    document.getElementById('page-badge').textContent = 'PSDP ' + B.label;
    $$('#book-seg button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.book === st.book)));
    $('#year-sel').value = st.book; // the Year filter and the book switch always show the same choice

    // progress cards (bar = share of schemes)
    set('all', PP.f0(base.length), `${PP.f0(base.length - on.length)} new · ${PP.f0(on.length)} ongoing`, 'Allocation', `PKR ${PP.bn(alloc)} Bn`, base.length ? 100 : 0);
    Object.entries(BANDS).forEach(([k, f]) => { const g = base.filter(f); set(k, PP.f0(g.length), null, `${PP.pc(g.length, base.length)}% of schemes`, `PKR ${PP.bn(PP.sum(g, 'alloc'))} Bn`, PP.pc(g.length, base.length)); });

    // attention cards (bar = share of ongoing)
    const is27 = st.book === '2627';
    ['Red', 'Orange', 'Yellow', 'Green'].forEach((c) => { const g = on.filter((v) => v.risk === c);
      set(c.toLowerCase(), PP.f0(is27 ? g.length : 0), is27 ? null : 'scored for 2026-27 only', `${PP.pc(g.length, on.length)}% of ongoing`, `PKR ${PP.bn(PP.sum(g, 'tf'))} Bn TF`, PP.pc(g.length, on.length)); });
    const stal = base.filter(TABS.stalled);
    set('stalled', PP.f0(stal.length), st.book === '2425' ? 'needs the 2023-24 book (not in sources)' : `no spending in ${PP.BOOKS[PP.BOOKS.indexOf(B) - 1].label}`, `${PP.pc(stal.length, on.length)}% of ongoing`, `PKR ${PP.bn(PP.sum(stal, 'alloc'))} Bn alloc.`, PP.pc(stal.length, on.length));
    [['long', TABS.long, 'tf'], ['need5', TABS.need5, 'tf'], ['token', TABS.token, 'alloc']].forEach(([k, f, m]) => { const g = base.filter(f);
      set(k, PP.f0(g.length), null, `${PP.pc(g.length, on.length)}% of ongoing`, `PKR ${PP.bn(PP.sum(g, m))} Bn ${m === 'tf' ? 'TF' : 'alloc.'}`, PP.pc(g.length, on.length)); });
    $('#attn-note').textContent = is27 ? 'Risk classes are scored for the 2026-27 book. Stalled = an ongoing scheme whose expenditure did not move in the previous year. TF = throw-forward.'
      : `Risk classes are scored for the 2026-27 book only, so they show 0 for ${B.label}. Stalled = an ongoing scheme whose expenditure did not move in the previous year. TF = throw-forward.`;

    // list
    $$('.pp-card').forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.card === (st.band || (st.tab !== 'all' ? st.tab : '')) )));
    $$('#tabs .pp-tab').forEach((t) => t.setAttribute('aria-selected', String(t.dataset.tab === st.tab)));
    let rows = base.filter(TABS[st.tab] || TABS.all); if (st.band) rows = rows.filter(BANDS[st.band]);
    rows.sort((a, b) => (st.tab === 'b75' || st.band ? (b.fp - a.fp) || (b.tf - a.tf) : st.tab === 'need5' ? b.need - a.need : st.tab === 'long' ? b.age - a.age : b.tf - a.tf));
    $('#list-title').textContent = (st.band && st.tab === 'all' ? { b75: 'Schemes with 75% or more spent', b50: 'Schemes with 50–74% spent', b25: 'Schemes with 25–49% spent', b1: 'Schemes with 1–24% spent', b0: 'Schemes with nothing spent yet' }[st.band] : TITLES[st.tab] || TITLES.all) + ` · ${PP.f0(rows.length)}`;
    // Standard scheme register (mandatory financial columns; no years-to-finish column in general lists)
    const msg = st.tab === 'problem' && !is27 ? `Risk classes are scored for the 2026-27 book only; there is no data for ${B.label}.` : st.tab === 'stalled' && st.book === '2425' ? 'Stalled schemes need the previous (2023-24) book, which is not in the sources.' : 'No schemes match these filters.';
    FUI.table($('#list-box'), rows.map((v) => FIN.view(v.raw, st.book)), { name: 'PSDP ' + B.label + ' schemes', empty: rows.length ? undefined : msg, show: is27 ? ['risk'] : [] });
  };

  $$('#book-seg button').forEach((b) => b.addEventListener('click', () => { st.book = b.dataset.book; history.replaceState(null, '', '#' + PP.book(st.book).label + (st.tab !== 'all' ? '&' + st.tab : '')); draw(); }));
  filters.forEach((s) => s.addEventListener('change', () => { st.f[s.dataset.f] = s.value; draw(); }));
  $('#year-sel').addEventListener('change', (e) => { st.book = e.target.value; history.replaceState(null, '', '#' + PP.book(st.book).label + (st.tab !== 'all' ? '&' + st.tab : '')); draw(); });
  $('#reset').addEventListener('click', () => { st.f = {}; st.band = ''; st.tab = 'all'; draw(); });
  $$('.pp-card').forEach((c) => c.addEventListener('click', () => {
    const k = c.dataset.card;
    if (BANDS[k]) { st.band = st.band === k ? '' : k; st.tab = 'all'; }
    else if (k === 'all') { st.band = ''; st.tab = 'all'; }
    else { st.band = ''; st.tab = ['red', 'orange'].includes(k) ? 'problem' : TABS[k] ? k : 'all'; if (['red', 'orange', 'yellow', 'green'].includes(k)) { st.f.risk = k[0].toUpperCase() + k.slice(1); if (k === 'yellow' || k === 'green') st.tab = 'all'; } }
    draw(); document.getElementById('list-box').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }));
  $$('#tabs .pp-tab').forEach((t) => t.addEventListener('click', () => { st.tab = t.dataset.tab; st.band = ''; draw(); }));
  draw();
})();
</script>'''

page('projects.html', 'All projects · PSDP Pulse', 'projects',
     header('All projects', 'PSDP 2026-27', 'Every scheme in the chosen PSDP book: progress, stalled and problematic schemes, allocation and years still needed'),
     body, script)
