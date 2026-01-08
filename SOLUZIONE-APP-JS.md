# 🔧 Soluzione: app.js non funziona su Plesk

## Problema
Hai copiato `app.js` ma il sito non funziona.

## Verifica e Soluzione

### 1. Verifica che app.js esista nella root

Su Plesk, vai su **Node.js** > **"File Manager"** (o usa SSH se disponibile) e verifica che `/httpdocs/app.js` esista.

### 2. Verifica che .output/server/index.js esista

Il file `app.js` importa `./.output/server/index.js`. Verifica che questo file esista dopo il build.

### 3. Controlla i Log dell'Applicazione

Su Plesk:
1. Vai su **Node.js** > **Dashboard**
2. Cerca la sezione **"Logs"** o **"Application logs"**
3. Controlla se ci sono errori nell'avvio

### 4. Verifica il Percorso

Se `app.js` è in `/httpdocs/app.js`, deve importare da `./.output/server/index.js` (percorso relativo).

### 5. Riavvia l'Applicazione

Dopo aver copiato `app.js`:
1. Vai su **Dashboard**
2. Clicca su **"Restart App"**
3. Attendi qualche secondo
4. Controlla i log per vedere se ci sono errori

### 6. Se non funziona ancora

Prova a modificare `app.js` per usare il percorso assoluto:

```javascript
import { createServer } from '/httpdocs/.output/server/index.js'
```

Oppure verifica che il percorso relativo sia corretto quando Plesk esegue il file.

## Alternativa: Usa lo Script di Deploy

Invece di copiare manualmente, esegui lo script completo:

1. Vai su **Git** > **prontomoto_plesk**
2. Clicca su **"Deploy now"** (questo eseguirà `.plesk-deploy.sh` che copia automaticamente `app.js`)
