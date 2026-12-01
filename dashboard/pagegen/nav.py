#!/usr/bin/env python3
"""Writes the sidebar navigation into summary.html and app.html (the other pages copy it from summary.html
through make_pages.py). Run before make_pages.py:  python3 pagegen/nav.py"""
import pathlib, re
D = pathlib.Path(__file__).resolve().parent.parent

IDLE = 'nav-link flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium text-slate-300 hover:bg-navy-800 hover:text-white transition'
ACTIVE = 'nav-link active flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold bg-gradient-to-r from-orange-500/20 to-amber-500/10 text-amber-200 border border-orange-500/40 shadow-sm shadow-orange-500/10'
I = {
    'home': 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6',
    'list': 'M4 6h16M4 10h16M4 14h10M4 18h7',
    'warn': 'M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z',
    'clock': 'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z',
    'copy': 'M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z',
    'check': 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z',
    'target': 'M13 10V3L4 14h7v7l9-11h-7z',
    'scale': 'M3 6l3 1m0 0l-3 9a5.002 5.002 0 006.001 0M6 7l3 9M6 7l6-2m6 2l3-1m-3 1l-3 9a5.002 5.002 0 006.001 0M18 7l3 9m-3-9l-6-2m0-2v2m0 16V5m0 16H9m3 0h3',
    'bars': 'M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z',
    'book': 'M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253',
    'search': 'M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z',
    'bulb': 'M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z',
    'globe': 'M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z',
    'map': 'M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7',
    'shield': 'M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z',
}
GROUPS = [
    ('Decision modules', [
        ('overview', 'summary.html', 'home', 'Executive Overview'),
        ('schemes', 'schemes.html', 'list', 'All PSDP Schemes'),
        ('problematic-reg', 'problematic.html', 'warn', 'Problematic Schemes'),
        ('legacy-reg', 'legacy.html', 'clock', 'Legacy Schemes'),
        ('duplicates', 'duplicates.html', 'copy', 'Duplicate & Repetitive Schemes'),
        ('completion', 'completion.html', 'check', 'FY 2026–2027 Completion'),
        ('optimize', 'optimize.html', 'target', 'Strategic Completion & Budget Optimization'),
        ('throwforward', 'throwforward.html', 'scale', 'Throw-Forward Analysis'),
        ('departments', 'departments.html', 'bars', 'Department & Sector Performance'),
        ('insights', 'insights.html', 'book', 'Historical PSDP Analysis'),
        ('scheme', 'scheme.html', 'search', 'Individual Scheme Intelligence'),
    ]),
    ('Further analysis', [
        ('projects', 'projects.html', 'list', 'Book explorer (by year)'),
        ('command-center', 'app.html#dcc', 'globe', 'Command Center'),
        ('provinces', 'app.html#compare', 'bars', 'Balochistan vs provinces'),
        ('problematic', 'app.html#problems', 'warn', 'Problem analysis'),
        ('repeats', 'app.html#repeats', 'copy', 'Repeats & duplicates (method)'),
        ('age', 'app.html#completion', 'clock', 'Age & completion forecast'),
        ('legacy', 'app.html#legacy', 'clock', 'Legacy analysis'),
        ('continuous', 'app.html#funding', 'bars', 'Continuous funding'),
        ('root-causes', 'app.html#causes', 'bulb', 'Root causes'),
        ('districts', 'app.html#places', 'map', 'Districts & divisions'),
        ('recovery', 'app.html#recovery', 'target', 'Recovery & simulator'),
        ('profile', 'app.html#profile', 'search', 'Scheme profile (detailed)'),
        ('validation', 'validation.html', 'shield', 'Data validation & reconciliation'),
    ]),
]

def nav(active):
    out = ['<nav class="p-3 space-y-6">']
    for title, items in GROUPS:
        out.append(f'<div>\n<div class="px-3 mb-2 text-[10px] font-bold tracking-wider text-slate-400 uppercase">{title}</div>\n<ul class="space-y-1">')
        for key, href, icon, label in items:
            on = key == active
            out.append(f'<li>\n<a class="{ACTIVE if on else IDLE}" data-nav="{key}" href="{href}"{" aria-current=\"page\"" if on else ""}>\n'
                       f'<svg class="w-4 h-4 {"text-orange-400" if on else "text-slate-400"}" fill="none" stroke="currentColor" stroke-width="2" viewbox="0 0 24 24"><path d="{I[icon]}" stroke-linecap="round" stroke-linejoin="round"></path></svg>\n'
                       f'              {label}\n            </a>\n</li>')
        out.append('</ul>\n</div>')
    out.append('</nav>')
    return '\n'.join(out)

for name, active in (('summary.html', 'overview'), ('app.html', None)):
    p = D / name; s = p.read_text(encoding='utf-8')
    a = s.index('<nav class="p-3 space-y-6">'); b = s.index('</nav>', a) + len('</nav>')
    s = s[:a] + nav(active) + s[b:]
    p.write_text(s, encoding='utf-8'); print('nav written to', name)
