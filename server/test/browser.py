#!/usr/bin/env python3
"""Real-browser check of the login server: sign-in, forced password change, the dashboard behind the login
(every page loads with no errors and no refused files), the account menu, user management and sign-out.
Run: python3 server/test/browser.py   (needs Playwright + Chrome and `npm install` in server/)"""
import json, os, pathlib, re, socket, subprocess, sys, tempfile, time
from playwright.sync_api import sync_playwright

S = pathlib.Path(__file__).resolve().parent.parent
SHOTS = pathlib.Path(os.environ.get('SHOTS', tempfile.mkdtemp()))
tw = pathlib.Path('/home/claude/twb/tw.css')
def free():
    s = socket.socket(); s.bind(('127.0.0.1', 0)); p = s.getsockname()[1]; s.close(); return p
port = free(); data = tempfile.mkdtemp()
env = dict(os.environ, PORT=str(port), DATA_DIR=data, COOKIE_SECURE='false', TRUST_PROXY='false')
out = subprocess.run(['node', 'bin/admin.js', 'create-admin', 'emaad', 'Emaad Durrani'], cwd=S, env=env, capture_output=True, text=True, check=True).stdout
temp = re.search(r'Temporary password:\s+(\S+)', out).group(1)
srv = subprocess.Popen(['node', 'bin/server.js'], cwd=S, env=env, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE); time.sleep(1.2)
base = f'http://127.0.0.1:{port}'
res = []
def ok(name, good, detail=''):
    res.append(good); print(('  ok   ' if good else '  FAIL ') + name + (f'  [{detail}]' if detail and not good else ''))

PAGES = ['summary.html', 'schemes.html', 'problematic.html', 'completion.html', 'throwforward.html', 'department-wise.html',
         'spending.html', 'scheme.html?id=Z2019.0352', 'validation.html', 'pulse.html', 'app.html#dcc', 'app.html#compare']
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None)
        ctx = b.new_context(viewport={'width': 1440, 'height': 900})
        if tw.exists():
            css = json.dumps(tw.read_text())
            ctx.route('**/cdn.tailwindcss.com/**', lambda r: r.fulfill(status=200, content_type='application/javascript', body='(function(){var s=document.createElement("style");s.textContent=' + css + ';document.head.appendChild(s);window.tailwind={};})();'))
        pg = ctx.new_page()
        pg.goto(base + '/completion.html'); pg.wait_for_load_state('networkidle')
        ok('signed-out visit lands on the sign-in page', '/login' in pg.url and pg.is_visible('text=Sign in'))
        pg.screenshot(path=str(SHOTS / 'login-dark.png'))
        pg.fill('input[name=username]', 'emaad'); pg.fill('input[name=password]', 'wrong-pass-1'); pg.click('button[type=submit]')
        ok('wrong password shows a clear message', pg.is_visible('text=Wrong username or password'))
        pg.fill('input[name=password]', temp); pg.click('button[type=submit]'); pg.wait_for_load_state('networkidle')
        ok('temporary password leads to "choose your own password"', '/account/password' in pg.url)
        pg.screenshot(path=str(SHOTS / 'first-password.png'))
        pg.fill('input[name=current]', temp); pg.fill('input[name=password]', 'Quetta river 2027'); pg.fill('input[name=confirm]', 'Quetta river 2027')
        pg.click('form[action="/account/password"] button[type=submit]'); pg.wait_for_load_state('networkidle')
        ok('password saved', pg.is_visible('text=Password saved'))

        for page in PAGES:
            q = ctx.new_page(); errs, refused = [], []
            q.on('pageerror', lambda e: errs.append(str(e)[:140]))
            q.on('console', lambda m: m.type == 'error' and 'favicon' not in m.text and errs.append(m.text[:140]))
            q.on('response', lambda r: r.status >= 400 and base in r.url and refused.append(f'{r.status} {r.url[len(base):][:70]}'))
            q.goto(f'{base}/{page}', wait_until='networkidle'); q.wait_for_timeout(1500 if 'app.html' in page else 800)
            txt = q.evaluate('document.body.innerText')
            ok(f'{page} opens behind the login with no errors', not errs and not refused and '/login' not in q.url, '; '.join((errs + refused)[:3]))
            if page == 'summary.html':
                ok('Overview shows 2,280 and 2,292', '2,280' in txt and '2,292' in txt)
                ok('account menu sits in the top bar', q.is_visible('.pg-tools .pp-acct-btn'))
                q.click('.pp-acct-btn'); q.wait_for_timeout(250)
                ok('menu lists Manage users and Sign out for the administrator', q.is_visible('text=Manage users') and q.is_visible('.pp-acct-menu >> text=Sign out'))
                q.screenshot(path=str(SHOTS / 'dashboard-menu.png'))
            q.close()

        pg.goto(base + '/admin/users'); pg.fill('input[name=name]', 'Ayesha Khan'); pg.fill('input[name=username]', 'ayesha.khan')
        pg.click('text=Create user and password'); pg.wait_for_load_state('networkidle')
        vpw = pg.inner_text('.au-pw').strip()
        ok('admin creates a read-only user and sees the temporary password', re.fullmatch(r'\w{4}-\w{4}-\w{4}', vpw) is not None)
        pg.screenshot(path=str(SHOTS / 'admin-users.png'), full_page=True)

        v = b.new_context(viewport={'width': 390, 'height': 844}); vp = v.new_page()
        if tw.exists(): v.route('**/cdn.tailwindcss.com/**', lambda r: r.fulfill(status=200, content_type='application/javascript', body='(function(){var s=document.createElement("style");s.textContent=' + css + ';document.head.appendChild(s);window.tailwind={};})();'))
        vp.goto(base + '/summary.html'); vp.fill('input[name=username]', 'ayesha.khan'); vp.fill('input[name=password]', vpw); vp.click('button[type=submit]')
        vp.fill('input[name=current]', vpw); vp.fill('input[name=password]', 'Green valley 41'); vp.fill('input[name=confirm]', 'Green valley 41')
        vp.click('form[action="/account/password"] button[type=submit]'); vp.goto(base + '/summary.html', wait_until='networkidle'); vp.wait_for_timeout(800)
        ok('read-only user reaches the dashboard on a phone', '2,280' in vp.evaluate('document.body.innerText'))
        vp.screenshot(path=str(SHOTS / 'viewer-phone.png'))
        vp.goto(base + '/admin/users')
        ok('read-only user is turned away from user management', vp.is_visible('text=Only the administrator can manage users'))
        vp.goto(base + '/summary.html', wait_until='networkidle'); vp.click('.pp-acct-btn'); vp.wait_for_timeout(200)
        ok('read-only user\'s menu has no Manage users', not vp.is_visible('text=Manage users'))
        vp.click('.pp-acct-menu >> text=Sign out'); vp.wait_for_load_state('networkidle')
        ok('sign out returns to the sign-in page', '/login' in vp.url and vp.is_visible('text=You have signed out'))
        vp.goto(base + '/summary.html'); ok('dashboard locked again after sign-out', '/login' in vp.url)
        b.close()
finally:
    srv.terminate()
print(f"\n{sum(res)} passed, {len(res) - sum(res)} failed  (screenshots in {SHOTS})")
sys.exit(0 if all(res) else 1)
