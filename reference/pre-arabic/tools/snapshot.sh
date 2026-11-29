#!/usr/bin/env bash
# Captures everything a language produces (site, tests, axe, summaries, baselines,
# simulated regression, deck) so that two versions can be compared exactly.
#   bash reference/pre-arabic/tools/snapshot.sh <locale> <out-dir>
# Site language and report language are both <locale>. Requires npm ci, Chromium,
# Python 3 with python-pptx.
set -euo pipefail
cd "$(dirname "$0")/../../.."
LOC="$1"; OUT="$2"; PORT="${PORT:-4173}"
TOOLS=reference/fr-pre-i18n/tools
export SITE_LOCALES="$LOC" REPORT_LOCALE="$LOC" SKIP_PSEUDO=1
rm -rf "$OUT" && mkdir -p "$OUT"
python3 -c "import pptx" 2>/dev/null || pip install --quiet python-pptx || pip install --quiet --break-system-packages python-pptx

SERVER_PID=""
start() { PORT="$PORT" node server/index.js > "$OUT/server.log" 2>&1 & SERVER_PID=$!; npx wait-on -t 60000 "http://localhost:${PORT}/api/health"; }
stop() { [[ -n "$SERVER_PID" ]] && kill "$SERVER_PID" 2>/dev/null || true; SERVER_PID=""; }
trap stop EXIT

echo "▶ [$LOC] site and tests"
npm run build >/dev/null
start
node scripts/snapshot-site.mjs "$LOC" "$OUT/site.json"
rm -rf allure-results
# No --reporter option: it would replace the Allure reporter of the configuration.
npx playwright test > "$OUT/tests.log" 2>&1 || true
python3 $TOOLS/extract-allure.py allure-results "$OUT/tests-and-axe.json"
node scripts/a11y-summary.js > "$OUT/summary.md"
cp -r "a11y/baseline/$LOC" "$OUT/baseline"
stop

echo "▶ [$LOC] simulated regression"
VITE_DEMO_REGRESSION=1 npm run build >/dev/null
start
rm -rf allure-results
npx playwright test --project="site-$LOC" tests/journeys/01-information.spec.js > "$OUT/regression.log" 2>&1 || true
python3 $TOOLS/extract-allure.py allure-results "$OUT/regression-tests-and-axe.json"
sed -n '/A11Y-NEW/,/defect-N/p' "$OUT/regression.log" | sed 's/^ *//; s/^Error: //' > "$OUT/regression-message.txt"
stop
npm run build >/dev/null

if [[ -f "i18n/deck/$LOC.json" ]]; then
  echo "▶ [$LOC] deck"
  node presentation/build-deck.mjs --lang "$LOC" --version snapshot >/dev/null
  f=$(ls presentation/*_snapshot_"$LOC".pptx)
  python3 $TOOLS/deck-text.py "$f" > "$OUT/deck.txt"; rm -f "$f"
fi
rm -f "$OUT/server.log"
echo "✔ $OUT"
