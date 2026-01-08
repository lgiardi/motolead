# 🚀 Guida Deploy Automatico Istantaneo su Plesk con Git

Questa guida ti accompagnerà passo-passo nella configurazione del deploy automatico **istantaneo** su Plesk. Ogni volta che farai un `push` su GitHub, il deploy partirà **immediatamente** senza dover fare pull manuale, build manuale o copiare app.js manualmente.

## 📋 Prerequisiti

- Account Plesk con accesso al dominio `prontomoto.it`
- Repository GitHub configurato: `https://github.com/lgiardi/prontomoto_plesk`
- Node.js abilitato su Plesk per il dominio
- Accesso SSH al server (opzionale, ma consigliato per debug)

## 🎯 Panoramica del Processo

```mermaid
graph LR
    A[Modifiche Locali] -->|git push| B[GitHub]
    B -->|Webhook/Pull| C[Plesk Git]
    C -->|Esegue .plesk-deploy.sh| D[Build Nuxt]
    D -->|Riavvia App| E[Server Live]
```

## 📝 Step 1: Configurare il Repository Git su Plesk

### 1.1 Accedi a Plesk

1. Vai su **Domains** > **prontomoto.it**
2. Clicca su **Git** (nella sezione "Dev Tools")

### 1.2 Crea il Repository

1. Clicca su **"Add Repository"** o **"Create repository"**
2. Compila i campi:
   - **Repository URL**: `https://github.com/lgiardi/prontomoto_plesk.git`
   - **Repository name**: `prontomoto` (o lascia il default)
   - **Deployment mode**: Seleziona **"Automatic"** ⚠️ IMPORTANTE
   - **Server path**: `/httpdocs` (o la directory che preferisci)
   - ✅ **Spunta "Enable additional deployment actions"**
   - **Deployment actions**: Inserisci questo comando:
     ```bash
     bash .plesk-deploy.sh
     ```

3. Clicca su **"Create"**

### 1.2.1 Configura GitHub Actions per Deploy Istantaneo (CONSIGLIATO!)

⚠️ **Per rendere il deploy completamente automatico e istantaneo**, la soluzione migliore è usare **GitHub Actions** che si connette via SSH a Plesk e esegue il deploy automaticamente.

**Vantaggi di GitHub Actions:**
- ✅ Deploy istantaneo (si attiva immediatamente su push)
- ✅ Log tracciabili su GitHub
- ✅ Controllo completo su ogni step
- ✅ Funziona sempre (non dipende da supporto Plesk)

**Passo 1: Genera SSH Key per GitHub Actions**

1. Sul tuo computer locale, genera una nuova SSH key:
   ```bash
   ssh-keygen -t ed25519 -C "github-actions-deploy" -f ~/.ssh/github_actions_deploy
   ```
2. **NON** aggiungere una passphrase (lascia vuoto quando chiede)
3. Copia la chiave pubblica:
   ```bash
   cat ~/.ssh/github_actions_deploy.pub
   ```

**Passo 2: Configura SSH Key su Plesk**

1. Accedi via SSH al server Plesk:
   ```bash
   ssh root@82.165.134.103
   ```
2. Aggiungi la chiave pubblica al file `~/.ssh/authorized_keys`:
   ```bash
   echo "TUA_CHIAVE_PUBBLICA_QUI" >> ~/.ssh/authorized_keys
   chmod 600 ~/.ssh/authorized_keys
   chmod 700 ~/.ssh
   ```
3. Testa la connessione:
   ```bash
   ssh -i ~/.ssh/github_actions_deploy root@82.165.134.103
   ```

**Passo 3: Configura Secrets su GitHub**

1. Vai su **https://github.com/lgiardi/prontomoto_plesk**
2. Clicca su **Settings** > **Secrets and variables** > **Actions**
3. Clicca su **New repository secret** e aggiungi:
   - `PLESK_HOST`: `82.165.134.103`
   - `PLESK_USER`: `root`
   - `PLESK_SSH_KEY`: Incolla il contenuto del file `~/.ssh/github_actions_deploy` (la chiave **privata**)
   - `PLESK_SSH_PORT`: `22` (o la porta SSH del tuo server)

**Passo 4: Verifica che il Workflow Funzioni**

1. Fai un push di test:
   ```bash
   git commit --allow-empty -m "Test deploy automatico"
   git push
   ```
2. Vai su **GitHub** > **Actions** e verifica che il workflow sia partito
3. Controlla i log per vedere se il deploy è andato a buon fine

### 1.2.2 Configura il Webhook GitHub per Deploy Automatico (Alternativa)

⚠️ **Alternativa**: Se preferisci usare webhook invece di GitHub Actions:

⚠️ **Per rendere il deploy completamente automatico**, devi configurare un webhook GitHub che notifica Plesk quando fai un push:

