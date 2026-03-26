# Archivio candidati alla rimozione

Questi file sono stati **spostati qui** (non cancellati) per verificare che l’app funzioni senza di essi nelle posizioni originali.

Ripristino: spostare di nuovo nella path indicata in **Origine**.

| Origine (repo) | Ora sotto `delete/` |
|----------------|---------------------|
| `server/utils/*.sql` (12 file DDL/seed) | `delete/server/utils/` |
| `sql/*.sql` (3 file) | `delete/sql/` |
| `sql/import-honda/` | `delete/sql/import-honda/` |
| `utils/honda-import-primi10/` | `delete/utils/honda-import-primi10/` |
| `scraping_concessionari/honda/json_to_import_csv.py` | `delete/scraping_concessionari/honda/` |
| `scraping_concessionari/honda/apply_honda_rpc_sql.mjs` | `delete/scraping_concessionari/honda/` |
| JSON di prova in `scraping_concessionari/honda/output/` (tutti tranne `dealers-all.json`) | `delete/scraping_concessionari/honda/output/` |
| `downloaded-images/` | `delete/downloaded-images/` |
| `pages/index.vue.bak2` | `delete/pages/` (se presente) |
| `pages/[categoria]/[slug]__.vue` | `delete/pages/[categoria]/` |
| `pages/test-*.vue`, `pages/servizi-index.vue` | `delete/pages/` |
| `components/MotoDetailModal.vue` | `delete/components/` |

**Riferimenti aggiornati nel codice:** dove serviva un path testuale (admin, messaggi import Honda, `.env.example`), ora si punta a `delete/server/utils/...` oppure a testo generico “schema già su Supabase”.

**Script npm:** `honda:apply-rpc-sql` esegue `node delete/scraping_concessionari/honda/apply_honda_rpc_sql.mjs` (il file SQL è in `delete/server/utils/rpc_ensure_honda_import_schema.sql`).

## API Nitro spostate (nessun `$fetch` dal frontend)

Ripristino: rimettere sotto `server/api/` la stessa struttura di cartelle.

| Area | Path originale |
|------|----------------|
| Debug | `server/api/debug/` (4 file) |
| Google Places (test/batch/import) | `server/api/google-places/` |
| Città | `server/api/citta.get.ts` |
| Recensioni legacy | `server/api/recensioni/` |
| Dealer | `server/api/dealer/check-moto-count.post.ts`, `sync-moto.post.ts` |
| Admin one-shot / duplicati | `server/api/admin/sync-honda-vendita-moto.post.ts`, `sync-all-concessionari.post.ts`, `setup-columns.post.ts`, `delete-all-users.post.ts`, `attiva-concessionario.post.ts` |
| Admin moto usate approve | `server/api/admin/moto-usate/` |
| Admin places-autofill (duplicato; in uso solo `dealer/places-autofill`) | `server/api/admin/places-autofill/` |
| Admin sede operatività | `server/api/admin/concessionario/[id]/sede-operativita.get.ts` |

Ora tutto è sotto `delete/server/api/...` con la stessa gerarchia.

## CSV in `utils/` (nessun import nel codice)

| Origine | Ora |
|---------|-----|
| `utils/concessionari_rows (3).csv` | `delete/utils/concessionari_rows (3).csv` |
| `utils/concessionario_sedi_rows.csv` | `delete/utils/concessionario_sedi_rows.csv` |

Ripristino: rimettere i file in `utils/`.
