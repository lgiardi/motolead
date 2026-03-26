#!/usr/bin/env bash
# macOS / Linux: dalla cartella scraping_honda
set -euo pipefail
cd "$(dirname "$0")"
python3 -m pip install -r requirements.txt
echo "Avvia Tor (Browser o tor), poi Invio per verificare..."
read -r _
python3 verifica_tor_prima_scraping.py
