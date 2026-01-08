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

# Verifica che siamo nella directory corretta
if [ ! -f "package.json" ]; then
    echo -e "${RED}❌ Errore: package.json non trovato. Assicurati di essere nella directory root del progetto.${NC}"
    exit 1
fi

echo -e "${YELLOW}📦 Installazione dipendenze...${NC}"
# Usa pnpm se disponibile, altrimenti npm
if command -v pnpm &> /dev/null; then
    pnpm install --frozen-lockfile --production=false
else
    npm ci
fi

echo -e "${YELLOW}🔨 Build dell'applicazione...${NC}"
# Build dell'applicazione Nuxt
if command -v pnpm &> /dev/null; then
    pnpm run build
else
    npm run build
fi

echo -e "${GREEN}✅ Build completato con successo!${NC}"
echo -e "${YELLOW}💡 Ricorda di riavviare l'applicazione da Plesk se necessario.${NC}"

# Il riavvio dell'app viene gestito automaticamente da Plesk se configurato correttamente
