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

# Procesy běží na pozadí a skript na ně čeká, aby signál obsloužil hned.
# Emulátory běží ve vlastní skupině procesů: Ctrl+C z terminálu by jinak
# zasáhl i Firestore emulátor (Java) dřív, než se data uloží do
# .emulator-data/. Skript jim při ukončení pošle jediný SIGINT a počká na
# uložení dat; druhý signál by je ukončil bez uložení.
others=()
firebase_pid=""
cleanup() {
  trap - EXIT INT TERM
  for pid in ${others[@]+"${others[@]}"}; do kill -TERM "$pid" 2>/dev/null || true; done
  if [ -n "$firebase_pid" ]; then
    kill -INT "$firebase_pid" 2>/dev/null || true
  fi
  wait 2>/dev/null || true
}
trap cleanup EXIT INT TERM

mailpit --smtp-auth-accept-any --smtp-auth-allow-insecure >/tmp/amos-mailpit.log 2>&1 &
others+=($!)

import_args=()
if [ -f .emulator-data/firebase-export-metadata.json ]; then
  import_args=(--import .emulator-data)
fi
perl -e 'setpgrp(0, 0); exec @ARGV or die $!' -- \
  firebase emulators:start --project "$GCLOUD_PROJECT" \
  ${import_args[@]+"${import_args[@]}"} --export-on-exit .emulator-data &
firebase_pid=$!

# Počkat, až Firestore emulátor odpovídá.
for _ in $(seq 1 60); do
  curl -s "http://$FIRESTORE_EMULATOR_HOST" >/dev/null 2>&1 && break
  sleep 1
done

npx next dev &
others+=($!)
wait "$!"
