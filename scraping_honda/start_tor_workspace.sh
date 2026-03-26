#!/usr/bin/env bash
# Avvia Tor nel container (Codespace / Linux) su 9050/9051.
# Il Tor sul tuo PC Windows non è visibile qui: serve questa istanza per gli script Python.
set -euo pipefail
DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
RUNTIME="${DIR}/.tor-runtime"
mkdir -p "${RUNTIME}/data"

if timeout 0.5 bash -c "echo >/dev/tcp/127.0.0.1/9050" 2>/dev/null; then
  echo "Tor già in ascolto su 127.0.0.1:9050 — nulla da fare."
  exit 0
fi

if [[ -f "${RUNTIME}/tor.pid" ]] && kill -0 "$(cat "${RUNTIME}/tor.pid")" 2>/dev/null; then
  echo "Tor PID $(cat "${RUNTIME}/tor.pid") già attivo."
  exit 0
fi

cat > "${RUNTIME}/torrc.active" <<EOF
DataDirectory ${RUNTIME}/data
PidFile ${RUNTIME}/tor.pid
SOCKSPort 127.0.0.1:9050
ControlPort 127.0.0.1:9051
CookieAuthentication 1
Log notice file ${RUNTIME}/tor.log
EOF

echo "Avvio Tor (SOCKS 9050, controllo 9051)…"
nohup tor -f "${RUNTIME}/torrc.active" >/dev/null 2>&1 &
sleep 2
if timeout 1 bash -c "echo >/dev/tcp/127.0.0.1/9050" 2>/dev/null; then
  echo "OK: Tor pronto su 127.0.0.1:9050"
  echo "Esegui: python3 verifica_tor_prima_scraping.py"
else
  echo "ERR: Tor non risponde su 9050. Log: ${RUNTIME}/tor.log"
  tail -30 "${RUNTIME}/tor.log" 2>/dev/null || true
  exit 1
fi
