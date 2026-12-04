// End-to-end test of the login server over real HTTP: node test/e2e.js
'use strict';
const os = require('os');
const fs = require('fs');
const path = require('path');
const { open } = require('../src/db');
const { createApp } = require('../src/app');

let pass = 0, fail = 0;
const ok = (cond, name) => { if (cond) { pass++; console.log('  ok   ' + name); } else { fail++; console.log('  FAIL ' + name); } };

class Client {
  constructor(base) { this.base = base; this.jar = {}; }
  cookie() { return Object.entries(this.jar).map(([k, v]) => `${k}=${v}`).join('; '); }
  async req(method, url, { form, html = true, headers = {} } = {}) {
    const h = { Accept: html ? 'text/html' : '*/*', Cookie: this.cookie(), ...headers };
    let body;
    if (form) { body = new URLSearchParams(form).toString(); h['Content-Type'] = 'application/x-www-form-urlencoded'; }
    const r = await fetch(this.base + url, { method, headers: h, body, redirect: 'manual' });
    for (const c of r.headers.getSetCookie()) {
      const [kv] = c.split(';'); const i = kv.indexOf('=');
      const k = kv.slice(0, i), v = kv.slice(i + 1);
      if (!v || /expires=Thu, 01 Jan 1970/i.test(c)) delete this.jar[k]; else this.jar[k] = v;
    }
    r.text_ = await r.text();
    return r;
  }
  get(u, o) { return this.req('GET', u, o); }
  post(u, form, o = {}) { return this.req('POST', u, { form, ...o }); }
  async login(username, password) {
    const g = await this.get('/login');
    const csrf = (g.text_.match(/name="_csrf" value="([^"]+)"/) || [])[1];
    return this.post('/login', { _csrf: csrf, username, password, next: '/summary.html' });
  }
  async csrf() { const r = await this.get('/_me', { html: false }); return r.status === 200 ? JSON.parse(r.text_).csrf : ''; }
}

