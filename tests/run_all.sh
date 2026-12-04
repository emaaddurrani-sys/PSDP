#!/usr/bin/env bash
# Runs every test: engine unit + regression tests, the independent financial check, and the all-pages browser test.
set -e
cd "$(dirname "$0")/.."
echo "== 1. Engine tests and baseline regression";      node tests/test_fin.js | tail -1
echo "== 2. Independent financial check (Python)";      python3 tests/independent_check.py | tail -1
echo "== 3. Every page in the browser";                 python3 tests/e2e_pages.py | tail -1
