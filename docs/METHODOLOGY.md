# PSDP Pulse — financial calculation methodology

All amounts are **PKR million**, as printed in the PSDP books of the Government of Balochistan (2024-25, 2025-26 and 2026-27, Original). Every formula lives in one file, `dashboard/src/fin.js`. The pages only display what it returns.

## Source columns (per book *b*)

| Field | Meaning |
|---|---|
| `cost_b` | Approved cost printed in book *b* (the latest approved cost for that year) |
| `exp_b` | Cumulative actual expenditure up to **30 June before** year *b* (for 2026-27, to 30 June 2026) |
| `alloc_b` | Original allocation for year *b* |
| `spend_2425`, `spend_2526` | Actual expenditure during the year = next book's `exp` − this book's `exp`, for the same scheme (same PSDP ID, same scope) |

Not in the books, and never estimated: physical progress, actual releases, revised allocations, procurement or contractor status, PC-I dates, and 2026-27 in-year expenditure. The pages say “not reported” for these.

## Scheme formulas

| Indicator | Formula |
|---|---|
| Financial progress | cumulative expenditure ÷ approved cost (financial only, never shown as physical progress) |
| Throw-forward (remaining financial liability) | approved cost − cumulative expenditure |
| Throw-forward % | throw-forward ÷ approved cost × 100 |
| Additional funding required | max(0, throw-forward − allocation) |
| Potential allocation surplus | max(0, allocation − max(0, throw-forward)) — not automatically available for reallocation |
| Allocation coverage | allocation ÷ throw-forward |
| Book financial target | (expenditure + allocation) ÷ cost — the book's own “Fin: Target” |

**No double counting of current-year expenditure.** The 2026-27 book's expenditure stops at 30 June 2026, so the full 2026-27 allocation is the “available unspent allocation”. It is deducted once, and never beyond what a scheme still needs.

## Throw-forward % bands (A4)
0% · above 0–10% (very low) · above 10–25% (low) · above 25% to below 50% (moderate) · 50–75% (high) · above 75–100% (very high). Data checks flag missing values, zero cost, expenditure above cost, negative remaining liability, allocation above need, and expenditure that fell between books.

## FY 2026-27 completion classes (A2)
Thresholds are editable on the page (defaults shown):

1. **Fully funded**: additional funding = 0.
2. **Minor top-up**: additional funding ≤ 10% of approved cost.
3. **Moderate top-up**: ≤ 25%.
4. **Substantial**: ≤ 50%.
5. **Unlikely**: > 50%, or no spending in either observed year while money is still needed.
6. **Financially feasible, physical completion uncertain**: classes 1–3 with an execution concern. An execution concern is any of the following: no spending in FY 2025-26; finishing needs more than 1.5 × the scheme's best observed year of actual spending; a new scheme of PKR 100 M or more with no spending history; or the Red risk class.
7. **Insufficient data**.

Full funding is never treated as proof of physical completion.

**Expected completion (A3)** = fully funded with no execution concern. **Officially scheduled** = the book's financial target reaches 100% (the books print no completion dates). **Financially capable** = allocation ≥ remaining requirement.

## Budget optimisation (D7)
Pool = 2026-27 schemes that still need money after their allocation (optionally only those with no execution concern). Each strategy orders the pool and then takes schemes in that order while the budget lasts. A scheme that does not fit is skipped, and the next one is tried.

- **A** lowest additional funding first.
- **B** financial progress ≥ the threshold, highest first.
- **C** largest approved cost per rupee of additional funding.
- **D** chosen sectors first.
- **E** legacy and problematic schemes, oldest first.
- **F** budget shared across departments or divisions (equal shares or shares by throw-forward); unused shares roll over.

Strategy outputs are scenarios. Actual throw-forward falls only when the money is released, spent and verified.

## Throw-forward (E2)
- **Opening** = approved cost − cumulative expenditure at the opening date (that year's book).
- **Current actual** = latest approved cost − latest verified cumulative expenditure. The latest verified expenditure is to 30 June 2026, so today this equals the 2026-27 opening figure.
- **Projected 30 June 2027, allocation-based** = current actual − Σ min(allocation, remaining). This equals the book's printed throw-forward, with negative rows set to zero.
- **Projected, utilisation-adjusted** = current actual − Σ min(remaining, allocation × the department's FY 2025-26 actual spend ÷ allocation).
- **Bridge** from the 2025-26 opening to the 2026-27 opening: − spending of carried schemes − liability of schemes that left + cost revisions + new schemes + re-entered schemes. Any residual is shown as its own bar; it is currently zero.

## Duplicates (C)
Categories 1–4 come from the duplicate-scheme workbook (2026-27), reconciled to the register. Category 5 comes from the register's three-book history: different PSDP IDs across books. A PSDP ID carried forward with the same scheme is a legitimate ongoing scheme and is never a duplicate. Exposure counts the later-ID scheme of each pair once. Confirmed duplicates are shown only where a user records verification.

## Sector grouping
“Sector” groups the subsectors printed in the books into 13 broad sectors (`SECTOR_OF` in `fin.js`). The printed subsector is kept as “Subsector”.