**Passo 1: Ottieni l'URL del Webhook da Plesk**
1. Su Plesk, vai su **Git** > **prontomoto_plesk**
2. Cerca la sezione **"Webhook URL"** o **"Deployment URL"**
3. Copia l'URL (dovrebbe essere qualcosa come: `https://prontomoto.it/webhook/git` o simile)
4. Se non vedi l'URL, potrebbe essere necessario abilitare i webhook nelle impostazioni di Plesk

**Passo 2: Configura il Webhook su GitHub**
1. Vai su **https://github.com/lgiardi/prontomoto_plesk**
2. Clicca su **"Settings"** (Impostazioni del repository)
3. Nel menu a sinistra, clicca su **"Webhooks"**
4. Clicca su **"Add webhook"**
5. Compila il form:
   - **Payload URL**: Incolla l'URL del webhook che hai copiato da Plesk
   - **Content type**: Seleziona `application/json`
   - **Which events would you like to trigger this webhook?**: Seleziona **"Just the push event"**
   - ✅ **Active**: Spunta questa casella
6. Clicca su **"Add webhook"**

**Passo 3: Verifica il Webhook**
1. Dopo aver creato il webhook, GitHub invierà un test
2. Su Plesk, verifica che il webhook sia stato ricevuto
3. Fai un test push per verificare che funzioni:
   ```bash
   git commit --allow-empty -m "Test webhook"
   git push
   ```
4. Su Plesk, verifica che il pull e il deploy siano partiti automaticamente

**Nota**: Se Plesk non supporta webhook nativi, usa **GitHub Actions** (vedi sezione 1.2.1 sopra) che è la soluzione più affidabile e istantanea.

### 1.3 Configura le Credenziali GitHub

⚠️ **IMPORTANTE**: Se ricevi errori di autenticazione, devi configurare le credenziali:

**Opzione A: Personal Access Token (Consigliato) - GUIDA DETTAGLIATA**

**Passo 1: Crea il Token su GitHub**
1. Vai su **https://github.com** e fai login
2. Clicca sulla tua **foto profilo** (in alto a destra)
3. Clicca su **"Settings"** (Impostazioni)
4. Nel menu a sinistra, scorri in basso e clicca su **"Developer settings"** (Impostazioni sviluppatore)
5. Nel menu a sinistra, clicca su **"Personal access tokens"** (Token di accesso personale)
6. Clicca su **"Tokens (classic)"** (Token classici)
7. Clicca sul pulsante verde **"Generate new token"** → **"Generate new token (classic)"**
8. Compila il form:
   - **Note**: scrivi qualcosa come "Plesk Deploy ProntoMoto"
   - **Expiration**: scegli una durata (es: "90 days" o "No expiration")
   - **Scopes**: spunta la casella **"repo"** (questo include tutti i permessi per i repository)
     - Se il repository è pubblico, puoi usare solo **"public_repo"**
9. Scorri in basso e clicca su **"Generate token"** (Genera token)
10. ⚠️ **COPIA SUBITO IL TOKEN** - lo vedrai solo questa volta! Assomiglia a: `ghp_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx`

**Passo 2: Configura il Token su Plesk**
1. Su Plesk, vai su **Git** > **Settings** del repository (o quando crei il repository)
2. Inserisci:
   - **Username**: il tuo username GitHub (es: `lgiardi`)
   - **Password**: incolla il Personal Access Token che hai appena copiato (NON la password GitHub!)
3. Salva le impostazioni

**Opzione B: Usa SSH invece di HTTPS** (Più complesso)
1. Su Plesk, cambia l'URL del repository da `https://github.com/...` a `git@github.com:lgiardi/prontomoto_plesk.git`
2. Configura le chiavi SSH su Plesk (richiede configurazione avanzata)

## 📝 Step 2: Configurare Node.js su Plesk

### 2.1 Abilita Node.js

1. Vai su **Node.js** (nella sezione "Dev Tools")
2. Se non è già abilitato, clicca su **"Enable Node.js"**

### 2.2 Configura l'Application Startup File

1. **Application Startup File**: `app.js` ⚠️ IMPORTANTE
2. **Application Root**: `/httpdocs` (o la directory del repository)
3. **Application Mode**: `production`
4. **Node.js Version**: Seleziona la versione più recente (consigliato 18.x o superiore)

### 2.3 Configura le Variabili d'Ambiente

1. Clicca su **"Custom environment variables"**
2. Aggiungi tutte le variabili dal file `env.example`:

