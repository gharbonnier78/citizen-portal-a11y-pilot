#!/usr/bin/env bash
# Rejoue le pilote de bout en bout, à l'identique en local, dans Codespaces et en CI.
#   bash scripts/pilot.sh                 # exécution normale
#   DEMO_REGRESSION=1 bash scripts/pilot.sh   # injecte une régression : la CI doit échouer
#   SKIP_BROWSER_INSTALL=1 ...            # si Chromium est déjà installé
set -euo pipefail
cd "$(dirname "$0")/.."
PORT="${PORT:-4173}"
step() { printf '\n\033[1;34m▶ Étape %s — %s\033[0m\n' "$1" "$2"; }

step 1 "Installer les dépendances (versions verrouillées : package-lock.json)"
npm ci --no-audit --no-fund

step 2 "Installer Chromium (version liée à @playwright/test)"
if [[ "${SKIP_BROWSER_INSTALL:-0}" != "1" ]]; then npx playwright install --with-deps chromium; else echo "ignorée"; fi

step 3 "Construire l'application"
VITE_DEMO_REGRESSION="${DEMO_REGRESSION:-0}" npm run build

step 4 "Démarrer l'application (back-end mocké) en arrière-plan"
PORT="$PORT" node server/index.js > server.log 2>&1 &
SERVER_PID=$!
trap 'kill $SERVER_PID 2>/dev/null || true' EXIT
npx wait-on -t 60000 "http://localhost:${PORT}/api/health"

step 5 "Lint a11y + parcours utilisateurs avec vérification WCAG + rapport Allure"
npm run lint
rm -rf allure-results allure-report
set +e
npx playwright test
TEST_STATUS=$?
set -e
npm run report:allure
node scripts/a11y-summary.js | tee a11y-summary.md

echo
echo "Rapport Allure : allure-report/index.html   (npm run report:open pour le servir)"
exit $TEST_STATUS
