#!/usr/bin/env python3
"""Pulse Glass theme for the dashboard pages (idempotent).
  python3 pagegen/glass.py src   -> summary.html and app.html: theme head, top navigation, shell script
  python3 pagegen/glass.py post  -> every dashboard page and fin.css / tabs.css: old accent colours to Pulse Glass tokens
Run `src` before make_pages.py (the generated pages copy summary.html's head) and `post` after it."""
import pathlib, re, sys
D = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(pathlib.Path(__file__).parent))
import pulsenav

SHADES = {
    'navy': [950, 900, 850, 800, 750, 700, 600], 'slate': [200, 300, 400, 500, 600], 'orange': [200, 300, 400, 500, 600],
    'amber': [200, 300, 400, 500, 600, 700, 950], 'emerald': [300, 400, 500], 'sky': [300, 400, 500], 'blue': [200, 400, 600, 700],
    'rose': [200, 300, 400, 500], 'indigo': [300, 400, 500], 'purple': [300, 400, 500], 'yellow': [300, 400, 500]}


def tw_config():
    cols = ',\n'.join(f"            {c}: {{ {', '.join(f'{s}: v({chr(39)}{c}-{s}{chr(39)})' for s in ss)} }}" for c, ss in SHADES.items())
    return ('<script data-purpose="tailwind-config">\n'
            '    // Pulse Glass: every palette colour reads a CSS channel (src/pulse-glass.css) so light and dark switch without a reload\n'
            "    const v = (n) => 'rgb(var(--tw-' + n + ') / <alpha-value>)';\n"
            '    tailwind.config = {\n      darkMode: \'class\',\n      theme: {\n        extend: {\n          colors: {\n'
            f"            white: v('white'),\n{cols}\n"
            '          },\n          fontFamily: {\n'
            "            sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'sans-serif'],\n"
            "            serif: ['Newsreader', 'Iowan Old Style', 'Georgia', 'serif'],\n"
            '          }\n        }\n      }\n    };\n  </script>')


THEME_INIT = '''<script data-purpose="theme-init">
  // Pulse Glass: apply the saved appearance before the first paint (dark, light or match this device; dark by default)
  (function () { var p = 'dark'; try { p = localStorage.getItem('psdp-theme') || 'dark'; } catch (e) {}
    var t = p === 'system' ? (matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark') : p;
    var r = document.documentElement; r.classList.toggle('dark', t !== 'light'); r.classList.toggle('light', t === 'light');
    try { if (localStorage.getItem('psdp-side') === 'pinned' && innerWidth >= 1024) r.classList.add('pg-pinned', 'pg-noanim'); } catch (e) {} })();
</script>'''
HEAD_LINKS = '''<!-- BEGIN: PulseGlassHead -->
<meta name="theme-color" content="#061D16">
<link rel="icon" href="favicon.ico" sizes="any"><link rel="icon" type="image/png" sizes="48x48" href="icons/favicon-48.png"><link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
<link rel="preload" href="fonts/newsreader-latin-opsz-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="fonts/inter-latin-opsz-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="src/pulse-glass.css">
<!-- END: PulseGlassHead -->'''


def block(s, a, b, new):
    i = s.find(a)
    if i < 0: return s, False
    j = s.index(b, i) + len(b)
    return s[:i] + new + s[j:], True


def src():
    for name, active in (('summary.html', 'overview'), ('app.html', 'command-center')):
        p = D / name; s = p.read_text(encoding='utf-8')
        # tailwind palette -> CSS channels
        m = re.search(r'<script[^>]*>\s*(?://[^\n]*\n\s*)?(?:const v = [^\n]*\n\s*)?tailwind\.config = \{.*?</script>', s, re.S)
        s = s[:m.start()] + tw_config() + s[m.end():]
        # old base / light blocks and the old theme init
        s = re.sub(r'<style data-purpose="scrollbar-and-base">.*?</style>\n?', '', s, flags=re.S)
        s = re.sub(r'<style data-purpose="light-theme">.*?</style>\n?', '', s, flags=re.S)
        s = re.sub(r'<script data-purpose="theme-init">.*?</script>', THEME_INIT, s, count=1, flags=re.S)
        s = re.sub(r'<script data-purpose="theme-toggle">.*?</script>\n?', '', s, flags=re.S)
        if '<!-- BEGIN: PulseGlassHead -->' in s:
            s, _ = block(s, '<!-- BEGIN: PulseGlassHead -->', '<!-- END: PulseGlassHead -->', HEAD_LINKS)
        else:
            s = re.sub(r'\s*<link rel="icon"[^>]*>', '', s)
            s = s.replace('</head>', HEAD_LINKS + '\n</head>', 1)
        # navigation
        s, ok = block(s, '<!-- BEGIN: LeftSidebar -->', '<!-- END: LeftSidebar -->', pulsenav.render(active))
        if not ok: s, ok = block(s, '<!-- BEGIN: PulseNav -->', '<!-- END: PulseNav -->', pulsenav.render(active))
        assert ok, name
        if 'src/pulse-shell.js' not in s:
            s = s.replace('</body>', '<script src="src/pulse-shell.js"></script>\n</body>', 1)
        p.write_text(s, encoding='utf-8'); print('glass src ->', name)


