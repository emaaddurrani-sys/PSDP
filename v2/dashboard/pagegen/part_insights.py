SEL = 'pp-f bg-navy-950 border border-navy-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:border-orange-500 focus:outline-none w-full'
def kpi(id_, label, tone):
    return f'''<article class="glass-panel border border-navy-750/80 rounded-2xl p-5 flex flex-col justify-between">
<div><div class="flex items-center justify-between text-xs mb-2"><span class="font-bold {tone} uppercase tracking-wider text-[11px]">{label}</span><span class="px-2 py-0.5 rounded-full text-[10px] font-semibold border border-navy-700" data-k="{id_}-chg">—</span></div>
<div class="flex items-baseline gap-2"><span class="text-3xl font-extrabold text-white" data-k="{id_}">—</span><span class="text-base font-semibold text-slate-400" data-k="{id_}-u"></span></div>
<p class="text-xs text-slate-400 mt-1" data-k="{id_}-s"></p></div>
<div class="pt-3 mt-3 border-t border-navy-750/70 text-xs text-slate-400" data-k="{id_}-t"></div>
</article>
'''

body = f'''<!-- Filters -->
<section class="bg-navy-900/80 border border-navy-750/70 rounded-2xl p-4 md:p-5 space-y-3" data-purpose="filters">
<div class="flex flex-wrap items-center justify-between gap-3">
<p class="text-xs text-slate-400">Three PSDP books compared: <b class="text-white">2024-25 → 2025-26 → 2026-27</b>. Filters narrow every figure on this page to the chosen schemes.</p>
<button type="button" class="px-3 py-1.5 rounded-xl bg-navy-850 hover:bg-navy-800 border border-navy-700 text-xs text-slate-300 hover:text-white transition" id="reset">Reset filters</button>
</div>
<div class="grid grid-cols-2 lg:grid-cols-5 gap-2.5 text-xs">
<label class="block"><span class="block text-[10px] uppercase font-semibold text-slate-400 mb-1">Year</span><select class="{SEL}" data-f="year" aria-label="Year (PSDP book)"><option value="">All years</option><option value="2425">2024-25</option><option value="2526">2025-26</option><option value="2627">2026-27</option></select></label>
<label class="block"><span class="block text-[10px] uppercase font-semibold text-slate-400 mb-1">Division</span><select class="{SEL}" data-f="division"></select></label>
<label class="block"><span class="block text-[10px] uppercase font-semibold text-slate-400 mb-1">District</span><select class="{SEL}" data-f="district"></select></label>
<label class="block"><span class="block text-[10px] uppercase font-semibold text-slate-400 mb-1">Department</span><select class="{SEL}" data-f="dept"></select></label>
<label class="block"><span class="block text-[10px] uppercase font-semibold text-slate-400 mb-1">Sector</span><select class="{SEL}" data-f="sector"></select></label>
</div>
<p class="text-[11px] text-slate-400" id="filter-note"></p>
</section>

<!-- Headline -->
<section class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4" data-purpose="headline">
{kpi('alloc', 'Allocation 2026-27', 'text-sky-400')}
{kpi('n', 'Schemes in PSDP 2026-27', 'text-purple-400')}
{kpi('tf', 'Throw-forward after 2026-27', 'text-amber-400')}
{kpi('yrs', 'Years of throw-forward', 'text-rose-400')}
</section>

<!-- Allocation and schemes -->
<section class="grid grid-cols-1 lg:grid-cols-2 gap-6" data-purpose="trends">
<div class="bg-navy-900/90 border border-navy-750/80 rounded-2xl p-6 space-y-3">
<div><h3 class="text-base font-bold text-white">Allocation trend</h3><p class="text-xs text-slate-400 mt-1">PKR Bn allocated in each book, split into new and ongoing schemes.</p></div>
<div class="flex gap-5 text-xs text-slate-400"><span class="flex items-center gap-1.5"><i class="w-3 h-3 rounded-sm inline-block" style="background:var(--pp-ong)"></i>Ongoing schemes</span><span class="flex items-center gap-1.5"><i class="w-3 h-3 rounded-sm inline-block" style="background:var(--pp-new)"></i>New schemes</span></div>
<div id="c-alloc"></div>
<p class="text-[11px] text-slate-400" id="alloc-text"></p>
</div>
<div class="bg-navy-900/90 border border-navy-750/80 rounded-2xl p-6 space-y-3">
<div><h3 class="text-base font-bold text-white">Number of schemes</h3><p class="text-xs text-slate-400 mt-1">Schemes in each book, new and ongoing; below each bar, how many left before the next book.</p></div>
<div class="flex gap-5 text-xs text-slate-400"><span class="flex items-center gap-1.5"><i class="w-3 h-3 rounded-sm inline-block" style="background:var(--pp-ong)"></i>Ongoing</span><span class="flex items-center gap-1.5"><i class="w-3 h-3 rounded-sm inline-block" style="background:var(--pp-new)"></i>New</span></div>
<div id="c-n"></div>
<p class="text-[11px] text-slate-400" id="n-text"></p>
</div>
</section>

<!-- Throw-forward -->
<section class="bg-navy-900/90 border border-navy-750/80 rounded-2xl p-6 space-y-5" data-purpose="throw-forward">
<div class="flex flex-col lg:flex-row lg:items-end justify-between gap-3 border-b border-navy-750/70 pb-3">
<div><h3 class="text-base font-bold text-white">Why is the throw-forward increasing?</h3>
<p class="text-xs text-slate-400 mt-1">Throw-forward = approved cost − expenditure − allocation (the book’s Thr: Fwd column): money still needed after the year. The bridge follows every scheme from one book to the next.</p></div>
<div class="pp-seg flex gap-1.5 p-1 bg-navy-950 rounded-xl border border-navy-750 text-xs" role="group" aria-label="Which change" id="step-seg">
<button type="button" class="px-3 py-1 rounded-lg border border-transparent text-slate-300" data-step="0" aria-pressed="false">2024-25 → 2025-26</button>
<button type="button" class="px-3 py-1 rounded-lg border border-transparent text-slate-300" data-step="1" aria-pressed="true">2025-26 → 2026-27</button>
</div>
</div>
<div class="grid grid-cols-1 xl:grid-cols-12 gap-6">
<div class="xl:col-span-4 space-y-2"><h4 class="text-xs font-bold uppercase tracking-wider text-slate-400">Throw-forward by book (PKR Bn)</h4><div id="c-tf"></div></div>
<div class="xl:col-span-8 space-y-2"><h4 class="text-xs font-bold uppercase tracking-wider text-slate-400" id="wf-title">Bridge (PKR Bn)</h4>
<div class="flex flex-wrap gap-4 text-xs text-slate-400"><span class="flex items-center gap-1.5"><i class="w-3 h-3 rounded-sm inline-block" style="background:var(--pp-up)"></i>Adds to throw-forward</span><span class="flex items-center gap-1.5"><i class="w-3 h-3 rounded-sm inline-block" style="background:var(--pp-down)"></i>Reduces it</span><span class="flex items-center gap-1.5"><i class="w-3 h-3 rounded-sm inline-block" style="background:var(--pp-total)"></i>Total</span></div>
<div id="c-wf"></div></div>
</div>
<div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
<div class="space-y-2"><h4 class="text-xs font-bold uppercase tracking-wider text-slate-400">The reasons, largest first</h4><ol class="space-y-2" id="reasons"></ol></div>
<div class="space-y-2"><h4 class="text-xs font-bold uppercase tracking-wider text-slate-400" id="dept-title">Departments adding most</h4><div class="space-y-1.5" id="depts"></div></div>
</div>
</section>

<!-- Factors -->
<section class="bg-navy-900/90 border border-navy-750/80 rounded-2xl p-6 space-y-4" data-purpose="factors">
<div class="border-b border-navy-750/70 pb-3"><h3 class="text-base font-bold text-white">What is driving it in 2026-27</h3><p class="text-xs text-slate-400 mt-0.5">Press a card to see the schemes on the All projects page.</p></div>
<div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5" id="factors"></div>
</section>

<footer class="pt-4 pb-10 text-xs text-slate-400 border-t border-navy-750/60">
<p class="font-medium text-slate-300">Sources: PSDP Balochistan 2024-25, 2025-26 and 2026-27 (Original), P&amp;D Department, Government of Balochistan: Grand Totals, departmentwise abstracts, Annex-I lists and every scheme row (PKR million).</p>
<p class="text-[11px] mt-0.5">Schemes are matched across books by Project ID. Book totals on this page equal the printed Grand Totals; the bridge adds up exactly to each book’s throw-forward.</p>
</footer>
'''

