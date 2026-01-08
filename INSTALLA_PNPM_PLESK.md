# 🚀 Come Installare pnpm su Plesk

## Metodo 1: Tramite "Run Node.js commands" (Consigliato)

1. **Vai su Node.js** > **"Run Node.js commands"** (tab in alto)
2. **Esegui questo comando** per installare pnpm globalmente:

```bash
npm install -g pnpm
```

3. **Verifica l'installazione**:

```bash
pnpm --version
```

Dovresti vedere un numero di versione (es: `9.0.0`)

4. **Torna alla tab "Dashboard"**
5. **Aggiorna il Package Manager**:
   - Clicca sul menu a tendina accanto a "Package Manager"
   - Se `pnpm` non appare, prova a:
     - Cliccare "Restart App"
     - Ricaricare la pagina
     - Se ancora non appare, usa il **Metodo 2**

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
