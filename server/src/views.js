// Server-rendered pages for signing in and managing users, in the Pulse Emerald style.
'use strict';

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const TZ = process.env.TZ_DISPLAY || 'Asia/Karachi';
const when = (ms) => ms ? new Intl.DateTimeFormat('en-GB', { timeZone: TZ, day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(ms)) : '—';

function shell({ title, body, wide = false, user = null, csrf = '', active = '' }) {
  const nav = user ? `
    <nav class="au-nav" aria-label="Account">
      <a href="/summary.html">Dashboard</a>
      ${user.role === 'admin' ? `<a href="/admin/users"${active === 'users' ? ' aria-current="page"' : ''}>Users</a><a href="/admin/activity"${active === 'activity' ? ' aria-current="page"' : ''}>Activity</a>` : ''}
      <a href="/account/password"${active === 'password' ? ' aria-current="page"' : ''}>Change password</a>
      <form method="post" action="/logout"><input type="hidden" name="_csrf" value="${esc(csrf)}"><button type="submit">Sign out</button></form>
    </nav>` : '';
  return `<!doctype html>
<html lang="en" class="dark">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>${esc(title)} · PSDP Pulse</title>
<link rel="icon" href="/favicon.ico">
<link rel="stylesheet" href="/_auth/auth.css">
<script src="/_auth/theme.js"></script>
</head>
<body>
<header class="au-top">
  <a class="au-brand" href="/summary.html"><img src="/brand/pulse-emblem-128.png" alt="" width="34" height="34"><span>PSDP <b>Pulse</b></span><i class="au-dot" aria-hidden="true"></i></a>
  ${nav}
</header>
<main class="${wide ? 'au-wide' : 'au-narrow'}">
${body}
</main>
<footer class="au-foot">Planning &amp; Development Department, Government of Balochistan · for authorised users only</footer>
<script src="/_auth/admin.js"></script>
</body>
</html>`;
}

const alertBox = (msg, kind = 'err') => msg ? `<p class="au-alert au-${kind}" role="${kind === 'err' ? 'alert' : 'status'}">${esc(msg)}</p>` : '';

function login({ error = '', username = '', next = '/summary.html', csrf, notice = '' }) {
  return shell({ title: 'Sign in', body: `
  <section class="au-card">
    <h1>Sign in</h1>
    <p class="au-lead">The Balochistan PSDP dashboard is open to authorised users only.</p>
    ${alertBox(notice, 'ok')}${alertBox(error)}
    <form method="post" action="/login" class="au-form" autocomplete="on">
      <input type="hidden" name="_csrf" value="${esc(csrf)}">
      <input type="hidden" name="next" value="${esc(next)}">
      <label>Username<input name="username" value="${esc(username)}" autocomplete="username" autocapitalize="none" spellcheck="false" required autofocus></label>
      <label>Password<input name="password" type="password" autocomplete="current-password" required></label>
      <button class="au-btn" type="submit">Sign in</button>
    </form>
    <p class="au-help">Forgot your password? Ask the administrator to reset it.</p>
  </section>` });
}

function changePassword({ user, csrf, error = '', forced = false, minLen }) {
  return shell({ title: 'Change password', user: forced ? null : user, csrf, active: 'password', body: `
  <section class="au-card">
    <h1>${forced ? 'Choose your own password' : 'Change password'}</h1>
    <p class="au-lead">${forced ? `Welcome, ${esc(user.name)}. Replace the temporary password before you continue.` : `Signed in as ${esc(user.username)}.`}</p>
    ${alertBox(error)}
    <form method="post" action="/account/password" class="au-form">
      <input type="hidden" name="_csrf" value="${esc(csrf)}">
      <input type="text" name="username" value="${esc(user.username)}" autocomplete="username" hidden>
      <label>${forced ? 'Temporary password' : 'Current password'}<input name="current" type="password" autocomplete="current-password" required></label>
      <label>New password<input name="password" type="password" autocomplete="new-password" minlength="${minLen}" required></label>
      <label>Repeat new password<input name="confirm" type="password" autocomplete="new-password" minlength="${minLen}" required></label>
      <p class="au-hint">At least ${minLen} characters, with letters and numbers. A short sentence works well.</p>
      <button class="au-btn" type="submit">Save password</button>
    </form>
    ${forced ? `<form method="post" action="/logout" class="au-inline"><input type="hidden" name="_csrf" value="${esc(csrf)}"><button class="au-link" type="submit">Sign out</button></form>` : ''}
  </section>` });
}

function shareBox({ site, username, name, password, reset }) {
  const msg = `PSDP Pulse dashboard\n${site}\nUsername: ${username}\nTemporary password: ${password}\nYou will be asked to choose your own password when you first sign in.`;
  return `
  <section class="au-card au-share" aria-live="polite">
    <h2>${reset ? 'New temporary password' : 'User created'} for ${esc(name)}</h2>
    <p class="au-lead">This password is shown only once. Send it to ${esc(name)} through a different channel from the username, for example the link and username by email and the password by phone or WhatsApp.</p>
    <dl class="au-creds">
      <dt>Sign-in address</dt><dd>${esc(site)}</dd>
      <dt>Username</dt><dd><code>${esc(username)}</code></dd>
      <dt>Temporary password</dt><dd><code class="au-pw">${esc(password)}</code></dd>
    </dl>
    <textarea class="au-msg" id="au-msg" readonly rows="5" aria-label="Message to share">${esc(msg)}</textarea>
    <div class="au-row"><button class="au-btn" type="button" data-copy="#au-msg">Copy message</button><button class="au-btn au-ghost" type="button" data-copy-text="${esc(password)}">Copy password only</button></div>
  </section>`;
}

function users({ user, csrf, list, error = '', notice = '', share = null, site }) {
  const status = (u) => !u.active ? '<span class="au-tag au-off">Disabled</span>'
    : (u.locked_until && u.locked_until > Date.now()) ? '<span class="au-tag au-warn">Paused after failed sign-ins</span>'
    : u.must_change ? '<span class="au-tag au-wait">Has not set a password yet</span>' : '<span class="au-tag au-on">Active</span>';
  const act = (u) => {
    if (u.role === 'admin') return u.id === user.id ? '<a class="au-link" href="/account/password">Change your password</a>' : '';
    const f = (path, label, cls = '', confirm = '') => `<form method="post" action="/admin/users/${u.id}/${path}"${confirm ? ` data-confirm="${esc(confirm)}"` : ''}><input type="hidden" name="_csrf" value="${esc(csrf)}"><button class="au-mini ${cls}" type="submit">${label}</button></form>`;
    return f('reset', 'Reset password', '', `Give ${u.name} a new temporary password? Their current password stops working and they are signed out.`)
      + (u.active ? f('disable', 'Disable', '', `Disable ${u.name}? They are signed out and cannot sign in until you enable them.`) : f('enable', 'Enable'))
      + f('delete', 'Delete', 'au-danger', `Delete ${u.name} permanently? This cannot be undone.`);
  };
  const rows = list.map((u) => `<tr><td><b>${esc(u.name)}</b></td><td><code>${esc(u.username)}</code></td><td>${u.role === 'admin' ? 'Administrator' : 'Read only'}</td><td>${status(u)}</td><td>${when(u.last_login)}</td><td class="au-acts">${act(u)}</td></tr>`).join('');
  const viewers = list.filter((u) => u.role === 'viewer').length;
  return shell({ title: 'Users', user, csrf, wide: true, active: 'users', body: `
  ${alertBox(error)}${alertBox(notice, 'ok')}
  ${share ? shareBox({ site, ...share }) : ''}
  <section class="au-card">
    <h1>Add a user</h1>
    <p class="au-lead">New users get read-only access to the whole dashboard. They cannot change data, settings or other accounts.</p>
    <form method="post" action="/admin/users" class="au-form au-grid">
      <input type="hidden" name="_csrf" value="${esc(csrf)}">
      <label>Full name<input name="name" required maxlength="80" placeholder="e.g. Ayesha Khan"></label>
      <label>Username<input name="username" required pattern="[A-Za-z0-9._@\\-]{3,64}" autocapitalize="none" spellcheck="false" placeholder="e.g. ayesha.khan or her email"></label>
      <button class="au-btn" type="submit">Create user and password</button>
    </form>
  </section>
  <section class="au-card">
    <h2>Users <span class="au-count">${viewers} read-only</span></h2>
    <div class="au-tablewrap"><table class="au-table">
      <thead><tr><th>Name</th><th>Username</th><th>Access</th><th>Status</th><th>Last sign-in</th><th><span class="au-sr">Actions</span></th></tr></thead>
      <tbody>${rows}</tbody>
    </table></div>
  </section>` });
}

const ACTIONS = { login: 'Signed in', login_failed: 'Failed sign-in', login_locked: 'Sign-in refused: paused', login_disabled: 'Sign-in refused: disabled', logout: 'Signed out',
  password_changed: 'Changed own password', user_created: 'Created user', password_reset: 'Reset password', user_disabled: 'Disabled user', user_enabled: 'Enabled user', user_deleted: 'Deleted user', admin_created: 'Created administrator' };

function activity({ user, csrf, rows }) {
  const tr = rows.map((r) => `<tr><td>${when(r.at)}</td><td>${esc(r.username || '—')}</td><td>${esc(ACTIONS[r.action] || r.action)}</td><td>${esc(r.detail || '')}</td><td><code>${esc(r.ip || '')}</code></td></tr>`).join('');
  return shell({ title: 'Activity', user, csrf, wide: true, active: 'activity', body: `
  <section class="au-card">
    <h1>Activity</h1>
    <p class="au-lead">The last 300 sign-ins and account changes, newest first (Pakistan time).</p>
    <div class="au-tablewrap"><table class="au-table">
      <thead><tr><th>When</th><th>User</th><th>What happened</th><th>Detail</th><th>IP address</th></tr></thead>
      <tbody>${tr || '<tr><td colspan="5">Nothing recorded yet.</td></tr>'}</tbody>
    </table></div>
  </section>` });
}

function message({ title, text, user = null, csrf = '' }) {
  return shell({ title, user, csrf, body: `<section class="au-card"><h1>${esc(title)}</h1><p class="au-lead">${esc(text)}</p><p><a class="au-btn" href="/summary.html">Go to the dashboard</a></p></section>` });
}

module.exports = { login, changePassword, users, activity, message, esc };