(async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pulse-'));
  const db = open(path.join(dir, 't.db'));
  const dashboardDir = path.resolve(__dirname, '..', '..', 'dashboard');
  const { app, users } = createApp({ db, dashboardDir, secret: 'test-secret-'.repeat(4), secureCookies: false, trustProxy: false });
  const server = app.listen(0);
  const base = `http://127.0.0.1:${server.address().port}`;

  console.log('Signed out');
  const anon = new Client(base);
  let r = await anon.get('/summary.html');
  ok(r.status === 302 && r.headers.get('location').startsWith('/login?next=%2Fsummary.html'), 'dashboard page redirects to sign-in');
  for (const u of ['/data/bundle.js', '/src/fin.js', '/data/register.json', '/app.html', '/_me', '/admin/users']) {
    r = await anon.get(u, { html: false });
    ok(r.status === 401, `${u} is refused (401) without sign-in`);
  }
  r = await anon.get('/login');
  ok(r.status === 200 && /Sign in/.test(r.text_) && r.headers.get('content-security-policy'), 'sign-in page loads with a strict content policy');
  ok((await anon.get('/brand/pulse-emblem-128.png', { html: false })).status === 200, 'brand mark is public (needed on the sign-in page)');
  r = await anon.get('/sw.js', { html: false });
  ok(r.status === 200 && /unregister/.test(r.text_), 'old offline cache is replaced by a clean-up worker');
  r = await anon.login('nobody', 'whatever123');
  ok(r.status === 401 && /Wrong username or password/.test(r.text_), 'unknown user gets the same message as a wrong password');
  r = await anon.post('/login', { _csrf: 'forged', username: 'x', password: 'y' });
  ok(r.status === 400, 'sign-in without the form token is refused');

  console.log('Administrator');
  const { password: adminTemp } = users.create({ username: 'emaad', name: 'Emaad Durrani', role: 'admin' });
  const adm = new Client(base);
  r = await adm.login('emaad', adminTemp);
  ok(r.status === 302 && r.headers.get('location') === '/account/password', 'first sign-in goes straight to "choose your own password"');
  r = await adm.get('/summary.html');
  ok(r.status === 302 && r.headers.get('location') === '/account/password', 'dashboard stays locked until the temporary password is replaced');
  let tok = await adm.csrf();
  ok(tok === '', 'account details withheld until the password is set');
  const pwPage = await adm.get('/account/password');
  tok = (pwPage.text_.match(/name="_csrf" value="([^"]+)"/) || [])[1];
  r = await adm.post('/account/password', { _csrf: tok, current: adminTemp, password: 'short1', confirm: 'short1' });
  ok(r.status === 400 && /at least 10/.test(r.text_), 'short password rejected');
  r = await adm.post('/account/password', { _csrf: tok, current: adminTemp, password: 'Quetta river 2027', confirm: 'Quetta river 2028' });
  ok(r.status === 400 && /do not match/.test(r.text_), 'mismatched passwords rejected');
  r = await adm.post('/account/password', { _csrf: tok, current: 'wrong-current-1', password: 'Quetta river 2027', confirm: 'Quetta river 2027' });
  ok(r.status === 400 && /current password is wrong/.test(r.text_), 'wrong temporary password rejected');
  r = await adm.post('/account/password', { _csrf: tok, current: adminTemp, password: 'Quetta river 2027', confirm: 'Quetta river 2027' });
  ok(r.status === 200 && /Password saved/.test(r.text_), 'administrator sets own password');
  r = await adm.get('/summary.html');
  ok(r.status === 200 && r.text_.includes('/_auth/account.js') && r.headers.get('cache-control') === 'no-store', 'dashboard opens, with the account menu and no caching of pages');
  r = await adm.get('/data/bundle.js', { html: false });
  ok(r.status === 200 && /private/.test(r.headers.get('cache-control')), 'data files load, marked private');
  for (const u of ['/pagegen/glass.py', '/bundle-data.py', '/local-preview.html', '/%2e%2e/server/package.json', '/..%2fserver%2fdata%2ft.db']) {
    r = await adm.get(u, { html: false });
    ok(r.status === 404 || r.status === 400, `${u} is not served (${r.status})`);
  }
  for (const u of ['/schemes.html', '/scheme.html', '/app.html', '/cc.html', '/completion.html']) ok((await adm.get(u)).status === 200, `${u} opens`);

  console.log('Adding a read-only user');
  tok = await adm.csrf();
  r = await adm.post('/admin/users', { _csrf: tok, name: 'Ayesha Khan', username: 'ayesha.khan' });
  const viewerTemp = (r.text_.match(/class="au-pw">([^<]+)</) || [])[1];
  ok(r.status === 200 && /^[A-Za-z0-9]{4}-[A-Za-z0-9]{4}-[A-Za-z0-9]{4}$/.test(viewerTemp || ''), 'admin creates user and sees a temporary password once');
  ok(/Copy message/.test(r.text_) && r.text_.includes('Username: ayesha.khan'), 'ready-to-share message is shown');
  r = await adm.post('/admin/users', { _csrf: tok, name: 'Dup', username: 'AYESHA.KHAN' });
  ok(r.status === 400 && /already taken/.test(r.text_), 'duplicate username refused (any letter case)');
  r = await adm.post('/admin/users', { name: 'No token', username: 'notoken' });
  ok(r.status === 403, 'admin form without its token refused');
  r = await adm.post('/admin/users', { _csrf: tok, name: 'Cross', username: 'crosssite' }, { headers: { Origin: 'https://evil.example' } });
  ok(r.status === 403, 'cross-site form post refused');
  ok(!users.find('crosssite') && !users.find('notoken'), 'refused requests created nothing');
  ok(users.find('ayesha.khan').pass_hash.startsWith('$2'), 'password stored only as a bcrypt hash');

  console.log('Read-only user');
  const vw = new Client(base);
  r = await vw.login('ayesha.khan', viewerTemp);
  ok(r.headers.get('location') === '/account/password', 'user must choose a password first');
  let vp = await vw.get('/account/password');
  let vt = (vp.text_.match(/name="_csrf" value="([^"]+)"/) || [])[1];
  r = await vw.post('/account/password', { _csrf: vt, current: viewerTemp, password: 'ayesha.khan 2027x', confirm: 'ayesha.khan 2027x' });
  ok(r.status === 400 && /username/.test(r.text_), 'password containing the username rejected');
  r = await vw.post('/account/password', { _csrf: vt, current: viewerTemp, password: 'Green valley 41', confirm: 'Green valley 41' });
  ok(r.status === 200, 'user sets own password');
  ok((await vw.get('/summary.html')).status === 200, 'user can open the dashboard');
  r = await vw.get('/admin/users');
  ok(r.status === 403 && /read-only/.test(r.text_), 'user cannot open user management');
  vt = await vw.csrf();
  r = await vw.post('/admin/users', { _csrf: vt, name: 'Sneaky', username: 'sneaky' });
  ok(r.status === 403 && !users.find('sneaky'), 'user cannot create accounts');
  r = await vw.post(`/admin/users/${users.find('emaad').id}/reset`, { _csrf: vt });
  ok(r.status === 403, 'user cannot reset the administrator');
  ok(JSON.parse((await vw.get('/_me', { html: false })).text_).role === 'viewer', 'account menu reports read-only access');

  console.log('Administrator controls');
  const vid = users.find('ayesha.khan').id;
  tok = await adm.csrf();
  r = await adm.post(`/admin/users/${users.find('emaad').id}/disable`, { _csrf: tok });
  ok(r.status === 400 && users.find('emaad').active === 1, 'administrator account cannot be disabled from the page');
  r = await adm.post(`/admin/users/${vid}/disable`, { _csrf: tok });
  ok(/is disabled/.test(r.text_), 'admin disables user');
  r = await vw.get('/summary.html');
  ok(r.status === 302 && /login/.test(r.headers.get('location')), 'disabled user is signed out at once');
  r = await vw.login('ayesha.khan', 'Green valley 41');
  ok(r.status === 401 && /disabled/.test(r.text_), 'disabled user cannot sign in');
  await adm.post(`/admin/users/${vid}/enable`, { _csrf: tok });
  r = await vw.login('ayesha.khan', 'Green valley 41');
  ok(r.status === 302 && r.headers.get('location') === '/summary.html', 're-enabled user signs in normally');
  r = await adm.post(`/admin/users/${vid}/reset`, { _csrf: tok });
  const resetPw = (r.text_.match(/class="au-pw">([^<]+)</) || [])[1];
  ok(!!resetPw && /New temporary password/.test(r.text_), 'admin resets password and gets a new temporary one');
  ok((await vw.get('/summary.html')).status === 302, 'reset signs the user out');
  ok((await vw.login('ayesha.khan', 'Green valley 41')).status === 401, 'old password stops working');
  ok((await vw.login('ayesha.khan', resetPw)).headers.get('location') === '/account/password', 'new temporary password works and forces a change');
  r = await adm.get('/admin/activity');
  ok(r.status === 200 && /Reset password/.test(r.text_) && /Disabled user/.test(r.text_) && /Failed sign-in/.test(r.text_), 'activity log records sign-ins and changes');

  console.log('Lockout, sign-out, deletion');
  users.create({ username: 'locktest', name: 'Lock Test', password: 'Correct horse 99', mustChange: false });
  const lk = new Client(base);
  for (let i = 0; i < 8; i++) await lk.login('locktest', 'wrong-pass-' + i);
  r = await lk.login('locktest', 'Correct horse 99');
  ok(r.status === 401 && /paused for 15 minutes/.test(r.text_), 'account pauses after 8 wrong passwords, even with the right one');
  vt = await adm.csrf();
  r = await adm.post('/logout', { _csrf: vt });
  ok(r.status === 302 && r.headers.get('location') === '/login?out=1', 'sign out');
  ok((await adm.get('/summary.html')).status === 302, 'after sign-out the dashboard is locked again');
  const adm2 = new Client(base);
  await adm2.login('emaad', 'Quetta river 2027');
  tok = await adm2.csrf();
  r = await adm2.post(`/admin/users/${vid}/delete`, { _csrf: tok });
  ok(/is deleted/.test(r.text_) && !users.find('ayesha.khan'), 'admin deletes user');

  console.log('Rate limit');
  const rl = new Client(base);
  let last;
  for (let i = 0; i < 30; i++) last = await rl.login('x' + i, 'y');
  ok(last.status === 429 && /Too many failed sign-in attempts/.test(last.text_), 'more than 25 failed sign-ins in 15 minutes from one address are refused');

  server.close(); db.close();
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
