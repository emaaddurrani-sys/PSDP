#!/usr/bin/env python3
"""Executive Overview opening (Pulse Glass): hero, financial pulse cards, portfolio trend, completion outlook,
Capital Allocation Studio strip and the diagnostics strip. Replaces the old briefing banner in summary.html.
Every figure is filled by src/overview.js from the FIN engine. Idempotent:  python3 pagegen/overview.py"""
import pathlib, re
D = pathlib.Path(__file__).resolve().parent.parent

ICO = {
    'layers': '<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>',
    'bars': '<path d="M6 20v-6M12 20V8M18 20V4"/>',
    'cycle': '<path d="M20 11a8 8 0 0 0-14.6-4.5M4 4v3.5h3.5M4 13a8 8 0 0 0 14.6 4.5M20 20v-3.5h-3.5"/>',
    'check': '<circle cx="12" cy="12" r="8.5"/><path d="m8.5 12.2 2.4 2.3 4.6-4.9"/>',
    'warn': '<path d="M12 4 2.8 19.5h18.4z"/><path d="M12 10v4M12 17h.01"/>',
    'copy': '<rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
    'bolt': '<path d="M13 3 5 13.5h6L10 21l8-10.5h-6z"/>',
    'coins': '<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6"/>',
    'target': '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/>',
    'arrow': '<path d="M5 12h14M13 6l6 6-6 6"/>',
    'chev': '<path d="m9 6 6 6-6 6"/>',
    'expand': '<path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/>',
    'play': '<path d="M8 5.5v13l10.5-6.5z"/>',
}
def i(n, c='i'): return f'<svg class="{c}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{ICO[n]}</svg>'

KPI = lambda key, icon, tone, label: f'''<button type="button" class="ov-kpi pg-glass-2" data-k="{key}" style="--tone:var(--pg-{tone})">
<span class="ov-ic">{i(icon)}</span><span class="ov-kl" data-l>{label}</span><span class="ov-kv" data-v>–</span><span class="ov-ks" data-s></span>
<svg class="ov-spark" viewBox="0 0 160 46" preserveAspectRatio="none" aria-hidden="true" data-spark></svg></button>'''

DIAG = lambda key, icon, tone, label: f'''<button type="button" class="ov-dg" data-d="{key}" style="--tone:var(--pg-{tone})">{i(icon)}<b data-v>–</b><span>{label}</span></button>'''

