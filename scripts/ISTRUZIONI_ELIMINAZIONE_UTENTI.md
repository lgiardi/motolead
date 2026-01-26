# Istruzioni per Eliminare Tutti gli Utenti da Supabase

## Situazione Attuale

Gli script hanno già eliminato tutti gli utenti che possono essere eliminati tramite l'API Admin di Supabase:
- ✅ **1 utente eliminato**: `luca.giardina1980@gmail.com`
- ⚠️ **Altri record nella tabella**: Potrebbero essere entry di sistema non eliminabili tramite API

## Metodo 1: Tramite Script (Già Eseguito)

Lo script `delete-all-users.js` ha già eliminato tutti gli utenti disponibili tramite l'API:

```bash
node scripts/delete-all-users.js
```

## Metodo 2: Tramite SQL Editor di Supabase

Se ci sono ancora record visibili nella tabella `auth.users` nel dashboard, puoi provare a eliminarli direttamente tramite SQL:

### Passaggi:

1. **Apri il Dashboard Supabase**
   - Vai su: https://supabase.com/dashboard
   - Accedi al tuo account

2. **Seleziona il Progetto**
   - Progetto: `xffcrstnyfjthlaurlyx`

3. **Apri SQL Editor**
   - Nel menu laterale sinistro, clicca su **"SQL Editor"**
   - Clicca su **"New query"** per creare una nuova query

4. **Esegui la Query**
   - Apri il file `scripts/delete-all-users-sql-query.sql`
   - Copia la query SQL:
     ```sql
     DELETE FROM auth.users WHERE id IS NOT NULL;
     ```
   - Incolla la query nell'editor
   - Clicca su **"Run"** (o premi `Ctrl+Enter` / `Cmd+Enter`)

5. **Verifica il Risultato**
   - Controlla il messaggio di conferma
   - Vai su **"Table Editor"** → **"auth"** → **"users"** per verificare che i record siano stati eliminati

### ⚠️ IMPORTANTE

- **La tabella `auth.users` è protetta da Supabase**
- Se la query fallisce con un errore di permessi, significa che Supabase non permette eliminazioni dirette
- In quel caso, gli altri record sono probabilmente entry di sistema che devono rimanere
- Se necessario, contatta il supporto Supabase per assistenza

## Metodo 3: Verifica Manuale

Se vuoi verificare quali utenti sono ancora presenti:

1. Vai su **Table Editor** → **auth** → **users**
2. Controlla quali record sono ancora visibili
3. Se sono solo entry di sistema (senza email o con valori NULL), possono essere lasciati così

## File Utili

- `scripts/delete-all-users.js` - Script per eliminare utenti tramite API
- `scripts/delete-all-users-sql-query.sql` - Query SQL per eliminazione diretta
- `scripts/delete-all-users-sql.js` - Script alternativo con più metodi

## Supporto

Se hai problemi o domande:
- Consulta la documentazione Supabase: https://supabase.com/docs
- Contatta il supporto Supabase se necessario
