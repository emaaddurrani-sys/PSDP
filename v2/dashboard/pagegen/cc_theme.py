#!/usr/bin/env python3
"""Pulse Glass build of the Command Center and the PSDP Pulse app (idempotent; originals are never edited).
Every colour in their stylesheets and scripts is moved onto the Emerald / Pearl palette by hue family, keeping its
lightness: navy and slate -> emerald greens and sage, orange and amber -> champagne, blue -> sapphire,
violet -> teal, red and pink -> coral. Writes:
  src/cc/*.css, src/cc/*.js  themed copies
  cc.html                    the Command Center page used inside app.html (a copy of local-preview.html)
  src/cc/pulse.css           the app's stylesheet (pulse.html links it)
Run:  python3 pagegen/cc_theme.py"""
import colorsys, pathlib, re
D = pathlib.Path(__file__).resolve().parent.parent
OUT = D / 'src' / 'cc'; OUT.mkdir(exist_ok=True)


def tone(r, g, b):
    h, l, s = colorsys.rgb_to_hls(r / 255, g / 255, b / 255); H = h * 360
    if (s < 0.06 and (l > 0.95 or l < 0.04)) or l > 0.985: return r, g, b               # white, black
    if s < 0.16 or (175 <= H <= 262 and s < 0.62) or (l < 0.2 and 170 <= H <= 270):     # navy, slate, grey
        nh, ns = 156, (0.55 if l < 0.22 else s * 0.75 if l < 0.86 else s * 0.45)
        nl = l * 0.94 if l < 0.22 else l
    elif 175 <= H <= 262:                                                                 # saturated blue -> sapphire
        nh, ns, nl = 214, min(s, 0.7), l
    elif 14 <= H < 62:                                                                    # orange, amber, gold -> champagne
        nh, ns, nl = 41, (0.55 if l > 0.42 else 0.5), max(l, min(0.8, l * 0.6 + 0.36)) if l > 0.3 else l
    elif 262 < H <= 325:                                                                  # violet, indigo, purple -> teal
        nh, ns, nl = 172, s * 0.7, l
    elif H > 325 or H < 14:                                                               # red, pink -> coral
        nh, ns, nl = 0, min(s, 0.66) * 0.9, max(l, 0.55) if l > 0.4 else l
    else:                                                                                 # green, teal -> emerald
        nh, ns, nl = 156, min(s, 0.7), l
    rr, gg, bb = colorsys.hls_to_rgb(nh / 360, nl, ns)
    return round(rr * 255), round(gg * 255), round(bb * 255)


HEX6 = re.compile(r'#([0-9a-fA-F]{6})\b'); HEX3 = re.compile(r'#([0-9a-fA-F]{3})\b(?![0-9a-fA-F])')
RGBC = re.compile(r'rgba?\(\s*(\d{1,3})\s*[, ]\s*(\d{1,3})\s*[, ]\s*(\d{1,3})(\s*[,/][^)]*)?\)')


def recolour(s, css):
    s = HEX6.sub(lambda m: '#%02X%02X%02X' % tone(*(int(m.group(1)[i:i + 2], 16) for i in (0, 2, 4))), s)
    if css: s = HEX3.sub(lambda m: '#%02X%02X%02X' % tone(*(int(c * 2, 16) for c in m.group(1))), s)
    def rgb(m):
        r, g, b = tone(int(m.group(1)), int(m.group(2)), int(m.group(3))); rest = m.group(4) or ''
        comma = ',' in m.group(0)[:m.end(3) - m.start(0)]
        return (f'rgba({r},{g},{b}{rest})' if comma else f'rgb({r} {g} {b}{rest})') if rest else (f'rgb({r},{g},{b})' if comma else f'rgb({r} {g} {b})')
    return RGBC.sub(rgb, s)


EXTRA = '''/* Pulse Glass type and shape for the Command Center */
@font-face{font-family:'Newsreader';font-style:normal;font-weight:300 800;font-display:swap;src:url(../../fonts/newsreader-latin-opsz-normal.woff2) format('woff2')}
@font-face{font-family:'Inter';font-style:normal;font-weight:100 900;font-display:swap;src:url(../../fonts/inter-latin-opsz-normal.woff2) format('woff2')}
.px h1,.px h2,.px .px-title,.dc h1,.iq-pt,.px-kv,.dc-kv,.pv-cv{font-family:'Newsreader',Georgia,serif!important;font-weight:500!important;letter-spacing:-.01em}
.px-card,.px-kpi,.dc-pan,.dc-dock,.px-filters{border-radius:20px!important}
'''

