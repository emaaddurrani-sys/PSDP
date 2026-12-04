#!/usr/bin/env python3
"""Independent check of the dashboard's financial figures.
Recomputes every headline figure straight from the data file (dashboard/data/bundle.js) in Python, without the
dashboard's JavaScript engine, and compares it with (1) the printed PSDP book totals and (2) what the engine reports.
Run:  python3 tests/independent_check.py      (exit code 1 if any check fails)"""
import json, math, pathlib, subprocess, sys
T = pathlib.Path(__file__).resolve().parent; D = T.parent / 'dashboard'
s = (D / 'data' / 'bundle.js').read_text(encoding='utf-8'); data = json.loads(s[s.index('{'):s.rindex('}') + 1])
R = data['register']; cols = R['columns']; dicts = R['dicts']
rows = [{c: (dicts[c][v] if c in dicts and v is not None else v) for c, v in zip(cols, a)} for a in R['data']]
printed = {r['book']: r for r in data['books']['rows']}
E = json.loads(subprocess.run(['node', str(T / 'engine_figures.js')], capture_output=True, text=True, check=True).stdout)
num = lambda x: isinstance(x, (int, float)) and not (isinstance(x, float) and math.isnan(x))
res = []
def chk(area, name, expect, got, tol=0.05):
    ok = (expect == got) if not (num(expect) and num(got)) else abs(expect - got) <= tol
    res.append((area, name, expect, got, 'PASS' if ok else 'FAIL'))

BOOK = {'2425': ('2024-25', 2024), '2526': ('2025-26', 2025), '2627': ('2026-27', 2026)}
for b, (label, y) in BOOK.items():
    rs = [r for r in rows if r['in_' + b] == 1]
    n = len(rs); newN = sum(1 for r in rs if r['id_year'] == y)
    cost = sum(r['cost_' + b] or 0 for r in rs); exp = sum(r['exp_' + b] or 0 for r in rs); alloc = sum(r['alloc_' + b] or 0 for r in rs)
    p = printed[label]
    chk('Printed book totals', f'{label} schemes', p['schemes'], n, 0)
    chk('Printed book totals', f'{label} new schemes', p['new_n'], newN, 0)
    chk('Printed book totals', f'{label} approved cost (PKR M)', round((p['cost_gob_bn'] + p['cost_fpa_bn']) * 1000, 1), round(cost, 1), 1)
    chk('Printed book totals', f'{label} expenditure (PKR M)', round(p['exp_bn'] * 1000, 1), round(exp, 1), 1)
    chk('Printed book totals', f'{label} allocation (PKR M)', round(p['alloc_total_bn'] * 1000, 1), round(alloc, 1), 1)
    e = E['books'][b]
    for k, v in (('n', n), ('newN', newN), ('cost', cost), ('exp', exp), ('alloc', alloc), ('tf', cost - exp)):
        chk('Engine vs independent', f'{label} {k}', round(v, 1), e[k], 0.15)

# FY 2026-27 (current book): every headline figure
c = [r for r in rows if r['in_2627'] == 1]
cost = lambda r: r['cost_2627']; exp = lambda r: r['exp_2627']; al = lambda r: r['alloc_2627']
tf = lambda r: cost(r) - exp(r); addl = lambda r: max(0.0, tf(r) - al(r))
isnew = lambda r: r['id_year'] == 2026
def cls(r):  # PKR 0.01 M or less of additional funding is book rounding: fully funded
    if not cost(r) or cost(r) <= 0: return 'nodata'
    a, sh = addl(r), addl(r) / cost(r)
    return 'full' if a <= 0.011 else 'minor' if sh <= .10 else 'moderate' if sh <= .25 else 'substantial' if sh <= .50 else 'unlikely'
I = {
    'n': len(c), 'newN': sum(isnew(r) for r in c), 'cost': sum(map(cost, c)), 'alloc': sum(map(al, c)), 'exp': sum(map(exp, c)),
    'tf': sum(map(tf, c)), 'addl': sum(map(addl, c)), 'surplus': sum(max(0.0, al(r) - max(0.0, tf(r))) for r in c),
    'projAlloc': sum(max(0.0, tf(r) - al(r)) for r in c),
    'problematic': sum(r['risk'] in ('Red', 'Orange') for r in c), 'red': sum(r['risk'] == 'Red' for r in c), 'orange': sum(r['risk'] == 'Orange' for r in c),
    'legacy': sum((not isnew(r)) and (2026 - r['id_year']) > 5 for r in c),
    'lt50': sum(cost(r) > 0 and 0 <= tf(r) / cost(r) * 100 < 50 for r in c),
    'zeroAfter': sum(cost(r) > 0 and cost(r) - exp(r) - al(r) <= 0.011 for r in c),  # PKR 0.01 M or less is book rounding
    'lowcost': sum(0.011 < addl(r) <= 10 for r in c),
}
for k in ('full', 'minor', 'moderate', 'substantial', 'unlikely'): I[k] = sum(cls(r) == k for r in c)
for k, v in I.items(): chk('FY 2026-27 figures', k, round(v, 1), E['cur'][k], 0.15 if isinstance(v, float) else 0)
chk('FY 2026-27 figures', 'projected throw-forward = opening − allocation spent (allocation-based)', round(I['tf'] - sum(min(al(r), max(0.0, tf(r))) for r in c), 1), E['cur']['projAlloc'], 0.15)

