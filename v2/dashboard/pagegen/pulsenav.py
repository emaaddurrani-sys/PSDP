"""PSDP Pulse top navigation (Pulse Glass). One source for summary.html, app.html and every generated page.
render(active) returns the header markup with the active page and its group marked."""
import html

ICON = {
    'home': '<path d="M3 11.5 12 4l9 7.5M5.5 9.5V20h13V9.5"/><path d="M10 20v-5h4v5"/>',
    'clock': '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    'globe': '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.5 2.6 2.5 14.4 0 17M12 3.5c-2.5 2.6-2.5 14.4 0 17"/>',
    'list': '<path d="M8 6h12M8 12h12M8 18h8M4 6h.01M4 12h.01M4 18h.01"/>',
    'warn': '<path d="M12 4 2.8 19.5h18.4z"/><path d="M12 10v4M12 17h.01"/>',
    'legacy': '<path d="M6 3h12M6 21h12M7 3c0 5 10 5 10 9s-10 4-10 9M17 3c0 5-10 5-10 9s10 4 10 9"/>',
    'copy': '<rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
    'passport': '<rect x="5" y="3" width="14" height="18" rx="2.5"/><circle cx="12" cy="10" r="3"/><path d="M9 16h6"/>',
    'flow': '<path d="M3 7h6c4 0 4 10 8 10h4M3 17h6c1.6 0 2.5-1.6 3.2-3.5M21 7h-4c-1.6 0-2.5 1.6-3.2 3.5"/>',
    'check': '<circle cx="12" cy="12" r="8.5"/><path d="m8.5 12.2 2.4 2.3 4.6-4.9"/>',
    'studio': '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/>',
    'bars': '<path d="M4 20V11M10 20V5M16 20v-7M22 20H2"/>',
    'compare': '<path d="M7 4v16M17 4v16M3 8h8M13 16h8"/>',
    'shield': '<path d="M12 3 5 6v5.5c0 4.3 3 7.7 7 9.5 4-1.8 7-5.2 7-9.5V6z"/><path d="m9 12 2 2 4-4"/>',
    'phone': '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
    'map': '<path d="m9 4-5 2v14l5-2 6 2 5-2V4l-5 2z"/><path d="M9 4v14M15 6v14"/>',
    'finance': '<path d="M4 19h16M6 16V9M10 16V6M14 16v-5M18 16V8"/>',
    'chev': '<path d="m6 9 6 6 6-6"/>',
}
# (tab label, tab icon, menu id, [(heading, [(key, href, icon, title, description)])])
TABS = [
    ('Overview', 'home', 'pg-m-overview', [
        ('Executive intelligence', [
            ('overview', 'summary.html', 'home', 'Executive Overview', 'The financial pulse of PSDP 2026-27'),
            ('insights', 'insights.html', 'clock', 'Historical PSDP Analysis', 'Three PSDP books compared, 2024–25 to 2026–27'),
            ('command-center', 'app.html#dcc', 'globe', 'Command Center', 'Live map, briefings and the data assistant'),
        ])]),
    ('Schemes', 'list', 'pg-m-schemes', [
        ('Project diagnostics', [
            ('schemes', 'schemes.html', 'list', 'All PSDP Schemes', 'Every scheme with filters and export'),
            ('problematic-reg', 'problematic.html', 'warn', 'Problematic Schemes', 'Red and Orange risk tiers'),
            ('legacy-reg', 'legacy.html', 'legacy', 'Legacy Schemes', 'Long-running schemes by age and cost'),
            ('duplicates', 'duplicates.html', 'copy', 'Duplicate & Repetitive Schemes', 'Candidate pairs awaiting verification'),
            ('spending', 'spending.html', 'finance', 'Spending Record', 'Actual spending of each scheme, for information'),
            ('scheme', 'scheme.html', 'passport', 'Scheme Passport', 'One scheme: history, money and risk'),
        ])]),
    ('Finance', 'finance', 'pg-m-finance', [
        ('Financial intelligence', [
            ('throwforward', 'throwforward.html', 'flow', 'Throw-Forward Analysis', 'What remains to be paid, and where it goes'),
            ('completion', 'completion.html', 'check', 'FY 2026–27 Completion', 'Which schemes can finish this year'),
            ('optimize', 'optimize.html', 'studio', 'Capital Allocation Studio', 'Complete the most schemes with the money available'),
        ])]),
    ('Analytics', 'bars', 'pg-m-analytics', [
        ('Performance intelligence', [
            ('deptwise', 'department-wise.html', 'list', 'Department-wise Portfolio', 'Schemes, cost and allocation of every department'),
            ('departments', 'departments.html', 'bars', 'Department & Sector Performance', 'Who delivers, who carries the backlog'),
            ('provinces', 'app.html#compare', 'compare', 'Balochistan vs Provinces', 'Development spending across Pakistan'),
        ]),
        ('Resources', [
            ('validation', 'validation.html', 'shield', 'Data Validation', 'Reconciliation against the printed PSDP books'),
            ('app', 'pulse.html', 'phone', 'PSDP Pulse App', 'Install on phone or desktop'),
        ])]),
    ('Atlas', 'map', None, 'app.html#dcc'),
]
PARENT = {'projects': 'schemes'}


