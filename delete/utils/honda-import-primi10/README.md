# Import primi 10 concessionari Honda (CSV)

## Come funzionano le 3 tabelle (nomi esatti in PostgreSQL)

I nomi corretti sono **`concessionario_organizzazioni`** e **`concessionario_sedi`** (parola **concessionario** al singolare, non `concessionari_…`).

```mermaid
flowchart LR
  subgraph auth [Auth opzionale]
    AuthUsers[auth.users]
  end
  C[concessionari]
  O[concessionario_organizzazioni]
  S[concessionario_sedi]
  AuthUsers -.->|stesso UUID id| C
  C -->|user_id uguale a concessionari.id| O
  O -->|organizzazione_id| S
  C -->|legacy_concessionario_id| S
  C -->|organizzazione_id FK| O
```

| Tabella | Ruolo |
|--------|--------|
| **`concessionari`** | Scheda “conto” dealer: nome, **email** (login), telefono, indirizzo, `marche_config`, **`fonti_marca_sito`** (per ogni marchio: `url_scheda` + `email_sito` dal sito ufficiale; chiave JSON = nome marca, es. `Honda`, `Yamaha`), `tipo_concessionario`. `id` e `user_id` coincidono quando l’account è quello del concessionario. |
| **`concessionario_organizzazioni`** | Testata aziendale: stesso `user_id` del concessionario. Qui stanno anche i campi **fatturazione / sede legale** (`fatt_via`, `fatt_cap`, …). Per questo import abbiamo **copiato gli stessi dati della sede** in `fatt_*` (come richiesto: per ora sede = anche riferimento fatturazione). |
| **`concessionario_sedi`** | Sede operativa (showroom/officina): `offre_vendita` / `offre_assistenza`, stesso indirizzo, **`fonti_marca_sito`** (stessa struttura per marca), `legacy_concessionario_id` → `concessionari.id`. |

## File generati

| File | Contenuto |
|------|-----------|
| `00_auth_e_utenti.sql` | *(solo se passi `--password`)* `auth.users`, `auth.identities`, `public.utenti` con **gli stessi UUID** che troverai nei CSV. Va eseguito **prima** degli import 01–03. |
| `01_concessionari.csv` | 10 righe nuove (UUID nuovi). Mail e URL ufficiali per marchio sono in **`fonti_marca_sito`** (nessuna colonna flat tipo `email_hondaitalia`). |
| `02_concessionario_organizzazioni.csv` | 10 organizzazioni; `user_id` = `id` del concessionario corrispondente. |
| `03_concessionario_sedi.csv` | 10 sedi; `organizzazione_id` e `legacy_concessionario_id` coerenti. |
| `04_update_concessionari_organizzazione_id.sql` | Aggiorna `concessionari.organizzazione_id` dopo l’import CSV. |

## Ordine operativo in Supabase

1. **(Opzionale ma consigliato per il login)** Esegui nel SQL Editor **`00_auth_e_utenti.sql`** (generato con `--password '…'`). Stessa logica del seed [`sql/seed-10-honda-genova-concessionari.sql`](../../sql/seed-10-honda-genova-concessionari.sql): se la tua versione di `auth.users` non ha `is_sso_user` / `is_anonymous`, rimuovi quelle colonne dall’`INSERT`.
2. **(Una tantum)** Se mancano colonne JSON / `fatt_*`, usa [`server/utils/rpc_ensure_honda_import_schema.sql`](../../server/utils/rpc_ensure_honda_import_schema.sql) o [`server/utils/concessionario_org_sede.sql`](../../server/utils/concessionario_org_sede.sql) (vedi sotto).
3. Importa **`01_concessionari.csv`** nella tabella `concessionari`.
4. Importa **`02_concessionario_organizzazioni.csv`** in `concessionario_organizzazioni`  
   (se mancano colonne `fatt_*`, applica prima [`server/utils/concessionario_org_sede.sql`](../../server/utils/concessionario_org_sede.sql) o aggiungi le colonne).
5. Importa **`03_concessionario_sedi.csv`** in `concessionario_sedi`.
6. Esegui **`04_update_concessionari_organizzazione_id.sql`** nel SQL Editor.

