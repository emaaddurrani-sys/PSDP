// Executive Overview opening (Pulse Glass). Reads every figure from the FIN engine; nothing here is typed in by hand.
(() => {
  if (!window.FIN || !window.FUI) return;
  const { $, f0, esc } = FUI;
  const B = (b) => FIN.FY[b];
  const unitSfx = () => (FUI.unit === 'B' ? 'Bn' : 'M');
  const amt = (m) => (m == null ? '–' : `<span class="u">PKR</span>${FUI.money(m, { bare: true })}<span class="u">${unitSfx()}</span>`);
  const pc = (x, d = 1) => (x == null || !isFinite(x) ? '–' : (x * 100).toFixed(d) + '%');
  const delta = (a, b) => (b ? a / b - 1 : null);
  const deltaHtml = (d) => (d == null ? '' : `<span class="ov-delta ${d >= 0 ? 'up' : 'dn'}">${d >= 0 ? '▲' : '▼'} ${pc(Math.abs(d))}</span>`);
  const reg = (t, l, sub, o) => FUI.openRegister(t, sub || '', l, o || {});

  // FY selector in the hero card drives the shared filter, like the filter bar does
  const sel = $('#ov-fy');
  sel.innerHTML = FIN.FYS.map((y) => `<option value="${y.b}">${y.long}</option>`).join('');
  sel.addEventListener('change', () => FIN.setF({ fy: [sel.value] }));

  const spark = (svg, vals, tone) => {
    if (!svg) return; const w = 160, h = 46, p = 4; const mx = Math.max(...vals), mn = Math.min(...vals) * 0.92; const r = mx - mn || 1;
    const pts = vals.map((v, i) => [p + (i * (w - 2 * p)) / Math.max(1, vals.length - 1), h - p - ((v - mn) / r) * (h - 2 * p)]);
    const d = pts.map((q, i) => {
      if (!i) return `M${q[0]},${q[1]}`; const o = pts[i - 1], cx = (o[0] + q[0]) / 2; return `C${cx},${o[1]} ${cx},${q[1]} ${q[0]},${q[1]}`;
    }).join(' ');
    const id = 'sg' + Math.random().toString(36).slice(2, 7);
    svg.innerHTML = `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${tone}" stop-opacity=".38"/><stop offset="1" stop-color="${tone}" stop-opacity="0"/></linearGradient></defs>
      <path d="${d} L${pts[pts.length - 1][0]},${h} L${pts[0][0]},${h} Z" fill="url(#${id})"/><path d="${d}" fill="none" stroke="${tone}" stroke-width="2" stroke-linecap="round"/>
      <circle cx="${pts[pts.length - 1][0]}" cy="${pts[pts.length - 1][1]}" r="3" fill="${tone}"/>`;
  };
  const ring = (frac) => {
    const r = 21, c = 2 * Math.PI * r, f = Math.max(0, Math.min(1, frac || 0));
    return `<svg class="ov-ring" viewBox="0 0 54 54" aria-hidden="true"><circle cx="27" cy="27" r="${r}" fill="none" stroke="var(--pg-hair)" stroke-width="5"/>
      <circle cx="27" cy="27" r="${r}" fill="none" stroke="var(--pg-sapphire)" stroke-width="5" stroke-linecap="round" stroke-dasharray="${(c * f).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 27 27)"/>
      <text x="27" y="31" text-anchor="middle">${Math.round(f * 100)}%</text></svg>`;
  };
  const css = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();

  const TONE = { full: '--pg-brand', minor: '--pg-sapphire', moderate: '--pg-teal', substantial: '--pg-amber', unlikely: '--pg-coral', nodata: '--pg-faint' };

  const trend = (Y) => {
    const box = $('#ov-trend'); const W = Math.max(320, box.clientWidth), H = Math.max(220, box.clientHeight || 260);
    const L = 64, R = 18, T = 14, Bt = 30, iw = W - L - R, ih = H - T - Bt;
    const S = [['cost', '--pg-sapphire', 'Approved cost'], ['exp', '--pg-brand', 'Expenditure'], ['opening', '--pg-champagne', 'Throw-forward']];
    const mx = Math.max(...Y.flatMap((y) => S.map(([k]) => y[k] || 0))) * 1.08 || 1;
    const step = Math.pow(10, Math.floor(Math.log10(mx / 4))); const tick = [1, 2, 2.5, 5, 10].map((m) => m * step).find((t) => mx / t <= 5) || step * 10;
    const x = (i) => L + (Y.length === 1 ? iw / 2 : (i * iw) / (Y.length - 1)), y = (v) => T + ih - (v / mx) * ih;
    let g = '';
    for (let t = 0; t <= mx; t += tick) g += `<line x1="${L}" x2="${W - R}" y1="${y(t)}" y2="${y(t)}" class="gl"/><text x="${L - 10}" y="${y(t) + 4}" text-anchor="end" class="ax">${FUI.money(t, { bare: true }).replace(/\.0+$/, '')} ${unitSfx()}</text>`;
    Y.forEach((yy, i) => { g += `<text x="${x(i)}" y="${H - 8}" text-anchor="middle" class="ax">${yy.fy.replace('FY ', '')}</text>`; });
    const path = (k) => Y.map((yy, i) => { const p = [x(i), y(yy[k] || 0)]; if (!i) return `M${p}`; const o = [x(i - 1), y(Y[i - 1][k] || 0)], cx = (o[0] + p[0]) / 2; return `C${cx},${o[1]} ${cx},${p[1]} ${p}`; }).join(' ');
    let a = '', l = '', pts = '';
    S.forEach(([k, c], si) => {
      const col = css(c); const d = path(k);
      a += `<defs><linearGradient id="ovg${si}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${col}" stop-opacity=".32"/><stop offset="1" stop-color="${col}" stop-opacity=".02"/></linearGradient></defs>
        <path d="${d} L${x(Y.length - 1)},${T + ih} L${x(0)},${T + ih} Z" fill="url(#ovg${si})"/>`;
      l += `<path d="${d}" fill="none" stroke="${col}" stroke-width="2.4" stroke-linecap="round"/>`;
      Y.forEach((yy, i) => { pts += `<circle cx="${x(i)}" cy="${y(yy[k] || 0)}" r="${i === Y.length - 1 ? 5 : 3.5}" fill="var(--pg-bg)" stroke="${col}" stroke-width="2.2"/>`; });
    });
    let hit = ''; Y.forEach((yy, i) => { hit += `<rect x="${x(i) - iw / Y.length / 2}" y="${T}" width="${iw / Y.length}" height="${ih}" fill="transparent" data-i="${i}"/>`; });
    box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Portfolio trend by PSDP book">${g}${a}${l}<line class="cur" x1="0" x2="0" y1="${T}" y2="${T + ih}" style="opacity:0"/>${pts}${hit}</svg><div class="ov-tip" role="status"></div>`;
    const svg = box.firstChild, tip = box.lastChild, cur = svg.querySelector('.cur');
    svg.addEventListener('mousemove', (e) => {
      const r = e.target.closest('rect[data-i]'); if (!r) return; const i = Number(r.dataset.i), yy = Y[i];
      cur.setAttribute('x1', x(i)); cur.setAttribute('x2', x(i)); cur.style.opacity = 1;
      tip.innerHTML = `<b>${esc(yy.fy)}</b>` + S.map(([k, c, lab]) => `<span><i style="background:var(${c})"></i>${lab}<em>${FUI.money(yy[k])}</em></span>`).join('') + `<span><i style="background:transparent"></i>Schemes<em>${f0(yy.n)}</em></span>`;
      tip.style.left = Math.min(W - 230, Math.max(0, x(i) + 14)) + 'px'; tip.style.top = '12px'; tip.style.opacity = 1;
    });
    svg.addEventListener('mouseleave', () => { cur.style.opacity = 0; tip.style.opacity = 0; });
  };

  const donut = (c) => {
    const by = FIN.CLS.map((k) => ({ k, l: c.filter((v) => v.cls === k.k) })).filter((o) => o.l.length);
    const n = c.length || 1, r = 62, C = 2 * Math.PI * r; let off = 0, segs = '';
    by.forEach((o) => { const len = (o.l.length / n) * C; segs += `<circle cx="80" cy="80" r="${r}" fill="none" stroke="var(${TONE[o.k.k]})" stroke-width="20" stroke-dasharray="${Math.max(0, len - 1.5).toFixed(2)} ${C.toFixed(2)}" stroke-dashoffset="${(-off).toFixed(2)}" transform="rotate(-90 80 80)"><title>${esc(o.k.short)}: ${f0(o.l.length)}</title></circle>`; off += len; });
    $('#ov-donut').innerHTML = `<svg viewBox="0 0 160 160" role="img" aria-label="Completion outlook">${segs}</svg><div class="ov-dc"><b>${f0(c.length)}</b><span>Schemes</span></div>`;
    $('#ov-dl').innerHTML = by.map((o, i) => `<li><button type="button" data-i="${i}"><i style="background:var(${TONE[o.k.k]})"></i><span>${esc(o.k.short)}</span><b>${f0(o.l.length)}</b><em>${pc(o.l.length / n)}</em></button></li>`).join('');
    $('#ov-dl').onclick = (e) => { const b = e.target.closest('button[data-i]'); if (b) { const o = by[Number(b.dataset.i)]; reg(o.k.label, o.l, '', { show: ['clsL'], sort: ['addl', 'asc'] }); } };
  };



  // ---- Completion and funding by source (GoB / FPA)
  const fund = (c) => {
    const full = c.filter((v) => v.cls === 'full'), gob = c.filter((v) => v.gobDone), wait = gob.filter((v) => v.cls !== 'full');
    const FPAX = [{ k: 'cFpa', title: 'FPA cost', money: true, w: 110, get: (v) => v.costFpa }, { k: 'aFpa', title: 'FPA allocation 26-27', money: true, w: 120, get: (v) => v.allocFpa },
      { k: 'gNeed', title: 'GoB still needed', money: true, w: 110, get: (v) => v.gobAddl }, { k: 'fNeed', title: 'FPA still needed', money: true, w: 110, get: (v) => v.fpaAddl }];
    const S = {
      full: [f0(full.length), `GoB and FPA shares both covered · ${pc(c.length ? full.length / c.length : 0)} of schemes`, () => reg('Expected to complete by 30 Jun 2027 (GoB + FPA fully funded)', full, '', { extra: FPAX })],
      gob: [f0(gob.length), `${f0(full.length)} fully funded + ${f0(wait.length)} with donor funds still to come`, () => reg('No GoB liability left after 2026-27', gob, 'GoB share fully funded', { extra: FPAX })],
      wait: [f0(wait.length), `FPA still needed ${FUI.money(FIN.sum(wait, 'fpaAddl'))} · not counted as completing`, () => reg('GoB share funded, waiting on donor (FPA) funds', wait, 'The foreign-funded share still has money to pay', { extra: FPAX, sort: ['addl', 'desc'] })]
    };
    document.querySelectorAll('.ov-fs').forEach((e) => { const d = S[e.dataset.f]; e.querySelector('[data-v]').textContent = d[0]; e.querySelector('[data-s]').textContent = d[1]; e.onclick = d[2]; });
    const sum = (k) => FIN.sum(c, k), fpaOf = (k) => c.reduce((s, v) => s + (v.hasFpa ? v[k] || 0 : 0), 0);
    const rows = [
      ['Approved cost', sum('cost') - sum('costFpa'), sum('costFpa')],
      ['Expenditure to 30 Jun 2026', sum('exp') - fpaOf('expFpa'), fpaOf('expFpa')],
      ['Allocation 2026–27', sum('alloc') - sum('allocFpa'), sum('allocFpa')],
      ['Still needed after 2026–27', sum('gobAddl'), sum('fpaAddl')]
    ];
    $('#ov-fbars').innerHTML = `<div class="ov-fleg"><span style="--c:var(--pg-brand)">GoB</span><span style="--c:var(--pg-sapphire)">FPA (foreign assistance)</span></div>` + rows.map(([l, g, f]) => {
      const t = g + f || 1;
      return `<div class="ov-fb"><div class="ov-fbh"><span>${l}</span><b>${amt(g + f)}</b></div><div class="ov-fbt" role="img" aria-label="${l}: GoB ${FUI.money(g)}, FPA ${FUI.money(f)}"><i style="width:${(g / t * 100).toFixed(2)}%;background:var(--pg-brand)"></i><i style="width:${(f / t * 100).toFixed(2)}%;background:var(--pg-sapphire)"></i></div>
        <div class="ov-fbv"><span>GoB ${FUI.money(g)} · ${pc(g / t)}</span><span>FPA ${FUI.money(f)} · ${pc(f / t)}</span></div></div>`;
    }).join('');
  };

  const draw = () => {
    const f = FIN.getF(); const b = f.fy.slice().sort().pop(); sel.value = b;
    const Y = FIN.tfYears({ ...f, fy: FIN.DEF.fy }); const yi = Y.findIndex((y) => y.b === b), cY = Y[yi], pY = Y[yi - 1];
    const prevLab = pY ? `vs ${pY.fy}` : 'first book in the series';
    $('#ov-port').innerHTML = amt(cY.cost); $('#ov-port-d').outerHTML = `<span id="ov-port-d">${deltaHtml(pY ? delta(cY.cost, pY.cost) : null)}</span>`; $('#ov-port-s').textContent = `${prevLab} · ${f0(cY.n)} schemes`;
    const vs = FIN.views({ ...f, fy: [b] }); const c = FIN.cur(f);
    const K = (k) => document.querySelector(`.ov-kpi[data-k="${k}"]`);
    const set = (k, lab, val, sub, spk, tone) => { const e = K(k); e.querySelector('[data-l]').textContent = lab; e.querySelector('[data-v]').innerHTML = val; e.querySelector('[data-s]').innerHTML = sub; if (spk) spark(e.querySelector('[data-spark]'), spk, css(tone)); };
    set('alloc', `Allocation (${B(b).long})`, amt(cY.alloc), `${deltaHtml(pY ? delta(cY.alloc, pY.alloc) : null)} <span>${prevLab}</span>`, Y.map((y) => y.alloc), '--pg-brand');
    set('exp', `Expenditure to ${B(b).expTo}`, amt(cY.exp), `<span>financial progress, not physical</span>`, Y.map((y) => y.exp), '--pg-sapphire');
    K('exp').querySelector('.ov-ring') ? (K('exp').querySelector('.ov-ring').outerHTML = ring(cY.cost ? cY.exp / cY.cost : 0)) : K('exp').insertAdjacentHTML('beforeend', ring(cY.cost ? cY.exp / cY.cost : 0));
    set('tf', `Throw-forward at ${B(b).expTo}`, amt(cY.opening), `<span>${pc(cY.cost ? cY.opening / cY.cost : 0)} of portfolio</span>`, Y.map((y) => y.opening), '--pg-amber');
    const full = c.filter((v) => v.cls === 'full');
    const gob = c.filter((v) => v.gobDone), wait = gob.filter((v) => v.cls !== 'full');
    set('done', 'Expected to complete by 30 Jun 2027', f0(full.length), `<span>FY 2026–27 · of ${f0(c.length)} schemes · ${f0(gob.length)} with no GoB liability left; ${f0(wait.length)} of these await donor (FPA) funds</span>`, null);
    const bar = FIN.CLS.map((k) => ({ k, n: c.filter((v) => v.cls === k.k).length })).filter((o) => o.n);
    const done = K('done'); const sp = done.querySelector('[data-spark]');
    sp.outerHTML = `<span class="ov-stack" data-spark>${bar.map((o) => `<i style="flex:${o.n};background:var(${TONE[o.k.k]})" title="${esc(o.k.short)}: ${f0(o.n)}"></i>`).join('')}</span>`;
    K('alloc').onclick = () => reg(`Allocation, ${B(b).long}`, vs, '', { sort: ['alloc', 'desc'] });
    K('exp').onclick = () => reg(`Expenditure to ${B(b).expTo}`, vs, '', { sort: ['exp', 'desc'] });
    K('tf').onclick = () => { location.href = 'throwforward.html'; };
    K('done').onclick = () => reg('Schemes expected to complete in FY 2026-27', full, '', { show: ['clsL'] });

    trend(Y); donut(c); fund(c);
    const YT = { emerald: '--pg-brand', purple: '--pg-teal', sky: '--pg-sapphire', indigo: '--pg-sapphire', yellow: '--pg-amber', amber: '--pg-champagne', rose: '--pg-coral', slate: '--pg-faint' };
    const fy = FIN.finishYears(c);
    FUI.hbars($('#ov-years'), fy.map((o) => ({ label: o.c.short, value: o.l.length, right: `${f0(o.l.length)} schemes · ${FUI.money(o.a.tf)} remaining`,
      go: () => reg(`Expected to finish: ${o.c.label}`, o.l, o.c.note, { sort: ['tf', 'asc'] }), segs: [{ v: o.l.length, color: `var(${YT[o.c.tone]})`, name: o.c.label }] })));

    const o1 = FIN.optimize(1000, 'A', { feasibleOnly: true }, f);
    $('#ov-studio').innerHTML = `An extra PKR 1 Bn, spent on the cheapest completions first, would finish <b>${f0(o1.n)}</b> schemes.`;
    const prob = c.filter((v) => v.problematic);
    const u = FIN.latest(FIN.views(f)); const lt = u.filter((v) => v.tfPct != null && v.tfPct >= 0 && v.tfPct < 50);
    const ids = new Set(c.map((v) => v.id)); const pairs = FIN.DC.pairs.filter((p) => p.cat < 5 && (ids.has(p.a) || ids.has(p.b)));
    const dupIds = new Set(pairs.map((p) => p.b)); const dup = c.filter((v) => dupIds.has(v.id));
    const pri = c.filter((v) => v.cls === 'minor' || v.cls === 'moderate');
    const D = {
      prob: [f0(prob.length), () => reg('Problematic schemes (Red/Orange)', prob, '', { show: ['risk'], sort: ['tf', 'desc'] })],
      dup: [f0(dup.length), () => reg('Potential duplicate schemes (later ID of each workbook pair)', dup, 'Candidates to verify, not confirmed duplicates.')],
      lt50: [f0(lt.length), () => reg('Schemes with less than 50% throw-forward', lt, 'Cheapest to finish first', { sort: ['addl', 'asc'] })],
      pri: [amt(FIN.sum(pri, 'addl')), () => reg('Priority completions: minor or moderate top-up', pri, '', { sort: ['addl', 'asc'], show: ['clsL'] })]
    };
    document.querySelectorAll('.ov-dg').forEach((e) => { const d = D[e.dataset.d]; e.querySelector('[data-v]').innerHTML = d[0]; e.onclick = d[1]; });
  };
  let rt; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(draw, 160); });
  document.addEventListener('pg:theme', () => setTimeout(draw, 460));
  FIN.onF(draw); FUI.onUnit(draw); draw();
})();
