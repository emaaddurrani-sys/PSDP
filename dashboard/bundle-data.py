#!/usr/bin/env python3
"""Pack dashboard/data/*.json into data/bundle.js so local-preview.html also
works when opened straight from disk (file://), where browsers block fetch().
Run again after changing any file in data/:  python3 bundle-data.py"""
import json, pathlib

here = pathlib.Path(__file__).parent
names = ['register', 'books', 'districts', 'dups', 'pvmetrics', 'pvschemes', 'pvtrend', 'pkmap', 'dcpop', 'dupcands', 'fpa2627']
data = {n: json.loads((here / 'data' / f'{n}.json').read_text(encoding='utf-8')) for n in names}
out = here / 'data' / 'bundle.js'
out.write_text('window.__PSDP_DATA=' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8')
print(f'wrote {out} ({out.stat().st_size / 1e6:.1f} MB)')
