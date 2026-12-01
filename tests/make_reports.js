// Writes docs/DATA_VALIDATION_REPORT.md and docs/DUPLICATE_RECONCILIATION_REPORT.md from the same checks the dashboard runs.
const fs = require('fs'), path = require('path');
const w = require('./harness.js'); const F = w.FIN, C = w.FINCHECKS;
const fmt = (v) => (v == null ? '' : typeof v === 'number' ? (Number.isInteger(v) ? v.toLocaleString('en-US') : v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })) : String(v));
const R = C.run(); const cnt = (s) => R.filter((r) => r.status === s).length;
let md = `# PSDP Pulse — data validation and reconciliation report\n\nGenerated ${new Date().toISOString().slice(0, 10)} by \`node tests/make_reports.js\` from \`dashboard/src/finchecks.js\` (the same checks shown live on \`validation.html\`). Amounts PKR million.\n\n`;
md += `**Result: ${cnt('pass')} pass · ${cnt('warn')} to verify · ${cnt('fail')} fail · ${cnt('info')} information.**\n\n| Area | Check | Source | Dashboard | Difference | Status | Note |\n|---|---|--:|--:|--:|---|---|\n`;
R.forEach((r) => { md += `| ${r.area} | ${r.check} | ${fmt(r.source)} | ${fmt(r.dashboard)} | ${r.diff == null ? '' : Math.abs(r.diff) < 0.005 ? '0' : fmt(r.diff)} | ${r.status} | ${(r.note || '').replace(/\|/g, '/')} |\n`; });
md += `\n## Unresolved issues and data limitations\n\n` + C.issues.map((x) => `- ${x}`).join('\n') + '\n';
const Y = F.tfYears();
md += `\n## Year-wise totals used by the dashboard\n\n| Year | Schemes | New | Approved cost | Cumulative exp. at opening | Opening throw-forward | Allocation | Actual annual expenditure | Projected closing (allocation-based) |\n|---|--:|--:|--:|--:|--:|--:|--:|--:|\n`;
Y.forEach((y) => { md += `| ${y.fy} | ${fmt(y.n)} | ${fmt(y.newN)} | ${fmt(y.cost)} | ${fmt(y.exp)} | ${fmt(y.opening)} | ${fmt(y.alloc)} | ${y.b === '2627' ? 'not yet reported' : fmt(y.annual) + ' (' + fmt(y.annualN) + ' schemes)'} | ${fmt(y.projected)} |\n`; });
fs.writeFileSync(path.join(__dirname, '..', 'docs', 'DATA_VALIDATION_REPORT.md'), md);
// Duplicate reconciliation
const M = F.DC.meta, P = F.DC.pairs; const by = (k) => P.filter((p) => p.cat === k);
let d = `# Duplicate scheme reconciliation report\n\nGenerated ${new Date().toISOString().slice(0, 10)}. Primary source: \`data sources/PSDP_2026-27_Similar_Schemes.xlsx\` (your workbook). Build script: \`dashboard/pagegen/build_dupcands.py\`; output \`dashboard/data/dupcands.json\`.\n\n`;
d += `## 1. Workbook structure checks\n\n| Sheet | Summary sheet | Pairs in sheet | Rows in “All Pairs” | Result |\n|---|--:|--:|--:|---|\n` + M.workbook_checks.map((c) => `| ${c.sheet} | ${c.summary_pairs} | ${c.sheet_pairs} | ${c.all_pairs_rows} | ${c.ok ? 'agrees' : 'differs'} |`).join('\n') + '\n';
const wp = P.filter((p) => p.cat < 5); const bad = wp.filter((p) => p.rec_a.issues.length || p.rec_b.issues.length);
d += `\n## 2. Reconciliation with the PSDP register (2026-27 book)\n\nEach workbook pair was matched on PSDP ID and checked for scheme name (normalised, ≥ 90% or prefix match), district, department, approved cost and 2026-27 allocation.\n\n- Pairs imported: **${wp.length}**\n- Fully matched: **${wp.length - bad.length}**\n- With differences: **${bad.length}**\n\nOriginal names are kept exactly as printed. ${M.normalisation}\n`;
d += `\n## 3. Candidate categories\n\n| Category | Pairs | Same cost | Same allocation | Same department |\n|---|--:|--:|--:|--:|\n` + F.CATS.map((c) => { const l = by(c.k); return `| ${c.k}. ${c.label} | ${l.length} | ${l.filter((p) => p.same_cost).length} | ${l.filter((p) => p.same_alloc).length} | ${l.filter((p) => p.same_dept).length} |`; }).join('\n') + '\n';
const h = {}; by(5).forEach((p) => { h[p.hist] = (h[p.hist] || 0) + 1; });
d += `\nCategory 5 (historical repetition, from the register's three-book history):\n\n` + Object.entries(h).map(([k, v]) => `- ${k}: ${v}`).join('\n') + '\n\nSame PSDP ID carried between books (not listed as pairs):\n\n' + Object.entries(F.DC.same_id).map(([k, v]) => `- ${k}: ${v}`).join('\n') + '\n';
d += `\n## 4. Verification status\n\nAll pairs start as **Pending verification**. No pair is shown as a confirmed duplicate unless a user records verification on the Duplicate & Repetitive Schemes page. ${M.method}\n\n## 5. Strongest candidates (same name, same district)\n\n| # | Scheme A | Scheme B | District | Same cost | Same allocation |\n|--:|---|---|---|---|---|\n` +
  by(1).map((p) => `| ${p.xl_pair} | ${p.a} ${p.title_a} | ${p.b} ${p.title_b} | ${p.va ? p.va.district : ''} | ${p.same_cost ? 'Yes' : 'No'} | ${p.same_alloc ? 'Yes' : 'No'} |`).join('\n') + '\n';
fs.writeFileSync(path.join(__dirname, '..', 'docs', 'DUPLICATE_RECONCILIATION_REPORT.md'), d);
console.log('reports written', cnt('pass'), cnt('warn'), cnt('fail'), cnt('info'));
