#!/usr/bin/env bash
set -euo pipefail

echo "=============================="
echo " PLESK DEPLOY START"
echo "=============================="

# 1) Vai nella cartella dell'app (dove sta questo script)
APP_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$APP_ROOT"

echo "[info] APP_ROOT: $APP_ROOT"
echo "[info] user: $(whoami)"
echo "[info] node: $(node -v || true)"
echo "[info] npm : $(npm -v  || true)"
echo

# 2) Install dipendenze (preferisci npm ci se esiste package-lock.json)
if [[ -f package-lock.json ]]; then
  echo "[step] npm ci"
  npm ci
else
  echo "[step] npm install"
  npm install
fi

echo

# 3) Build (se esiste lo script build)
if node -e "const p=require('./package.json'); process.exit(p.scripts && p.scripts.build ? 0 : 1)"; then
  echo "[step] npm run build"
  npm run build
else
  echo "[warn] Nessuno script 'build' trovato in package.json -> salto build"
fi

echo

# 4) Ricrea app.js in modo SICURO (atomico) da deploy/app.js
SOURCE_APP="$APP_ROOT/deploy/app.js"
TARGET_APP="$APP_ROOT/app.js"

echo "[step] Update startup file (app.js) atomico"

if [[ ! -f "$SOURCE_APP" ]]; then
  echo "[ERROR] File sorgente non trovato: $SOURCE_APP"
  echo "        Controlla che la build generi deploy/app.js oppure aggiorna SOURCE_APP nel deploy script."
  echo "        Contenuto cartella deploy/:"
  ls -la "$APP_ROOT/deploy" || true
  exit 1
fi

# Copia in un file temporaneo, verifica non vuoto, poi sostituisci con mv (atomico)
cp -f "$SOURCE_APP" "$TARGET_APP.new"
test -s "$TARGET_APP.new"
mv -f "$TARGET_APP.new" "$TARGET_APP"

echo "[ok] app.js aggiornato senza mai essere 'mancante'"

echo

# 5) (Opzionale ma utile) trigger restart Passenger/Plesk se supportato
# Plesk spesso usa Passenger per Node: toccare tmp/restart.txt forza un restart.
echo "[step] Trigger restart (se Passenger attivo)"
mkdir -p "$APP_ROOT/tmp"
touch "$APP_ROOT/tmp/restart.txt" || true

echo
echo "=============================="
echo " PLESK DEPLOY DONE ✅"
echo "=============================="
