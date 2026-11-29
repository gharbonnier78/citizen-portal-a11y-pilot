#!/usr/bin/env bash
# Replays the pilot end to end, identically locally, in Codespaces and in CI.
#   bash scripts/pilot.sh                         # normal run (all site languages, English report)
#   REPORT_LOCALE=fr bash scripts/pilot.sh        # report in French
#   SITE_LOCALES=fr bash scripts/pilot.sh         # test the French site only
#   DEMO_REGRESSION=1 bash scripts/pilot.sh       # plants a regression: the run must fail
#   SKIP_BROWSER_INSTALL=1 ...                    # if Chromium is already installed
set -euo pipefail
cd "$(dirname "$0")/.."
PORT="${PORT:-4173}"
export REPORT_LOCALE="${REPORT_LOCALE:-en}"
step() { printf '\n\033[1;34m▶ Step %s — %s\033[0m\n' "$1" "$2"; }

step 1 "Install dependencies (locked versions: package-lock.json)"
npm ci --no-audit --no-fund

step 2 "Install Chromium (version tied to @playwright/test)"
if [[ "${SKIP_BROWSER_INSTALL:-0}" != "1" ]]; then npx playwright install --with-deps chromium; else echo "skipped"; fi

step 3 "Build the application (pseudo-locale catalogues generated first)"
VITE_DEMO_REGRESSION="${DEMO_REGRESSION:-0}" npm run build

step 4 "Start the application (mocked back end) in the background"
PORT="$PORT" node server/index.js > server.log 2>&1 &
SERVER_PID=$!
trap 'kill $SERVER_PID 2>/dev/null || true' EXIT
npx wait-on -t 60000 "http://localhost:${PORT}/api/health"

step 5 "a11y and i18n lint + user journeys with WCAG checks (every site language) + Allure report"
npm run lint
rm -rf allure-results allure-report
set +e
npx playwright test
TEST_STATUS=$?
set -e
npm run report:allure
node scripts/a11y-summary.js | tee a11y-summary.md

echo
echo "Allure report (${REPORT_LOCALE}): allure-report/index.html   (npm run report:open to serve it)"
exit $TEST_STATUS