APP = ''':root{--bg:#061D16;--bg2:#09251E;--panel:#0C2A22;--panel2:#102E25;--line:#26473A;--line2:#36594B;--fg:#F7F4EA;--fg2:#D5E1D9;--mut:#A7C5B8;--acc:#DCC58C;--acc2:#D9AD62;--acc-soft:rgb(220 197 140 / .14);--ok:#46D9A0;--sky:#78A9E8;--yel:#D9AD62;--amb:#D9AD62;--rose:#E68181;--pur:#5FC8BE;--slate:#A7C5B8;--teal:#5FC8BE;--ind:#78A9E8}
html.light{--bg:#F5F6F8;--bg2:#FAFAF7;--panel:#FFFFFF;--panel2:#F4F7F5;--line:#D8E1DD;--line2:#CBD7D1;--fg:#142B24;--fg2:#2E4A3F;--mut:#536C61;--acc:#3568C8;--acc2:#B58B45;--acc-soft:rgb(53 104 200 / .10);--ok:#087D58;--sky:#3568C8;--yel:#B58B45;--amb:#B58B45;--rose:#C65D5D;--pur:#159C9C;--slate:#7C9389;--teal:#159C9C;--ind:#3568C8}
img.logo{background:none!important;box-shadow:0 6px 16px -6px rgb(0 0 0 / .5)!important;border-radius:10px}
.hero .big,.kv b,.stat b,h1,h2{font-family:'Newsreader',Georgia,serif;font-weight:500;letter-spacing:-.01em}
'''


# map and chart ramps that should read as the emerald palette rather than blue (applied before recolouring)
RAMPS = {
    'iq.js': [("d3.interpolateRgb('#123f78', '#9dc8f7') : d3.interpolateRgb('#cce3fd', '#1757ac')", "d3.interpolateRgb('#0E3A2D', '#9CE9C6') : d3.interpolateRgb('#D9F2E7', '#0A6B4C')")],
    'dcc.js': [("d3.interpolateRgb(d ? '#0f3550' : '#dbeefe', d ? '#7dd3fc' : '#0369a1')", "d3.interpolateRgb(d ? '#0E3A2D' : '#D9F2E7', d ? '#8FE8C4' : '#0A6B4C')")],
    'ui.js': [("px.blues = d3.interpolateRgb('#A9C1F7', '#1F3F99')", "px.blues = d3.interpolateRgb('#BFE9D6', '#0A6B4C')")],
}


def main():
    lp = (D / 'local-preview.html').read_text(encoding='utf-8')
    css = re.findall(r"href='src/([\w-]+\.css)'", lp); js = re.findall(r"src='src/([\w-]+\.js)'", lp) + ['d3.min.js']
    for f in css + ['pulse.css']:
        t = recolour((D / 'src' / f).read_text(encoding='utf-8'), True)
        if f == 'design.css': t += '\n' + EXTRA
        if f == 'pulse.css': t += '\n' + EXTRA.split('.px h1')[0] + APP
        (OUT / f).write_text(t, encoding='utf-8')
    for f in js:
        if f in ('d3.min.js', 'tabulator.min.js'): continue
        src = (D / 'src' / f).read_text(encoding='utf-8')
        for a, b in RAMPS.get(f, []):
            assert a in src, (f, a); src = src.replace(a, b)
        (OUT / f).write_text(recolour(src, False), encoding='utf-8')
    out = lp
    for f in css: out = out.replace(f"href='src/{f}'", f"href='src/cc/{f}'")
    for f in js:
        if f not in ('d3.min.js', 'tabulator.min.js'): out = out.replace(f"src='src/{f}'", f"src='src/cc/{f}'")
    out = recolour(out, False)  # inline styles and colours in the page itself
    (D / 'cc.html').write_text(out, encoding='utf-8')
    # app.html frames the themed Command Center; pulse.html uses the themed app stylesheet
    a = (D / 'app.html').read_text(encoding='utf-8').replace("frame.src = 'local-preview.html?embed=1#'", "frame.src = 'cc.html?embed=1#'")
    if "addEventListener('pg:theme'" not in a:
        a = a.replace("    mark(pageOf());\n    frame.src", "    document.addEventListener('pg:theme', function (e) { send({ theme: e.detail }); });\n    mark(pageOf());\n    frame.src")
    (D / 'app.html').write_text(a, encoding='utf-8')
    p = (D / 'pulse.html').read_text(encoding='utf-8').replace('href="src/pulse.css"', 'href="src/cc/pulse.css"')
    (D / 'pulse.html').write_text(p, encoding='utf-8')
    import glass; glass.bust()  # versioned links, so browsers load the new files at once
    print('Command Center and app themed:', len(css), 'stylesheets,', len(js) - 1, 'scripts')


main()
