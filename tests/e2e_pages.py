#!/usr/bin/env python3
"""Opens every dashboard page in a real browser (both themes, desktop and phone) and checks:
page and console errors, failed local files, broken images, text such as NaN / undefined / Infinity,
sideways overflow, links to pages that do not exist, and the headline figures each page must show
(taken from the engine, so a page that drifts from the validated numbers fails).
Run:  python3 tests/e2e_pages.py   (needs Playwright + Chrome; exit code 1 on any failure)"""
import json, os, pathlib, re, socket, subprocess, sys, time
from playwright.sync_api import sync_playwright
T = pathlib.Path(__file__).resolve().parent; D = T.parent / 'dashboard'
E = json.loads(subprocess.run(['node', str(T / 'engine_figures.js')], capture_output=True, text=True, check=True).stdout)['cur']
f0 = lambda x: f'{x:,.0f}'; f1 = lambda x: f'{x:,.1f}'; bn = lambda x: f'{x / 1000:,.2f}'
PAGES = {  # page -> figures that must appear in its text
    'summary.html': [bn(E['cost']), bn(E['alloc']), bn(E['tf']), f0(E['full']), f0(E['problematic']), f0(E['gobDone'])],
    'schemes.html': [f0(E['n']) + ' schemes'], 'problematic.html': [f0(E['problematic']) + ' schemes', f0(E['red']), f0(E['orange'])],
    'legacy.html': [f0(E['legacy'])], 'duplicates.html': [], 'spending.html': [], 'scheme.html?id=Z2019.0352': ['Nawa Killi'],
    'throwforward.html': [f1(E['tf']), f1(E['projAlloc'])], 'completion.html': [f0(E['full']), f0(E['zeroAfter']), f0(E['gobDone'])],
    'optimize.html': [], 'departments.html': [], 'department-wise.html': [f1(E['cost']), f1(E['alloc']), f0(E['n'])],
    'insights.html': [], 'projects.html': [f0(E['n'])], 'validation.html': [], 'pulse.html': [f0(E['full']), f0(E['n'])],
    'app.html#dcc': [], 'app.html#compare': [], 'app.html#problems': [], 'app.html#causes': [], 'app.html#recovery': [], 'app.html#legacy': [],
    'app.html#funding': [], 'app.html#repeats': [], 'app.html#places': [], 'app.html#completion': [],
    'pulse.html#/schemes': [], 'pulse.html#/complete': [], 'pulse.html#/budget': [], 'pulse.html#/insights': [],
}
BAD = re.compile(r'\bNaN\b|\bundefined\b|\bInfinity\b|\[object |\bnull\b(?! and)')
tw = pathlib.Path('/home/claude/twb/tw.css')
def free():
    s = socket.socket(); s.bind(('127.0.0.1', 0)); p = s.getsockname()[1]; s.close(); return p
port = free(); srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(port), '-d', str(D)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(.7)
res = []
def ok(page, view, check, good, detail=''): res.append((page, view, check, 'PASS' if good else 'FAIL', detail))
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None)
        for view, (w, h, theme) in {'desktop-dark': (1440, 900, 'dark'), 'desktop-light': (1440, 900, 'light'), 'phone-dark': (390, 844, 'dark')}.items():
            ctx = b.new_context(viewport={'width': w, 'height': h}, service_workers='block')
            ctx.add_init_script(f"try{{localStorage.setItem('psdp-theme','{theme}');localStorage.removeItem('psdp-fin-filters')}}catch(e){{}}")
            if tw.exists():
                css = json.dumps(tw.read_text())
                ctx.route('**/cdn.tailwindcss.com/**', lambda r: r.fulfill(status=200, content_type='application/javascript', body='(function(){var s=document.createElement("style");s.textContent=' + css + ';document.head.appendChild(s);window.tailwind={};})();'))
            for page, must in PAGES.items():
                pg = ctx.new_page(); errs, miss = [], []
                pg.on('pageerror', lambda e: errs.append(str(e)[:160]))
                pg.on('console', lambda m: m.type == 'error' and 'favicon' not in m.text and errs.append(m.text[:160]))
                pg.on('response', lambda r: r.status >= 400 and f'127.0.0.1:{port}' in r.url and miss.append(f'{r.status} {r.url.split(str(port))[1][:80]}'))
                pg.goto(f'http://127.0.0.1:{port}/{page}', wait_until='networkidle'); pg.wait_for_timeout(1400 if 'app.html' in page else 900)
                txt = pg.evaluate("document.body.innerText") + ''.join(f.evaluate("document.body ? document.body.innerText : ''") for f in pg.frames[1:] if not f.is_detached())
                ok(page, view, 'no script errors', not errs, '; '.join(errs[:3]))
                ok(page, view, 'all local files load', not miss, '; '.join(miss[:3]))
                bad = sorted(set(m.group(0) for m in BAD.finditer(txt)))
                ok(page, view, 'no NaN / undefined / Infinity in text', not bad, ', '.join(bad))
                imgs = pg.evaluate("[...document.images].filter(i => i.complete && i.naturalWidth === 0 && i.offsetParent).map(i => i.src.split('/').pop())")
                ok(page, view, 'no broken images', not imgs, ', '.join(imgs[:3]))
                ov = pg.evaluate("document.documentElement.scrollWidth - innerWidth")
                ok(page, view, 'no sideways overflow', ov <= 1, f'{ov}px wider than the screen')
                lost = [m for m in must if m not in txt]
                ok(page, view, 'shows its validated figures', not lost, 'missing: ' + ', '.join(lost))
                if page == 'throwforward.html' and view == 'desktop-dark':  # unit switch: PKR billion shows the same money in Bn
                    pg.click('[data-u="B"]'); pg.wait_for_timeout(500); t2 = pg.evaluate('document.body.innerText')
                    ok(page, view, 'PKR billion switch shows the same figures', bn(E['tf']) in t2 and bn(E['projAlloc']) in t2, f"expected {bn(E['tf'])} and {bn(E['projAlloc'])}")
                if page.startswith('validation'):
                    fails = pg.evaluate("window.FINCHECKS ? FINCHECKS.run().filter(x => x.status === 'fail').map(x => x.check) : ['FINCHECKS missing']")
                    ok(page, view, 'validation checks: no fails', not fails, '; '.join(fails[:3]))
                if view == 'desktop-dark':
                    links = pg.evaluate("[...new Set([...document.querySelectorAll('a[href]')].map(a => a.getAttribute('href')).filter(h => /^[\\w-]+\\.html/.test(h)).map(h => h.split(/[?#]/)[0]))]")
                    dead = [l for l in links if not (D / l).exists()]
                    ok(page, view, 'links point to existing pages', not dead, ', '.join(dead))
                pg.close()
            ctx.close()
        b.close()
finally:
    srv.terminate()
fails = [r for r in res if r[3] == 'FAIL']
for r in fails: print('FAIL ', r[0], '|', r[1], '|', r[2], '|', r[4])
print(f'\n{len(res)} checks on {len(PAGES)} pages × 3 views: {len(res) - len(fails)} passed, {len(fails)} failed')
(T / 'e2e_pages_result.json').write_text(json.dumps([dict(zip(('page', 'view', 'check', 'status', 'detail'), r)) for r in res], indent=1))
sys.exit(1 if fails else 0)
