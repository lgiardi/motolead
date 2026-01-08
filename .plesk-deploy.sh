#!/bin/bash

# Script di deploy automatico per Plesk
set -e

echo "🚀 Deploy ProntoMoto..."

# PATH Node.js
export PATH="/opt/plesk/node/22/bin:/opt/plesk/node/24/bin:/usr/local/bin:/usr/bin:/bin:$PATH"

# Verifica package.json
if [ ! -f "package.json" ]; then
    echo "❌ package.json non trovato"
    exit 1
fi

# Trova npm
NPM_CMD=""
if command -v npm &> /dev/null; then
    NPM_CMD="npm"
elif [ -f "/opt/plesk/node/22/bin/npm" ]; then
    NPM_CMD="/opt/plesk/node/22/bin/npm"
elif [ -f "/opt/plesk/node/24/bin/npm" ]; then
    NPM_CMD="/opt/plesk/node/24/bin/npm"
else
    echo "❌ npm non trovato"
    exit 1
fi

echo "✅ Usando: $NPM_CMD"

# Rimuovi app.js se esiste (per evitare che Rollup lo processi durante il build)
if [ -f "app.js" ]; then
    echo "🗑️ Rimuovo app.js esistente prima del build..."
    rm app.js
fi

# Installa dipendenze
echo "📦 Installazione dipendenze..."
$NPM_CMD install --production=false || true

# Build
echo "🔨 Build applicazione..."
$NPM_CMD run build

# Copia app.js DOPO il build
echo "📄 Verifica deploy/app.js..."
if [ -f "deploy/app.js" ]; then
    echo "✅ deploy/app.js trovato, copio in root..."
    cp deploy/app.js app.js
    if [ -f "app.js" ]; then
        echo "✅ app.js copiato con successo!"
        echo "✅ Deploy completato!"
    else
        echo "❌ Errore: app.js non è stato copiato correttamente"
        exit 1
    fi
else
    echo "❌ ERRORE: deploy/app.js non trovato!"
    echo "📂 Contenuto directory deploy:"
    ls -la deploy/ || echo "Directory deploy non esiste"
    exit 1
fi
