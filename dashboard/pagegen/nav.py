#!/usr/bin/env python3
"""Writes the PSDP Pulse top navigation into summary.html and app.html (generated pages get it from make_pages.py
through pulsenav.py) and makes sure the Dashboard | App switch is loaded. Run before make_pages.py:  python3 pagegen/nav.py"""
import pathlib, sys
D = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(pathlib.Path(__file__).parent))
import pulsenav

for name, active in (('summary.html', 'overview'), ('app.html', 'command-center')):
    p = D / name; s = p.read_text(encoding='utf-8')
    for a, b in (('<!-- BEGIN: PulseNav -->', '<!-- END: PulseNav -->'), ('<!-- BEGIN: LeftSidebar -->', '<!-- END: LeftSidebar -->')):
        if a in s:
            i = s.index(a); j = s.index(b, i) + len(b); s = s[:i] + pulsenav.render(active) + s[j:]; break
    if 'src/switch.js' not in s:  # Dashboard | App switch
        s = s.replace('</body>', '<script src="src/switch.js"></script>\n</body>', 1)
    p.write_text(s, encoding='utf-8'); print('nav written to', name)
