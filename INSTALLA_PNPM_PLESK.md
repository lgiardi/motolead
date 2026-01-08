# 🚀 Come Installare pnpm su Plesk

## Metodo 1: Installazione Locale (CONSIGLIATO se l'installazione globale fallisce)

Se `npm install -g pnpm` fallisce con errori di permessi, installa pnpm localmente nel progetto:

1. **Vai su Node.js** > **"Run Node.js commands"**
2. **Vai nella directory del progetto**:

```bash
cd /httpdocs
```

3. **Installa pnpm localmente**:

```bash
npm install pnpm
```

4. **Usa pnpm tramite npx** (lo script è già configurato per questo):

```bash
npx pnpm install
npx pnpm run build
```

💡 **Nota**: Lo script `.plesk-deploy.sh` è già configurato per cercare pnpm in vari modi, incluso tramite npx.

## Metodo 1b: Installazione Globale (se hai permessi)

1. **Vai su Node.js** > **"Run Node.js commands"** (tab in alto)
2. **Prova con sudo** (se disponibile):

```bash
sudo npm install -g pnpm
```

3. **Oppure prova con il flag --prefix**:

```bash
npm install -g pnpm --prefix /usr/local
```

4. **Verifica l'installazione**:

```bash
pnpm --version
```

Dovresti vedere un numero di versione (es: `9.0.0`)

## Metodo 2: Usando Corepack (Node.js 16.10+)

Se Node.js è 16.10 o superiore, puoi usare Corepack:

1. **Vai su "Run Node.js commands"**
2. **Esegui**:

```bash
corepack enable
```

3. **Prepara pnpm**:

```bash
corepack prepare pnpm@latest --activate
```

4. **Verifica**:

```bash
pnpm --version
```

## Metodo 3: Installazione Manuale (se i metodi sopra non funzionano)

1. **Vai su "Run Node.js commands"**
2. **Esegui**:

```bash
curl -fsSL https://get.pnpm.io/install.sh | sh -
```

3. **Ricarica il PATH**:

```bash
source ~/.bashrc
# oppure
export PATH="$HOME/.local/share/pnpm:$PATH"
```

4. **Verifica**:

```bash
pnpm --version
```

## Dopo l'Installazione

1. **Torna alla tab "Dashboard"**
2. **Cambia il Package Manager**:
   - Clicca sul menu a tendina "Package Manager"
   - Seleziona `pnpm`
   - Salva

3. **Testa l'installazione**:
   - Clicca su **"+ NPM install"** (ora userà pnpm se configurato)
   - Oppure vai su "Run Node.js commands" ed esegui:
     ```bash
     cd /httpdocs
     pnpm install
     ```

## ⚠️ Note Importanti

- Gli **warning npm** sui pacchetti deprecati sono normali e non bloccanti
- Gli **errori** potrebbero indicare problemi di dipendenze - verifica i log
- Dopo aver installato pnpm, lo script `.plesk-deploy.sh` lo userà automaticamente
- Se pnpm non appare nel menu, puoi comunque usarlo manualmente tramite "Run Node.js commands"

## 🔍 Verifica che Funzioni

Dopo aver configurato pnpm, quando fai un deploy:
1. Lo script `.plesk-deploy.sh` cercherà prima pnpm
2. Se lo trova, userà pnpm (più veloce!)
3. Altrimenti userà npm come fallback
