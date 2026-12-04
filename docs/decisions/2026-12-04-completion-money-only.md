# Decision: completion is judged on money alone

**Date:** 4 December 2026
**Decided by:** Emaad Durrani (programme owner)
**Applies to:** FY 2026–27 completion classes, expected completions, low-cost completion opportunities and the Budget Optimisation "feasible only" option

## What changed

Before this decision a scheme was "expected to complete in FY 2026–27" only if

1. its 2026–27 allocation covered the remaining cost (approved cost − expenditure to 30 Jun 2026), **and**
2. its spending record in the books raised no concern. Concerns were: no spending in FY 2025–26, no spending for two years, needing more than 1.5 × its best year of spending, no spending history under the same ID, a new scheme of PKR 100 M or more, or a Red risk class.

Fully funded schemes that failed test 2 were put in a separate class, "Financially feasible, physical completion uncertain".

From now on **only test 1 applies**: if the money is there, the scheme is counted as expected to finish. The spending record is not deleted. It is still calculated for every scheme and is shown on its own page, **Spending Record** (`spending.html`). The Scheme Passport also shows it for information. It no longer changes any count.

This is a change of method chosen by the owner. It does not correct an error. The formulas for throw-forward, additional allocation and surplus are unchanged.

## Figures before and after (FY 2026–27 book, all filters cleared)

| Figure | Before | After |
|---|---|---|
| Expected to complete in FY 2026–27 | 2,011 | **2,264** |
| … of which new schemes | 1,014 | 1,020 |
| Remaining cost of these schemes (PKR M) | 36,465.2 | 54,789.4 |
| Minor top-up class | 87 | 137 |
| Moderate top-up class | 136 | 324 |
| Substantial top-up class | 1,014 | 1,075 |
| Physically uncertain class | 440 | removed |
| Unlikely class | 1,930 | 1,818 |
| Low-cost completion opportunities (≤ PKR 10 M) | 234 | 320 |
| Additional funding for priority completion (minor + moderate) | 223 schemes | 461 schemes, PKR 38,738.8 M |
| Strategy A, extra PKR 1 Bn (feasible only) | 153 schemes | 191 schemes |
| Strategy C, extra PKR 1 Bn (feasible only) | 58 schemes | 66 schemes |

The "feasible only" option in Budget Optimisation now leaves out only schemes in the "Unlikely" class, which need a very large top-up relative to their cost. It no longer excludes schemes because of their spending record.

The "Unlikely" class also used to take in schemes with no spending for two years even when they needed only a small top-up. That rule depended on the spending record, so it was removed; those schemes are now classed by the money they need.

## Figures that did not change

These are unchanged: totals for the portfolio, throw-forward, projected throw-forward (PKR 1,071,609.7 M allocation-based, PKR 1,114,078.4 M utilisation-adjusted), the throw-forward bridge, problematic, legacy, duplicates, the under 50% throw-forward count, and the department, sector and district aggregates.

## Baseline

`docs/baseline_financials.json` was re-recorded after the change. The regression test compares against it, so any later change to these figures will fail the tests until it is documented in the same way.

## Addendum, same day: rounding in the books

The PSDP books print amounts in PKR million to two decimals. For 16 schemes, approved cost − expenditure − allocation leaves PKR 0.01 M (PKR 10,000). This is rounding in the printed figures: the book's own throw-forward column prints 0 for all 16. From this addendum on, an additional requirement of PKR 0.01 M or less counts as zero (`FIN.T.zero = 0.011`).

| Figure | Before | After |
|---|---|---|
| Expected to complete in FY 2026–27 (zero throw-forward at 30 Jun 2027) | 2,264 | **2,280** |
| Minor top-up class | 137 | 121 |
| Low-cost completion opportunities (≤ PKR 10 M) | 320 | 304 |
| Strategy A, extra PKR 1 Bn | 191 schemes | 175 schemes |
| Strategy C, extra PKR 1 Bn | 66 schemes | 50 schemes |

The money figures are unchanged. Throw-forward, additional funding and the projected throw-forward (PKR 1,071,609.7 M) keep the exact arithmetic; the 16 × PKR 0.01 M are left in. Only the classification uses the tolerance. Before this change the optimiser counted these 16 as "completed" for PKR 0.01 M each, which inflated its scheme counts.

## Addendum: GoB and FPA shown separately

At the owner's request, the dashboard now also counts schemes by the **GoB (provincial) share** alone. The split comes from the GoB and FPA columns of the 2026-27 book (`data/fpa2627.json`, from Master_DB in `PSDP data base .xlsx`). 33 schemes carry foreign project assistance (FPA).

| Figure | Schemes |
|---|---|
| Expected to complete (GoB + FPA throw-forward zero after 2026-27) | 2,280 |
| No provincial (GoB) liability left after 2026-27 | 2,292 |
| GoB share funded, waiting on donor (FPA) funds | 12 (FPA still needed PKR 73,580.4 M) |

The 12 are not counted as expected to complete. The GoB throw-forward worked out by the dashboard matches the printed GoB column for all 33 FPA schemes, and this is checked on the Data Validation page.
