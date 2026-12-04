// Adds the signed-in user's account menu (name, change password, manage users, sign out) to the dashboard's top bar.
(function () {
  if (window.top !== window) return; // frames inside the app page use the parent's menu
  fetch('/_me', { credentials: 'same-origin', headers: { Accept: 'application/json' } })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (me) { if (me) build(me); })
    .catch(function () {});

  function el(tag, attrs, text) {
    var n = document.createElement(tag);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (text != null) n.textContent = text;
    return n;
  }

  function build(me) {
    var css = el('style');
    css.textContent =
      '.pp-acct{position:relative;display:inline-flex}' +
      '.pp-acct-btn{width:34px;height:34px;border-radius:99px;border:1px solid var(--pg-hair,rgba(167,197,184,.2));background:var(--pg-surface-2,#193D32);color:var(--pg-text,#F7F4EA);font:600 13px/1 var(--pg-sans,system-ui);cursor:pointer;display:grid;place-items:center}' +
      '.pp-acct-btn:focus-visible{outline:2px solid var(--pg-accent,#DCC58C);outline-offset:2px}' +
      '.pp-acct-menu{position:absolute;right:0;top:calc(100% + 8px);min-width:230px;background:var(--pg-glass-solid,#0E2B22);border:1px solid var(--pg-hair,rgba(167,197,184,.2));border-radius:14px;box-shadow:0 20px 40px -20px rgba(0,0,0,.6);padding:8px;z-index:9999;display:none}' +
      '.pp-acct.open .pp-acct-menu{display:block}' +
      '.pp-acct-who{padding:8px 10px 10px;border-bottom:1px solid var(--pg-hair,rgba(167,197,184,.2));margin-bottom:6px}' +
      '.pp-acct-who b{display:block;color:var(--pg-text,#F7F4EA);font:600 14px var(--pg-sans,system-ui)}' +
      '.pp-acct-who span{color:var(--pg-faint,#7E9C8F);font:13px var(--pg-sans,system-ui)}' +
      '.pp-acct-menu a,.pp-acct-menu button{display:block;width:100%;text-align:left;padding:9px 10px;border-radius:9px;border:0;background:none;color:var(--pg-text,#F7F4EA);font:14px var(--pg-sans,system-ui);text-decoration:none;cursor:pointer}' +
      '.pp-acct-menu a:hover,.pp-acct-menu button:hover{background:var(--pg-surface-2,#193D32)}' +
      '.pp-acct-float{position:fixed;left:16px;bottom:16px;z-index:9999}' +
      '.pp-acct-float .pp-acct-menu{top:auto;bottom:calc(100% + 8px);left:0;right:auto}';
    document.head.appendChild(css);

    var initials = me.name.split(/\s+/).filter(Boolean).slice(0, 2).map(function (w) { return w[0].toUpperCase(); }).join('') || '?';
    var wrap = el('div', { class: 'pp-acct' });
    var btn = el('button', { type: 'button', class: 'pp-acct-btn', 'aria-haspopup': 'true', 'aria-expanded': 'false', 'aria-label': 'Account: ' + me.name, title: me.name }, initials);
    var menu = el('div', { class: 'pp-acct-menu', role: 'menu' });
    var who = el('div', { class: 'pp-acct-who' });
    who.appendChild(el('b', {}, me.name));
    who.appendChild(el('span', {}, me.username + ' · ' + (me.role === 'admin' ? 'Administrator' : 'Read-only access')));
    menu.appendChild(who);
    if (me.role === 'admin') {
      menu.appendChild(el('a', { href: '/admin/users', role: 'menuitem' }, 'Manage users'));
      menu.appendChild(el('a', { href: '/admin/activity', role: 'menuitem' }, 'Activity'));
    }
    menu.appendChild(el('a', { href: '/account/password', role: 'menuitem' }, 'Change password'));
    var f = el('form', { method: 'post', action: '/logout' });
    f.appendChild(el('input', { type: 'hidden', name: '_csrf', value: me.csrf }));
    f.appendChild(el('button', { type: 'submit', role: 'menuitem' }, 'Sign out'));
    menu.appendChild(f);
    wrap.appendChild(btn); wrap.appendChild(menu);

    var tools = document.querySelector('.pg-tools');
    if (tools) tools.appendChild(wrap); else { wrap.classList.add('pp-acct-float'); document.body.appendChild(wrap); }

    var set = function (open) { wrap.classList.toggle('open', open); btn.setAttribute('aria-expanded', String(open)); };
    btn.addEventListener('click', function (e) { e.stopPropagation(); set(!wrap.classList.contains('open')); });
    document.addEventListener('click', function (e) { if (!wrap.contains(e.target)) set(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') set(false); });
  }
})();
