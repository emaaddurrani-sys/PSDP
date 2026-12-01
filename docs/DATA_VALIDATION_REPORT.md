# PSDP Pulse — data validation and reconciliation report

Generated 2026-12-01 by `node tests/make_reports.js` from `dashboard/src/finchecks.js` (the same checks shown live on `validation.html`). Amounts PKR million.

**Result: 49 pass · 1 to verify · 0 fail · 5 information.**

| Area | Check | Source | Dashboard | Difference | Status | Note |
|---|---|--:|--:|--:|---|---|
| Source totals | FY 2024–25: Schemes | 6,680 | 6,680 | 0 | pass |  |
| Source totals | FY 2024–25: New schemes | 2,704 | 2,704 | 0 | pass |  |
| Source totals | FY 2024–25: Approved cost (PKR M) | 1,354,625.29 | 1,354,625.29 | 0 | pass |  |
| Source totals | FY 2024–25: Cumulative expenditure (PKR M) | 416,090.91 | 416,090.98 | 0.07 | pass | Rounding of scheme values to 2 decimals |
| Source totals | FY 2024–25: Allocation (PKR M) | 247,859.24 | 247,859.08 | -0.16 | pass | Rounding of scheme values to 2 decimals |
| Source totals | FY 2024–25: Printed throw-forward (PKR M) | 690,675.14 | 690,675.23 | 0.09 | pass | Rounding of scheme values to 2 decimals |
| Source totals | FY 2025–26: Schemes | 6,183 | 6,183 | 0 | pass |  |
| Source totals | FY 2025–26: New schemes | 2,550 | 2,550 | 0 | pass |  |
| Source totals | FY 2025–26: Approved cost (PKR M) | 1,648,312.94 | 1,648,312.93 | -0.01 | pass | Rounding of scheme values to 2 decimals |
| Source totals | FY 2025–26: Cumulative expenditure (PKR M) | 504,840.21 | 504,840.30 | 0.09 | pass | Rounding of scheme values to 2 decimals |
| Source totals | FY 2025–26: Allocation (PKR M) | 279,599.16 | 279,599.09 | -0.07 | pass | Rounding of scheme values to 2 decimals |
| Source totals | FY 2025–26: Printed throw-forward (PKR M) | 863,873.58 | 863,873.54 | -0.03 | pass | Rounding of scheme values to 2 decimals |
| Source totals | FY 2026–27: Schemes | 5,618 | 5,618 | 0 | pass |  |
| Source totals | FY 2026–27: New schemes | 1,857 | 1,857 | 0 | pass |  |
| Source totals | FY 2026–27: Approved cost (PKR M) | 1,941,539.76 | 1,941,539.70 | -0.06 | pass | Rounding of scheme values to 2 decimals |
| Source totals | FY 2026–27: Cumulative expenditure (PKR M) | 622,937.23 | 622,937.28 | 0.05 | pass | Rounding of scheme values to 2 decimals |
| Source totals | FY 2026–27: Allocation (PKR M) | 246,992.88 | 246,992.80 | -0.08 | pass | Rounding of scheme values to 2 decimals |
| Source totals | FY 2026–27: Printed throw-forward (PKR M) | 1,071,609.65 | 1,071,609.62 | -0.03 | pass | Rounding of scheme values to 2 decimals |
| Units | All scheme amounts in PKR million; printed totals converted from PKR billion × 1,000 |  |  |  | pass | Register meta: PKR million |
| Formulas | Throw-forward = approved cost − cumulative expenditure | 18,481 | 18,481 |  | pass |  |
| Formulas | Additional funding = max(0, throw-forward − allocation) | 18,481 | 18,481 |  | pass |  |
| Formulas | Additional funding never negative | 0 | 0 |  | pass |  |
| Formulas | Potential surplus never negative | 0 | 0 |  | pass |  |
| Formulas | Throw-forward % = throw-forward ÷ approved cost × 100 | 0 | 0 |  | pass |  |
| Formulas | Projected 30 Jun 2027 (allocation-based) = Σ additional funding = book throw-forward with negatives set to zero | 1,071,609.62 | 1,071,609.73 | 0.11 | pass | Book total 1071609.62 nets off schemes whose allocation exceeds need (negative printed throw-forward); the projection counts them at zero. |
| Formulas | Current-year expenditure not deducted twice |  |  |  | pass | 2026-27 expenditure is to 30 Jun 2026 (no 2026-27 spending); the 2026-27 allocation is deducted once, capped at each scheme’s remaining need. |
| Throw-forward consistency | Bridge “Spent in 2025-26” = history “Actual expenditure in the year” 2025-26 | 149,196.96 | 149,196.96 | 0 | pass |  |
| Throw-forward consistency | Bridge “Cost revisions” = history “Net cost revisions” 2026-27 | -2,254.93 | -2,254.93 |  | pass |  |
| Throw-forward consistency | FY 2024–25: same schemes + reused IDs + schemes that left = schemes in the book | 6,680 | 6,680 |  | pass |  |
| Throw-forward consistency | FY 2025–26: same schemes + reused IDs + schemes that left = schemes in the book | 6,183 | 6,183 |  | pass |  |
| Throw-forward consistency | Bridge from the 2025-26 opening to the 2026-27 opening closes | 0 | -0.03 |  | pass |  |
| Anomalies | Expenditure exceeding approved cost (scheme-years) |  | 0 |  | pass | None in the three books |
| Anomalies | Zero approved cost |  | 0 |  | pass |  |
| Anomalies | Negative remaining liability |  | 0 |  | pass |  |
| Anomalies | Allocation larger than remaining liability (printed throw-forward negative) |  | 34 |  | info | Shown as potential allocation surplus, subject to verification |
| Anomalies | Cumulative expenditure fell between books (restated) |  | 15 |  | warn | Excluded from execution capacity; flagged in Data Checks |
| Missing vs zero | Scheme-years with missing cost/expenditure/allocation (null, not zero) |  | 0 |  | pass |  |
| Missing vs zero | Scheme-years with a reported allocation of exactly zero (kept as 0) |  | 0 |  | info |  |
| Missing vs zero | Actual annual expenditure not observable (scheme left, ID reused) — shown as “—”, never 0 |  | 6,094 |  | info |  |
| Missing vs zero | Physical progress, releases, procurement, completion dates |  | not in source |  | info | Never estimated; shown as “not reported” |
| Historical matching | Same PSDP ID matched across books (same scheme / title edited / different scheme / scope changed) |  | 4397 / 64 / 31 / 25 |  | pass | Spending for reused IDs is not computed |
| Double counting | All years selected: unique schemes in totals = distinct PSDP IDs | 11,566 | 11,566 | 0 | pass |  |
| Double counting | Scheme-years across the three books | 18,481 | 18,481 |  | pass |  |
| Duplicate workbook | Sheet “Same Name”: summary vs sheet vs All Pairs | 8 | 8 |  | pass |  |
| Duplicate workbook | Sheet “Same Name Diff District”: summary vs sheet vs All Pairs | 1 | 1 |  | pass |  |
| Duplicate workbook | Sheet “Numbered Series”: summary vs sheet vs All Pairs | 23 | 23 |  | pass |  |
| Duplicate workbook | Sheet “Similar Name”: summary vs sheet vs All Pairs | 231 | 231 |  | pass |  |
| Duplicate workbook | Workbook pairs reconciled to the register (ID, name, district, department, cost, allocation) | 263 | 263 | 0 | pass |  |
| Duplicate workbook | Legitimate ongoing schemes (same ID carried forward) counted as duplicates | 0 | 0 |  | pass | 4397 same-ID transitions kept out of the pair list |
| Duplicate workbook | Pairs shown as confirmed duplicates |  | 0 |  | info | Only where a verification status is recorded; the source confirms none |
| Budget optimisation | Every strategy at PKR 100 M / 500 M / 1 Bn / 5 Bn: within budget, no repeats, sums agree, only schemes needing money | 24 | 24 |  | pass |  |
| Budget optimisation | Strategy A selects at least as many schemes as the cheapest-first prefix | 153 | 153 |  | pass |  |
| Filters & exports | Department filter (Health): engine rows = register rows; cost totals agree | 259 | 259 | 0 | pass | Tables, cards and exports are fed the same filtered rows |
| Definitions | Financial progress is never presented as physical progress |  |  |  | pass | Columns say “Financial Progress”; physical progress is “not reported” |
| Definitions | Official completion dates vs analytical forecasts |  |  |  | pass | The books print no completion dates; “officially scheduled” uses the book’s 100% financial target; forecasts appear only on the scheme profile and the forecast module |

