#!/usr/bin/env bash
# Replays the comparison between the current French version and the frozen pre-i18n
# French reference (reference/fr-pre-i18n/data). Exits with 1 on any unexpected deviation.
#   bash reference/fr-pre-i18n/tools/run.sh [run-dir]
# Requires: dependencies installed (npm ci), Chromium, Python 3 with python-pptx.
set -euo pipefail
cd "$(dirname "$0")/../../.."
HERE=reference/fr-pre-i18n
RUN="${1:-$HERE/last-run}"
PORT="${PORT:-4173}"
export SITE_LOCALES=fr REPORT_LOCALE=fr SKIP_PSEUDO=1
rm -rf "$RUN" && mkdir -p "$RUN"
python3 -c "import pptx" 2>/dev/null || pip install --quiet python-pptx || pip install --quiet --break-system-packages python-pptx

SERVER_PID=""
start() { PORT="$PORT" node server/index.js > "$RUN/server.log" 2>&1 & SERVER_PID=$!; npx wait-on -t 60000 "http://localhost:${PORT}/api/health"; }
stop() { [[ -n "$SERVER_PID" ]] && kill "$SERVER_PID" 2>/dev/null || true; SERVER_PID=""; }
trap stop EXIT

echo "▶ 1/4 Site and tests (French site, French report)"
npm run build >/dev/null
start
node scripts/snapshot-site.mjs fr "$RUN/site.json"
rm -rf allure-results
# Note: no --reporter option here, it would replace the Allure reporter of the configuration.
npx playwright test > "$RUN/tests.log" 2>&1 || true
python3 $HERE/tools/extract-allure.py allure-results "$RUN/tests-and-axe.json"
node scripts/a11y-summary.js > "$RUN/summary.md"
cp -r a11y/baseline/fr "$RUN/baseline"
stop

echo "▶ 2/4 Simulated regression"
VITE_DEMO_REGRESSION=1 npm run build >/dev/null
start
rm -rf allure-results
npx playwright test --project=site-fr tests/journeys/01-information.spec.js > "$RUN/regression.log" 2>&1 || true
python3 $HERE/tools/extract-allure.py allure-results "$RUN/regression-tests-and-axe.json"
sed -n '/A11Y-NEW/,/Capture zoomée/p' "$RUN/regression.log" | sed 's/^ *//; s/^Error: //' > "$RUN/regression-message.txt"
stop
npm run build >/dev/null

echo "▶ 3/4 French deck"
node presentation/build-deck.mjs --lang fr --version check >/dev/null
python3 $HERE/tools/deck-text.py presentation/pilote-accessibilite-wcag_check_fr.pptx > "$RUN/deck.txt"
rm -f presentation/pilote-accessibilite-wcag_check_fr.pptx

echo "▶ 4/4 Comparison"
python3 $HERE/tools/compare.py "$HERE/data" "$RUN"
