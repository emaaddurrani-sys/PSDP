// PSDP Pulse app. One page, five sections (Home, Schemes, Complete, Budget, Insights), hash routes, bottom sheet /
// side panel for detail. Every figure comes from the validated engine in src/fin.js (same numbers as the dashboard).
(() => {
  const F = window.FIN, P = window.PP;
  const $ = (s, r = document) => r.querySelector(s);
  const esc = P.esc;
  const f0 = (x) => (x == null ? '—' : Math.round(x).toLocaleString('en-US'));
  const f1 = (x) => (x == null ? '—' : x.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 }));
  const pct = (x, d = 0) => (x == null || !isFinite(x) ? '—' : (x * 100).toFixed(d) + '%');
  const pkr = (m) => (m == null ? '—' : `PKR ${f1(m)} M`);
  const fa = (x) => (x != null && x > 0 && x < 1 ? x.toFixed(2) : f1(x)); // small top-ups keep two decimals
  const view = $('#view');

  // ---------- icons & navigation ----------
  const I = {
    home: '<path d="M3 11.5 12 4l9 7.5M5 10v10h5v-6h4v6h5V10"/>',
    schemes: '<path d="M4 6h16M4 12h16M4 18h10"/>',
    complete: '<path d="M9 12l2 2 4-4"/><circle cx="12" cy="12" r="9"/>',
    budget: '<path d="M3 7h18v12H3zM3 11h18M16 15h2"/><path d="M6 7V5h12v2"/>',
    insights: '<path d="M4 20V10m6 10V4m6 16v-7m4 7H2"/>',
    q: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14m0 3h.01"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/>',
    filter: '<path d="M3 5h18l-7 8v6l-4 2v-8z"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>', dl: '<path d="M12 3v12m0 0-4-4m4 4 4-4M5 21h14"/>'
  };
  const svg = (k) => `<svg viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`;
  const NAV = [['home', 'Home'], ['schemes', 'Schemes'], ['complete', 'Complete'], ['budget', 'Budget'], ['insights', 'Insights']];
  document.querySelectorAll('[data-nav]').forEach((n) => { n.innerHTML = NAV.map(([k, l]) => `<a href="#/${k}" data-k="${k}">${svg(k)}<span>${l}</span></a>`).join(''); });

  // ---------- state ----------
  const S = { fy: '2627', q: '', group: '', comp: '', tf: '', dept: '', sector: '', district: '', division: '', sort: 'tf', shown: 40 };
  const B = { budget: 1000, k: 'A', feas: true, shown: 30 };
  const all27 = () => F.cur(F.DEF);
  const CLS_TONE = { full: 'ok', minor: 'sky', moderate: 'yel', substantial: 'amb', uncertain: 'pur', unlikely: 'rose', nodata: 'slate' };
  const STAT_TONE = (s) => (/Red/.test(s) ? 'rose' : /Problematic/.test(s) ? 'amb' : /Fully funded|likely completed/.test(s) ? 'ok' : /not fully/.test(s) ? 'amb' : /Carried/.test(s) ? 'sky' : /New/.test(s) ? 'yel' : 'slate');
  const tag = (t, tone) => `<span class="tag g-${tone}">${esc(t)}</span>`;

  // ---------- router ----------
  const parse = () => { const h = location.hash.replace(/^#\/?/, ''); const [path, q] = h.split('?'); return { path: path || 'home', qs: new URLSearchParams(q || '') }; };
  const go = (path, params) => { const q = params ? '?' + new URLSearchParams(params).toString() : ''; if (location.hash === `#/${path}${q}`) route(); else location.hash = `#/${path}${q}`; };
  const route = () => {
    const { path, qs } = parse();
    document.querySelectorAll('[data-nav] a').forEach((a) => a.classList.toggle('on', a.dataset.k === path.split('/')[0]));
    if (path === 'schemes') {
      if ([...qs.keys()].length) { Object.assign(S, { q: '', group: '', comp: '', tf: '', dept: '', sector: '', district: '', division: '', extra: '', fy: '2627' }); qs.forEach((v, k) => { S[k] = v; }); }
      S.shown = 40; return Schemes();
    }
    if (path.startsWith('scheme/')) { Schemes(); return openScheme(decodeURIComponent(path.slice(7))); }
    window.scrollTo({ top: 0 });
    ({ home: Home, complete: Complete, budget: Budget, insights: Insights }[path] || Home)();
  };
  window.addEventListener('hashchange', route);

  // ---------- sheet (bottom sheet on phones, side panel on computers) ----------
  const sheet = $('#sheet'), scrim = $('#scrim');
  const openSheet = (html) => { $('#sheet-in').innerHTML = html; sheet.scrollTop = 0; sheet.classList.add('on'); scrim.classList.add('on'); document.body.style.overflow = 'hidden'; };
  const closeSheet = () => { sheet.classList.remove('on'); scrim.classList.remove('on'); document.body.style.overflow = ''; if (/^#\/scheme\//.test(location.hash)) history.replaceState(null, '', '#/schemes'); };
  scrim.onclick = closeSheet; document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSheet(); });
  sheet.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) closeSheet(); });
  // swipe down to close (phones)
  let y0 = null; sheet.addEventListener('touchstart', (e) => { if (sheet.scrollTop <= 0) y0 = e.touches[0].clientY; }, { passive: true });
  sheet.addEventListener('touchmove', (e) => { if (y0 != null && e.touches[0].clientY - y0 > 90) { y0 = null; closeSheet(); } }, { passive: true });
  const toast = (html, ms = 3500) => { const t = $('#toast'); t.innerHTML = html; t.classList.add('on'); clearTimeout(t._t); if (ms) t._t = setTimeout(() => t.classList.remove('on'), ms); };

  // ---------- HOME ----------
  const Home = () => {
    const c = all27(), A = F.agg(c), PR = F.project(c);
    const exp = c.filter((v) => v.cls === 'full'), cap = c.filter((v) => v.cls !== 'nodata' && v.addl <= 0.0005), prob = c.filter((v) => v.problematic);
    const lt = c.filter((v) => v.tfPct != null && v.tfPct >= 0 && v.tfPct < 50), low = c.filter((v) => v.addl > 0.0005 && v.addl <= 10 && v.execOk);
    const pairs = F.DC.pairs.filter((p) => p.cat < 5), dupN = new Set(pairs.map((p) => p.b)).size, sur = c.filter((v) => v.surplus > 0.005);
    const o1 = F.optimize(1000, 'A', { feasibleOnly: true }, F.DEF), oc = F.optimize(1000, 'C', { feasibleOnly: true }, F.DEF);
    const top = (k) => Array.from(F.groupBy(c, k)).map(([g, l]) => ({ g, n: l.filter((v) => (v.cls !== 'nodata' && v.addl <= 0.0005) || v.cls === 'minor').length })).sort((a, b) => b.n - a.n)[0];
    const d1 = top('dept'), s1 = top('sector'), yrs = A.alloc ? PR.opening / A.alloc : null, fp = A.cost ? A.exp / A.cost : 0;
    const R = 34, C = 2 * Math.PI * R;
    const K = [
      ['Schemes', f0(A.n), `${f0(A.newN)} new · ${f0(A.n - A.newN)} ongoing`, 'sky', () => go('schemes', { group: '' })],
      ['Expected to complete', f0(exp.length), 'in FY 2026-27, fully funded', 'ok', () => go('schemes', { comp: 'full' })],
      ['Problematic', f0(prob.length), `Red/Orange · ${pkr(F.sum(prob, 'tf'))}`, 'rose', () => go('schemes', { group: 'problematic' })],
      ['Under 50% throw-forward', f0(lt.length), 'more than half spent', 'teal', () => go('schemes', { tf: 'lt50', sort: 'addl' })],
      ['Low-cost completions', f0(low.length), `≤ PKR 10 M each · ${pkr(F.sum(low, 'addl'))}`, 'yel', () => go('schemes', { extra: 'low', sort: 'addl' })],
      ['Potential duplicates', f0(dupN), `${f0(pairs.length)} pairs to verify`, 'pur', () => go('insights', { tab: 'dups' })]
    ];
    const Q = [
      ['Which schemes can be completed during FY 2026–27?', `<strong>${f0(exp.length)}</strong> expected (fully funded, no execution concern); <strong>${f0(cap.length)}</strong> financially capable.`, () => go('schemes', { comp: 'full' })],
      ['Which can be completed with existing allocations?', `<strong>${f0(cap.length)}</strong> schemes: this year's allocation covers what remains.`, () => go('schemes', { extra: 'capable' })],
      ['Which need the least additional funding?', `<strong>${f0(c.filter((v) => v.addl > 0.0005 && v.addl <= 1).length)}</strong> need PKR 1 M or less; <strong>${f0(c.filter((v) => v.addl > 0.0005 && v.addl <= 5).length)}</strong> need PKR 5 M or less.`, () => go('schemes', { extra: 'needs', sort: 'addl' })],
      ['Which have less than 50% throw-forward?', `<strong>${f0(lt.length)}</strong> schemes, ${pkr(F.sum(lt, 'addl'))} still needed after allocations.`, () => go('schemes', { tf: 'lt50', sort: 'addl' })],
      ['Which have potentially excessive allocations?', `<strong>${f0(sur.length)}</strong> schemes with allocation above remaining cost (${pkr(F.sum(sur, 'surplus'))}). Verify before reallocating.`, () => go('schemes', { extra: 'surplus' })],
      ['How many can an extra PKR 1 billion complete?', `<strong>${f0(o1.n)}</strong> schemes, lowest cost first, using ${pkr(o1.used)}.`, () => { Object.assign(B, { budget: 1000, k: 'A' }); go('budget'); }],
      ['Which departments and sectors offer the most?', `<strong>${esc(d1.g)}</strong> (${f0(d1.n)} completable now or with a minor top-up); sector <strong>${esc(s1.g)}</strong> (${f0(s1.n)}).`, () => go('insights', { tab: 'conc', by: 'dept' })],
      ['Which schemes are potentially duplicated?', `<strong>${f0(pairs.length)}</strong> pairs from the workbook, ${f0(pairs.filter((p) => p.cat === 1).length)} with the same name in the same district.`, () => go('insights', { tab: 'dups' })],
      ['What is the actual throw-forward?', `<strong>${pkr(PR.latest)}</strong> at 30 June 2026.`, () => go('insights', { tab: 'tf' })],
      ['What will it be on 30 June 2027?', `<strong>${pkr(PR.projAlloc)}</strong> if allocations are fully used; ${pkr(PR.projUtil)} at last year's utilisation.`, () => go('insights', { tab: 'tf' })],
      ['How do we complete the most projects?', `Fund cheapest completions first: PKR 1 Bn finishes <strong>${f0(o1.n)}</strong>; aiming at investment unlocked finishes ${f0(oc.n)} worth ${pkr(oc.cost)}.`, () => go('budget')]
    ];
    view.innerHTML = `<div class="view">
      <section class="hero">
        <span class="eyebrow"><i></i>FY 2026–27 · Balochistan PSDP</span>
        <div class="ring" title="Financial progress of the portfolio"><svg viewBox="0 0 84 84"><circle cx="42" cy="42" r="${R}" fill="none" style="stroke:var(--line)" stroke-width="8"/><circle cx="42" cy="42" r="${R}" fill="none" stroke="url(#gr)" stroke-width="8" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - fp)}"/><defs><linearGradient id="gr"><stop offset="0" style="stop-color:var(--ok)"/><stop offset="1" style="stop-color:var(--acc)"/></linearGradient></defs></svg><div class="t">${pct(fp)}<span>spent</span></div></div>
        <div class="big num">${f1(PR.latest)}<small>PKR M</small></div>
        <div class="cap">Throw-forward today: what the province still owes on its development schemes (approved cost − expenditure to 30 Jun 2026)</div>
        <div class="row">
          <div class="mini"><b class="num">${f1(PR.projAlloc)}</b><span>PKR M projected on 30 Jun 2027</span></div>
          <div class="mini"><b class="num">${f1(A.alloc)}</b><span>PKR M allocation 2026-27</span></div>
          <div class="mini"><b class="num">${yrs ? f1(yrs) : '—'} years</b><span>of this year's allocation to clear</span></div>
        </div>
      </section>
      <h2 class="sec">At a glance</h2>
      <div class="grid2 grid-kpi" id="kpis">${K.map(([l, v, s, t], i) => `<div class="card kpi t-${t}" data-i="${i}" role="button" tabindex="0"><div class="l"><i></i>${esc(l)}</div><div class="v num">${v}</div><div class="s">${s}</div></div>`).join('')}</div>
      <h2 class="sec">Answers in seconds</h2>
      <div class="qa ${''}">${Q.map(([q, a], i) => `<div class="card q" data-q="${i}" role="button" tabindex="0"><div class="ic">${svg('q')}</div><div><b>${esc(q)}</b><p>${a}</p></div><div class="go">›</div></div>`).join('')}</div>
      <p class="note" style="margin-top:18px">Source: PSDP Balochistan 2024-25, 2025-26 and 2026-27 (Original), P&amp;D Department. All amounts PKR million. Projections are estimates; physical progress, releases and 2026-27 in-year spending are not in the books. <a class="lnk" href="summary.html">Open the full workspace →</a></p>
    </div>`;
    view.querySelectorAll('[data-i]').forEach((e) => { e.onclick = K[+e.dataset.i][4]; e.onkeydown = (ev) => { if (ev.key === 'Enter') K[+e.dataset.i][4](); }; });
    view.querySelectorAll('[data-q]').forEach((e) => { e.onclick = Q[+e.dataset.q][2]; e.onkeydown = (ev) => { if (ev.key === 'Enter') Q[+e.dataset.q][2](); }; });
  };

  // ---------- SCHEMES ----------
  const EXTRA = {
    low: ['Low-cost completions (≤ PKR 10 M)', (v) => v.addl > 0.0005 && v.addl <= 10 && v.execOk],
    capable: ['Completable with existing allocation', (v) => v.cls !== 'nodata' && v.addl <= 0.0005],
    needs: ['Still needing money', (v) => v.addl > 0.0005],
    surplus: ['Allocation above remaining cost', (v) => v.surplus > 0.005]
  };
  const CHIPS = [['', 'All'], ['new', 'New'], ['ongoing', 'Ongoing'], ['problematic', 'Problematic'], ['legacy', 'Legacy'], ['lt50', 'Under 50% TF'], ['full', 'Fully funded'], ['low', 'Low-cost']];
  const SORTS = [['tf', 'Largest throw-forward'], ['addl', 'Least additional funding'], ['addld', 'Most additional funding'], ['fp', 'Highest financial progress'], ['cost', 'Largest approved cost'], ['age', 'Oldest first'], ['title', 'Name A–Z']];
  const schemeList = () => {
    const f = { ...F.DEF, fy: [S.fy], dept: S.dept, sector: S.sector, district: S.district, division: S.division, group: S.group, comp: S.fy === '2627' ? S.comp : '', tf: S.tf, q: S.q };
    let l = F.views(f);
    if (S.extra && EXTRA[S.extra] && S.fy === '2627') l = l.filter(EXTRA[S.extra][1]);
    const by = { tf: (a, b) => b.tf - a.tf, addl: (a, b) => (a.addl > 0.0005) - (b.addl > 0.0005) || a.addl - b.addl || b.fp - a.fp, addld: (a, b) => b.addl - a.addl, fp: (a, b) => b.fp - a.fp, cost: (a, b) => b.cost - a.cost, age: (a, b) => b.age - a.age, title: (a, b) => a.title.localeCompare(b.title) }[S.sort] || ((a, b) => b.tf - a.tf);
    return l.sort(by);
  };
  const card = (v) => `<div class="card sc" data-id="${esc(v.id)}" role="button" tabindex="0">
      <div class="t">${esc(v.title)}</div>
      <div class="m"><span>${esc(v.id)}</span>·<span>${esc(v.district)}</span>·<span>${esc(v.dept)}</span></div>
      <div style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap">${tag(v.status, STAT_TONE(v.status))}${v.cls ? tag(F.CLS_BY[v.cls].short, CLS_TONE[v.cls]) : ''}${v.legacy ? tag(v.age + ' yrs', 'slate') : ''}</div>
      <div class="prog" title="Financial progress ${pct(v.fp)}"><i style="width:${Math.min(100, (v.fp || 0) * 100)}%"></i></div>
      <div class="nums"><div><span>Cost</span><b class="num">${f1(v.cost)}</b></div><div><span>Throw-fwd</span><b class="num">${f1(v.tf)}</b></div><div><span>Extra needed</span><b class="num">${fa(v.addl)}</b></div></div>
    </div>`;
  const Schemes = () => {
    const chipOn = (k) => (k === '' ? !S.group && !S.tf && !S.comp && !S.extra : S.group === k || S.tf === k || S.comp === k || S.extra === k);
    const nAdv = ['dept', 'sector', 'district', 'division'].filter((k) => S[k]).length + (S.comp && S.comp !== 'full' ? 1 : 0);
    view.innerHTML = `<div class="view">
      <h1 class="vt">Schemes</h1><p class="vs">Every scheme in the PSDP books. Amounts PKR million; financial progress, not physical.</p>
      <div class="sticky">
        <label class="search">${svg('search')}<input id="q" type="search" placeholder="Search ID, scheme, district, department" value="${esc(S.q)}" autocomplete="off"></label>
        <div class="bar"><div class="seg" style="flex:1">${F.FYS.map((b) => `<button type="button" data-fy="${b.b}" class="${S.fy === b.b ? 'on' : ''}">${b.label}</button>`).join('')}</div>
          <button class="btn" type="button" id="fbtn">${svg('filter').replace('<svg', '<svg style="width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:2"')}Filters${nAdv ? ` <b class="tag g-amb" style="height:18px">${nAdv}</b>` : ''}</button></div>
        <div class="chips" style="margin-top:8px">${CHIPS.filter(([k]) => S.fy === '2627' || !['problematic', 'full', 'low'].includes(k)).map(([k, l]) => `<button type="button" class="chip ${chipOn(k) ? 'on' : ''}" data-c="${k}">${l}</button>`).join('')}</div>
      </div>
      <div class="bar" style="margin:6px 0 12px"><span class="note" id="sum"></span><span class="sp"></span><button class="lnk" type="button" id="xls">${'Export'}</button></div>
      <div class="list cols" id="list"></div><div id="morebox"></div>
    </div>`;
    const draw = () => {
      const l = schemeList(), a = F.agg(l);
      $('#sum').innerHTML = `<b style="color:var(--fg)">${f0(l.length)}</b> schemes · throw-forward <b style="color:var(--fg)">${pkr(a.tf)}</b>${S.extra && EXTRA[S.extra] ? ' · ' + esc(EXTRA[S.extra][0]) : ''}`;
      $('#list').innerHTML = l.length ? l.slice(0, S.shown).map(card).join('') : '<div class="empty">No schemes match. Try fewer filters.</div>';
      $('#morebox').innerHTML = l.length > S.shown ? `<button class="more" id="more">Show more (${f0(l.length - S.shown)} left)</button>` : '';
      const m = $('#more'); if (m) { m.onclick = () => { S.shown += 60; draw(); }; if ('IntersectionObserver' in window) new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { o.disconnect(); S.shown += 60; draw(); } }, { rootMargin: '400px' }).observe(m); }
      $('#xls').onclick = () => exportViews(l, 'PSDP_schemes');
    };
    $('#list').onclick = (e) => { const c = e.target.closest('[data-id]'); if (c) location.hash = '#/scheme/' + encodeURIComponent(c.dataset.id); };
    $('#list').onkeydown = (e) => { const c = e.target.closest('[data-id]'); if (c && e.key === 'Enter') location.hash = '#/scheme/' + encodeURIComponent(c.dataset.id); };
    let t = 0; $('#q').oninput = (e) => { clearTimeout(t); t = setTimeout(() => { S.q = e.target.value.trim(); S.shown = 40; draw(); }, 200); };
    view.querySelectorAll('[data-fy]').forEach((b) => { b.onclick = () => { S.fy = b.dataset.fy; if (S.fy !== '2627') { S.comp = ''; S.extra = ''; if (S.group === 'problematic') S.group = ''; } S.shown = 40; Schemes(); }; });
    view.querySelectorAll('[data-c]').forEach((b) => { b.onclick = () => { const k = b.dataset.c; S.group = ''; S.tf = ''; S.extra = ''; if (S.comp === 'full') S.comp = '';
      if (['new', 'ongoing', 'problematic', 'legacy'].includes(k)) S.group = k; if (k === 'lt50') S.tf = 'lt50'; if (k === 'full') S.comp = 'full'; if (k === 'low') { S.extra = 'low'; S.sort = 'addl'; } S.shown = 40; Schemes(); }; });
    $('#fbtn').onclick = filterSheet;
    draw();
  };
  const filterSheet = () => {
    const uniq = (k) => Array.from(new Set(F.rows.map((r) => r[k]).filter(Boolean))).sort();
    const sel = (k, label, list, first, fmt) => `<label class="field"><span>${label}</span><select data-k="${k}"><option value="">${first}</option>${list.map((x) => { const [v, t] = Array.isArray(x) ? x : [x, x]; return `<option value="${esc(v)}" ${S[k] === v ? 'selected' : ''}>${esc(fmt ? fmt(t) : t)}</option>`; }).join('')}</select></label>`;
    openSheet(`<div class="hd"><h3>Filters</h3><button class="ibtn x" data-close aria-label="Close">${svg('x')}</button></div>
      ${sel('dept', 'Department', uniq('dept'), 'All departments')}${sel('sector', 'Sector', Array.from(new Set(Object.values(F.SECTOR_OF))).sort(), 'All sectors')}
      ${sel('division', 'Division', uniq('division'), 'All divisions')}${sel('district', 'District', uniq('district'), 'All districts')}
      ${S.fy === '2627' ? sel('comp', 'Completion potential FY 2026-27', F.CLS.map((c) => [c.k, c.label]), 'Any') : ''}
      <label class="field"><span>Sort by</span><select data-k="sort">${SORTS.map(([v, t]) => `<option value="${v}" ${S.sort === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
      <div class="bar"><button class="btn" type="button" id="fclear">Clear</button><span class="sp"></span><button class="btn pri" type="button" data-close id="fdone">Show schemes</button></div>`);
    $('#sheet-in').onchange = (e) => { const s = e.target.closest('select[data-k]'); if (s) S[s.dataset.k] = s.value; };
    $('#fclear').onclick = () => { Object.assign(S, { dept: '', sector: '', district: '', division: '', comp: '', sort: 'tf' }); closeSheet(); Schemes(); };
    $('#fdone').addEventListener('click', () => { S.shown = 40; Schemes(); });
  };

  // ---------- SCHEME DETAIL ----------
  const openScheme = (id) => {
    const r = F.byId.get(id); if (!r) return toast('Scheme not found: ' + esc(id));
    const books = ['2425', '2526', '2627'].filter((b) => r['in_' + b] === 1), V = books.map((b) => F.view(r, b)), L = V[V.length - 1];
    const pairs = F.pairs().filter((p) => p.a === id || p.b === id);
    openSheet(`<div class="hd"><div><div class="note">${esc(r.id)} · ${esc(L.district)} · ${esc(L.dept)}</div><h3>${esc(r.title)}</h3></div><button class="ibtn x" data-close aria-label="Close">${svg('x')}</button></div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px">${tag(L.status, STAT_TONE(L.status))}${L.cls ? tag(F.CLS_BY[L.cls].label, CLS_TONE[L.cls]) : ''}${L.legacy ? tag('Legacy · ' + L.age + ' yrs', 'slate') : ''}${tag(L.sector, 'sky')}</div>
      <div class="kv">
        <div><span>Approved cost</span><b class="num">${f1(L.cost)}</b><small>PKR M · ${esc(L.fy)} book</small></div>
        <div><span>Spent to ${esc(L.expTo)}</span><b class="num">${f1(L.exp)}</b><small>PKR M · ${pct(L.fp)} financial progress</small></div>
        <div><span>Allocation ${esc(L.fy)}</span><b class="num">${f1(L.alloc)}</b><small>PKR M${L.cover != null ? ' · covers ' + pct(L.cover) + ' of what remains' : ''}</small></div>
        <div><span>Throw-forward</span><b class="num">${f1(L.tf)}</b><small>PKR M · ${L.tfPct == null ? '—' : L.tfPct.toFixed(1) + '%'} of cost</small></div>
        <div><span>Additional funding</span><b class="num">${fa(L.addl)}</b><small>PKR M after the allocation</small></div>
        <div><span>In the PSDP since</span><b>${esc(L.initFy)}</b><small>ID year · seen from ${esc(r.first_book)}</small></div>
      </div>
      ${L.cls ? `<div class="warn" style="margin-top:12px"><b>${esc(F.CLS_BY[L.cls].label)}.</b> ${L.execNote && L.execNote.length ? 'Concern: ' + esc(L.execNote.join('; ')) + '.' : 'No execution concern in the books.'} Physical progress is not reported in the PSDP books.</div>` : ''}
      <h2 class="sec">Year by year (PKR M)</h2>
      <table class="ht"><thead><tr><th>Book</th><th>Cost</th><th>Spent to 30 Jun</th><th>Allocation</th><th>Spent in year</th><th>Throw-fwd</th></tr></thead><tbody>
      ${V.map((v) => `<tr><td>${esc(v.fy)}</td><td class="num">${f1(v.cost)}</td><td class="num">${f1(v.exp)}</td><td class="num">${f1(v.alloc)}</td><td class="num">${v.annual == null ? '<span class="mut">' + (v.b === '2627' ? 'not yet' : '—') + '</span>' : f1(v.annual)}</td><td class="num">${f1(v.tf)}</td></tr>`).join('')}</tbody></table>
      ${r.risk ? `<h2 class="sec">Diagnosis (screen, not a finding)</h2><div class="note"><b style="color:var(--fg)">Risk ${esc(r.risk)}</b>${r.probable_cause ? ' · ' + esc(r.probable_cause) : ''}${r.intervention ? '<br>' + esc(r.intervention) : ''}${r.responsible ? '<br>Responsible: ' + esc(r.responsible) : ''}</div>` : ''}
      ${pairs.length ? `<h2 class="sec">Possible duplicates (${pairs.length})</h2><div class="list">${pairs.map((p) => { const o = p.a === id ? [p.b, p.title_b] : [p.a, p.title_a]; return `<div class="card sc" data-pair="${esc(F.pairKey(p))}"><div class="t">${esc(o[1])}</div><div class="m">${esc(o[0])} · ${esc(F.CATS[p.cat - 1].short)} · ${f0(p.sim)}% similar · ${esc(p.ver.status)}</div></div>`; }).join('')}</div>` : ''}
      <div class="bar" style="margin-top:18px"><a class="btn" href="scheme.html?id=${encodeURIComponent(r.id)}&fy=${L.b}">Full profile in workspace →</a></div>`);
    $('#sheet-in').onclick = (e) => { const c = e.target.closest('[data-pair]'); if (c) openPair(F.pairs().find((p) => F.pairKey(p) === c.dataset.pair)); };
  };

  // ---------- COMPLETE ----------
  const Complete = () => {
    const c = all27(), n = c.length, by = F.groupBy(c, 'cls');
    const cls = F.CLS.map((k) => ({ k, l: by.get(k.k) || [] })).filter((x) => x.l.length);
    const exp = c.filter((v) => v.cls === 'full'), E = F.agg(exp), tg = c.filter((v) => v.cls === 'minor' || v.cls === 'moderate');
    const bands = F.TFB.map((b) => ({ b, l: c.filter((v) => v.tfBand === b.k) }));
    view.innerHTML = `<div class="view">
      <h1 class="vt">Completion FY 2026–27</h1><p class="vs">What it takes to finish each scheme financially by 30 June 2027, and whether its spending record supports it.</p>
      <div class="card"><div class="note">5,618 schemes by completion potential</div>
        <div class="stack">${cls.map(({ k, l }) => `<i style="width:${l.length / n * 100}%;background:var(--${{ ok: 'ok', sky: 'sky', yel: 'yel', amb: 'amb', pur: 'pur', rose: 'rose', slate: 'slate' }[CLS_TONE[k.k]]})" title="${esc(k.label)}: ${f0(l.length)}"></i>`).join('')}</div>
        <div class="list">${cls.map(({ k, l }) => `<div class="card sc" data-comp="${k.k}" style="padding:12px 14px"><div style="display:flex;justify-content:space-between;gap:10px;align-items:center"><div>${tag(k.short, CLS_TONE[k.k])}<div class="t" style="margin-top:6px">${esc(k.label)}</div></div><div style="text-align:right"><div class="bignum num" style="font-size:24px">${f0(l.length)}</div><div class="note">extra ${pkr(F.sum(l, 'addl'))}</div></div></div></div>`).join('')}</div></div>
      <div class="two" style="margin-top:14px">
        <div><h2 class="sec">Expected to complete</h2><div class="grid2">
          <div class="card kpi t-ok" data-go="full"><div class="l"><i></i>Schemes</div><div class="v num">${f0(E.n)}</div><div class="s">fully funded, no execution concern</div></div>
          <div class="card kpi t-ind"><div class="l"><i></i>Their approved cost</div><div class="v num">${f1(E.cost)}<small>PKR M</small></div><div class="s">spent ${pkr(E.exp)}</div></div>
          <div class="card kpi t-acc"><div class="l"><i></i>Allocation 2026-27</div><div class="v num">${f1(E.alloc)}<small>PKR M</small></div><div class="s">covers the remaining ${pkr(E.tf)}</div></div>
          <div class="card kpi t-yel" data-go="targeted"><div class="l"><i></i>Need a top-up</div><div class="v num">${f0(tg.length)}</div><div class="s">minor or moderate · ${pkr(F.sum(tg, 'addl'))}</div></div>
        </div></div>
        <div><h2 class="sec">Throw-forward as % of cost</h2><div class="card hb">${bands.map(({ b, l }) => `<div class="r" data-tf="${b.k}"><div class="h"><span>${esc(b.label)}</span><span>${f0(l.length)}</span></div><div class="tr"><i style="width:${l.length / Math.max(...bands.map((x) => x.l.length)) * 100}%;background:${b.k === 'z' || b.k === 'vl' || b.k === 'l' ? 'var(--ok)' : b.k === 'm' ? 'var(--yel)' : b.k === 'h' ? 'var(--amb)' : 'var(--rose)'}"></i></div></div>`).join('')}</div>
          <p class="note" style="margin-top:8px">Under 50% means more than half the approved cost is spent (financial, not physical, completion).</p></div>
      </div>
      <p class="note" style="margin-top:14px">Thresholds: minor top-up up to 10% of approved cost, moderate up to 25%, substantial up to 50%. Execution concern when finishing needs more than 1.5× the scheme's best year of spending, it spent nothing last year, it is a large new scheme with no history, or it is Red.</p>
    </div>`;
    view.querySelectorAll('[data-comp]').forEach((e) => { e.onclick = () => go('schemes', { comp: e.dataset.comp, sort: 'addl' }); });
    view.querySelectorAll('[data-tf]').forEach((e) => { e.onclick = () => go('schemes', { tf: e.dataset.tf, sort: 'addl' }); });
    const gf = view.querySelector('[data-go="full"]'); if (gf) gf.onclick = () => go('schemes', { comp: 'full' });
    const gt = view.querySelector('[data-go="targeted"]'); if (gt) gt.onclick = () => go('schemes', { comp: 'minor', sort: 'addl' });
  };

  // ---------- BUDGET ----------
  const SHORT = { A: 'Max schemes', B: 'Near-completion', C: 'Investment unlocked', D: 'Sector priority', E: 'Legacy clearance', F: 'Balanced' };
  const toLog = (v) => Math.log10(v), fromLog = (x) => Math.round(Math.pow(10, x) / 10) * 10;
  const Budget = () => {
    view.innerHTML = `<div class="view">
      <h1 class="vt">Budget simulator</h1><p class="vs">Enter extra development money. See how many schemes it can finish financially, and which ones. A scenario, not actual expenditure.</p>
      <div class="two"><div>
        <div class="card"><div class="note">Additional budget</div><div class="bignum num" id="bv"></div>
          <input class="slider" id="bs" type="range" min="${toLog(50)}" max="${toLog(50000)}" step="0.01" aria-label="Additional budget">
          <div class="chips">${[[100, 'PKR 100 M'], [500, 'PKR 500 M'], [1000, 'PKR 1 Bn'], [5000, 'PKR 5 Bn'], [10000, 'PKR 10 Bn']].map(([v, l]) => `<button class="chip" type="button" data-b="${v}">${l}</button>`).join('')}</div>
          <div class="note" style="margin-top:12px">Strategy</div>
          <div class="chips">${F.STRATS.map((s) => `<button class="chip" type="button" data-k="${s.k}">${s.k} · ${SHORT[s.k]}</button>`).join('')}</div>
          <p class="note" id="snote"></p>
          <label class="note" style="display:flex;gap:8px;align-items:center;margin-top:6px"><input type="checkbox" id="feas" ${B.feas ? 'checked' : ''}> Only schemes with no execution concern</label>
        </div>
        <h2 class="sec">All strategies at this budget</h2><div class="card cmp" id="cmp"></div>
      </div><div>
        <div class="grid2" id="res"></div>
        <div class="warn" style="margin-top:12px"><b>Scenario.</b> Throw-forward falls only after money is released, spent and verified.</div>
        <h2 class="sec">Recommended schemes <button class="lnk" type="button" id="bx">Export</button></h2><div class="list" id="bl"></div><div id="bmore"></div>
      </div></div></div>`;
    const draw = () => {
      $('#bv').innerHTML = `PKR ${f0(B.budget)} <small style="font-size:14px;color:var(--mut)">M</small>`; $('#bs').value = toLog(B.budget);
      view.querySelectorAll('[data-b]').forEach((c) => c.classList.toggle('on', +c.dataset.b === B.budget));
      view.querySelectorAll('[data-k]').forEach((c) => c.classList.toggle('on', c.dataset.k === B.k));
      const o = { feasibleOnly: B.feas, fpMin: 0.7, sectors: ['Education', 'Health', 'Roads & Transport', 'Water Supply & Sanitation'], by: 'dept', weight: 'equal' };
      const R = F.STRATS.map((s) => ({ s, r: F.optimize(B.budget, s.k, o, F.DEF) })), cur = R.find((x) => x.s.k === B.k).r;
      $('#snote').textContent = F.STRATS.find((s) => s.k === B.k).note + (B.k === 'D' ? ' Priority: Education, Health, Roads, Water supply.' : '');
      const mx = Math.max(1, ...R.map((x) => x.r.n));
      $('#cmp').innerHTML = R.map(({ s, r }) => `<div class="r ${s.k === B.k ? 'on' : ''}" data-s="${s.k}"><span>${s.k} · ${SHORT[s.k]}</span><div class="tr"><i style="width:${r.n / mx * 100}%"></i></div><b class="num">${f0(r.n)}</b></div>`).join('') + '<p class="note" style="margin:4px 8px 0">Schemes financially completed. Tap a strategy to see its list.</p>';
      $('#res').innerHTML = [['Schemes completed', f0(cur.n), `${f0(cur.conf.low)} with an execution concern`, 'ok'], ['Budget used', f1(cur.used) + '<small>PKR M</small>', `${pkr(cur.left)} left over`, 'acc'],
        ['Investment completed', f1(cur.cost) + '<small>PKR M</small>', 'approved cost of these schemes', 'ind'], ['Throw-forward 30 Jun 2027', f1(cur.tfAfter) + '<small>PKR M</small>', `scenario · was ${pkr(cur.tfBefore)}`, 'pur']]
        .map(([l, v, s, t]) => `<div class="card kpi t-${t}"><div class="l"><i></i>${l}</div><div class="v num">${v}</div><div class="s">${s}</div></div>`).join('');
      B.cur = cur; B.shown = 30; list();
    };
    const list = () => { const l = B.cur.sel; $('#bl').innerHTML = l.length ? l.slice(0, B.shown).map(card).join('') : '<div class="empty">No scheme fits this budget.</div>';
      $('#bmore').innerHTML = l.length > B.shown ? `<button class="more" id="bm">Show more (${f0(l.length - B.shown)} left)</button>` : ''; const m = $('#bm'); if (m) m.onclick = () => { B.shown += 60; list(); }; };
    $('#bs').oninput = (e) => { B.budget = fromLog(+e.target.value); $('#bv').innerHTML = `PKR ${f0(B.budget)} <small style="font-size:14px;color:var(--mut)">M</small>`; };
    $('#bs').onchange = draw;
    view.querySelectorAll('[data-b]').forEach((c) => { c.onclick = () => { B.budget = +c.dataset.b; draw(); }; });
    view.querySelectorAll('[data-k]').forEach((c) => { c.onclick = () => { B.k = c.dataset.k; draw(); }; });
    $('#cmp').onclick = (e) => { const r = e.target.closest('[data-s]'); if (r) { B.k = r.dataset.s; draw(); } };
    $('#feas').onchange = (e) => { B.feas = e.target.checked; draw(); };
    $('#bl').onclick = (e) => { const c = e.target.closest('[data-id]'); if (c) openScheme(c.dataset.id); };
    $('#bx').onclick = () => exportViews(B.cur.sel, `PSDP_recommended_${B.k}_${B.budget}M`, true);
    draw();
  };

  // ---------- INSIGHTS ----------
  const Insights = () => {
    const { qs } = parse(); const tab = qs.get('tab') || 'tf', by = qs.get('by') || 'dept';
    const c = all27(), PR = F.project(c), A = F.agg(c);
    view.innerHTML = `<div class="view"><h1 class="vt">Insights</h1><p class="vs">Where the liability comes from, who carries it, and which schemes may be duplicated.</p>
      <div class="seg" style="margin-bottom:14px">${[['tf', 'Throw-forward'], ['conc', 'Who carries it'], ['dups', 'Duplicates']].map(([k, l]) => `<button type="button" data-t="${k}" class="${tab === k ? 'on' : ''}">${l}</button>`).join('')}</div><div id="ins"></div></div>`;
    view.querySelectorAll('[data-t]').forEach((b) => { b.onclick = () => go('insights', { tab: b.dataset.t }); });
    const box = $('#ins');
    if (tab === 'tf') {
      const Y = F.tfYears(), br = F.bridge();
      box.innerHTML = `<div class="grid2 grid-kpi">${[['Actual today', PR.latest, '30 Jun 2026', 'amb'], ['Projected 30 Jun 2027', PR.projAlloc, 'allocations fully used', 'rose'], ['At last year’s utilisation', PR.projUtil, 'estimate', 'pur'], ['Allocation 2026-27', A.alloc, `${f1(PR.opening / A.alloc)} years to clear`, 'teal']]
        .map(([l, v, s, t]) => `<div class="card kpi t-${t}"><div class="l"><i></i>${l}</div><div class="v num">${f1(v)}<small>PKR M</small></div><div class="s">${s}</div></div>`).join('')}</div>
        <h2 class="sec">How it moved (PKR M)</h2><div class="card wf" id="wf" style="position:relative;overflow-x:auto"></div>
        <h2 class="sec">By year (PKR M)</h2><div class="card" style="overflow-x:auto"><table class="ht"><thead><tr><th></th>${Y.map((y) => `<th>${esc(y.fy.replace('FY ', ''))}</th>`).join('')}</tr></thead><tbody>
          ${[['Schemes', (y) => f0(y.n)], ['Approved cost', (y) => f1(y.cost)], ['Opening throw-forward', (y) => f1(y.opening)], ['Allocation', (y) => f1(y.alloc)], ['Spent in the year', (y) => (y.b === '2627' ? '<span class="mut">not yet</span>' : f1(y.annual))], ['Projected closing', (y) => f1(y.projected)]]
            .map(([l, fn]) => `<tr><td>${l}</td>${Y.map((y) => `<td class="num">${fn(y)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
      const wf = $('#wf'); const W = Math.max(640, wf.clientWidth); const holder = document.createElement('div'); holder.style.minWidth = W + 'px'; wf.appendChild(holder);
      P.waterfall(holder, br.steps.map((s) => ({ ...s, tip: `${s.tip || ''} · PKR ${f1(s.v)} M` })), { h: 280, fmt: f0, aria: 'Throw-forward bridge, PKR million' });
    }
    if (tab === 'conc') {
      const keys = [['dept', 'Department'], ['sector', 'Sector'], ['district', 'District'], ['division', 'Division']];
      const G = Array.from(F.groupBy(c, by)).map(([k, l]) => ({ k, l, tf: F.sum(l, 'tf') })).sort((a, b) => b.tf - a.tf).slice(0, 15), mx = G[0] ? G[0].tf : 1;
      box.innerHTML = `<div class="chips">${keys.map(([k, l]) => `<button class="chip ${by === k ? 'on' : ''}" type="button" data-by="${k}">${l}</button>`).join('')}</div>
        <div class="card hb" style="margin-top:8px">${G.map((g) => `<div class="r" data-g="${esc(g.k)}"><div class="h"><span>${esc(g.k)}</span><span class="num">${f1(g.tf)} · ${pct(g.tf / PR.opening, 1)}</span></div><div class="tr"><i style="width:${g.tf / mx * 100}%;background:linear-gradient(90deg,var(--acc2),var(--acc))"></i></div></div>`).join('')}</div>
        <p class="note" style="margin-top:8px">Throw-forward in PKR M and share of the provincial total (2026-27). Top 15 shown. Tap a bar for its schemes.</p>`;
      box.querySelectorAll('[data-by]').forEach((b) => { b.onclick = () => go('insights', { tab: 'conc', by: b.dataset.by }); });
      box.querySelectorAll('[data-g]').forEach((r) => { r.onclick = () => go('schemes', { [by]: r.dataset.g }); });
    }
    if (tab === 'dups') {
      const all = F.pairs(), n = (k) => all.filter((p) => p.cat === k).length;
      box.innerHTML = `<div class="grid2 grid-kpi">${F.CATS.map((c2, i) => `<div class="card kpi t-${['rose', 'amb', 'yel', 'sky', 'pur'][i]}" data-cat="${c2.k}"><div class="l"><i></i>${esc(c2.short)}</div><div class="v num">${f0(n(c2.k))}</div><div class="s">pairs</div></div>`).join('')}
        <div class="card kpi t-slate"><div class="l"><i></i>Verified duplicates</div><div class="v num">${f0(all.filter((p) => /Confirmed/.test(p.ver.status)).length)}</div><div class="s">only where verification is on record</div></div></div>
        <h2 class="sec" id="dh">Same name, same district</h2><div class="list cols" id="dl"></div>
        <p class="note" style="margin-top:10px">Matching is on scheme names only (the books have no coordinates): every pair is a candidate to verify. Same cost or allocation adds confidence but never confirms a duplicate.</p>`;
      const show = (k) => { $('#dh').textContent = F.CATS[k - 1].label; const l = all.filter((p) => p.cat === k).slice(0, 40);
        $('#dl').innerHTML = l.map((p) => `<div class="card sc" data-pair="${esc(F.pairKey(p))}"><div class="t">${esc(p.title_a)}</div><div class="m" style="margin:4px 0">and</div><div class="t">${esc(p.title_b)}</div>
          <div style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap">${tag(f0(p.sim) + '% similar', 'sky')}${p.same_cost ? tag('same cost', 'amb') : ''}${tag(p.ver.status, /Pending/.test(p.ver.status) ? 'slate' : /Confirmed/.test(p.ver.status) ? 'rose' : 'ok')}</div></div>`).join('') + (all.filter((p) => p.cat === k).length > 40 ? '<a class="more" style="text-align:center;line-height:42px" href="duplicates.html">See all in the workspace →</a>' : ''); };
      box.querySelectorAll('[data-cat]').forEach((e) => { e.onclick = () => show(+e.dataset.cat); });
      $('#dl').onclick = (e) => { const c2 = e.target.closest('[data-pair]'); if (c2) openPair(all.find((p) => F.pairKey(p) === c2.dataset.pair)); };
      show(1);
    }
  };
  const openPair = (p) => {
    if (!p) return; const A = p.va, Bv = p.vb;
    const row = (l, fn) => `<tr><td>${l}</td><td>${A ? fn(A) : '—'}</td><td>${Bv ? fn(Bv) : '—'}</td></tr>`;
    openSheet(`<div class="hd"><div><div class="note">${esc(F.CATS[p.cat - 1].label)} · ${f0(p.sim)}% similar</div><h3>Compare candidates</h3></div><button class="ibtn x" data-close aria-label="Close">${svg('x')}</button></div>
      <table class="ht"><thead><tr><th></th><th style="text-align:left">Scheme A</th><th style="text-align:left">Scheme B</th></tr></thead><tbody>
      ${row('PSDP ID', (v) => esc(v.id))}${row('Name', (v) => esc(v.title))}${row('District', (v) => esc(v.district))}${row('Department', (v) => esc(v.dept))}${row('Year', (v) => esc(v.fy))}
      ${row('Cost (PKR M)', (v) => f1(v.cost))}${row('Allocation (PKR M)', (v) => f1(v.alloc))}${row('Spent (PKR M)', (v) => f1(v.exp))}</tbody></table>
      <p class="note" style="margin-top:10px">Words only in A: <b style="color:var(--rose)">${esc(p.only_a.join(' ') || '—')}</b> · only in B: <b style="color:var(--ok)">${esc(p.only_b.join(' ') || '—')}</b></p>
      <label class="field" style="margin-top:12px"><span>Verification status</span><select id="pv">${F.VER.map((x) => `<option ${x === p.ver.status ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select></label>
      <div class="bar"><span class="note">Saved on this device.</span><span class="sp"></span><button class="btn pri" type="button" id="pvs">Save</button></div>`);
    $('#pvs').onclick = () => { F.setVer(p, $('#pv').value, ''); closeSheet(); toast('Verification status saved'); if (parse().path === 'insights') Insights(); };
  };

  // ---------- export ----------
  const exportViews = (l, name, ranked) => {
    const H = [...(ranked ? ['Rank'] : []), 'PSDP ID', 'Scheme Name', 'Financial Year', 'Department', 'Sector', 'Subsector', 'District', 'Division', 'Scheme Type', 'Initiation Year', 'Approved Cost (PKR M)', 'Allocation (PKR M)', 'Cumulative Expenditure (PKR M)', 'Expenditure to', 'Financial Progress (%)', 'Throw-Forward (PKR M)', 'Throw-Forward (%)', 'Additional Funding Required (PKR M)', 'Completion Potential', 'Status'];
    const rows = l.map((v, i) => [...(ranked ? [i + 1] : []), v.id, v.title, v.fy, v.dept, v.sector, v.subsector, v.district, v.division, v.type, v.initFy, v.cost, v.alloc, v.exp, v.expTo, v.fp == null ? null : +(v.fp * 100).toFixed(1), v.tf, v.tfPct == null ? null : +v.tfPct.toFixed(1), v.addl, v.cls ? F.CLS_BY[v.cls].label : '', v.status]);
    if (window.XLSX) { const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([H, ...rows]), 'Schemes'); XLSX.writeFile(wb, name + '.xlsx'); }
    else { const q = (x) => { const s = x == null ? '' : String(x); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + [H, ...rows].map((r) => r.map(q).join(',')).join('\n')], { type: 'text/csv' })); a.download = name + '.csv'; a.click(); }
    toast(`Exported ${f0(l.length)} schemes`);
  };

  // ---------- theme, install, offline ----------
  $('#theme').onclick = () => { const light = !document.documentElement.classList.contains('light'); document.documentElement.classList.toggle('light', light); document.documentElement.classList.toggle('dark', !light);
    try { localStorage.setItem('psdp-theme', light ? 'light' : 'dark'); } catch (e) { /* ignore */ } document.querySelector('meta[name=theme-color]').content = light ? '#F5F6F8' : '#061D16'; };
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.MSStream;
  let deferred = null; const inst = $('#install');
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; if (!standalone) inst.classList.add('show'); });
  if (ios && !standalone) inst.classList.add('show');
  inst.onclick = async () => {
    if (deferred) { deferred.prompt(); const r = await deferred.userChoice; deferred = null; if (r.outcome === 'accepted') { inst.classList.remove('show'); toast('PSDP Pulse installed'); } return; }
    openSheet(`<div class="hd"><h3>Install PSDP Pulse</h3><button class="ibtn x" data-close aria-label="Close">${svg('x')}</button></div>
      <div class="list"><div class="card"><b>iPhone / iPad (Safari)</b><p class="note">Tap the <b>Share</b> button (square with an arrow), scroll, tap <b>Add to Home Screen</b>, then <b>Add</b>.</p></div>
      <div class="card"><b>Android (Chrome)</b><p class="note">Tap the <b>⋮</b> menu, then <b>Install app</b> (or <b>Add to Home screen</b>).</p></div>
      <div class="card"><b>Windows / Mac (Chrome or Edge)</b><p class="note">Click the <b>install</b> icon at the right of the address bar, or the browser menu → <b>Install PSDP Pulse</b>.</p></div></div>
      <p class="note" style="margin-top:12px">Once installed it opens full-screen with its own icon and works offline.</p>`);
  };
  window.addEventListener('appinstalled', () => inst.classList.remove('show'));
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('sw.js').then((reg) => {
      reg.addEventListener('updatefound', () => { const w = reg.installing; if (!w) return; w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) toast('A new version is ready. <button class="btn pri" style="height:30px" onclick="location.reload()">Update</button>', 0); }); });
    }).catch(() => { /* offline support unavailable: the app still works online */ });
  }
  window.addEventListener('offline', () => toast('You are offline. PSDP Pulse keeps working with the saved books.'));
  window.addEventListener('online', () => toast('Back online'));

  route();
})();
