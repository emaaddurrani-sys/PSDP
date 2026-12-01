# Duplicate scheme reconciliation report

Generated 2026-12-01. Primary source: `data sources/PSDP_2026-27_Similar_Schemes.xlsx` (your workbook). Build script: `dashboard/pagegen/build_dupcands.py`; output `dashboard/data/dupcands.json`.

## 1. Workbook structure checks

| Sheet | Summary sheet | Pairs in sheet | Rows in “All Pairs” | Result |
|---|--:|--:|--:|---|
| Same Name | 8 | 8 | 8 | agrees |
| Same Name Diff District | 1 | 1 | 1 | agrees |
| Numbered Series | 23 | 23 | 23 | agrees |
| Similar Name | 231 | 231 | 231 | agrees |

## 2. Reconciliation with the PSDP register (2026-27 book)

Each workbook pair was matched on PSDP ID and checked for scheme name (normalised, ≥ 90% or prefix match), district, department, approved cost and 2026-27 allocation.

- Pairs imported: **263**
- Fully matched: **263**
- With differences: **0**

Original names are kept exactly as printed. Upper case; punctuation and extra spaces removed; common PSDP abbreviations expanded (CONST/CONSTT, B/T/BT, WSS, INSTL, IMP, REHAB, DISTT, U/C, GOVT, DEV, PROV, T/W); filler words (OF, THE, AT, IN, FOR, TO, WITH, AND) ignored.

## 3. Candidate categories

| Category | Pairs | Same cost | Same allocation | Same department |
|---|--:|--:|--:|--:|
| 1. Same name – same district | 8 | 2 | 3 | 6 |
| 2. Same name – different district | 1 | 0 | 0 | 0 |
| 3. Numbered series (part / phase / package) | 23 | 12 | 15 | 23 |
| 4. Similar name (≥ 90%) – same district | 231 | 143 | 127 | 218 |
| 5. Historical repetition (across PSDP years) | 284 | 73 | 0 | 224 |

Category 5 (historical repetition, from the register's three-book history):

- Unresolved duplicate candidate (across years): 50
- Reintroduced after completion: 184
- Potential overlap across years: 31
- Changed PSDP ID: 19

Same PSDP ID carried between books (not listed as pairs):

- Legitimate ongoing (same ID, same scheme): 4397
- Recurring without documented closure: 673
- Unresolved: same ID now carries a different or changed scheme: 56
- Renamed scheme (same ID, title edited): 64

## 4. Verification status

All pairs start as **Pending verification**. No pair is shown as a confirmed duplicate unless a user records verification on the Duplicate & Repetitive Schemes page. Matching is on scheme names only: the PSDP books give no location coordinates. Every pair is a candidate for verification, not a confirmed duplicate. Same cost and same allocation add confidence but never confirm duplication.

## 5. Strongest candidates (same name, same district)

| # | Scheme A | Scheme B | District | Same cost | Same allocation |
|--:|---|---|---|---|---|
| 1 | Z2023.0712 Widening & Rehabilitation Of Bt Road From Khari To Kotra Length 3.50 Km District Jhal Magsi | Z2024.0042 Widening & Rehabilitation Of B/T Road From Khari To Kotra Length 3.50 Km District Jhal Magsi |  | Yes | Yes |
| 2 | Z2026.3520 Construction Of Cd Killi Ahmed Yar Shambani Bhuto Beeh | Z2026.3967 Construction Of Cd Killi Ahmed Yar Shambani Bhuto Beeh |  | Yes | Yes |
| 3 | Z2026.3431 Home Solar System For Tehsil Killasaif Ullah & Tehsil Muslim Bagh Killa Saifullah | Z2026.3964 Home Solar System For Tehsil Killasaif Ullah & Tehsil Muslim Bagh Killa Saifullah |  | No | No |
| 4 | Z2025.2974 Access And Internal Road Of Killi Churmian | Z2025.2979 Access And Internal Road Of Killi Churmian |  | No | No |
| 5 | Z2024.2737 Installation Of Solar Street Lights In Quetta | Z2024.2740 Installation Of Solar Street Lights In Quetta |  | No | Yes |
| 6 | Z2024.2748 Provision Of Home Solar System At District Zhob | Z2025.1779 Provision Of Home Solar System Zhob |  | No | No |
| 7 | Z2026.3481 Revamping Of Dc Quetta House At Anscomb Road. | Z2026.3942 Revamping Of Dc Quetta House At Anscomb Road |  | No | No |
| 8 | Z2026.3858 Wss Sarkhandar Tehsil Sunni District Kachhi | Z2026.3895 Wss At Sarkhandar Tehsil Sunni District Kachhi |  | No | No |