def svg(name, cls=''):
    return f'<svg{" class=" + chr(34) + cls + chr(34) if cls else ""} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{ICON[name]}</svg>'


def render(active=None):
    active = PARENT.get(active, active)
    out = ['<!-- BEGIN: PulseNav -->',
           '<header class="pg-top" data-purpose="pulse-navigation">',
           '<button class="pg-ib pg-burger" id="pg-side-btn" type="button" aria-label="Open the side panel" aria-expanded="false" aria-controls="pg-side" title="Side panel ( [ )">'
           '<svg viewBox="0 0 24 24"><path d="M4 6.5h16M4 12h16M4 17.5h10"/></svg></button>',
           '<a class="pg-brand" href="summary.html" aria-label="PSDP Pulse, Executive Overview">',
           '<img src="brand/pulse-emblem-128.png" alt="" width="36" height="36">',
           '<span class="pg-word"><b>PSDP</b><i>Pulse</i><span class="pg-dot" aria-hidden="true"></span></span></a>',
           '<span class="pg-gov">Balochistan · Development<br>Intelligence</span>',
           '<nav class="pg-nav" aria-label="Main"><span class="pg-ind" aria-hidden="true"></span>']
    for tab in TABS:
        label, icon, mid = tab[0], tab[1], tab[2]
        if mid is None:
            on = active == 'atlas'
            out.append(f'<div class="pg-g"><a class="pg-tab{" on" if on else ""}" href="{tab[3]}" data-icon="{html.escape(svg(icon))}">{label}</a></div>')
            continue
        groups = tab[3]
        keys = [k for _, items in groups for k, *_ in items]
        on = active in keys
        menu = [f'<div class="pg-menu pg-glass-3" id="{mid}" role="menu">']
        for head, items in groups:
            menu.append(f'<h6>{head}</h6>')
            for key, href, ic, title, desc in items:
                cur = ' aria-current="page"' if key == active else ''
                menu.append(f'<a href="{href}" role="menuitem" data-nav="{key}"{cur}><span class="ic">{svg(ic)}</span><b>{title}</b><span>{desc}</span></a>')
        menu.append('</div>')
        out.append(f'<div class="pg-g" style="position:relative"><button class="pg-tab{" on" if on else ""}" type="button" aria-haspopup="true" aria-expanded="false" '
                   f'aria-controls="{mid}" data-icon="{html.escape(svg(icon))}"{" aria-current=" + chr(34) + "true" + chr(34) if on else ""}>{label}{svg("chev", "chev")}</button>'
                   + ''.join(menu) + '</div>')
    out.append('</nav>')
    out.append('<div class="pg-tools">'
               '<button class="pg-kbd" type="button" data-pg-search aria-label="Search (Ctrl K)"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg><span>Search</span><kbd>Ctrl K</kbd></button>'
               '<span id="pg-switch-slot"></span>'
               '<div class="pg-theme"><button class="pg-ib" id="pg-theme-btn" type="button" aria-haspopup="true" aria-expanded="false" aria-label="Appearance"></button>'
               '<div class="pg-theme-menu pg-glass-3" role="menu" aria-label="Appearance">'
               '<button type="button" role="menuitemradio" data-theme="dark"><svg viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>Emerald Glass · dark</button>'
               '<button type="button" role="menuitemradio" data-theme="light"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>Pearl Glass · light</button>'
               '<button type="button" role="menuitemradio" data-theme="system"><svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/></svg>Match this device</button>'
               '</div></div></div>')
    out.append('</header>')
    out.append('<!-- END: PulseNav -->')
    return '\n'.join(out)
