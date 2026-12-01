# PSDP Pulse: source code

Executive dashboard on Balochistan's Public Sector Development Programme (PSDP), Planning & Development Department, Government of Balochistan.
This package is the code and data as published on 29 November 2026, upgraded in December 2026 with completion, budget optimisation, throw-forward and duplicate modules (see below).

## Decision modules (December 2026 upgrade)

| Page | Module |
|---|---|
| `summary.html` | Executive Overview: global filters, 14 clickable decision KPIs, live answers to the management questions |
| `schemes.html`, `problematic.html`, `legacy.html` | Standard scheme registers (mandatory financial columns, column chooser, frozen name and header, filtered totals, Excel/CSV export) |
| `completion.html` | FY 2026–2027 Completion Potential, expected completion, schemes with less than 50% throw-forward |
| `optimize.html` | Strategic Completion & Budget Optimization: low-cost completions, savings/reallocation register, low-allocation affordable schemes, opportunity matrix, budget simulator (strategies A–F) |
| `throwforward.html` | Provincial Throw-Forward & Development Liability Analysis: history, methodology, headline figures, bridge chart, concentration, post-optimisation throw-forward |
| `duplicates.html` | Duplicate & Repetitive Schemes from the duplicate-scheme workbook (Categories 1–4) and the three-book history (Category 5), with side-by-side comparison and verification status |
| `departments.html` | Department & Sector Performance |
| `scheme.html?id=…` | Individual Scheme Intelligence: full history and profile of one scheme |
| `validation.html` | Data validation and reconciliation report (live) |

**PSDP Pulse app** (`pulse.html`): an installable app (phones and computers) with Home, Schemes, Complete, Budget and Insights. It uses the same engine (`src/fin.js`), so its figures match the dashboard. Files: `src/pulse.js`, `src/pulse.css`, `manifest.json`, `sw.js` (offline), `icons/`. Install from the browser: Android/desktop Chrome or Edge → Install app; iPhone Safari → Share → Add to Home Screen. After changing data, raise `VERSION` in `sw.js` so installed apps fetch the update.

Shared code: `src/fin.js` (every formula), `src/finui.js` (filters, KPI cards, standard table, charts), `src/finchecks.js` (validation checks), `src/fin.css`, `src/xlsx.full.min.js` (SheetJS 0.18.5, Apache-2.0, for Excel export).
Method: `docs/METHODOLOGY.md`. Reports: `docs/DATA_VALIDATION_REPORT.md`, `docs/DUPLICATE_RECONCILIATION_REPORT.md`. Screenshots: `docs/screenshots/`.

**Rebuild** after changing data or page parts: `bash dashboard/pagegen/build_all.sh`. It runs `build_dupcands.py` (needs `pip install openpyxl rapidfuzz`), `bundle-data.py`, `nav.py`, `landing.py`, `make_pages.py` and the tests.
**Tests:** `node tests/test_fin.js` (unit, integration and reconciliation tests; no packages needed). **Reports:** `node tests/make_reports.js`.
**Deploy:** GitHub Pages publishes the `gh-pages` branch. Merge the feature branch into `gh-pages` once it is approved; the site updates within a minute or two.

## What is in it

```
dashboard/
  local-preview.html   runs the whole dashboard on your computer (see below)
  summary.html         Overview (PSDP 2026-27 summary), the design version
  projects.html        All projects: every scheme per book, progress, stalled and problematic lists
  insights.html        Insights: allocation and scheme trends, why the throw-forward rises
  app.html             the design shell (sidebar) around the dashboard pages, e.g. app.html#dcc
  pagegen/             builds projects.html and insights.html (python3 pagegen/make_pages.py part_projects.py part_insights.py)
  src/                 the pages, scripts and styles
    index.html         the page as published (all pages, sidebar, dialogs)
    calcs.js           filters and calculations on the scheme register (one place for every figure)
    ui.js              page switching, filter bar, tooltips, shared helpers
    views.js           Balochistan pages: overview, problem schemes, repeats, age, legacy, causes, districts, recovery, scheme profile
    prov.js, pvviews.js  Balochistan vs the other provinces
    iq.js              map, briefing mode, Ctrl+K search, built-in assistant
    dcc.js, dcc2.js, dcc3.js   Development Command Center (data and panels / map / right panel, dock and controls)
    style.css, prov.css, theme.css, iq.css, pmts.css, dcc.css   styles (pmts.css = PMTS look, dcc.css = Command Center)
    params.json        the page settings and their defaults (filters, selected district, map mode and so on)
    d3.min.js          the D3 charting library (ISC licence), used by every chart and map
    tabs.js, tabs.css  every table shown as a Tabulator grid (sorting, paging, resizable columns); Tabulator 6.3.1 is in tabulator.min.js
  data/
    register.json      11,566 schemes from the PSDP books 2024-25, 2025-26 and 2026-27, matched by Project ID
    dups.json          possible duplicate and overlapping scheme pairs
    books.json         book-level totals
    pvmetrics.json     four-province indicators with status (Verified, Reported, Calculated) and source
    pvschemes.json     four-province scheme lists, 2026-27
    pvtrend.json       province trend figures
    districts.json     approximate district headquarters and divisions (for the schematic map)
    pkmap.json         province outlines for the Pakistan map
    dcpop.json         PBS Census 2023, Table 1: district population and area
mirror/
  index.html           the PMTS-style mirror page with the Claude assistant
  schemes.json, summary.json   its data
```

## How to run it

Each part needs a small local web server, because the pages load their data files by address.

**Dashboard**
1. Open a terminal in the `dashboard` folder.
2. Run `python3 -m http.server 8000`.
3. Open http://localhost:8000/local-preview.html in a browser.

`local-preview.html` holds a small stand-in for the Claude artifact runtime (`dash`: data sources, `dash.calc`, `dash.draw`, `dash.params`), so all the pages work offline.
Settings are kept in memory only, so they reset when the page reloads.

**Mirror**
1. Run the same command in the `mirror` folder.
2. Open http://localhost:8000/index.html.

All tables and charts work. The AI assistant only answers inside claude.ai: anywhere else it says live answers are not available.

## How the code is organised

- **One writer.** Scripts compute figures in `dash.calc` (in `calcs.js`) and draw them in `dash.draw('name', fn)` functions tied to elements marked `data-draw='name'`. Changing a setting (`dash.setParams`) redraws what depends on it. Code outside a drawing only listens to clicks and sets classes, styles and values.
- **Filters are shared.** Book, division, district, sector, status, risk and cost size live in `params.json` and apply on every page, the Command Center included.
- **Units.** Scheme amounts are PKR million in the data. Pages show PKR billion where marked.
- **Sources.** Every province figure carries its status and source in `pvmetrics.json`. Risk classes show where to verify; they are not findings of failure. "Likely completed" means a scheme left the books fully funded, not that it was verified on site.

## Known limits

- District boundaries are not included: the map places district figures at approximate headquarters. Adding verified boundaries (for example the OCHA district file) would allow district shading.
- The PSDP books give no scheme coordinates and no tehsil, so neither is mapped.
- The live dashboard runs inside Claude's artifact viewer. To host it elsewhere, replace the stand-in `dash` runtime in `local-preview.html` with your own data loading and keep the same `dash.calc` / `dash.draw` calls.

## Licence

Code and data handling written for P&D Balochistan. Scheme data: Balochistan PSDP books. Census: Pakistan Bureau of Statistics. D3: ISC licence, Mike Bostock. Tabulator: MIT licence, Oli Folkerd.