# breakdowns add up to the totals
dep = {}
for r in c: d = dep.setdefault(r['dept'] or '', [0, 0.0, 0.0]); d[0] += 1; d[1] += cost(r); d[2] += al(r)
chk('Department-wise', 'number of departments', len(dep), E['cur']['depts'], 0)
for k, (n, co, a) in dep.items():
    e = E['cur']['dept'].get(k or 'Unspecified') or E['cur']['dept'].get(k)
    chk('Department-wise', f'{k}: schemes', n, e['n'] if e else None, 0)
    chk('Department-wise', f'{k}: approved cost', round(co, 2), e['cost'] if e else None, 0.06)
    chk('Department-wise', f'{k}: allocation', round(a, 2), e['alloc'] if e else None, 0.06)
chk('Department-wise', 'departments add up to the total cost', round(sum(v[1] for v in dep.values()), 1), round(I['cost'], 1), 0.15)
chk('Department-wise', 'departments add up to the total allocation', round(sum(v[2] for v in dep.values()), 1), round(I['alloc'], 1), 0.15)
chk('District-wise', 'districts add up to all schemes', sum(v['n'] for v in E['cur']['dist'].values()), I['n'], 0)
chk('District-wise', 'districts add up to the total throw-forward', round(sum(v['tf'] for v in E['cur']['dist'].values()), 1), round(I['tf'], 1), 0.6)
fy = E['cur']['finish']
chk('Expected completion year', 'every scheme in exactly one year', sum(v['n'] for v in fy.values()), I['n'], 0)
chk('Expected completion year', 'years add up to the throw-forward', round(sum(v['tf'] for v in fy.values()), 1), round(I['tf'], 1), 0.6)
chk('Expected completion year', 'FY 2026-27 = fully funded schemes', fy['y1']['n'], I['full'], 0)
chk('Completion classes', 'classes add up to all schemes', I['full'] + I['minor'] + I['moderate'] + I['substantial'] + I['unlikely'], I['n'], 0)
chk('Risk bands', 'problematic = Red + Orange', I['red'] + I['orange'], I['problematic'], 0)

# GoB / FPA split, straight from the database workbook (Master_DB: printed GoB and FPA throw-forward columns)
try:
    import openpyxl
    wb = openpyxl.load_workbook(T.parent / 'data sources' / 'PSDP data base .xlsx', read_only=True, data_only=True)
    mrows = list(wb['Master_DB'].iter_rows(values_only=True)); mh = mrows[0]; M = [dict(zip(mh, r)) for r in mrows[1:] if r[1]]
    fv = lambda x: float(x) if x not in (None, '') else 0.0
    chk('GoB / FPA split', 'workbook schemes = book schemes', len(M), I['n'], 0)
    chk('GoB / FPA split', 'zero throw-forward, total column', sum(fv(r['Throw-fwd Total']) <= 0.011 for r in M), E['cur']['full'], 0)
    chk('GoB / FPA split', 'zero throw-forward, GoB column', sum(fv(r['Throw-fwd GOB']) <= 0.011 for r in M), E['cur']['gobDone'], 0)
    wait = [r for r in M if fv(r['Throw-fwd GOB']) <= 0.011 and fv(r['Throw-fwd Total']) > 0.011]
    chk('GoB / FPA split', 'GoB funded, waiting on donor funds', len(wait), E['cur']['waitDonor'], 0)
    chk('GoB / FPA split', 'FPA still needed by those schemes (PKR M)', round(sum(fv(r['Throw-fwd FPA']) for r in wait), 1), E['cur']['waitDonorFpa'], 0.15)
except FileNotFoundError:
    pass

fails = [x for x in res if x[4] == 'FAIL']
w = max(len(x[1]) for x in res)
for a, n, e, g, st in res:
    if st == 'FAIL' or '-v' in sys.argv: print(f'{st}  {a:26} {n:{w}}  expected {e}  got {g}')
print(f'\n{len(res)} checks: {len(res) - len(fails)} passed, {len(fails)} failed')
(T / 'independent_check_result.json').write_text(json.dumps([dict(zip(('area', 'check', 'expected', 'got', 'status'), x)) for x in res], indent=1, default=str))
sys.exit(1 if fails else 0)
