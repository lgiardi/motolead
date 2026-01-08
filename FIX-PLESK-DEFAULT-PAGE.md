# 🔧 Risolvere: Vedo la pagina di default di Plesk invece dell'app

## Problema
Il sito mostra la pagina di default di Plesk invece dell'applicazione Nuxt.

## Cause Possibili

1. **L'applicazione Node.js non si avvia**
2. **Document Root non configurato correttamente**
3. **L'applicazione non risponde sulla porta corretta**

## Soluzioni

### 1. Verifica che Node.js sia Abilitato

Su Plesk:
1. Vai su **Node.js** > **Dashboard**
2. Verifica che ci sia un pulsante **"Enable Node.js"** (se c'è, cliccalo)
3. Oppure verifica che non ci sia **"Disable Node.js"** attivo

### 2. Verifica la Configurazione

Su **Node.js** > **Dashboard**, controlla:
- **Application Root**: `/httpdocs` ✅
- **Document Root**: `/httpdocs` (o `/httpdocs/public` se hai una cartella public)
- **Application Startup File**: `app.js` ✅
- **Application Mode**: `production` ✅

### 3. Verifica che app.js esista

1. Vai su **Node.js** > **File Manager**
2. Verifica che `/httpdocs/app.js` esista
3. Verifica che `/httpdocs/.output/server/index.mjs` esista

### 4. Riavvia l'Applicazione

1. Vai su **Node.js** > **Dashboard**
2. Clicca su **"Restart App"**
3. Attendi 10-15 secondi
4. Ricarica `http://prontomoto.it`

### 5. Verifica i Log di Passenger (se hai SSH)

```bash
tail -50 /var/log/passenger/passenger.log
```

### 6. Prova a Cambiare Document Root

Se hai una cartella `public` con file statici:
- **Document Root**: `/httpdocs/public`
- **Application Root**: `/httpdocs`

Altrimenti:
- **Document Root**: `/httpdocs`
- **Application Root**: `/httpdocs`

### 7. Verifica che .output esista dopo il build

1. Vai su **File Manager**
2. Verifica che esista `/httpdocs/.output/server/index.mjs`
3. Se non esiste, fai di nuovo il build
