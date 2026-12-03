#!/usr/bin/env bash
#
# Lokální vývoj bez Google Cloudu: Firebase emulátory (Auth, Firestore),
# Mailpit pro e-maily a Next.js dev server. Proměnné jsou v .env.emulator.
#
#   npm run dev:local
#
#   aplikace          http://localhost:3000   (administrace /admin)
#   emulátory (UI)    http://localhost:4000   (data Firestore, účty)
#   e-maily           http://localhost:8025   (Mailpit)
#
# Data emulátorů se při ukončení (Ctrl+C) uloží do .emulator-data/ a při
# dalším spuštění načtou. Smazáním adresáře začnete s prázdnou databází.
#
# Potřebuje Javu 21 (brew install openjdk@21), Mailpit (brew install mailpit)
# a Firebase CLI (npm i -g firebase-tools).

set -euo pipefail
cd "$(dirname "$0")/.."

if [ -d /opt/homebrew/opt/openjdk@21/bin ]; then
  export PATH="/opt/homebrew/opt/openjdk@21/bin:$PATH"
fi
for cmd in java mailpit firebase; do
  command -v "$cmd" >/dev/null 2>&1 || { echo "Chybí $cmd – viz komentář v $0." >&2; exit 1; }
done

set -a
# shellcheck disable=SC1091
source .env.emulator
set +a

pids=()
cleanup() {
  for pid in ${pids[@]+"${pids[@]}"}; do kill "$pid" 2>/dev/null || true; done
  wait 2>/dev/null || true
}
trap cleanup EXIT INT TERM

mailpit --smtp-auth-accept-any --smtp-auth-allow-insecure >/tmp/amos-mailpit.log 2>&1 &
pids+=($!)

import_args=()
if [ -f .emulator-data/firebase-export-metadata.json ]; then
  import_args=(--import .emulator-data)
fi
firebase emulators:start --project "$GCLOUD_PROJECT" \
  ${import_args[@]+"${import_args[@]}"} --export-on-exit .emulator-data &
pids+=($!)

# Počkat, až Firestore emulátor odpovídá.
for _ in $(seq 1 60); do
  curl -s "http://$FIRESTORE_EMULATOR_HOST" >/dev/null 2>&1 && break
  sleep 1
done

npx next dev
