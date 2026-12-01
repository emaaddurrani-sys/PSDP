#!/usr/bin/env python3
"""Builds dashboard/projects.html and dashboard/insights.html from summary.html's head, theme and sidebar.
Run from anywhere:  python3 pagegen/make_pages.py part_projects.py part_insights.py"""
import pathlib, re, sys
D = pathlib.Path(__file__).resolve().parent.parent  # the dashboard folder
S = (D / 'summary.html').read_text(encoding='utf-8')
HERE = pathlib.Path(__file__).parent

head = S[:S.index('</head>')]
side = S[S.index('<!-- BEGIN: LeftSidebar -->'):S.index('<!-- END: LeftSidebar -->') + len('<!-- END: LeftSidebar -->')]
IDLE = 'nav-link flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium text-slate-300 hover:bg-navy-800 hover:text-white transition'
ACTIVE = 'nav-link active flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold bg-gradient-to-r from-orange-500/20 to-amber-500/10 text-amber-200 border border-orange-500/40 shadow-sm shadow-orange-500/10'
ICON_ON = '<svg class="w-4 h-4 text-orange-400"'

def sidebar(active):
    s = side.replace(' aria-current="page"', '').replace(ACTIVE, IDLE).replace(ICON_ON, '<svg class="w-4 h-4 text-slate-400"', 1)
    i = s.index(f'data-nav="{active}"'); a = s.rindex('<a class="', 0, i)
    s = s[:a] + f'<a class="{ACTIVE}" aria-current="page" ' + s[a + len(f'<a class="{IDLE}" '):]
    j = s.index('<svg class="w-4 h-4 text-slate-400"', a)
    return s[:j] + ICON_ON + s[j + len('<svg class="w-4 h-4 text-slate-400"'):]

EXTRA_HEAD = '''<link rel="stylesheet" href="src/tabs.css">
<link rel="stylesheet" href="src/fin.css">
<style data-purpose="page-tokens">
    /* Colours for the table grids and charts, matching the page theme */
    :root { --color-bg:#070A16; --color-panel:#0D1326; --color-fg:#E2E8F0; --color-fg-muted:#94A3B8; --color-border-line:#1D2A52;
      --px-accent:#F97316; --cds-font-size-caption:12px; --cds-font-weight-medium:500;
      --pp-up:#F97316; --pp-down:#22C55E; --pp-total:#38BDF8; --pp-gob:#38BDF8; --pp-fpa:#64748B; --pp-new:#F59E0B; --pp-ong:#3B82F6; --pp-tf:#F59E0B; }
    html.light { --color-bg:#F7F9FC; --color-panel:#FFFFFF; --color-fg:#0F172A; --color-fg-muted:#64748B; --color-border-line:#E6EAF1; --px-accent:#EA6A2A;
      --pp-up:#EA580C; --pp-down:#16A34A; --pp-total:#0284C7; --pp-gob:#0284C7; --pp-fpa:#94A3B8; --pp-new:#D97706; --pp-ong:#2563EB; --pp-tf:#D97706; }
    .pp-val { font-size:11px; font-weight:700; fill:var(--color-fg); }
    .pp-lab { font-size:11px; font-weight:600; fill:var(--color-fg-muted); }
    .pp-note { font-size:10px; fill:var(--color-fg-muted); }
    .pp-link { stroke:var(--color-fg-muted); stroke-dasharray:3 3; stroke-width:1; opacity:.6; }
    .pp-bar { transition:opacity .15s; } .pp-bar:hover { opacity:.8; }
    .pp-tip { position:absolute; z-index:20; pointer-events:none; opacity:0; transition:opacity .12s; max-width:220px; padding:7px 10px; border-radius:10px;
      background:var(--color-panel); border:1px solid var(--color-border-line); color:var(--color-fg); font-size:12px; line-height:1.4; box-shadow:0 10px 24px -10px rgb(0 0 0 / .5); }
    .pp-card { cursor:pointer; text-align:left; }
    .pp-card[aria-pressed="true"] { outline:2px solid var(--px-accent); outline-offset:2px; }
    .pp-seg button[aria-pressed="true"] { background:linear-gradient(90deg, rgb(249 115 22 / .22), rgb(245 158 11 / .12)); border-color:rgb(249 115 22 / .45); color:#FDE68A; font-weight:600; }
    html.light .pp-seg button[aria-pressed="true"] { color:#B45309; }
    .pp-tab[aria-selected="true"] { background:rgb(249 115 22 / .16); border-color:rgb(249 115 22 / .45); color:#FDE68A; font-weight:600; }
    html.light .pp-tab[aria-selected="true"] { color:#B45309; }
    .pp-bar-cell { display:flex; align-items:center; gap:6px; justify-content:flex-end; }
    .pp-bar-cell i { display:inline-block; width:46px; height:6px; border-radius:4px; background:var(--color-border-line); overflow:hidden; }
    .pp-bar-cell i b { display:block; height:100%; border-radius:4px; }
    .pp-pill { display:inline-block; padding:1px 8px; border-radius:999px; font-size:11px; font-weight:600; }
    .pp-r-Red { background:rgb(239 68 68 / .16); color:#FCA5A5; border:1px solid rgb(239 68 68 / .4); }
    .pp-r-Orange { background:rgb(249 115 22 / .16); color:#FDBA74; border:1px solid rgb(249 115 22 / .4); }
    .pp-r-Yellow { background:rgb(234 179 8 / .16); color:#FDE047; border:1px solid rgb(234 179 8 / .4); }
    .pp-r-Green { background:rgb(34 197 94 / .16); color:#86EFAC; border:1px solid rgb(34 197 94 / .4); }
    .pp-r-Grey { background:rgb(148 163 184 / .16); color:#CBD5E1; border:1px solid rgb(148 163 184 / .4); }
    html.light .pp-r-Red { color:#B91C1C; } html.light .pp-r-Orange { color:#C2410C; } html.light .pp-r-Yellow { color:#A16207; }
    html.light .pp-r-Green { color:#15803D; } html.light .pp-r-Grey { color:#475569; }
    select.pp-f { appearance:auto; }
  </style>
'''

