# Istruzioni per Aggiungere le Colonne a Supabase

## ⚠️ IMPORTANTE
Supabase non permette l'esecuzione di `ALTER TABLE` via API client per motivi di sicurezza.
Devi eseguire lo script SQL manualmente nel SQL Editor.

## 📋 Passaggi

1. **Apri Supabase Dashboard**
   - Vai su: https://supabase.com/dashboard
   - Accedi con le tue credenziali

2. **Seleziona il Progetto**
   - Progetto: `xffcrstnyfjthlaurlyx`
   - Oppure cerca "prontomoto" nella lista progetti

3. **Apri SQL Editor**
   - Nel menu laterale sinistro, clicca su **"SQL Editor"**
   - Oppure vai direttamente a: https://supabase.com/dashboard/project/xffcrstnyfjthlaurlyx/sql/new

4. **Crea una Nuova Query**
   - Clicca su **"New query"** o **"Nuova query"**

5. **Copia e Incolla lo Script**
   - Apri il file: `scripts/add_stato_consegna_fields.sql`
   - Copia TUTTO il contenuto
   - Incolla nel SQL Editor

6. **Esegui lo Script**
   - Clicca sul pulsante **"Run"** (in alto a destra)
   - Oppure premi **Ctrl+Enter** (Windows) o **Cmd+Enter** (Mac)

7. **Verifica i Risultati**
   - Dovresti vedere messaggi di successo per ogni colonna aggiunta
   - Lo script è idempotente: puoi eseguirlo più volte senza problemi

## ✅ Colonne che Verranno Aggiunte

- `stato_consegna` (TEXT, default: 'ordinabili')
- `data_arrivo` (DATE, per lo stato "in_arrivo")
- `km_zero` (BOOLEAN, default: false)
- `colori` (JSONB array, default: [])

## 🔄 Migrazione Dati

Lo script migra automaticamente i dati esistenti:
- I valori del campo `colore` (singolo) vengono copiati in `colori` (array)

## 📝 Note

- Lo script è sicuro: controlla se le colonne esistono prima di aggiungerle
- Non modifica dati esistenti (solo aggiunge colonne)
- Puoi eseguirlo più volte senza problemi

## 🚨 In Caso di Errori

Se vedi errori:
1. Verifica di avere i permessi di amministratore sul progetto
2. Controlla che la tabella `moto_concessionari` esista
3. Assicurati di aver copiato TUTTO lo script (incluso il blocco `DO $$ ... END $$;`)
