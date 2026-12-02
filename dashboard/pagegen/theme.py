#!/usr/bin/env python3
"""Applies the PSDP Pulse visual theme ("Ledger & Saffron") to summary.html and app.html (the other pages copy
their <head> from summary.html in make_pages.py): Tailwind palette and fonts, IBM Plex fonts and src/ledger.css.
Idempotent. Run after nav.py:  python3 pagegen/theme.py"""
import pathlib, re
D = pathlib.Path(__file__).resolve().parent.parent
PALETTE = """colors: {
            navy: { 950: '#0A0F22', 900: '#10173A', 850: '#141C3F', 800: '#192246', 750: '#232E58', 700: '#2E3B6B', 600: '#465489' },
            accent: { orange: '#E3A03A', amber: '#ECB65F' },
            orange: { 300: '#F2C77E', 400: '#EDB458', 500: '#E3A03A', 600: '#C98722' },
            amber: { 100: '#F8EAD0', 200: '#F6DDAF', 300: '#F2CB86', 400: '#ECB65F', 500: '#E3A03A' },
            slate: { 100: '#F1ECE2', 200: '#E6E0D3', 300: '#CFC8B9', 400: '#A39D90', 500: '#7E796F', 600: '#5E5A53' },
            sky: { 300: '#A9BFF0', 400: '#7D9DE6', 500: '#5B83DE' },
            emerald: { 300: '#8EDCD2', 400: '#4CC7B8', 500: '#2BB3A3' },
            rose: { 300: '#F0A9AE', 400: '#E47F86', 500: '#D65A63' }
          },
          fontFamily: {
            sans: ['IBM Plex Sans', 'ui-sans-serif', 'system-ui', '-apple-system', 'sans-serif'],
            serif: ['IBM Plex Serif', 'Georgia', 'serif'],
          }"""
FONTS = ('<!-- BEGIN: Theme -->\n<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n'
         '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600;700&family=IBM+Plex+Serif:wght@500;600&display=swap">\n'
         '<link rel="stylesheet" href="src/ledger.css">\n<!-- END: Theme -->\n')
for name in ('summary.html', 'app.html'):
    p = D / name; s = p.read_text(encoding='utf-8')
    s = re.sub(r"colors:\s*\{\s*navy:.*?fontFamily:\s*\{.*?\}", PALETTE, s, count=1, flags=re.S)
    s = re.sub(r"<!-- BEGIN: Theme -->.*?<!-- END: Theme -->\n", '', s, flags=re.S)
    s = s.replace('</head>', FONTS + '</head>', 1)
    p.write_text(s, encoding='utf-8'); print('theme applied to', name)
