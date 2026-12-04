// PSDP Pulse login server: serves the dashboard only to signed-in users.
'use strict';
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const express = require('express');
const session = require('express-session');
const helmet = require('helmet');
const { rateLimit } = require('express-rate-limit');
const { SqliteStore } = require('./store');
const Users = require('./users');
const V = require('./views');

const IDLE_MS = 8 * 60 * 60 * 1000;      // signed out after 8 hours without activity
const ABSOLUTE_MS = 24 * 60 * 60 * 1000; // and always after 24 hours

function createApp({ db, dashboardDir, secret, secureCookies = true, trustProxy = false, siteUrl = '' }) {
  const app = express();
  const users = Users.make(db);
  const store = new SqliteStore(db, IDLE_MS);
  const AUTH_DIR = path.join(__dirname, '..', 'public');
  const COOKIE = secureCookies ? '__Host-pp_sid' : 'pp_sid';
  const LOGIN_CSRF = secureCookies ? '__Host-pp_lcsrf' : 'pp_lcsrf';

  app.disable('x-powered-by');
  if (trustProxy) app.set('trust proxy', 1);

  app.use(helmet({ contentSecurityPolicy: false, crossOriginEmbedderPolicy: false, frameguard: { action: 'sameorigin' }, referrerPolicy: { policy: 'same-origin' } }));
  const strictCsp = helmet.contentSecurityPolicy({ useDefaults: false, directives: {
    defaultSrc: ["'self'"], imgSrc: ["'self'", 'data:'], styleSrc: ["'self'"], scriptSrc: ["'self'"], fontSrc: ["'self'"],
    formAction: ["'self'"], frameAncestors: ["'none'"], baseUri: ["'none'"], objectSrc: ["'none'"] } });

  app.use(express.urlencoded({ extended: false, limit: '20kb' }));
  app.use(session({
    name: COOKIE, secret, store, resave: false, saveUninitialized: false, rolling: true,
    cookie: { httpOnly: true, secure: secureCookies, sameSite: 'strict', path: '/', maxAge: IDLE_MS }
  }));

  const ip = (req) => req.ip;
  const noStore = (res) => res.set('Cache-Control', 'no-store');
  const safeNext = (n) => (typeof n === 'string' && n.startsWith('/') && !n.startsWith('//') && !n.startsWith('/\\') && !n.startsWith('/login')) ? n : '/summary.html';
  const site = (req) => siteUrl || `${req.protocol}://${req.get('host')}`;
  const cookieOf = (req, name) => {
    const m = (req.headers.cookie || '').split(/;\s*/).find((c) => c.startsWith(name + '='));
    return m ? decodeURIComponent(m.slice(name.length + 1)) : '';
  };
  const same = (a, b) => typeof a === 'string' && typeof b === 'string' && a.length > 0 && a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));

  // Reject cross-site form posts outright (a second line of defence behind SameSite cookies and tokens).
  app.use((req, res, next) => {
    if (req.method !== 'POST') return next();
    const origin = req.get('origin');
    if (origin && origin !== 'null') {
      try { if (new URL(origin).host !== req.get('host')) return res.status(403).send('Cross-site request refused.'); } catch (_) { return res.status(403).send('Bad origin.'); }
    }
    next();
  });

  // ---- public files: the sign-in page's own styles and the brand mark only ----
  app.get('/healthz', (req, res) => { noStore(res); res.type('text').send('ok'); });
  app.get('/robots.txt', (req, res) => res.type('text').send('User-agent: *\nDisallow: /\n'));
  app.use('/_auth', express.static(AUTH_DIR, { index: false, maxAge: '1h' }));
  for (const f of ['/brand/pulse-emblem-128.png', '/favicon.ico']) {
    app.get(f, (req, res) => res.sendFile(path.join(dashboardDir, f), { maxAge: '1d' }));
  }
  app.use('/fonts', express.static(path.join(dashboardDir, 'fonts'), { index: false, maxAge: '7d' }));
  // Replace the dashboard's offline cache: signed-out visitors must not be able to read cached pages.
  app.get('/sw.js', (req, res) => {
    noStore(res);
    res.type('application/javascript').send("self.addEventListener('install',()=>self.skipWaiting());self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())await caches.delete(k);await self.registration.unregister();for(const c of await self.clients.matchAll())c.navigate(c.url);})()));");
  });

  // ---- sign in / out ----
  const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 25, skipSuccessfulRequests: true, standardHeaders: 'draft-7', legacyHeaders: false,
    handler: (req, res) => { noStore(res); res.status(429).send(V.login({ csrf: freshLoginCsrf(res), error: 'Too many failed sign-in attempts from this connection. Wait 15 minutes and try again.' })); } });

  function freshLoginCsrf(res) {
    const t = crypto.randomBytes(24).toString('base64url');
    res.cookie(LOGIN_CSRF, t, { httpOnly: true, secure: secureCookies, sameSite: 'strict', path: '/', maxAge: 60 * 60 * 1000 });
    return t;
  }

  app.get('/login', strictCsp, (req, res) => {
    noStore(res);
    if (req.session.uid) return res.redirect(safeNext(req.query.next));
    const notice = req.query.out ? 'You have signed out.' : req.query.expired ? 'Your session ended. Sign in again.' : '';
    res.send(V.login({ csrf: freshLoginCsrf(res), next: safeNext(req.query.next), notice }));
  });

  app.post('/login', strictCsp, loginLimiter, async (req, res, next) => {
    try {
      noStore(res);
      const { username = '', password = '', _csrf = '' } = req.body || {};
      const nxt = safeNext(req.body.next);
      if (!same(_csrf, cookieOf(req, LOGIN_CSRF))) return res.status(400).send(V.login({ csrf: freshLoginCsrf(res), username, next: nxt, error: 'The sign-in form expired. Try again.' }));
      const r = await users.verify(username, password);
      if (!r.ok) {
        const uname = r.user ? r.user.username : String(username).slice(0, 64);
        users.log(uname, r.reason === 'locked' ? 'login_locked' : r.reason === 'disabled' ? 'login_disabled' : 'login_failed', null, ip(req));
        const error = r.reason === 'locked' ? 'This account is paused for 15 minutes after several wrong passwords. Try again later or ask the administrator.'
          : r.reason === 'disabled' ? 'This account is disabled. Contact the administrator.' : 'Wrong username or password.';
        return res.status(401).send(V.login({ csrf: freshLoginCsrf(res), username, next: nxt, error }));
      }
      req.session.regenerate((err) => {
        if (err) return next(err);
        req.session.uid = r.user.id;
        req.session.started = Date.now();
        req.session.csrf = crypto.randomBytes(24).toString('base64url');
        users.log(r.user.username, 'login', null, ip(req));
        res.clearCookie(LOGIN_CSRF, { path: '/' });
        req.session.save(() => res.redirect(r.user.must_change ? '/account/password' : nxt));
      });
    } catch (e) { next(e); }
  });

  const checkCsrf = (req, res, next) => same((req.body || {})._csrf, req.session.csrf) ? next() : res.status(403).send(V.message({ title: 'Request expired', text: 'Reload the page and try again.' }));

  app.post('/logout', (req, res) => {
    const u = req.session.uid && users.get(req.session.uid);
    if (req.session.uid && !same((req.body || {})._csrf, req.session.csrf)) return res.status(403).send('Request expired. Reload the page and try again.');
    if (u) users.log(u.username, 'logout', null, ip(req));
    req.session.destroy(() => { res.clearCookie(COOKIE, { path: '/' }); res.set('Clear-Site-Data', '"cache"'); res.redirect('/login?out=1'); });
  });

  // ---- everything below needs a signed-in, active user ----
  app.use((req, res, next) => {
    const html = req.method === 'GET' && ((req.get('accept') || '').includes('text/html') || req.get('sec-fetch-mode') === 'navigate');
    const toLogin = (expired) => {
      if (html) return res.redirect('/login?' + (expired ? 'expired=1&' : '') + 'next=' + encodeURIComponent(req.originalUrl));
      res.status(401).type('text').send('Sign in required.');
    };
    if (!req.session.uid) return toLogin(false);
    const u = users.get(req.session.uid);
    if (!u || !u.active || (req.session.started && Date.now() - req.session.started > ABSOLUTE_MS)) {
      return req.session.destroy(() => toLogin(true));
    }
    req.user = u;
    if (u.must_change && !['/account/password', '/logout'].includes(req.path)) {
      return html ? res.redirect('/account/password') : res.status(403).type('text').send('Set your password first.');
    }
    next();
  });

  app.get('/_me', (req, res) => { noStore(res); res.json({ name: req.user.name, username: req.user.username, role: req.user.role, csrf: req.session.csrf }); });

  app.get('/account/password', strictCsp, (req, res) => {
    noStore(res);
    res.send(V.changePassword({ user: req.user, csrf: req.session.csrf, forced: !!req.user.must_change, minLen: users.MIN_LEN }));
  });
  app.post('/account/password', strictCsp, checkCsrf, async (req, res, next) => {
    try {
      noStore(res);
      const u = req.user;
      const { current = '', password = '', confirm = '' } = req.body;
      const fail = (error) => res.status(400).send(V.changePassword({ user: u, csrf: req.session.csrf, forced: !!u.must_change, minLen: users.MIN_LEN, error }));
      const r = await users.verify(u.username, current);
      if (!r.ok) return fail(r.reason === 'locked' ? 'Too many wrong passwords. Wait 15 minutes.' : 'The current password is wrong.');
      if (password !== confirm) return fail('The two new passwords do not match.');
      const problem = Users.checkNewPassword(password, { username: u.username, current });
      if (problem) return fail(problem);
      users.setPassword(u.id, password, false);
      store.destroyUser(u.id); // sign out other devices
      users.log(u.username, 'password_changed', null, ip(req));
      req.session.regenerate((err) => {
        if (err) return next(err);
        req.session.uid = u.id; req.session.started = Date.now(); req.session.csrf = crypto.randomBytes(24).toString('base64url');
        req.session.save(() => res.send(V.message({ title: 'Password saved', text: 'Your new password is set. Use it the next time you sign in.', user: u, csrf: req.session.csrf })));
      });
    } catch (e) { next(e); }
  });

  // ---- administrator only ----
  const adminOnly = (req, res, next) => req.user.role === 'admin' ? next() : res.status(403).send(V.message({ title: 'Not available', text: 'Only the administrator can manage users. Your account has read-only access.', user: req.user, csrf: req.session.csrf }));
  const admin = express.Router();
  admin.use(strictCsp, adminOnly, (req, res, next) => { noStore(res); next(); });
  const page = (req, extra = {}) => V.users({ user: req.user, csrf: req.session.csrf, list: users.list(), site: site(req), ...extra });

  admin.get('/users', (req, res) => res.send(page(req)));
  admin.post('/users', checkCsrf, (req, res) => {
    try {
      const { user, password } = users.create({ username: req.body.username, name: req.body.name, role: 'viewer' });
      users.log(req.user.username, 'user_created', user.username, ip(req));
      res.send(page(req, { share: { username: user.username, name: user.name, password } }));
    } catch (e) { res.status(400).send(page(req, { error: e.message })); }
  });
  admin.post('/users/:id/:action', checkCsrf, (req, res) => {
    const target = users.get(Number(req.params.id));
    if (!target || target.role !== 'viewer') return res.status(400).send(page(req, { error: 'That user cannot be changed here.' }));
    const a = req.params.action;
    if (a === 'reset') {
      const pw = users.resetPassword(target.id); store.destroyUser(target.id);
      users.log(req.user.username, 'password_reset', target.username, ip(req));
      return res.send(page(req, { share: { username: target.username, name: target.name, password: pw, reset: true } }));
    }
    if (a === 'disable' || a === 'enable') {
      users.setActive(target.id, a === 'enable'); if (a === 'disable') store.destroyUser(target.id);
      users.log(req.user.username, a === 'enable' ? 'user_enabled' : 'user_disabled', target.username, ip(req));
      return res.send(page(req, { notice: `${target.name} is ${a === 'enable' ? 'enabled' : 'disabled'}.` }));
    }
    if (a === 'delete') {
      store.destroyUser(target.id); users.remove(target.id);
      users.log(req.user.username, 'user_deleted', target.username, ip(req));
      return res.send(page(req, { notice: `${target.name} is deleted.` }));
    }
    res.status(404).send(page(req, { error: 'Unknown action.' }));
  });
  admin.get('/activity', (req, res) => res.send(V.activity({ user: req.user, csrf: req.session.csrf, rows: users.recent(300) })));
  app.use('/admin', admin);

  // ---- the dashboard itself ----
  const BLOCK = /^\/(pagegen|tests?|node_modules)(\/|$)|\.(py|sh|md|map)$|^\/(local-preview\.html|bundle-data\.py)$/i;
  const INJECT = '<script src="/_auth/account.js" defer></script>';
  app.get('/', (req, res) => res.redirect('/summary.html'));
  app.use((req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return next();
    let p;
    try { p = decodeURIComponent(req.path); } catch (_) { return res.status(400).end(); }
    if (BLOCK.test(p) || p.includes('\0')) return res.status(404).type('text').send('Not found');
    if (/\.html$/i.test(p)) {
      const file = path.join(dashboardDir, path.normalize(p));
      if (!file.startsWith(dashboardDir + path.sep) || !fs.existsSync(file)) return next();
      noStore(res);
      const html = fs.readFileSync(file, 'utf8');
      return res.type('html').send(html.includes('</body>') ? html.replace(/<\/body>(?![\s\S]*<\/body>)/i, INJECT + '</body>') : html + INJECT);
    }
    next();
  });
  app.use(express.static(dashboardDir, { index: false, dotfiles: 'deny', redirect: false,
    setHeaders: (res) => res.set('Cache-Control', 'private, max-age=3600') }));

  app.use((req, res) => res.status(404).type('text').send('Not found'));
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => { console.error(err); res.status(500).type('text').send('Something went wrong. Try again.'); });

  return { app, users, store };
}

module.exports = { createApp };
