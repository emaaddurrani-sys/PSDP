#!/usr/bin/env bash
# Rebuilds every generated page and data file. Run from anywhere: bash dashboard/pagegen/build_all.sh
set -euo pipefail
cd "$(dirname "$0")/.."
python3 pagegen/build_dupcands.py          # duplicate candidates from the workbook + register history
python3 pagegen/build_fpa.py              # GoB / FPA split of the 2026-27 book
python3 bundle-data.py                     # data/*.json -> data/bundle.js
python3 pagegen/nav.py                     # top navigation in summary.html and app.html
python3 pagegen/glass.py src               # Pulse Glass head, theme and shell in summary.html and app.html
python3 pagegen/landing.py                 # decision dashboard on the Executive Overview
python3 pagegen/overview.py                # Pulse Glass opening of the Executive Overview
python3 pagegen/make_pages.py part_projects.py part_insights.py part_registers.py part_completion.py part_optimize.py part_throwforward.py part_duplicates.py part_departments.py part_scheme.py part_spending.py part_deptwise.py
python3 pagegen/glass.py post              # old accent colours -> Pulse Glass tokens
python3 pagegen/cc_theme.py                # Pulse Glass build of the Command Center (cc.html) and the app
node ../tests/test_fin.js | tail -1
