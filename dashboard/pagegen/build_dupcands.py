#!/usr/bin/env python3
"""Builds dashboard/data/dupcands.json: duplicate and repetitive scheme candidates.

Primary source (Categories 1-4): the duplicate scheme workbook
  data sources/PSDP_2026-27_Similar_Schemes.xlsx  (sheet "All Pairs", checked against each category sheet)
Each pair is reconciled to the scheme register (data/register.json, 2026-27 book) by PSDP ID, then name,
district, department, cost and allocation. Original names are kept; a separate normalised name is used for matching.

Category 5 (historical repetition) comes from the register's three-book history:
  - pairs of different PSDP IDs in different books (data/dups.json, books differ), and
  - the same PSDP ID carried across books (register idcheck / repeat_class).
Legitimate ongoing schemes (same ID, same scheme) are counted but never listed as duplicate candidates.

Run from anywhere:  python3 dashboard/pagegen/build_dupcands.py
Needs: openpyxl, rapidfuzz (pip install openpyxl rapidfuzz)
"""
import json, pathlib, re, collections
import openpyxl
from rapidfuzz import fuzz

D = pathlib.Path(__file__).resolve().parent.parent          # dashboard/
ROOT = D.parent
XLSX = ROOT / 'data sources' / 'PSDP_2026-27_Similar_Schemes.xlsx'

# ---------- register ----------
reg = json.loads((D / 'data' / 'register.json').read_text(encoding='utf-8'))
cols = reg['columns']; ix = {c: i for i, c in enumerate(cols)}; dicts = reg['dicts']
def val(a, c):
    v = a[ix[c]]
    return dicts[c][v] if c in dicts and v is not None else v
R = {a[0]: a for a in reg['data']}

# ---------- name normalisation (matching only; originals are kept) ----------
ABBR = [
    (r'\bCONST(?:T|RN|R)?\b', 'CONSTRUCTION'), (r'\bCONSTRUCTION\b', 'CONSTRUCTION'),
    (r'\bB\s*/\s*T\b|\bB\.T\b|\bBT\b', 'BLACKTOP'), (r'\bBLACK\s*TOP(?:PING|PED)?\b', 'BLACKTOP'),
    (r'\bW\s*/\s*S\s*S\b|\bWSS\b|\bW\.S\.S\b', 'WATER SUPPLY SCHEME'),
    (r'\bINSTL?\b|\bINSTALL\b', 'INSTALLATION'), (r'\bIMP\b|\bIMPROV\b', 'IMPROVEMENT'),
    (r'\bREHAB\b', 'REHABILITATION'), (r'\bUPGRAD(?:ATION)?\b|\bUP\s+GRADATION\b', 'UPGRADATION'),
    (r'\bDISTT?\b', 'DISTRICT'), (r'\bTEH\b', 'TEHSIL'), (r'\bU\s*/\s*C\b|\bUC\b', 'UNION COUNCIL'),
    (r'\bGOVT\b', 'GOVERNMENT'), (r'\bDEV\b', 'DEVELOPMENT'), (r'\bPROV\b', 'PROVISION'),
    (r'\bT\s*/\s*W\b|\bTUBE\s*WELL\b', 'TUBEWELL'), (r'\bKM\b|\bKMS\b', 'KM'), (r'\b&\b|\bAND\b', ' '),
    (r'\bOF\b|\bTHE\b|\bAT\b|\bIN\b|\bFOR\b|\bTO\b|\bWITH\b', ' '),
]
def norm(s):
    s = (s or '').upper().replace('&', ' AND ')
    s = re.sub(r'[:;,\.\(\)\[\]"\'`\-_/\\]+', lambda m: '/' if '/' in m.group(0) and len(m.group(0)) == 1 else ' ', s)
    for pat, rep in ABBR:
        s = re.sub(pat, rep, s)
    s = re.sub(r'[^A-Z0-9 ]+', ' ', s)
    return re.sub(r'\s+', ' ', s).strip()

def diff_words(a, b):
    ta, tb = collections.Counter(norm(a).split()), collections.Counter(norm(b).split())
    return sorted((ta - tb).elements()), sorted((tb - ta).elements())

ROMAN = r'(?:I{1,3}|IV|V|VI{0,3}|IX|X|[0-9]+|[A-H])'

# ---------- read the workbook ----------
wb = openpyxl.load_workbook(XLSX, read_only=True, data_only=True)
HDR = ['pair', 'match', 'sim', 'same_cost', 'same_alloc', 'differ',
       'id_a', 'name_a', 'district_a', 'dept_a', 'status_a', 'cost_a', 'alloc_a',
       'id_b', 'name_b', 'district_b', 'dept_b', 'status_b', 'cost_b', 'alloc_b']
def sheet_rows(name):
    out = []
    for i, r in enumerate(wb[name].iter_rows(values_only=True)):
        if i < 4 or r[0] is None or r[6] is None:
            continue
        out.append({h: r[k] for k, h in enumerate(HDR)} | {'_row': i + 1})
    return out
