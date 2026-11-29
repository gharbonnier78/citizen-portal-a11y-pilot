#!/usr/bin/env bash
# Replays the English and French outputs and compares them with the reference captured
# just before Arabic was added. Exits with 1 on any unexpected deviation.
#   bash reference/pre-arabic/tools/run.sh [locales…]     (default: en fr)
set -euo pipefail
cd "$(dirname "$0")/../../.."
HERE=reference/pre-arabic
status=0
for loc in "${@:-en fr}"; do
  for l in $loc; do
    bash $HERE/tools/snapshot.sh "$l" "$HERE/last-run/$l"
    python3 $HERE/tools/compare.py "$l" "$HERE/data/$l" "$HERE/last-run/$l" || status=1
  done
done
exit $status
