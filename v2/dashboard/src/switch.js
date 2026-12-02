// Dashboard | App switch. On dashboard pages it sits in the top header (or floats bottom-left where there is no
// header); in the app (pulse.html) it sits in the app's top bar. Each side opens the matching screen on the other.
(() => {
  const inApp = /pulse\.html$/.test(location.pathname);
  const qs = new URLSearchParams(location.search);
  const page = location.pathname.split('/').pop() || 'summary.html';
  const toApp = () => {
    const m = {
      'summary.html': '#/home', 'schemes.html': '#/schemes?group=', 'problematic.html': '#/schemes?group=problematic', 'legacy.html': '#/schemes?group=legacy',
      'projects.html': '#/schemes?group=', 'completion.html': '#/complete', 'optimize.html': '#/budget', 'throwforward.html': '#/insights?tab=tf',
      'duplicates.html': '#/insights?tab=dups', 'departments.html': '#/insights?tab=conc', 'insights.html': '#/insights?tab=tf'
    };
    if (page === 'scheme.html' && qs.get('id')) return 'pulse.html#/scheme/' + encodeURIComponent(qs.get('id'));
    return 'pulse.html' + (m[page] || '#/home');
  };
  const toDash = () => {
    const h = location.hash.replace(/^#\/?/, ''); const [p, q] = h.split('?'); const sp = new URLSearchParams(q || '');
    if (p.startsWith('scheme/')) return 'scheme.html?id=' + p.slice(7);
    if (p === 'schemes') return sp.get('group') === 'problematic' ? 'problematic.html' : sp.get('group') === 'legacy' ? 'legacy.html' : 'schemes.html';
    if (p === 'complete') return 'completion.html';
    if (p === 'budget') return 'optimize.html';
    if (p === 'insights') return { dups: 'duplicates.html', conc: 'departments.html' }[sp.get('tab')] || 'throwforward.html';
    return 'summary.html';
  };
  const css = `.vsw{display:inline-flex;align-items:center;gap:2px;padding:3px;border-radius:12px;border:1px solid var(--color-border-line,var(--line,#26473A));background:var(--color-panel,var(--panel,#0C2A22));font:600 12px/1 Inter,ui-sans-serif,system-ui,sans-serif;white-space:nowrap}
  .vsw>a,.vsw>span{display:inline-flex;align-items:center;gap:6px;height:30px;padding:0 11px;border-radius:9px;color:var(--color-fg-muted,var(--mut,#A7C5B8));text-decoration:none;transition:all .15s}
  .vsw>a:hover{color:var(--color-fg,var(--fg,#F7F4EA));background:color-mix(in srgb,#46D9A0 12%,transparent)}
  .vsw>.on,.vsw>.on *{color:#04150F}
  html.light .vsw>.on,html.light .vsw>.on *{color:#fff}
  .vsw>.on{background:linear-gradient(135deg,#46D9A0,#2FBF87);box-shadow:0 6px 16px -8px #46D9A0}
  html.light .vsw>.on{background:linear-gradient(135deg,#13A673,#087D58)}
  .vsw svg{width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
  .vsw-float{position:fixed;left:16px;bottom:16px;z-index:60;box-shadow:0 12px 30px -12px rgb(0 0 0 / .6)}
  @media (max-width:520px){.vsw .t{display:none}.vsw>a,.vsw>span{padding:0 9px}}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const DASH = '<svg viewBox="0 0 24 24"><path d="M4 5h16v14H4zM4 9h16M9 9v10"/></svg>', APP = '<svg viewBox="0 0 24 24"><path d="M8 3h8a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zm3 15h2"/></svg>';
  const el = document.createElement('div'); el.className = 'vsw'; el.setAttribute('role', 'group'); el.setAttribute('aria-label', 'Switch between dashboard and app');
  const draw = () => {
    el.innerHTML = inApp
      ? `<a href="${toDash()}" title="Open this view in the full dashboard">${DASH}<span class="t">Dashboard</span></a><span class="on" aria-current="true">${APP}<span class="t">App</span></span>`
      : `<span class="on" aria-current="true">${DASH}<span class="t">Dashboard</span></span><a href="${toApp()}" title="Open this view in the PSDP Pulse app">${APP}<span class="t">App</span></a>`;
  };
  draw();
  if (inApp) { window.addEventListener('hashchange', draw); const t = document.getElementById('theme'); if (t) t.before(el); else document.body.appendChild(el); return; }
  const slot = document.getElementById('pg-switch-slot'); if (slot) { slot.appendChild(el); return; }
  const hdr = document.querySelector('header[data-purpose="top-header"]');
  const tgl = hdr && hdr.querySelector('#theme-toggle');
  if (tgl) tgl.before(el); else { el.classList.add('vsw-float'); document.body.appendChild(el); }
})();