script = r'''<script data-purpose="insights">
(() => {
  if (!PP.ok) return;
  const $ = (s) => document.querySelector(s), $$ = (s) => Array.from(document.querySelectorAll(s));
  const K = (k) => document.querySelector(`[data-k="${k}"]`);
  const st = { f: {}, step: 1 };
  const filters = $$('select[data-f]');
  const n = (x) => Number(x) || 0, bn = (m) => m / 1000;
  const pass = (r, skip) => filters.every((s) => { const k = s.dataset.f, x = st.f[k]; return !x || k === skip || (k === 'year' ? r['in_' + x] === 1 : String(r[k] || '') === x); });
  const B = PP.BOOKS;
  const tfOf = (r, b) => n(r['cost_' + b]) - n(r['exp_' + b]) - n(r['alloc_' + b]);

  // One book: totals over the chosen schemes (new = Project ID of the book's year)
  const stats = (R, Bk) => {
    const s = R.filter((r) => r['in_' + Bk.b] === 1); const nw = s.filter((r) => r.id_year === Bk.y);
    return { n: s.length, nNew: nw.length, alloc: PP.sum(s, 'alloc_' + Bk.b), allocNew: PP.sum(nw, 'alloc_' + Bk.b), tf: PP.sum(s, (r) => tfOf(r, Bk.b)),
      cost: PP.sum(s, 'cost_' + Bk.b), exp: PP.sum(s, 'exp_' + Bk.b) };
  };
  // From book A to book C: every scheme is in exactly one group, so the parts add up to the change
  const bridge = (R, A, C) => {
    const a = A.b, c = C.b;
    const inA = R.filter((r) => r['in_' + a] === 1), inC = R.filter((r) => r['in_' + c] === 1);
    const ex = inA.filter((r) => r['in_' + c] !== 1), co = inA.filter((r) => r['in_' + c] === 1), en = inC.filter((r) => r['in_' + a] !== 1);
    const exFull = ex.filter((r) => tfOf(r, a) <= 0.01), exOpen = ex.filter((r) => tfOf(r, a) > 0.01);
    const enNew = en.filter((r) => r.id_year === C.y), enOld = en.filter((r) => r.id_year !== C.y);
    const dcost = (r) => n(r['cost_' + c]) - n(r['cost_' + a]), spend = (r) => n(r['exp_' + c]) - n(r['exp_' + a]);
    const zero = co.filter((r) => PP.view(r, C).stalled); // same stalled rule as the All projects page
    return {
      start: PP.sum(inA, (r) => tfOf(r, a)), end: PP.sum(inC, (r) => tfOf(r, c)),
      newTF: PP.sum(enNew, (r) => tfOf(r, c)), newN: enNew.length, newCost: PP.sum(enNew, 'cost_' + c), newAlloc: PP.sum(enNew, 'alloc_' + c),
      oldTF: PP.sum(enOld, (r) => tfOf(r, c)), oldN: enOld.length,
      unspent: PP.sum(co, (r) => n(r['alloc_' + a]) - spend(r)), allocA: PP.sum(co, 'alloc_' + a), spent: PP.sum(co, spend), zeroN: zero.length, zeroAlloc: PP.sum(zero, 'alloc_' + a),
      revise: PP.sum(co, dcost), upN: co.filter((r) => dcost(r) > 0.01).length, up: PP.sum(co, (r) => Math.max(0, dcost(r))), down: PP.sum(co, (r) => Math.min(0, dcost(r))),
      allocC: PP.sum(co, 'alloc_' + c), coN: co.length,
      exitTF: PP.sum(ex, (r) => tfOf(r, a)), exN: ex.length, exFullN: exFull.length, exOpenN: exOpen.length,
      byDept: (() => { const m = {}; inA.forEach((r) => { m[r.dept] = (m[r.dept] || 0) - tfOf(r, a); }); inC.forEach((r) => { m[r.dept] = (m[r.dept] || 0) + tfOf(r, c); }); return m; })()
    };
  };

  const pct = (a, b) => (b ? Math.round((a / b - 1) * 1000) / 10 : 0);
  const chip = (el, v, upBad) => { el.textContent = (v > 0 ? '▲ ' : v < 0 ? '▼ ' : '') + Math.abs(v) + '% vs 2025-26'; el.style.color = v === 0 ? '' : (v > 0) === upBad ? 'var(--pp-up)' : 'var(--pp-down)'; };

  const draw = () => {
    const all = PP.rows;
    filters.forEach((s) => { const k = s.dataset.f; if (k === 'year') { s.value = st.f.year || ''; return; } const first = { division: 'All divisions', district: 'All districts', dept: 'All departments', sector: 'All sectors' }[k];
      PP.fill(s, all.filter((r) => pass(r, k) && (r.in_2425 || r.in_2526 || r.in_2627)).map((r) => r[k]), first); s.value = st.f[k] || ''; });
    const R = all.filter((r) => pass(r));
    const S = B.map((bk) => stats(R, bk));
    const filtered = Object.values(st.f).some(Boolean);
    const P = B.map((bk) => PP.printed(bk.label));
    const yl = st.f.year ? PP.book(st.f.year).label : '';
    $('#filter-note').textContent = (yl ? `Year ${yl}: only schemes printed in the ${yl} book, followed across all three books. ` : '') + (filtered ? 'Filtered: figures are sums of the matching scheme rows. The printed GoB / FPA split exists only for the whole book, so it is not shown.'
      : 'All schemes: every book total equals its printed Grand Total.');

    // headline
    const [s0, s1, s2] = S;
    K('alloc').textContent = 'PKR ' + PP.f1(bn(s2.alloc)); K('alloc-u').textContent = 'Bn'; chip(K('alloc-chg'), pct(s2.alloc, s1.alloc), false);
    K('alloc-s').textContent = `2025-26: ${PP.f1(bn(s1.alloc))} · 2024-25: ${PP.f1(bn(s0.alloc))}`;
    K('alloc-t').textContent = !filtered && P[2] ? `GoB ${PP.f1(P[2].alloc_gob_bn)} · FPA ${PP.f1(P[2].alloc_fpa_bn)} (printed)` : `${PP.f1(bn(s2.allocNew))} Bn to new schemes (${Math.round(s2.allocNew / (s2.alloc || 1) * 100)}%)`;
    K('n').textContent = PP.f0(s2.n); K('n-u').textContent = ''; chip(K('n-chg'), pct(s2.n, s1.n), true);
    K('n-s').textContent = `2025-26: ${PP.f0(s1.n)} · 2024-25: ${PP.f0(s0.n)}`; K('n-t').textContent = `${PP.f0(s2.nNew)} new · ${PP.f0(s2.n - s2.nNew)} ongoing`;
    K('tf').textContent = 'PKR ' + PP.f1(bn(s2.tf)); K('tf-u').textContent = 'Bn'; chip(K('tf-chg'), pct(s2.tf, s1.tf), true);
    K('tf-s').textContent = `2025-26: ${PP.f1(bn(s1.tf))} · 2024-25: ${PP.f1(bn(s0.tf))}`; K('tf-t').textContent = `Up ${pct(s2.tf, s0.tf)}% in two books`;
    const y = (s) => (s.alloc ? s.tf / s.alloc : 0);
    K('yrs').textContent = PP.f1(y(s2)); K('yrs-u').textContent = 'years'; chip(K('yrs-chg'), pct(y(s2), y(s1)), true);
    K('yrs-s').textContent = `2025-26: ${PP.f1(y(s1))} · 2024-25: ${PP.f1(y(s0))}`; K('yrs-t').textContent = 'Throw-forward ÷ that year’s allocation: years of funding already committed';

    // allocation and scheme trends
    const L = B.map((bk) => bk.label);
    PP.columns($('#c-alloc'), S.map((s, i) => ({ label: L[i], note: `${Math.round(s.allocNew / (s.alloc || 1) * 100)}% new`, segs: [{ name: 'Ongoing schemes', v: bn(s.alloc - s.allocNew), color: 'var(--pp-ong)' }, { name: 'New schemes', v: bn(s.allocNew), color: 'var(--pp-new)' }] })), { fmt: (v) => PP.f1(v), aria: 'Allocation by book' });
    $('#alloc-text').textContent = !filtered ? `Printed GoB / FPA: ${P.map((p, i) => `${L[i]} ${PP.f1(p.alloc_gob_bn)} / ${PP.f1(p.alloc_fpa_bn)}`).join(' · ')} (PKR Bn).` : '';
    const br = [bridge(R, B[0], B[1]), bridge(R, B[1], B[2])];
    PP.columns($('#c-n'), S.map((s, i) => ({ label: L[i], note: i < 2 ? `${PP.f0(br[i].exN)} left` : '', segs: [{ name: 'Ongoing', v: s.n - s.nNew, color: 'var(--pp-ong)' }, { name: 'New', v: s.nNew, color: 'var(--pp-new)' }] })), { fmt: (v) => PP.f0(v), aria: 'Schemes by book' });
    $('#n-text').textContent = !filtered ? `Annex-I “schemes to be reassessed for socio-economic viability” (no allocation): 2024-25 ${P[0].annex_n}, 2025-26 ${P[1].annex_n}, 2026-27 0 (no such list printed).` : '';

    // throw-forward
    PP.columns($('#c-tf'), S.map((s, i) => ({ label: L[i], note: `${PP.f1(y(s))} yrs`, segs: [{ name: 'Throw-forward', v: bn(s.tf), color: 'var(--pp-tf)' }] })), { fmt: (v) => PP.f1(v), aria: 'Throw-forward by book', h: 260 });
    const b = br[st.step], A = B[st.step], C = B[st.step + 1];
    $$('#step-seg button').forEach((x) => x.setAttribute('aria-pressed', String(Number(x.dataset.step) === st.step)));
    $('#wf-title').textContent = `Bridge ${A.label} → ${C.label}: PKR ${PP.f1(bn(b.start))} Bn → ${PP.f1(bn(b.end))} Bn (${b.end >= b.start ? '+' : '−'}${PP.f1(Math.abs(bn(b.end - b.start)))})`;
    const steps = [
      { label: `TF after ${A.label}`, v: bn(b.start), kind: 'start', tip: `Throw-forward printed in the ${A.label} book` },
      { label: 'New schemes added', v: bn(b.newTF), kind: 'up', tip: `${PP.f0(b.newN)} new schemes: cost ${PP.f1(bn(b.newCost))} Bn, allocated ${PP.f1(bn(b.newAlloc))} Bn` },
      { label: 'Older schemes re-entered', v: bn(b.oldTF), kind: 'up', tip: `${PP.f0(b.oldN)} schemes with older IDs that were not in the ${A.label} book` },
      { label: 'Allocation not spent', v: bn(b.unspent), kind: b.unspent >= 0 ? 'up' : 'down', tip: `Continuing schemes: ${PP.f1(bn(b.allocA))} Bn allocated in ${A.label}, ${PP.f1(bn(b.spent))} Bn spent` },
      { label: 'Cost revisions', v: bn(b.revise), kind: b.revise >= 0 ? 'up' : 'down', tip: `${PP.f0(b.upN)} schemes revised up (+${PP.f1(bn(b.up))}), others down (${PP.f1(bn(b.down))})` },
      { label: `Allocation ${C.label}`, v: -bn(b.allocC), kind: 'down', tip: `Allocated to the ${PP.f0(b.coN)} continuing schemes in ${C.label}` },
      { label: 'Schemes that left', v: -bn(b.exitTF), kind: 'down', tip: `${PP.f0(b.exN)} schemes left: ${PP.f0(b.exFullN)} fully funded, ${PP.f0(b.exOpenN)} still had throw-forward` },
      { label: `TF after ${C.label}`, v: bn(b.end), kind: 'end', tip: `Throw-forward printed in the ${C.label} book` }
    ].filter((s) => s.kind === 'start' || s.kind === 'end' || Math.abs(s.v) >= 0.05);
    PP.waterfall($('#c-wf'), steps, { aria: 'Throw-forward bridge' });

    // reasons in words, largest first
    const R2 = [
      { v: b.newTF, t: `<b>${PP.f0(b.newN)} new schemes</b> entered with a total cost of PKR ${PP.f1(bn(b.newCost))} Bn but only ${PP.f1(bn(b.newAlloc))} Bn allocated, adding <b>PKR ${PP.f1(bn(b.newTF))} Bn</b> of future need.`, go: 'projects.html#' + C.label + '&all' },
      { v: b.oldTF, t: `<b>${PP.f0(b.oldN)} older schemes came back</b> into the book (IDs from earlier years that were not in ${A.label}), adding <b>PKR ${PP.f1(bn(b.oldTF))} Bn</b>.` },
      { v: b.unspent, t: `<b>Allocation was not fully spent</b>: continuing schemes got PKR ${PP.f1(bn(b.allocA))} Bn in ${A.label} but spent ${PP.f1(bn(b.spent))} Bn; the unspent <b>PKR ${PP.f1(bn(b.unspent))} Bn</b> is still owed. ${PP.f0(b.zeroN)} ongoing schemes recorded no spending that year (stalled).`, go: 'projects.html#' + C.label + '&stalled' },
      { v: b.revise, t: `<b>Cost revisions</b>: ${PP.f0(b.upN)} schemes had their approved cost raised (+PKR ${PP.f1(bn(b.up))} Bn); net change <b>PKR ${PP.f1(bn(b.revise))} Bn</b>.` },
      { v: -b.allocC, t: `<b>This year’s allocation</b> to continuing schemes (PKR ${PP.f1(bn(b.allocC))} Bn) reduces the throw-forward.` },
      { v: -b.exitTF, t: `<b>${PP.f0(b.exN)} schemes left the book</b> (${PP.f0(b.exFullN)} fully funded; ${PP.f0(b.exOpenN)} left with PKR ${PP.f1(bn(b.exitTF))} Bn still unfunded), which removes that amount.` }
    ].filter((x) => Math.abs(x.v) >= 50).sort((x, z) => z.v - x.v);
    $('#reasons').innerHTML = R2.map((x, i) => `<li class="flex gap-3 rounded-xl border ${x.v > 0 ? 'border-orange-500/30' : 'border-emerald-500/25'} bg-navy-950/60 p-3 text-xs text-slate-300 leading-relaxed">
      <span class="w-6 h-6 shrink-0 rounded-lg flex items-center justify-center font-bold ${x.v > 0 ? 'bg-orange-500/15 text-orange-400' : 'bg-emerald-500/15 text-emerald-400'}">${x.v > 0 ? '+' : '−'}</span>
      <span>${x.t}${x.go ? ` <a class="text-orange-400 hover:underline" href="${x.go}">See schemes →</a>` : ''}</span></li>`).join('');

    const D = Object.entries(b.byDept).filter(([k]) => k && k !== 'undefined').sort((x, z) => z[1] - x[1]);
    const top = D.slice(0, 8), mx = Math.max(1, ...top.map((d) => Math.abs(d[1])));
    $('#dept-title').textContent = `Departments adding most, ${A.label} → ${C.label} (PKR Bn)`;
    $('#depts').innerHTML = top.map(([d, v]) => `<div class="grid grid-cols-12 items-center gap-2 text-xs"><span class="col-span-5 text-slate-300 truncate" title="${PP.esc(d)}">${PP.esc(d)}</span>
      <span class="col-span-5 h-2.5 rounded-full bg-navy-800 overflow-hidden"><span class="block h-full rounded-full" style="width:${Math.abs(v) / mx * 100}%;background:${v >= 0 ? 'var(--pp-up)' : 'var(--pp-down)'}"></span></span>
      <span class="col-span-2 text-right font-semibold text-white">${v >= 0 ? '+' : '−'}${PP.f1(Math.abs(bn(v)))}</span></div>`).join('') || '<p class="text-xs text-slate-400">No change for these filters.</p>';

    // factors for 2026-27
    const V = PP.inBook(B[2]).filter((r) => pass(r)).map((r) => PP.view(r, B[2])), on = V.filter((v) => !v.isNew);
    const tok = on.filter((v) => v.token), need5 = on.filter((v) => v.need != null && v.need > 5), stal = on.filter((v) => v.stalled);
    const b1 = br[1];
    const F = [
      ['New commitments outrun funding', `${PP.f1(b1.newAlloc ? b1.newCost / b1.newAlloc : 0)}×`, `Each rupee allocated to new schemes in 2026-27 brings ${PP.f1(b1.newAlloc ? b1.newCost / b1.newAlloc : 0)} rupees of approved cost: PKR ${PP.f1(bn(b1.newCost))} Bn of cost for ${PP.f1(bn(b1.newAlloc))} Bn allocated.`, 'orange', 'projects.html#2026-27&new'],
      ['Allocation fell while needs rose', `${pct(s2.alloc, s1.alloc)}%`, `Allocation went from PKR ${PP.f1(bn(s1.alloc))} Bn to ${PP.f1(bn(s2.alloc))} Bn, while the throw-forward rose by PKR ${PP.f1(bn(s2.tf - s1.tf))} Bn.`, 'rose', ''],
      ['Money allocated but not spent', `PKR ${PP.f1(bn(b1.unspent))} Bn`, `Unspent 2025-26 allocation of continuing schemes; ${PP.f0(stal.length)} ongoing schemes recorded no spending in 2025-26 (stalled).`, 'purple', 'projects.html#2026-27&stalled'],
      ['Token allocations', PP.f0(tok.length), `Ongoing schemes given 3.1% of their cost or less in 2026-27 (PKR ${PP.f1(bn(PP.sum(tok, 'alloc')))} Bn in total); at that pace they take decades.`, 'amber', 'projects.html#2026-27&token'],
      ['Schemes needing 5+ more years', PP.f0(need5.length), `Ongoing schemes whose throw-forward is more than five times this year’s allocation (PKR ${PP.f1(bn(PP.sum(need5, 'tf')))} Bn throw-forward).`, 'indigo', 'projects.html#2026-27&need5'],
      ['Older schemes re-entering', PP.f0(b1.oldN), `Schemes with older IDs that were not in the 2025-26 book came back in 2026-27 with PKR ${PP.f1(bn(b1.oldTF))} Bn of throw-forward.`, 'sky', '']
    ];
    const tone = { orange: 'border-orange-500/30 text-orange-400', rose: 'border-rose-500/30 text-rose-400', purple: 'border-purple-500/30 text-purple-400', amber: 'border-amber-500/30 text-amber-400', indigo: 'border-indigo-500/30 text-indigo-300', sky: 'border-sky-500/30 text-sky-400' };
    $('#factors').innerHTML = F.map(([h, v, t, c, go]) => `<${go ? `a href="${go}"` : 'div'} class="block bg-navy-950/70 border ${tone[c].split(' ')[0]} rounded-xl p-4 hover:brightness-110 transition">
      <span class="block text-[11px] font-bold uppercase tracking-wider ${tone[c].split(' ')[1]}">${h}</span><span class="block text-2xl font-black text-white my-1.5">${v}</span>
      <span class="block text-xs text-slate-400 leading-relaxed">${t}</span>${go ? '<span class="block text-[11px] text-orange-400 mt-2">See the schemes →</span>' : ''}</${go ? 'a' : 'div'}>`).join('');
  };

  filters.forEach((s) => s.addEventListener('change', () => { st.f[s.dataset.f] = s.value; draw(); }));
  $('#reset').addEventListener('click', () => { st.f = {}; draw(); });
  $$('#step-seg button').forEach((x) => x.addEventListener('click', () => { st.step = Number(x.dataset.step); draw(); }));
  let t = 0; window.addEventListener('resize', () => { clearTimeout(t); t = setTimeout(draw, 200); });
  draw();
})();
</script>'''

page('insights.html', 'Insights · PSDP Pulse', 'insights',
     header('Insights', 'PSDP 2024-25 → 2026-27', 'Allocation and scheme trends, and why the throw-forward keeps rising'),
     body, script)
