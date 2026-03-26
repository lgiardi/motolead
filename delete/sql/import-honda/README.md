# Import SQL concessionari Honda (Motolead)

## Flusso

1. **Scarica i dati** da honda.it (solo libreria standard Python):

   ```bash
   cd /percorso/motolead
   python3 scraping_concessionari/honda/scrape_honda_dealers.py --out scraping_concessionari/honda/output/dealers.json
   ```

   Opzionale test: `--limit 5`

2. **Genera il file SQL** (sostituisci la password iniziale degli account):

   ```bash
   python3 sql/import-honda/generate_import_sql.py scraping_concessionari/honda/output/dealers.json \
     --password 'LA_TUA_PASSWORD_SICURA' \
     --out sql/import-honda/generated-import.sql
   ```

   - **`--email-domain`**: se sul sito Honda non c’è email, viene usata `honda.sxxxxx@import.motolead.local` (dominio configurabile).
   - **`--limit N`**: genera solo le prime N righe (prova rapida).

3. **Apri** `generated-import.sql` in **Supabase → SQL Editor**, leggi i commenti in testa al file ed **esegui** la transazione.

## Cosa crea lo script

Per ogni dealer nel JSON:

- `auth.users` + `auth.identities` (login email/password)
- `public.concessionari` con `marche_config`, `fonti_marca_sito` (Honda + URL scheda), `marche_ufficiali` / `marche_selezionate` allineate alla qualifica
- `public.utenti` (`user_type = concessionario`)
- `public.concessionario_organizzazioni` + collegamento `concessionari.organizzazione_id`
- `public.concessionario_sedi` (sede principale / legacy) con `offre_vendita` / `offre_assistenza` ricavate dalle sezioni pagina Honda quando presenti nel JSON

**Status** nuovi record: `pending` (come creazione da admin).

## Prima di eseguire il SQL

- Deve esistere almeno un `instance_id` in `auth.users` o `auth.instances`, altrimenti l’`INSERT` in `auth.users` non inserisce nulla (`WHERE inst.instance_id IS NOT NULL`).
- Se la tua versione di Supabase **non** ha `is_sso_user` / `is_anonymous` su `auth.users`, rimuovi quelle colonne dall’`INSERT` (come in `sql/seed-10-honda-genova-concessionari.sql`).
- Assicurati di aver applicato lo schema da `server/utils/concessionario_org_sede.sql` (colonne `marche_config`, `fonti_marca_sito`, tabelle org/sedi).
- **Email duplicate**: lo script evita duplicati nel batch; se un indirizzo esiste già in `auth.users`, l’import fallirà su quella riga — cambia dominio o email nel JSON / rigenera.

## Sicurezza

Non committare `generated-import.sql` se contiene password reali. Aggiungi `generated-import.sql` al `.gitignore` se serve.
