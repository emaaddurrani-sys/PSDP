// PSDP Pulse shell: theme (dark / light / system), top navigation with a gliding indicator, group menus,
// mobile bottom navigation, the Ctrl/Cmd+K command palette, the Pulse Intelligence Island and the signature green dot.
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- theme ---------- */
  const mq = matchMedia('(prefers-color-scheme: light)');
  const pref = () => { try { return localStorage.getItem('psdp-theme') || 'dark'; } catch (e) { return 'dark'; } };
  const resolve = (p) => (p === 'system' ? (mq.matches ? 'light' : 'dark') : p);
  const apply = (p, animate) => {
    const t = resolve(p);
    if (animate && !reduce) { root.classList.add('theme-anim'); clearTimeout(apply.t); apply.t = setTimeout(() => root.classList.remove('theme-anim'), 480); }
    root.classList.toggle('light', t === 'light'); root.classList.toggle('dark', t !== 'light');
    const m = $('meta[name="theme-color"]'); if (m) m.content = t === 'light' ? '#F5F6F8' : '#061D16';
    $$('.pg-theme-menu button').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.theme === p)));
    const ib = $('#pg-theme-btn'); if (ib) ib.innerHTML = ICON[t === 'light' ? 'sun' : 'moon'];
    document.dispatchEvent(new CustomEvent('pg:theme', { detail: t }));
  };
  const setPref = (p) => { try { localStorage.setItem('psdp-theme', p); } catch (e) {} apply(p, true); };
  mq.addEventListener && mq.addEventListener('change', () => { if (pref() === 'system') apply('system', true); });
  window.addEventListener('storage', (e) => { if (e.key === 'psdp-theme') apply(pref(), true); });
  const ICON = {
    sun: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
    moon: '<svg viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>',
    sys: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/></svg>'
  };

  /* ---------- the green dot: pulses on load, FY change, refresh or simulation completion ---------- */
  const beat = () => { if (reduce) return; $$('.pg-dot').forEach((d) => { d.classList.remove('beat'); void d.offsetWidth; d.classList.add('beat'); }); };
  window.PulseDot = { beat };
  document.addEventListener('pg:simulated', beat);

  const ready = (fn) => (document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', fn) : fn());
  ready(() => {
    const top = $('.pg-top'); if (!top) return;
    // old in-header theme toggles hand over to the shell
    $$('#theme-toggle').forEach((b) => b.replaceWith(b.cloneNode(true)));

    /* theme menu */
    const tbtn = $('#pg-theme-btn'), tmenu = $('.pg-theme-menu');
    tbtn.addEventListener('click', (e) => { e.stopPropagation(); const o = !tmenu.classList.contains('open'); closeAll(); tmenu.classList.toggle('open', o); tbtn.setAttribute('aria-expanded', String(o)); });
    tmenu.addEventListener('click', (e) => { const b = e.target.closest('button[data-theme]'); if (b) { setPref(b.dataset.theme); tmenu.classList.remove('open'); tbtn.setAttribute('aria-expanded', 'false'); } });
    apply(pref(), false);

    /* gliding indicator */
    const nav = $('.pg-nav'), ind = $('.pg-ind'), tabs = $$('.pg-tab', nav);
    const active = tabs.find((t) => t.classList.contains('on'));
    const glide = (t) => { if (!t) { ind.style.opacity = '0'; return; } const nr = nav.getBoundingClientRect(), tr = t.getBoundingClientRect(); ind.style.left = (tr.left - nr.left) + 'px'; ind.style.width = tr.width + 'px'; ind.style.opacity = '1'; };
    const settle = () => glide(tabs.find((t) => t.getAttribute('aria-expanded') === 'true') || active);
    requestAnimationFrame(() => { ind.style.transition = 'none'; settle(); void ind.offsetWidth; ind.style.transition = ''; });
    window.addEventListener('resize', settle); document.fonts && document.fonts.ready.then(settle);
    tabs.forEach((t) => { t.addEventListener('mouseenter', () => glide(t)); t.addEventListener('focus', () => glide(t)); });
    nav.addEventListener('mouseleave', settle);

    /* group menus */
    const closeAll = () => { $$('.pg-menu.open').forEach((m) => m.classList.remove('open')); tabs.forEach((t) => t.setAttribute('aria-expanded', 'false'));
      $$('.pg-theme-menu.open').forEach((m) => m.classList.remove('open')); $$('.pg-sheet.open').forEach((m) => m.classList.remove('open')); $$('.pg-bottom button').forEach((b) => b.classList.toggle('on', b.dataset.on === '1')); settle(); };
    let hoverT;
    tabs.forEach((t) => {
      const menu = document.getElementById(t.getAttribute('aria-controls')); if (!menu) return;
      const open = () => { clearTimeout(hoverT); if (menu.classList.contains('open')) return; closeAll(); menu.classList.add('open'); t.setAttribute('aria-expanded', 'true'); glide(t); };
      t.addEventListener('click', (e) => { e.stopPropagation(); menu.classList.contains('open') ? closeAll() : open(); });
      t.parentElement.addEventListener('mouseenter', () => { if (matchMedia('(hover: hover)').matches) hoverT = setTimeout(open, 120); });
      t.parentElement.addEventListener('mouseleave', () => { clearTimeout(hoverT); if (matchMedia('(hover: hover)').matches) hoverT = setTimeout(() => { if (!t.parentElement.matches(':hover')) closeAll(); }, 180); });
      t.addEventListener('keydown', (e) => { if (e.key === 'ArrowDown') { e.preventDefault(); open(); const a = $('a', menu); a && a.focus(); } });
      menu.addEventListener('keydown', (e) => {
        const items = $$('a', menu), i = items.indexOf(document.activeElement);
        if (e.key === 'ArrowDown') { e.preventDefault(); (items[i + 1] || items[0]).focus(); }
        if (e.key === 'ArrowUp') { e.preventDefault(); (items[i - 1] || items[items.length - 1]).focus(); }
        if (e.key === 'Escape') { closeAll(); t.focus(); }
      });
    });
    document.addEventListener('click', (e) => { if (!e.target.closest('.pg-menu, .pg-theme-menu, .pg-sheet, .pg-bottom')) closeAll(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeAll(); });

    /* mobile bottom navigation: same groups as the top bar */
    const bottom = document.createElement('nav'); bottom.className = 'pg-bottom pg-glass-3'; bottom.setAttribute('aria-label', 'Sections');
    tabs.forEach((t, i) => {
      const b = document.createElement('button'); b.type = 'button'; b.dataset.on = t.classList.contains('on') ? '1' : '0'; b.classList.toggle('on', b.dataset.on === '1');
      b.innerHTML = t.dataset.icon + '<span>' + t.textContent.trim() + '</span>'; b.setAttribute('aria-label', t.textContent.trim());
      const src = document.getElementById(t.getAttribute('aria-controls'));
      if (!src) { b.addEventListener('click', () => { location.href = t.getAttribute('href'); }); bottom.appendChild(b); return; }
      const sheet = document.createElement('div'); sheet.className = 'pg-sheet pg-glass-3'; sheet.innerHTML = src.innerHTML;
      document.body.appendChild(sheet);
      b.addEventListener('click', (e) => { e.stopPropagation(); const o = !sheet.classList.contains('open'); closeAll(); sheet.classList.toggle('open', o); b.classList.toggle('on', o || b.dataset.on === '1'); });
      bottom.appendChild(b);
    });
    document.body.appendChild(bottom);

    /* ---------- side panel: slides in from the left, or stays pinned beside the page ---------- */
    const side = document.createElement('aside'); side.id = 'pg-side'; side.className = 'pg-side pg-glass-3'; side.setAttribute('aria-label', 'All pages');
    let sh = `<div class="pg-side-head"><a class="pg-brand" href="summary.html"><img src="brand/pulse-emblem-128.png" alt="" width="34" height="34"><span class="pg-word"><b>PSDP</b><i>Pulse</i><span class="pg-dot" aria-hidden="true"></span></span></a>
      <button type="button" class="pg-ib pg-pin" aria-pressed="false" title="Keep the side panel open"><svg viewBox="0 0 24 24"><path d="M9 4h6l-1 6 3 3H7l3-3zM12 16v5"/></svg></button>
      <button type="button" class="pg-ib pg-x" aria-label="Close the side panel"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>
      <p class="pg-side-tag">Balochistan · Development Intelligence</p><nav class="pg-side-nav">`;
    $$('.pg-menu').forEach((m) => { sh += m.innerHTML; });
    const atlas = tabs.find((t) => !t.getAttribute('aria-controls'));
    if (atlas) sh += `<h6>Balochistan development atlas</h6><a href="${atlas.getAttribute('href')}" data-nav="atlas"><span class="ic">${atlas.dataset.icon}</span><b>Development Atlas</b><span>Districts on the map, with money and risk</span></a>`;
    sh += `</nav><div class="pg-side-foot"><span>Appearance</span><div class="pg-seg" role="radiogroup" aria-label="Appearance">
      <button type="button" role="radio" data-theme="dark">Dark</button><button type="button" role="radio" data-theme="light">Light</button><button type="button" role="radio" data-theme="system">Device</button></div></div>`;
    side.innerHTML = sh; document.body.appendChild(side);
    const sideScrim = document.createElement('div'); sideScrim.className = 'pg-side-scrim'; document.body.appendChild(sideScrim);
    const sbtn = $('#pg-side-btn');
    const wide = () => matchMedia('(min-width: 1024px)').matches;
    const pinned = () => { try { return localStorage.getItem('psdp-side') === 'pinned'; } catch (e) { return false; } };
    const segMark = () => $$('.pg-seg button', side).forEach((b) => b.setAttribute('aria-checked', String(b.dataset.theme === pref())));
    const setSide = (open, focus) => {
      side.classList.toggle('open', open); sideScrim.classList.toggle('open', open && !root.classList.contains('pg-pinned'));
      sbtn && sbtn.setAttribute('aria-expanded', String(open)); side.inert = !open; segMark();
      if (open && focus) { const a = $('a[aria-current="page"]', side) || $('a', side); a && a.focus({ preventScroll: true }); }
    };
    const setPin = (on) => {
      try { localStorage.setItem('psdp-side', on ? 'pinned' : ''); } catch (e) {}
      root.classList.toggle('pg-pinned', on && wide()); $('.pg-pin', side).setAttribute('aria-pressed', String(on));
      setSide(on && wide(), false); requestAnimationFrame(settle);
    };
    sbtn && sbtn.addEventListener('click', (e) => { e.stopPropagation(); if (root.classList.contains('pg-pinned')) { setPin(false); setSide(false); } else setSide(!side.classList.contains('open'), true); });
    $('.pg-x', side).addEventListener('click', () => { if (root.classList.contains('pg-pinned')) setPin(false); setSide(false); sbtn && sbtn.focus(); });
    $('.pg-pin', side).addEventListener('click', () => setPin(!root.classList.contains('pg-pinned')));
    $('.pg-seg', side).addEventListener('click', (e) => { const b = e.target.closest('button[data-theme]'); if (b) { setPref(b.dataset.theme); segMark(); } });
    sideScrim.addEventListener('click', () => setSide(false));
    side.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !root.classList.contains('pg-pinned')) { setSide(false); sbtn && sbtn.focus(); } });
    document.addEventListener('keydown', (e) => { if (e.key === '[' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && !e.ctrlKey && !e.metaKey) { e.preventDefault(); sbtn && sbtn.click(); } });
    window.addEventListener('resize', () => { const on = pinned() && wide(); if (on !== root.classList.contains('pg-pinned')) { root.classList.toggle('pg-pinned', on); setSide(on); } });
    document.addEventListener('pg:theme', segMark);
    side.inert = true;
    if (pinned() && wide()) { root.classList.add('pg-pinned', 'pg-noanim'); $('.pg-pin', side).setAttribute('aria-pressed', 'true'); setSide(true); requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('pg-noanim'))); }

    /* inside app.html the page is chosen by the address (#dcc, #compare); mark the matching link everywhere */
    if (/app\.html$/.test(location.pathname)) {
      const markHash = () => {
        const h = location.hash || '#dcc';
        $$('a[href^="app.html#"]').forEach((a) => { const on = a.getAttribute('href') === 'app.html' + h; if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
      };
      markHash(); window.addEventListener('hashchange', markHash); window.addEventListener('popstate', markHash);
    }

    /* ---------- command palette ---------- */
    const scrim = document.createElement('div'); scrim.className = 'pg-scrim'; scrim.setAttribute('role', 'dialog'); scrim.setAttribute('aria-modal', 'true'); scrim.setAttribute('aria-label', 'Search PSDP Pulse');
    scrim.innerHTML = `<div class="pg-pal pg-glass-3"><div class="s"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>
      <input type="search" placeholder="Search pages, schemes, districts, departments…" aria-label="Search" autocomplete="off" spellcheck="false"></div><ul role="listbox"></ul>
      <footer><span>↑ ↓ to move</span><span>Enter to open</span><span>Esc to close</span></footer></div>`;
    document.body.appendChild(scrim);
    const inp = $('input', scrim), list = $('ul', scrim);
    const pages = $$('.pg-menu a').map((a) => ({ k: 'Pages', t: $('b', a).textContent, s: $('span', a) ? $('span', a).textContent : '', go: a.href, ic: '↗' }));
    const actions = [
      { k: 'Actions', t: 'Switch to dark theme', s: 'Emerald Glass', go: () => setPref('dark'), ic: '◐' },
      { k: 'Actions', t: 'Switch to light theme', s: 'Pearl Glass', go: () => setPref('light'), ic: '◑' },
      { k: 'Actions', t: 'Follow the system appearance', s: 'Theme', go: () => setPref('system'), ic: '◎' },
      { k: 'Actions', t: 'Open the PSDP Pulse app', s: 'Installable app', go: 'pulse.html', ic: '▣' }
    ];
    let data = null;
    const loadData = () => {
      if (data || !window.FIN) return data || [];
      try {
        const c = FIN.cur(Object.assign(FIN.getF(), { dept: '', sector: '', sub: '', division: '', district: '', group: '', comp: '', tf: '', q: '' }));
        const uniq = (k) => Array.from(new Set(c.map((v) => v[k]).filter(Boolean))).sort();
        data = [].concat(
          uniq('district').map((d) => ({ k: 'Districts', t: d, s: c.filter((v) => v.district === d).length + ' schemes', go: 'schemes.html?district=' + encodeURIComponent(d), ic: '⌖' })),
          uniq('dept').map((d) => ({ k: 'Departments', t: d, s: c.filter((v) => v.dept === d).length + ' schemes', go: 'schemes.html?dept=' + encodeURIComponent(d), ic: '▤' })),
          c.map((v) => ({ k: 'Schemes', t: v.title, s: v.id + ' · ' + v.district, go: 'scheme.html?id=' + encodeURIComponent(v.id), ic: '#', q: (v.id + ' ' + v.title + ' ' + v.district + ' ' + v.dept).toLowerCase() })));
      } catch (e) { data = []; }
      return data;
    };
    let rows = [], sel = 0;
    const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const render = () => {
      const q = inp.value.trim().toLowerCase(), w = q.split(/\s+/).filter(Boolean);
      const hit = (r) => w.every((x) => (r.q || (r.t + ' ' + r.s).toLowerCase()).includes(x));
      const lim = { Pages: 8, Actions: 4, Districts: 6, Departments: 6, Schemes: 12 };
      const all = q ? pages.concat(actions, loadData()) : pages.concat(actions);
      const by = {}; all.filter(hit).forEach((r) => { (by[r.k] = by[r.k] || []).length < lim[r.k] && by[r.k].push(r); });
      rows = []; let html = '';
      Object.keys(by).forEach((k) => { html += `<li class="h" role="presentation">${k}</li>`; by[k].forEach((r) => { html += `<li class="i" role="option" data-i="${rows.length}"><i>${r.ic}</i><span class="t">${esc(r.t)}</span><small>${esc(r.s)}</small></li>`; rows.push(r); }); });
      list.innerHTML = html || `<li class="empty">Nothing matches “${esc(inp.value)}”. Try a scheme ID, district or department.</li>`;
      sel = Math.min(sel, Math.max(0, rows.length - 1)); mark();
    };
    const mark = () => $$('li.i', list).forEach((li) => { const on = Number(li.dataset.i) === sel; li.setAttribute('aria-selected', String(on)); if (on) li.scrollIntoView({ block: 'nearest' }); });
    const run = (r) => { if (!r) return; close(); typeof r.go === 'function' ? r.go() : (location.href = r.go); };
    let lastFocus;
    const open = () => { lastFocus = document.activeElement; closeAll(); scrim.classList.add('open'); inp.value = ''; sel = 0; render(); setTimeout(() => inp.focus(), 30); };
    const close = () => { scrim.classList.remove('open'); lastFocus && lastFocus.focus && lastFocus.focus(); };
    inp.addEventListener('input', () => { sel = 0; render(); });
    inp.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(rows.length - 1, sel + 1); mark(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(0, sel - 1); mark(); }
      else if (e.key === 'Enter') { e.preventDefault(); run(rows[sel]); }
      else if (e.key === 'Escape') { e.preventDefault(); close(); }
      else if (e.key === 'Tab') e.preventDefault();
    });
    list.addEventListener('click', (e) => { const li = e.target.closest('li.i'); if (li) run(rows[Number(li.dataset.i)]); });
    scrim.addEventListener('click', (e) => { if (e.target === scrim) close(); });
    window.addEventListener('keydown', (e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); e.stopImmediatePropagation(); scrim.classList.contains('open') ? close() : open(); } }, true);
    $$('[data-pg-search]').forEach((b) => b.addEventListener('click', open));
    window.PulsePalette = { open, close };

    /* ---------- Pulse Intelligence Island ---------- */
    if (window.FIN && window.FUI && !document.body.dataset.noIsland) {
      const isl = document.createElement('div'); isl.className = 'pg-island pg-glass-3'; isl.setAttribute('role', 'status'); isl.setAttribute('aria-live', 'polite');
      document.body.appendChild(isl);
      const draw = () => {
        try {
          const f = FIN.getF(), c = FIN.cur(f), P = FIN.project(c), n = c.length;
          const scope = [f.district, f.dept, f.sector].filter(Boolean)[0] || 'All of Balochistan';
          isl.innerHTML = `<span class="pg-dot"></span><span class="lbl">${esc(scope)}</span><span class="sep"></span><span class="lbl">Schemes</span><b>${FUI.f0(n)}</b><span class="sep"></span><span class="lbl">Throw-forward</span><b>${FUI.money(P.latest)}</b><a href="#" data-pg-search>Search <span style="opacity:.6;font-weight:500">⌘K</span></a>`;
          $('a', isl).addEventListener('click', (e) => { e.preventDefault(); open(); });
        } catch (e) { isl.remove(); }
      };
      draw(); FIN.onF(() => { draw(); beat(); }); FUI.onUnit && FUI.onUnit(draw);
      let lastY = scrollY; addEventListener('scroll', () => { const y = scrollY; isl.classList.toggle('hide', y > lastY + 4 && y > 300); if (y < lastY - 4) isl.classList.remove('hide'); lastY = y; }, { passive: true });
    }
    setTimeout(beat, 350);
  });
})();