allp = sheet_rows('All Pairs')
CAT = {'Same name - same district': 1, 'Same name - different district': 2,
       'Numbered series (part/phase/package)': 3, 'Similar name - same district': 4}
SHEET = {1: 'Same Name', 2: 'Same Name Diff District', 3: 'Numbered Series', 4: 'Similar Name'}
summary = {}
for r in wb['Summary'].iter_rows(values_only=True):
    if r[0] in CAT:
        summary[CAT[r[0]]] = {'pairs': int(r[1]), 'same_cost': int(r[2])}
# cross-check: every category sheet row is in All Pairs and the counts match the Summary sheet
cat_sheets = {c: sheet_rows(s) for c, s in SHEET.items()}
key = lambda p: (str(p['id_a']), str(p['id_b']))
allkeys = collections.Counter(key(p) for p in allp)
checks = []
for c, rows in cat_sheets.items():
    missing = [key(p) for p in rows if key(p) not in allkeys]
    n_all = sum(1 for p in allp if CAT.get(p['match']) == c)
    checks.append({'category': c, 'sheet': SHEET[c], 'summary_pairs': summary.get(c, {}).get('pairs'), 'sheet_pairs': len(rows),
                   'all_pairs_rows': n_all, 'missing_from_all_pairs': len(missing),
                   'ok': len(missing) == 0 and n_all == len(rows) == summary.get(c, {}).get('pairs')})

def fnum(x):
    try: return float(x)
    except (TypeError, ValueError): return None

def reconcile(pid, name, district, dept, cost, alloc):
    a = R.get(str(pid))
    if a is None:
        return {'found': False, 'in_2627': False, 'issues': ['PSDP ID not in the register']}
    issues = []
    in27 = a[ix['in_2627']] == 1
    if not in27: issues.append('Not in the 2026-27 book')
    rt = a[ix['title']] or ''
    # the workbook shows names as printed (upper case, sometimes cut); compare normalised forms
    ns = fuzz.token_sort_ratio(norm(name), norm(rt)); pre = norm(rt).startswith(norm(name)[:40])
    if ns < 90 and not pre: issues.append(f'Name differs from register ({ns:.0f}% similar)')
    if (val(a, 'district') or '').lower() != str(district or '').lower(): issues.append(f"District: workbook {district}, register {val(a, 'district')}")
    rd = (val(a, 'dept') or '').lower().replace(' ', ''); wd = str(dept or '').lower().replace(' ', '')
    if fuzz.ratio(rd, wd) < 85: issues.append(f"Department: workbook {dept}, register {val(a, 'dept')}")
    rc, ra = a[ix['cost_2627']], a[ix['alloc_2627']]
    if rc is not None and cost is not None and abs(rc - cost) > max(0.06, 0.005 * rc): issues.append(f'Cost: workbook {cost}, register {rc}')
    if ra is not None and alloc is not None and abs(ra - alloc) > max(0.06, 0.005 * max(ra, 1)): issues.append(f'Allocation: workbook {alloc}, register {ra}')
    return {'found': True, 'in_2627': in27, 'issues': issues}

pairs = []
for p in allp:
    c = CAT[p['match']]
    ca, cb, aa, ab = fnum(p['cost_a']), fnum(p['cost_b']), fnum(p['alloc_a']), fnum(p['alloc_b'])
    ra = reconcile(p['id_a'], p['name_a'], p['district_a'], p['dept_a'], ca, aa)
    rb = reconcile(p['id_b'], p['name_b'], p['district_b'], p['dept_b'], cb, ab)
    a, b = R.get(str(p['id_a'])), R.get(str(p['id_b']))
    title_a = a[ix['title']] if a else p['name_a']; title_b = b[ix['title']] if b else p['name_b']
    oa, ob = diff_words(p['name_a'], p['name_b'])
    pairs.append({
        'n': len(pairs) + 1, 'cat': c, 'xl_pair': int(p['pair']), 'src': f"Workbook: All Pairs row {p['_row']} / {SHEET[c]} #{p['pair'] if c else ''}",
        'a': str(p['id_a']), 'b': str(p['id_b']), 'name_a': p['name_a'], 'name_b': p['name_b'], 'title_a': title_a, 'title_b': title_b,
        'norm_a': norm(p['name_a']), 'norm_b': norm(p['name_b']),
        'sim': fnum(p['sim']), 'sim_re': round(fuzz.token_sort_ratio(norm(p['name_a']), norm(p['name_b'])), 1),
        'same_district': str(p['district_a']).lower() == str(p['district_b']).lower(),
        'same_dept': str(p['dept_a']).lower() == str(p['dept_b']).lower(),
        'same_cost': p['same_cost'] == 'Yes', 'same_alloc': p['same_alloc'] == 'Yes',
        'differ': p['differ'], 'only_a': oa, 'only_b': ob,
        'fy_a': '2026-27', 'fy_b': '2026-27', 'fy_rel': 'Same PSDP (FY 2026-27)',
        'rec_a': ra, 'rec_b': rb, 'hist': None,
    })

