#!/bin/bash

# Script di deploy automatico per Plesk
# NOTA: Eseguito in ambiente chroot, la directory corrente è già httpdocs
set -e

# Abilita logging dettagliato
set -x

echo "🚀 Deploy ProntoMoto..."
echo "📅 Data: $(date)"
echo "📂 Directory corrente: $(pwd)"

# In ambiente chroot, siamo già in httpdocs, non serve cambiare directory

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

# Salva app.js in un backup temporaneo (per sicurezza)
if [ -f "app.js" ]; then
    echo "💾 Backup app.js esistente..."
    cp app.js app.js.backup || true
    echo "🗑️ Rimuovo app.js esistente prima del build..."
    rm app.js
fi

# Installa dipendenze
echo "📦 Installazione dipendenze..."
$NPM_CMD install --production=false || true

# Pulisci build precedente
echo "🧹 Pulizia build precedente..."
rm -rf .output || true

# Build
echo "🔨 Build applicazione..."
if ! $NPM_CMD run build; then
    echo "❌ ERRORE: Build fallito!"
    # Ripristina app.js dal backup se esiste
    if [ -f "app.js.backup" ]; then
        echo "🔄 Ripristino app.js dal backup..."
        cp app.js.backup app.js || true
    fi
    exit 1
fi

# Verifica che il build sia completo
echo "🔍 Verifica build completato..."
if [ ! -f ".output/server/index.mjs" ]; then
    echo "❌ ERRORE: .output/server/index.mjs non trovato dopo il build!"
    echo "📂 Contenuto .output/server:"
    ls -la .output/server/ || echo "Directory .output/server non esiste"
    exit 1
fi

# Verifica che i chunk esistano
if [ ! -d ".output/server/chunks" ]; then
    echo "⚠️ WARNING: .output/server/chunks non trovato, ma potrebbe essere normale"
else
    echo "✅ Chunks directory trovata"
    CHUNK_COUNT=$(find .output/server/chunks -type f 2>/dev/null | wc -l)
    echo "📊 Trovati $CHUNK_COUNT file chunk"
fi

# Copia app.js DOPO il build
echo "📄 Verifica deploy/app.js..."
if [ ! -f "deploy/app.js" ]; then
    echo "❌ ERRORE: deploy/app.js non trovato!"
    echo "📂 Contenuto directory deploy:"
    ls -la deploy/ || echo "Directory deploy non esiste"
    # Ripristina app.js dal backup se esiste
    if [ -f "app.js.backup" ]; then
        echo "🔄 Ripristino app.js dal backup..."
        cp app.js.backup app.js || true
    fi
    exit 1
fi

echo "✅ deploy/app.js trovato, copio in root..."
# Usa cp con -f per forzare la copia anche se esiste già
cp -f deploy/app.js app.js

# Verifica che app.js sia stato copiato correttamente
if [ ! -f "app.js" ]; then
    echo "❌ ERRORE: app.js non è stato copiato correttamente"
    # Ripristina dal backup se esiste
    if [ -f "app.js.backup" ]; then
        echo "🔄 Ripristino app.js dal backup..."
        cp app.js.backup app.js || true
    fi
    exit 1
fi

# Verifica che app.js non sia vuoto
if [ ! -s "app.js" ]; then
    echo "❌ ERRORE: app.js è vuoto!"
    # Ripristina dal backup se esiste
    if [ -f "app.js.backup" ]; then
        echo "🔄 Ripristino app.js dal backup..."
        cp app.js.backup app.js || true
    fi
    exit 1
fi

# Verifica permessi (deve essere eseguibile)
chmod +x app.js || true

echo "✅ app.js copiato con successo!"
echo "📊 Dettagli app.js:"
ls -lh app.js

# Verifica contenuto app.js (prime righe)
echo "📄 Contenuto app.js (prime 5 righe):"
head -5 app.js

echo "✅ Deploy completato con successo!"

# Rimuovi backup se tutto è andato bene
if [ -f "app.js.backup" ]; then
    echo "🗑️ Rimuovo backup app.js..."
    rm app.js.backup || true
fi