def header(title, badge, sub):
    return f'''<!-- BEGIN: TopHeaderBar -->
<header class="sticky top-0 z-30 bg-navy-950/90 backdrop-blur-xl border-b border-navy-750/70 px-6 py-3.5 flex flex-wrap items-center justify-between gap-4" data-purpose="top-header">
<div>
<h1 class="text-lg font-bold text-white tracking-tight flex items-center gap-2">{title}
<span class="text-[11px] font-normal text-slate-400 px-2 py-0.5 rounded-full bg-navy-850 border border-navy-750" id="page-badge">{badge}</span>
</h1>
<p class="text-xs text-slate-400">{sub}</p>
</div>
<div class="flex items-center gap-2.5 flex-wrap">
<a class="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-navy-900 border border-navy-750 text-xs font-medium text-slate-200 hover:bg-navy-800 transition" href="summary.html">Overview</a>
<a class="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-navy-900 border border-navy-750 text-xs font-medium text-slate-200 hover:bg-navy-800 transition" href="app.html#dcc">Command Center</a>
<button class="p-2 rounded-xl bg-navy-900 border border-navy-750 text-slate-300 hover:text-white hover:border-navy-600 transition" id="theme-toggle" title="Switch light or dark theme" aria-label="Switch light or dark theme" type="button">
<svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewbox="0 0 24 24"><path d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" stroke-linecap="round" stroke-linejoin="round"></path></svg>
</button>
</div>
</header>
<!-- END: TopHeaderBar -->
'''

def page(name, title_tag, nav, hdr, body, script):
    h = re.sub(r'<title>.*?</title>', f'<title>{title_tag}</title>', head, count=1, flags=re.S)
    out = (h + EXTRA_HEAD + '</head>\n<body class="min-h-screen flex bg-navy-950 text-slate-200 antialiased selection:bg-orange-500/30 selection:text-orange-200">\n'
           + sidebar(nav) + '\n<div class="flex-1 flex flex-col min-w-0">\n' + hdr + '<main class="p-6 space-y-6 max-w-[1600px] w-full mx-auto">\n' + body + '\n</main>\n</div>\n'
           + '<script src="data/bundle.js"></script>\n<script src="src/tabulator.min.js"></script>\n<script src="src/xlsx.full.min.js"></script>\n<script src="src/tabs.js"></script>\n<script src="src/pages.js"></script>\n'
           + '<script src="src/fin.js"></script>\n<script src="src/finui.js"></script>\n'
           + script + '\n</body></html>\n')
    (D / name).write_text(out, encoding='utf-8'); print('wrote', name, len(out))

for part in sys.argv[1:]:
    exec((HERE / part).read_text(encoding='utf-8'))