# ---------- Category 5: historical repetition ----------
dups = json.loads((D / 'data' / 'dups.json').read_text(encoding='utf-8'))['rows']
H5 = {'Same scheme under a different PSDP ID': 'Changed PSDP ID',
      'Completed scheme reappearing under new ID': 'Reintroduced after completion',
      'Potential overlapping intervention': 'Potential overlap across years',
      'Potential duplicate: same location and scope': 'Unresolved duplicate candidate (across years)'}
def book_span(s):
    m = re.findall(r'(20\d\d-\d\d)', s or ''); return (m[0], m[-1]) if m else (None, None)
hist_pairs = 0
for d in dups:
    if d['books_a'] == d['books_b']:
        continue  # same-year pairs: superseded by the workbook (2026-27) or earlier books' analysis
    a, b = R.get(d['id_a']), R.get(d['id_b'])
    fa, fb = book_span(d['books_a']), book_span(d['books_b'])
    oa, ob = diff_words(d['title_a'], d['title_b'])
    pairs.append({
        'n': len(pairs) + 1, 'cat': 5, 'xl_pair': None, 'src': 'Register three-book history (dups.json): ' + d['class'],
        'a': d['id_a'], 'b': d['id_b'], 'name_a': d['title_a'], 'name_b': d['title_b'], 'title_a': d['title_a'], 'title_b': d['title_b'],
        'norm_a': norm(d['title_a']), 'norm_b': norm(d['title_b']), 'sim': d['title_similarity'],
        'sim_re': round(fuzz.token_sort_ratio(norm(d['title_a']), norm(d['title_b'])), 1),
        'same_district': True, 'same_dept': (d['dept_a'] or '').lower() == (d['dept_b'] or '').lower(),
        'same_cost': d['cost_a'] is not None and d['cost_b'] is not None and abs(d['cost_a'] - d['cost_b']) < 0.01,
        'same_alloc': None, 'differ': None, 'only_a': oa, 'only_b': ob,
        'fy_a': d['books_a'], 'fy_b': d['books_b'], 'fy_rel': f"{fa[1]} → {fb[0]}" if fa[1] and fb[0] else 'Different books',
        'rec_a': {'found': a is not None, 'in_2627': bool(a and a[ix['in_2627']] == 1), 'issues': [] if a else ['PSDP ID not in the register']},
        'rec_b': {'found': b is not None, 'in_2627': bool(b and b[ix['in_2627']] == 1), 'issues': [] if b else ['PSDP ID not in the register']},
        'hist': H5.get(d['class'], d['class']),
    })
    hist_pairs += 1

# same PSDP ID across books
same_id = collections.Counter()
same_id_list = []
for pid, a in R.items():
    ic, rc = val(a, 'idcheck'), val(a, 'repeat_class')
    if ic == 'Same scheme':
        same_id['Legitimate ongoing (same ID, same scheme)'] += 1
    elif ic == 'Title edited':
        same_id['Renamed scheme (same ID, title edited)'] += 1; same_id_list.append([pid, 'Renamed scheme (same ID, title edited)'])
    elif ic in ('Different scheme under same ID', 'Scope changed substantially'):
        same_id['Unresolved: same ID now carries a different or changed scheme'] += 1; same_id_list.append([pid, 'Unresolved: same ID now carries a different or changed scheme'])
    if rc == 'Recurring without documented closure':
        same_id['Recurring without documented closure'] += 1

out = {
    'meta': {
        'source': 'PSDP_2026-27_Similar_Schemes.xlsx (Categories 1-4, FY 2026-27) and the register three-book history (Category 5)',
        'workbook_checks': checks, 'workbook_summary': summary,
        'method': 'Matching is on scheme names only: the PSDP books give no location coordinates. Every pair is a candidate for verification, not a confirmed duplicate. Same cost and same allocation add confidence but never confirm duplication.',
        'normalisation': 'Upper case; punctuation and extra spaces removed; common PSDP abbreviations expanded (CONST/CONSTT, B/T/BT, WSS, INSTL, IMP, REHAB, DISTT, U/C, GOVT, DEV, PROV, T/W); filler words (OF, THE, AT, IN, FOR, TO, WITH, AND) ignored.',
        'category5_pairs': hist_pairs,
    },
    'pairs': pairs,
    'same_id': dict(same_id),
    'same_id_list': same_id_list,
}
(D / 'data' / 'dupcands.json').write_text(json.dumps(out, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
print('pairs', len(pairs), 'cat counts', collections.Counter(p['cat'] for p in pairs))
print('workbook checks', checks)
iss = [p for p in pairs if p['cat'] < 5 and (p['rec_a']['issues'] or p['rec_b']['issues'])]
print('workbook pairs with reconciliation notes', len(iss))
for p in iss[:12]:
    print(' ', p['xl_pair'], p['a'], p['rec_a']['issues'], p['b'], p['rec_b']['issues'])
print('same id', dict(same_id))