```
NUXT_PUBLIC_SUPABASE_URL=https://xffcrstnyfjthlaurlyx.supabase.co
NUXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhmZmNyc3RueWZqdGhsYXVybHl4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTgwNjA4OTgsImV4cCI6MjA3MzYzNjg5OH0.ksZs9k0fYCUZ0nKvF-s8LNL3SQQbppifIbtTVxpyQUE
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhmZmNyc3RueWZqdGhsYXVybHl4Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1ODA2MDg5OCwiZXhwIjoyMDczNjM2ODk4fQ.Kij1kL_Ja1i0zEAguZ0gooRv-YCic-THL-DDfLVubBY
SMTP_HOST=authsmtp.securemail.pro
SMTP_PORT=465
SMTP_USER=info@prontomoto.it
SMTP_PASS=Judin6lt#123
SMTP_ADMIN_EMAIL=info@prontomoto.it
SMTP_SENDER_NAME=ProntoMoto
NODE_ENV=production
```

3. Clicca su **"OK"** per salvare

### 2.4 Configura il Package Manager

1. **Package Manager**: Seleziona `pnpm` (consigliato - più veloce) o `npm`
2. Se `pnpm` non è disponibile, devi installarlo:
   - Vai su **"Run Node.js commands"**
   - Esegui: `npm install -g pnpm`
   - Oppure: `corepack enable` (se Node.js 16.10+)
   - Poi seleziona `pnpm` come Package Manager
3. Lo script `.plesk-deploy.sh` preferisce automaticamente `pnpm` se disponibile

### 2.5 Document Root (Opzionale ma Consigliato)

⚠️ **Raccomandazione di sicurezza**: Imposta il Document Root su una sottocartella come `public/` invece di `/httpdocs` direttamente.

1. **Document Root**: `/httpdocs/public` (se hai una cartella public)
   - Oppure lascia `/httpdocs` se preferisci

## 📝 Step 3: Prima Configurazione e Deploy Manuale

### 3.1 Pull Iniziale del Repository

1. Vai su **Git** > **prontomoto**
2. Clicca su **"Pull"** per scaricare il codice iniziale

### 3.2 Installa pnpm (se non disponibile)

1. Vai su **Node.js** > **"Run Node.js commands"**
2. Esegui questo comando per installare pnpm globalmente:

```bash
npm install -g pnpm
```

Oppure, se Node.js è 16.10+:
```bash
corepack enable
corepack prepare pnpm@latest --activate
```

3. Verifica l'installazione:
```bash
pnpm --version
```

### 3.3 Esegui il Build Manuale (Prima Volta)

1. Vai su **Node.js** > **"Run Node.js commands"**
2. Esegui questi comandi uno alla volta:

```bash
cd /httpdocs
pnpm install
```

```bash
pnpm run build
```

💡 **Nota**: Lo script `.plesk-deploy.sh` preferisce automaticamente `pnpm` se disponibile, altrimenti usa `npm`.

### 3.3 Riavvia l'Applicazione

1. Torna alla dashboard **Node.js**
2. Clicca su **"Restart App"**

### 3.4 Verifica che Funzioni

1. Apri `http://prontomoto.it` nel browser
2. Verifica che l'applicazione carichi correttamente

## 📝 Step 4: Test del Deploy Automatico

### 4.1 Fai una Modifica Locale

1. Fai una piccola modifica (es. cambia un testo nella home)
2. Committa e fai push:

```bash
git add .
git commit -m "Test deploy automatico"
git push origin main
# oppure: git push origin master
```

### 4.2 Verifica su Plesk

1. Vai su **Git** > **prontomoto**
2. Dovresti vedere l'ultimo commit
3. Se il deploy è automatico, vedrai il processo in esecuzione
4. Controlla i log se ci sono errori

### 4.3 Verifica il Sito

1. Ricarica `http://prontomoto.it`
2. Verifica che le modifiche siano presenti

## 🔧 Troubleshooting

### Problema: "app.js not found"

**Soluzione**: 
- Verifica che il file `app.js` sia nella root del repository
- Controlla che il percorso in Plesk sia corretto

### Problema: "Build failed"

**Soluzione**:
1. Controlla i log in **Node.js** > **"Run Node.js commands"**
2. Verifica che tutte le dipendenze siano installate
3. Controlla che `pnpm` o `npm` siano disponibili

### Problema: "Port already in use"

**Soluzione**:
1. Riavvia l'applicazione da Plesk
2. Verifica che non ci siano altre istanze in esecuzione

### Problema: "Environment variables not found"

**Soluzione**:
1. Verifica che tutte le variabili siano configurate in **Custom environment variables**
2. Riavvia l'applicazione dopo aver aggiunto le variabili

### Problema: Deploy non si attiva automaticamente

**Soluzione**:
1. Se usi GitHub Actions:
   - Verifica che i Secrets siano configurati correttamente su GitHub
   - Controlla i log su GitHub > Actions
   - Verifica che la SSH key sia configurata correttamente su Plesk
