# 🔧 Risolvere Warning "Running additional deployment actions"

Se vedi un warning arancione su "Running additional deployment actions", significa che lo script `.plesk-deploy.sh` potrebbe non essere stato eseguito correttamente.

## ✅ Verifica Cosa è Successo

### 1. Controlla i Log del Deploy

1. Su Plesk, vai su **Git** > **prontomoto_plesk**
2. Cerca la sezione **"Logs"** o **"Deployment logs"**
3. Controlla se ci sono errori nello script

### 2. Verifica Manualmente

Vai su **Node.js** > **"Run Node.js commands"** ed esegui:

```bash
cd /httpdocs
ls -la
```

Verifica che ci siano:
- ✅ `package.json`
- ✅ `app.js`
- ✅ `.plesk-deploy.sh`

### 3. Esegui Manualmente lo Script

Se lo script non è stato eseguito, puoi farlo manualmente:

```bash
cd /httpdocs
bash .plesk-deploy.sh
```

Oppure esegui i comandi manualmente:

```bash
cd /httpdocs
npm install
npm run build
```

## 🔍 Possibili Cause

1. **Permessi**: Lo script potrebbe non avere i permessi di esecuzione
   - **Soluzione**: `chmod +x .plesk-deploy.sh`

2. **npm/pnpm non trovato**: Come abbiamo visto prima
   - **Soluzione**: Lo script ora gestisce questo automaticamente

3. **Percorso errato**: Lo script potrebbe essere eseguito dalla directory sbagliata
   - **Soluzione**: Lo script verifica automaticamente la directory

## ✅ Soluzione Rapida

Se il warning persiste ma i file sono stati deployati:

1. **Vai su Node.js** > **"Run Node.js commands"**
2. **Esegui manualmente**:

```bash
cd /httpdocs
npm install
npm run build
```

3. **Riavvia l'applicazione**:
   - Torna su **Node.js** > **Dashboard**
   - Clicca su **"Restart App"**

## 🎯 Verifica Finale

Dopo aver eseguito i comandi manualmente:

1. Verifica che la cartella `.output` esista:
   ```bash
   ls -la .output
   ```

2. Se `.output` esiste, l'applicazione dovrebbe funzionare
3. Apri `http://prontomoto.it` nel browser per verificare

## 💡 Nota

Il warning non è necessariamente un errore critico. Se i file sono stati deployati correttamente, puoi semplicemente eseguire i comandi manualmente e continuare.
