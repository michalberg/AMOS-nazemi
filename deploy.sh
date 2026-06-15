#!/usr/bin/env bash
#
# deploy.sh — pomocný skript pro nasazení na Firebase App Hosting
# Projekt: cz-fakta-o-klimatu-akce  (akce.faktaoklimatu.cz)
#
# App Hosting deployuje automaticky při pushi do branch `main` na GitHubu.
# Tento skript řeší kroky, které se dělají z CLI: secrets a Firestore rules.
# Jednorázové kroky (vytvoření backendu, IAM, Auth, doména) se dělají v konzoli
# – viz sekce na konci.
#
# Použití:
#   ./deploy.sh secrets   — nastavit/aktualizovat tajné hodnoty v Secret Manageru
#   ./deploy.sh rules     — nasadit Firestore pravidla
#   ./deploy.sh push      — git push do main (spustí autodeploy App Hostingu)
#   ./deploy.sh all       — push + rules (secrets se dělají zvlášť, jen při změně)
#   ./deploy.sh check     — zkontrolovat přihlášení a projekt

set -euo pipefail

PROJECT="cz-fakta-o-klimatu-akce"
BRANCH="main"

# Barevný výpis
info()  { printf "\033[1;34m▶ %s\033[0m\n" "$*"; }
ok()    { printf "\033[1;32m✓ %s\033[0m\n" "$*"; }
warn()  { printf "\033[1;33m! %s\033[0m\n" "$*"; }

require_firebase() {
  if ! command -v firebase >/dev/null 2>&1; then
    warn "Firebase CLI není nainstalované. Nainstaluj: npm i -g firebase-tools"
    exit 1
  fi
}

cmd_check() {
  require_firebase
  info "Přihlášený účet a projekt:"
  firebase login:list || true
  firebase use "$PROJECT"
  ok "Projekt nastaven na $PROJECT"
}

cmd_secrets() {
  require_firebase
  firebase use "$PROJECT"
  info "Nastavuji tajné hodnoty v Secret Manageru."
  warn "SMTP_PASS = App Password z Google Workspace (ne běžné heslo!)."
  warn "App Password zadej jako 16 znaků v kuse, bez mezer."
  for SECRET in SMTP_PASS ECOMAIL_API_KEY SLACK_WEBHOOK_URL; do
    if firebase apphosting:secrets:access "$SECRET" --project "$PROJECT" >/dev/null 2>&1; then
      ok "$SECRET už má hodnotu – přeskakuji (přepsat: smaž ho a spusť znovu)."
      continue
    fi
    info "→ $SECRET (vlož hodnotu a stiskni Enter)"
    # printf bez newline + --data-file - → do secretu se nedostane koncový whitespace
    read -rs VALUE
    echo
    printf '%s' "$VALUE" | firebase apphosting:secrets:set "$SECRET" \
      --data-file - --force --project "$PROJECT"
    unset VALUE
  done
  ok "Secrets hotové. Přístup pro backend se udělí po jeho vytvoření (grantaccess)."
}

cmd_rules() {
  require_firebase
  firebase use "$PROJECT"
  info "Nasazuji Firestore pravidla (deny-all, přístup jen přes server)."
  firebase deploy --only firestore:rules --project "$PROJECT"
  ok "Firestore rules nasazena."
}

cmd_push() {
  info "Push do branch $BRANCH (spustí autodeploy App Hostingu)."
  git push origin "$BRANCH"
  ok "Pushnuto. Sleduj build v konzoli: App Hosting → backend → rollouts."
}

cmd_all() {
  cmd_push
  cmd_rules
}

case "${1:-}" in
  check)   cmd_check ;;
  secrets) cmd_secrets ;;
  rules)   cmd_rules ;;
  push)    cmd_push ;;
  all)     cmd_all ;;
  *)
    cat <<EOF
deploy.sh — Firebase App Hosting ($PROJECT)

  ./deploy.sh check     Zkontrolovat přihlášení a projekt
  ./deploy.sh secrets   Nastavit SMTP_PASS, ECOMAIL_API_KEY, SLACK_WEBHOOK_URL
  ./deploy.sh rules     Nasadit Firestore pravidla
  ./deploy.sh push      git push do main → autodeploy
  ./deploy.sh all       push + rules

Jednorázové kroky v konzoli (https://console.firebase.google.com):
  1. App Hosting → Create backend → napojit GitHub repo
     faktaoklimatu/prihlasovaci-system, branch main, root /
  2. IAM: service account App Hostingu potřebuje role
     - Cloud Datastore User        (Firestore)
     - Firebase Authentication Admin (adminAuth)
     a přístup ke 3 secretům výše.
  3. Authentication → zapnout Google, Authorized domains:
     přidat akce.faktaoklimatu.cz
  4. App Hosting → doména → akce.faktaoklimatu.cz + DNS záznamy
EOF
    ;;
esac