## Login e tabella `utenti`

Senza **`00_auth_e_utenti.sql`** i CSV **non** abilitano l’accesso: passa `--password` allo script Python (o crea gli account da admin). Attenzione alle **email già presenti** in `auth.users` (es. stesso dominio Honda): in quel caso l’`INSERT` fallisce o va adattato.

## Import automatico (Admin API, consigliato)

Script: [`scraping_concessionari/honda/import_dealers_admin.mjs`](../../scraping_concessionari/honda/import_dealers_admin.mjs)

- **Nessuna email inviata** (`email_confirm: true` via Admin API).
- Login: **`nome.citta@motolead.it`** (univoco; suffisso codice Honda se serve).
- Password default: **`Judin6lt`** (override: `--password` o env `HONDA_IMPORT_PASSWORD`).
- **`concessionari`** e **`concessionario_sedi`** con **`status: active`**; mail e link ufficiali per marchio solo in **`fonti_marca_sito`** (chiave = marca).
- **Colonne / schema via API (consigliato):** esegui **una tantum** nel SQL Editor [`server/utils/rpc_ensure_honda_import_schema.sql`](../../server/utils/rpc_ensure_honda_import_schema.sql). Poi ogni import chiama **`supabase.rpc('ensure_honda_import_schema')`** con la sola **service role** (niente `DATABASE_URL`).
- **Fallback:** connessione Postgres diretta (`DATABASE_URL` o `SUPABASE_DB_PASSWORD` + URL progetto), oppure insert senza colonne opzionali (dati Honda restano in **`fonti_marca_sito`**).

Tabelle **org/sedi** se mancano: [`concessionario_org_sede.sql`](../../server/utils/concessionario_org_sede.sql).

Nella **root del repo** (stesso `.env` di Nuxt), vedi [`.env.example`](../../.env.example):

- `SUPABASE_SERVICE_ROLE_KEY=...` (obbligatorio; lo script legge anche `.env.local` e accetta alias `NUXT_SUPABASE_SERVICE_ROLE_KEY` / `SUPABASE_SERVICE_KEY`)
- opz. `SUPABASE_URL` o `NUXT_PUBLIC_SUPABASE_URL`
- opz. solo se non usi l’RPC: **`DATABASE_URL`** o **`SUPABASE_DB_PASSWORD`** + `NUXT_PUBLIC_SUPABASE_URL` (fallback DDL diretto)

Esegui sempre **`pnpm run import:honda-dealers` dalla root**, così trova il `.env`.

Comandi:

```bash
pnpm run import:honda-dealers:dry
pnpm run import:honda-dealers -- --limit 10
# oppure
node scraping_concessionari/honda/import_dealers_admin.mjs --json scraping_concessionari/honda/output/dealers-first10.json --limit 10
```

Per tutti i dealer del JSON: `--limit 0`. Se un login esiste già, la riga viene **saltata** (non sovrascrive).

## Rigenerare i CSV (altri 10 o file JSON diverso)

Dalla root del progetto:

```bash
python3 scraping_concessionari/honda/scrape_honda_dealers.py --limit 10 --out scraping_concessionari/honda/output/dealers-first10.json
python3 scraping_concessionari/honda/json_to_import_csv.py scraping_concessionari/honda/output/dealers-first10.json --out-dir utils/honda-import-primi10 --limit 10 --password 'PasswordInizialeSicura'
```

Usa `--no-auth` se non vuoi rigenerare `00_auth_e_utenti.sql`.

`--limit` sullo script di conversione limita le righe lette dal JSON.

## Link e mail ufficiali per marchio

Nel JSON **`fonti_marca_sito`**, una chiave per ogni marchio trattato (es. Honda, Yamaha):

`{"Honda":{"url_scheda":"https://…","email_sito":"…"},"Yamaha":{…}}`

La chiave deriva da `dealer.marca` o `motolead.marca` nello scraper; se manca, viene usato il fallback `Marca`. Presente sia su **`concessionari`** sia su **`concessionario_sedi`** nei CSV generati e nell’import Admin API.