## Unresolved issues and data limitations

- Physical progress, procurement status, remaining scope and contractor data are not in the PSDP books; completion classes use financial data and actual spending only.
- Actual releases and revised allocations per scheme are not printed; “spend ÷ allocation” is not release utilisation.
- FY 2026-27 in-year expenditure is not yet reported; the 2026-27 closing throw-forward is a projection.
- Schemes that left the PSDP have no reported closing figure; “likely completed” means they left fully funded, not that completion was verified.
- 365 schemes are “Provincial” and 2 have no district: they cannot be mapped to a district.
- Duplicate matching uses names only (no coordinates); every pair needs field or departmental verification. Verification statuses are kept per browser until a shared store is agreed.
- Project age uses the year in the PSDP ID as a proxy for first inclusion.
- “Sector” is an analytical grouping of the subsectors printed in the books.

## Year-wise totals used by the dashboard

| Year | Schemes | New | Approved cost | Cumulative exp. at opening | Opening throw-forward | Allocation | Actual annual expenditure | Projected closing (allocation-based) |
|---|--:|--:|--:|--:|--:|--:|--:|--:|
| FY 2024–25 | 6,680 | 2,704 | 1,354,625.29 | 416,090.98 | 938,534.31 | 247,859.08 | 185,074.02 (3,470 schemes) | 690,675.54 |
| FY 2025–26 | 6,183 | 2,550 | 1,648,312.93 | 504,840.30 | 1,143,472.63 | 279,599.09 | 149,196.96 (3,299 schemes) | 863,873.70 |
| FY 2026–27 | 5,618 | 1,857 | 1,941,539.70 | 622,937.28 | 1,318,602.42 | 246,992.80 | not yet reported | 1,071,609.73 |