HTML = f'''<!-- BEGIN: PulseOverview -->
<section class="ov-hero" aria-labelledby="ov-h">
<div class="ov-land" aria-hidden="true"></div>
<div class="ov-copy">
<p class="ov-eyebrow">Provincial development intelligence</p>
<h2 id="ov-h">The financial pulse of Balochistan’s <em>development.</em></h2>
<p class="ov-lede">Portfolio, throw-forward, completion and investment priorities for every scheme in the Balochistan PSDP, read straight from the printed books.</p>
<div class="ov-cta"><a class="ov-btn ov-primary" href="schemes.html">{i('play')}Explore the portfolio</a><a class="ov-btn" href="app.html?open=brief#dcc">Leadership briefing</a></div>
</div>
<div class="ov-card pg-glass-2">
<label class="ov-fy">{'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="2.5"/><path d="M4 10h16M9 3v4M15 3v4"/></svg>'}<select id="ov-fy" aria-label="Financial year"></select></label>
<p class="ov-cl">Development portfolio · approved cost</p>
<p class="ov-cv" id="ov-port">–</p>
<p class="ov-cd"><span class="ov-delta" id="ov-port-d"></span><span id="ov-port-s"></span></p>
<a class="ov-go" href="schemes.html" aria-label="Open all schemes">{i('chev')}</a>
</div>
</section>
<section class="ov-kpis" aria-label="Financial pulse">
{KPI('alloc', 'layers', 'brand', 'Allocation')}
{KPI('exp', 'bars', 'sapphire', 'Expenditure')}
{KPI('tf', 'cycle', 'amber', 'Throw-forward')}
{KPI('done', 'check', 'brand', 'Expected completions')}
</section>
<section class="ov-panel pg-glass-2 ov-fund" aria-labelledby="ov-fh">
<header><div><h2 id="ov-fh">Completion and funding by source</h2><p>FY 2026–27 book. GoB = Government of Balochistan; FPA = foreign project assistance (donor funding). Click a figure for its schemes.</p></div>
<a class="ov-ib" href="completion.html#a3" aria-label="Open FY 2026–27 completion">{i('expand')}</a></header>
<div class="ov-fund-grid">
<div class="ov-fstats">
<button type="button" class="ov-fs" data-f="full" style="--tone:var(--pg-brand)"><span>Expected to complete by 30 Jun 2027</span><b data-v>–</b><em data-s></em></button>
<button type="button" class="ov-fs" data-f="gob" style="--tone:var(--pg-teal)"><span>No GoB liability left after 2026–27</span><b data-v>–</b><em data-s></em></button>
<button type="button" class="ov-fs" data-f="wait" style="--tone:var(--pg-sapphire)"><span>GoB funded, waiting on FPA funds</span><b data-v>–</b><em data-s></em></button>
</div>
<div class="ov-fbars" id="ov-fbars"></div>
</div>
</section>
<section class="ov-row">
<div class="ov-panel pg-glass-2 ov-trend">
<header><div><h2>Portfolio trend</h2><p>Approved cost, expenditure and throw-forward across the three PSDP books</p></div>
<div class="ov-legend"><span style="--c:var(--pg-sapphire)">Approved cost</span><span style="--c:var(--pg-brand)">Expenditure</span><span style="--c:var(--pg-champagne)">Throw-forward</span></div>
<a class="ov-ib" href="throwforward.html" aria-label="Open the throw-forward analysis">{i('expand')}</a></header>
<div class="ov-chart" id="ov-trend"></div>
</div>
<div class="ov-panel pg-glass-2 ov-comp">
<header><div><h2>Completion outlook</h2><p>Current-year schemes by what it takes to finish them</p></div><a class="ov-ib" href="completion.html" aria-label="Open FY 2026–27 completion">{i('expand')}</a></header>
<div class="ov-donut-wrap"><div class="ov-donut" id="ov-donut"></div><ul class="ov-dl" id="ov-dl"></ul></div>
</div>
</section>
<section class="ov-panel pg-glass-2 ov-years" aria-labelledby="ov-yh">
<header><div><h2 id="ov-yh">When schemes are expected to finish</h2><p>FY 2026–27 from the completion assessment; later years assume each scheme keeps receiving its 2026–27 allocation every year, so they are indicative</p></div><a class="ov-ib" href="completion.html#yrs" aria-label="Open the completion analysis">{i('expand')}</a></header>
<div id="ov-years"></div>
</section>
<section class="ov-row ov-row2">
<a class="ov-studio pg-glass-2" href="optimize.html">
<span class="ov-sic">{i('target')}</span>
<span><b>Capital Allocation Studio</b><span id="ov-studio">Find the schemes that finish soonest for the money available.</span></span>
<span class="ov-round">{i('arrow')}</span></a>
<div class="ov-diag pg-glass-2" role="group" aria-label="Portfolio diagnostics">
{DIAG('prob', 'warn', 'coral', 'Problematic')}
{DIAG('dup', 'copy', 'sapphire', 'Potential duplicates')}
{DIAG('lt50', 'bolt', 'amber', '&lt; 50% throw-forward at 30 Jun 2026')}
{DIAG('pri', 'coins', 'brand', 'Additional funding for priority completion')}
</div>
</section>
<!-- END: PulseOverview -->'''

p = D / 'summary.html'; s = p.read_text(encoding='utf-8')
if '<!-- BEGIN: PulseOverview -->' in s:
    a = s.index('<!-- BEGIN: PulseOverview -->'); b = s.index('<!-- END: PulseOverview -->') + len('<!-- END: PulseOverview -->')
else:
    a = s.index('<!-- BEGIN: Executive Narrative Briefing -->'); b = s.index('<!-- END: Executive Narrative Briefing -->') + len('<!-- END: Executive Narrative Briefing -->')
s = s[:a] + HTML + s[b:]
s = re.sub(r'<body class="', '<body data-page="home" class="', s, count=1) if 'data-page="home"' not in s else s
if 'data-unit="B"' not in s:  # the Executive Overview reads in PKR billion (owner's choice, 4 Dec 2026)
    s = s.replace('<body data-page="home"', '<body data-page="home" data-unit="B"', 1)
if 'src/overview.js' not in s:
    s = s.replace('<!-- END: DecisionScripts -->', '<script src="src/overview.js"></script>\n<!-- END: DecisionScripts -->', 1)
p.write_text(s, encoding='utf-8'); print('overview written to summary.html')