# old accent hexes -> Pulse Glass tokens (keys never appear as values, so re-running changes nothing)
HEX = {
    '#F97316': '#DCC58C', '#FB923C': '#E2CF9C', '#FDBA74': '#E9D9AE', '#EA580C': '#C9AE6E', '#EA6A2A': '#3568C8', '#C2410C': '#2B57A8',
    '#F59E0B': '#D9AD62', '#FBBF24': '#E2BC78', '#FCD34D': '#E8CB8E', '#FDE68A': '#F0DDAE', '#B45309': '#8A6A33', '#D97706': '#9C7638',
    '#EAB308': '#D9AD62', '#FDE047': '#E8CB8E', '#CA8A04': '#9A7330', '#A16207': '#8A6A33',
    '#38BDF8': '#78A9E8', '#7DD3FC': '#A3C4F0', '#0EA5E9': '#5B8FD6', '#0284C7': '#3568C8', '#0369A1': '#2B57A8',
    '#3B82F6': '#6E9FE0', '#60A5FA': '#93B9EE', '#2563EB': '#3568C8', '#1D4ED8': '#2B57A8',
    '#FB7185': '#E68181', '#F43F5E': '#E06F6F', '#FDA4AF': '#F0AAAA', '#BE123C': '#C65D5D', '#E11D48': '#C65D5D', '#F472B6': '#E68181',
    '#EF4444': '#E06F6F', '#FCA5A5': '#F0AAAA', '#B91C1C': '#B04E4E',
    '#34D399': '#46D9A0', '#10B981': '#2FBF87', '#6EE7B7': '#8FE8C4', '#22C55E': '#46D9A0', '#86EFAC': '#9CE9C6', '#16A34A': '#087D58', '#15803D': '#087D58', '#047857': '#087D58', '#A3E635': '#9CCB6A',
    '#C084FC': '#6FCFC4', '#A855F7': '#4FB8B0', '#D8B4FE': '#A8E2DC', '#7E22CE': '#137C7C', '#A78BFA': '#6FCFC4', '#E879F9': '#E9A6C8',
    '#818CF8': '#9DB7E8', '#6366F1': '#78A9E8', '#4338CA': '#2B57A8', '#2DD4BF': '#5FD1C0',
    '#94A3B8': '#A7C5B8', '#CBD5E1': '#D5E1D9', '#64748B': '#7E9C8F', '#475569': '#536C61', '#E2E8F0': '#F7F4EA', '#0F172A': '#142B24', '#1E293B': '#1C352C', '#334155': '#2E4A3F',
    '#070A16': '#061D16', '#0D1326': '#09251E', '#121A35': '#0C2A22', '#172242': '#102E25', '#1D2A52': '#26473A', '#263666': '#36594B', '#384D87': '#4A7262', '#2B3D75': '#36594B',
    '#F7F9FC': '#F5F6F8', '#E9EEF5': '#EEF2F0', '#F8FAFC': '#FAFAF7', '#E6EAF1': '#D8E1DD', '#D9DFE9': '#CBD7D1', '#EEF2F7': '#EEF2F0',
}
RGB = [('rgb(249 115 22', 'rgb(var(--acc-rgb)'), ('rgb(245 158 11', 'rgb(var(--acc2-rgb)')]
RGBA = re.compile(r'rgba\(249,\s*115,\s*22,\s*([\d.]+)\)')
HEXRE = re.compile('|'.join(re.escape(k) for k in HEX), re.I)


def post():
    files = sorted(D.glob('*.html')) + [D / 'src' / 'fin.css', D / 'src' / 'tabs.css']
    skip = {'pulse.html', 'local-preview.html'}
    for p in files:
        if p.name in skip: continue
        s = p.read_text(encoding='utf-8'); o = s
        s = HEXRE.sub(lambda m: HEX[m.group(0).upper()], s)
        for a, b in RGB: s = s.replace(a, b)
        s = RGBA.sub(lambda m: f'rgb(var(--acc-rgb) / {m.group(1)})', s)
        s = s.replace('color:#F0DDAE;font-weight:600}', 'color:var(--acc-text);font-weight:600}')
        if s != o: p.write_text(s, encoding='utf-8'); print('glass post ->', p.name)
    bust()


def bust():
    """Add ?v=<content hash> to every local stylesheet and script a page loads, so browsers fetch a changed
    file at once instead of serving an old cached copy (idempotent; the hash changes only with the file)."""
    import hashlib
    ref = re.compile(r'((?:href|src)=["\'])((?:src|data)/[\w./-]+\.(?:css|js))(?:\?v=[0-9a-f]+)?(["\'])')
    cache = {}
    def h(rel):
        if rel not in cache:
            f = D / rel
            cache[rel] = hashlib.sha1(f.read_bytes()).hexdigest()[:10] if f.exists() else None
        return cache[rel]
    for p in sorted(D.glob('*.html')):
        if p.name in ('local-preview.html',): continue
        s = p.read_text(encoding='utf-8')
        n = ref.sub(lambda m: m.group(1) + m.group(2) + ('?v=' + h(m.group(2)) if h(m.group(2)) else '') + m.group(3), s)
        if n != s: p.write_text(n, encoding='utf-8')


if __name__ == '__main__':
    {'src': src, 'post': post}[sys.argv[1]]()
