#!/bin/bash

# Script di deploy automatico per Plesk
# Questo script viene eseguito automaticamente dopo ogni pull da Git

set -e  # Esce se c'è un errore

echo "🚀 Inizio deploy automatico ProntoMoto..."

# Colori per output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Carica il PATH di Node.js (Plesk spesso ha Node.js in percorsi specifici)
export PATH="/usr/local/bin:/usr/bin:/bin:/opt/plesk/node/current/bin:$PATH"

# Verifica che siamo nella directory corretta
if [ ! -f "package.json" ]; then
    echo -e "${RED}❌ Errore: package.json non trovato. Assicurati di essere nella directory root del progetto.${NC}"
    exit 1
fi

# Funzione per trovare npm
find_npm() {
    # Prova vari percorsi comuni per npm su Plesk
    if command -v npm &> /dev/null; then
        which npm
    elif [ -f "/usr/bin/npm" ]; then
        echo "/usr/bin/npm"
    elif [ -f "/usr/local/bin/npm" ]; then
        echo "/usr/local/bin/npm"
    elif [ -f "/opt/plesk/node/current/bin/npm" ]; then
        echo "/opt/plesk/node/current/bin/npm"
    else
        # Cerca npm nel PATH di node se node è disponibile
        if command -v node &> /dev/null; then
            NODE_PATH=$(which node)
            NPM_PATH=$(dirname "$NODE_PATH")/npm
            if [ -f "$NPM_PATH" ]; then
                echo "$NPM_PATH"
            else
                echo ""
            fi
        else
            echo ""
        fi
    fi
}

# Funzione per trovare pnpm
find_pnpm() {
    # Prova vari percorsi comuni per pnpm
    if command -v pnpm &> /dev/null; then
        which pnpm
    elif [ -f "/usr/local/bin/pnpm" ]; then
        echo "/usr/local/bin/pnpm"
    elif [ -f "/usr/bin/pnpm" ]; then
        echo "/usr/bin/pnpm"
    elif [ -f "/opt/plesk/node/current/bin/pnpm" ]; then
        echo "/opt/plesk/node/current/bin/pnpm"
    elif [ -f "$HOME/.local/share/pnpm/pnpm" ]; then
        echo "$HOME/.local/share/pnpm/pnpm"
    elif [ -f "./node_modules/.bin/pnpm" ]; then
        # pnpm installato localmente nel progetto
        echo "./node_modules/.bin/pnpm"
    elif [ -f "node_modules/.bin/pnpm" ]; then
        echo "node_modules/.bin/pnpm"
    else
        # Cerca pnpm nel PATH di node se node è disponibile
        if command -v node &> /dev/null; then
            NODE_PATH=$(which node)
            PNPM_PATH=$(dirname "$NODE_PATH")/pnpm
            if [ -f "$PNPM_PATH" ]; then
                echo "$PNPM_PATH"
            else
                # Ultimo tentativo: usa npx pnpm
                if command -v npx &> /dev/null; then
                    echo "npx pnpm"
                else
                    echo ""
                fi
            fi
        else
            echo ""
        fi
    fi
}

# Determina quale package manager usare
PNPM_PATH=$(find_pnpm)
NPM_PATH=$(find_npm)

if [ -n "$PNPM_PATH" ]; then
    PM="pnpm"
    # Se è npx, usa direttamente npx pnpm
    if [ "$PNPM_PATH" = "npx pnpm" ]; then
        PM_CMD="npx pnpm"
    else
        PM_CMD="$PNPM_PATH"
    fi
    echo -e "${GREEN}✅ Trovato pnpm: $PM_CMD${NC}"
elif [ -n "$NPM_PATH" ]; then
    PM="npm"
    PM_CMD="$NPM_PATH"
    echo -e "${GREEN}✅ Trovato npm: $PM_CMD${NC}"
    echo -e "${YELLOW}💡 Suggerimento: pnpm è più veloce. Per installarlo: npm install pnpm (locale) o npm install -g pnpm (globale)${NC}"
else
    echo -e "${RED}❌ Errore: né pnpm né npm sono stati trovati.${NC}"
    echo -e "${YELLOW}💡 Verifica che Node.js sia installato e configurato correttamente su Plesk.${NC}"
    exit 1
fi

echo -e "${YELLOW}📦 Installazione dipendenze con $PM...${NC}"
# Installazione dipendenze
if [ "$PM" = "pnpm" ]; then
    $PM_CMD install --frozen-lockfile --production=false || $PM_CMD install --production=false
else
    $PM_CMD ci || $PM_CMD install
fi

echo -e "${YELLOW}🔨 Build dell'applicazione...${NC}"
# Build dell'applicazione Nuxt
$PM_CMD run build

# Copia app.js nella root dopo il build (se esiste in deploy/)
if [ -f "deploy/app.js" ]; then
    echo -e "${YELLOW}📋 Copio app.js nella root...${NC}"
    cp deploy/app.js app.js
    echo -e "${GREEN}✅ app.js copiato con successo!${NC}"
fi

echo -e "${GREEN}✅ Build completato con successo!${NC}"
echo -e "${YELLOW}💡 Ricorda di riavviare l'applicazione da Plesk se necessario.${NC}"

# Il riavvio dell'app viene gestito automaticamente da Plesk se configurato correttamente
