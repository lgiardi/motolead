#!/bin/bash
# Git hook per eseguire deploy automatico dopo ogni pull
# Questo file va copiato su Plesk in: /var/www/vhosts/prontomoto.it/httpdocs/.git/hooks/post-receive

cd /var/www/vhosts/prontomoto.it/httpdocs || exit 1

echo "🔄 Git hook: post-receive attivato"
echo "📅 Data: $(date)"
echo "📂 Directory: $(pwd)"

# Esegui lo script di deploy
if [ -f ".plesk-deploy.sh" ]; then
    echo "🚀 Eseguo script di deploy..."
    bash .plesk-deploy.sh
else
    echo "❌ ERRORE: .plesk-deploy.sh non trovato!"
    exit 1
fi
