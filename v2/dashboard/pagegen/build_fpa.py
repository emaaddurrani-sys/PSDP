#!/usr/bin/env python3
"""Foreign project assistance (FPA) split of the FY 2026-27 book, per scheme, from the PSDP database workbook
(data sources/PSDP data base .xlsx, sheet Master_DB, as printed in the 2026-27 book). Writes data/fpa2627.json
with only the schemes that have an FPA component; every other scheme is wholly GoB-funded.
Run:  python3 pagegen/build_fpa.py"""
import json, pathlib, openpyxl
D = pathlib.Path(__file__).resolve().parent.parent
wb = openpyxl.load_workbook(D.parent / 'data sources' / 'PSDP data base .xlsx', read_only=True, data_only=True)
rows = list(wb['Master_DB'].iter_rows(values_only=True)); h = rows[0]
f = lambda x: round(float(x), 3) if x not in (None, '') else 0.0
out = {}
for r in rows[1:]:
    r = dict(zip(h, r))
    if not r['Project ID'] or f(r['Cost FPA']) <= 0: continue
    out[r['Project ID']] = [f(r['Cost FPA']), f(r['Exp to Jun-26 FPA']), f(r['Alloc 26-27 FPA']), f(r['Throw-fwd GOB']), f(r['Throw-fwd FPA'])]
(D / 'data' / 'fpa2627.json').write_text(json.dumps({'source': 'PSDP 2026-27 book (Master_DB): FPA cost, expenditure to Jun-26, allocation 2026-27, printed throw-forward GoB and FPA (PKR million)',
    'fields': ['cost_fpa', 'exp_fpa', 'alloc_fpa', 'tf_gob_printed', 'tf_fpa_printed'], 'rows': out}, separators=(',', ':')), encoding='utf-8')
print('fpa2627.json:', len(out), 'schemes with foreign project assistance')