2. Se usi webhook:
   - Verifica che il webhook sia configurato su GitHub
   - Controlla che Plesk supporti webhook nativi
3. Se usi polling automatico:
   - Verifica che il **Deployment mode** sia impostato su **"Automatic"**
   - Controlla che lo script `.plesk-deploy.sh` sia eseguibile
   - Verifica i log di Git su Plesk

### Problema: app.js non viene copiato automaticamente

**Soluzione**:
1. Verifica che `deploy/app.js` esista nel repository
2. Controlla i log dello script `.plesk-deploy.sh` per vedere se ci sono errori
3. Verifica i permessi: `chmod +x .plesk-deploy.sh`
4. Se usi GitHub Actions, controlla i log su GitHub > Actions

### Problema: Le "Deployment actions" non vengono eseguite automaticamente

**Sintomo**: Il webhook fa il pull automatico, ma lo script `.plesk-deploy.sh` non viene eseguito.

**Soluzione: Usa Git Hook (Alternativa)**

Se le "Deployment actions" di Plesk non funzionano, puoi usare un Git hook:

1. **Crea il file hook su Plesk** (via SSH o File Manager):
   - Percorso: `/var/www/vhosts/prontomoto.it/httpdocs/.git/hooks/post-receive`
   - Contenuto:
     ```bash
     #!/bin/bash
     cd /var/www/vhosts/prontomoto.it/httpdocs || exit 1
     echo "🔄 Git hook: post-receive attivato"
     if [ -f ".plesk-deploy.sh" ]; then
         bash .plesk-deploy.sh
     fi
     ```
2. **Rendi il file eseguibile**:
   ```bash
   chmod +x /var/www/vhosts/prontomoto.it/httpdocs/.git/hooks/post-receive
   ```
3. **Testa il hook**:
   - Fai un push su GitHub
   - Il webhook farà il pull
   - Il hook eseguirà automaticamente lo script di deploy

**Nota**: Il file `.git/hooks/post-receive` non può essere committato nel repository (è nella cartella `.git`). Deve essere creato direttamente su Plesk.

## 📚 Struttura File Importanti

```
prontomoto_nuxt2/
├── app.js                 # Entry point per Plesk
├── .plesk-deploy.sh       # Script di deploy automatico
├── env.example           # Template variabili d'ambiente
├── nuxt.config.ts        # Configurazione Nuxt (supporta variabili d'ambiente)
├── package.json          # Dipendenze e script
└── .gitignore           # File esclusi da Git
```

## 🔄 Workflow Quotidiano

1. **Sviluppo Locale**:
   ```bash
   pnpm dev  # Avvia su localhost:3002
   ```

2. **Test Locale**:
   - Verifica che tutto funzioni
   - Testa le nuove funzionalità

3. **Commit e Push**:
   ```bash
   git add .
   git commit -m "Descrizione modifiche"
   git push origin main
   ```

4. **Deploy Automatico**:
   - Plesk rileva il push
   - Esegue automaticamente `.plesk-deploy.sh`
   - Build e riavvio dell'app
   - Il sito è aggiornato in pochi minuti! 🎉

## ⚠️ Note Importanti

1. **Variabili d'Ambiente**: Non committare mai il file `.env` nel repository. Usa sempre le variabili d'ambiente di Plesk.

2. **Porta**: Plesk imposta automaticamente la porta tramite `process.env.PORT`. Non hardcodare la porta nel codice.

3. **Build Time**: Il primo build può richiedere alcuni minuti. I build successivi sono più veloci grazie alla cache.

4. **Log**: Controlla sempre i log su Plesk se qualcosa non funziona:
   - **Node.js** > **"Run Node.js commands"** per vedere l'output
   - **Git** > **Logs** per vedere i log del deploy

5. **Backup**: Prima di fare modifiche importanti, fai sempre un backup del repository o crea un branch.

## 🆘 Supporto

Se hai problemi:
1. Controlla questa guida
2. Verifica i log su Plesk
3. Controlla che tutti i file siano presenti nel repository
4. Verifica le variabili d'ambiente

## ✅ Checklist Finale

Prima di considerare il setup completo, verifica:

- [ ] Repository Git configurato su Plesk
- [ ] Deployment mode impostato su "Automatic"
- [ ] Script `.plesk-deploy.sh` configurato nelle deployment actions
- [ ] Node.js abilitato e configurato
- [ ] `app.js` impostato come Application Startup File
- [ ] Tutte le variabili d'ambiente configurate
- [ ] Prima build eseguita con successo
- [ ] Applicazione riavviata e funzionante
- [ ] Test di deploy automatico completato con successo

🎉 **Congratulazioni! Il deploy automatico è configurato!**

Ogni volta che fai un push su GitHub, il sito si aggiornerà automaticamente.
