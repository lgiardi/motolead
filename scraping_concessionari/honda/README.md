# Honda — concessionari e officine (moto)

Fonte lista: `https://www.honda.it/motorcycles/dealers.html`  
Schede: `https://www.honda.it/motorcycles/dealers/Sxxxxx.html`

## Requisiti

- Python 3.10+ (solo libreria standard: `urllib`, niente `pip install`)

## Uso

Dalla root del progetto Motolead:

```bash
python3 scraping_concessionari/honda/scrape_honda_dealers.py
python3 scraping_concessionari/honda/scrape_honda_dealers.py --limit 10
python3 scraping_concessionari/honda/scrape_honda_dealers.py --limit 5 --out scraping_concessionari/honda/output/ultimo.json
```

**Tutti i dealer Honda Italia** (nessun filtro su città: Genova, Roma, … tutti quelli in lista su honda.it):

```bash
pnpm run scrape:honda-dealers:all
pnpm run import:honda-dealers:all
# oppure delete leggero + re-import sullo stesso JSON:
pnpm run import:honda-dealers:all:replace
```

Output consigliato: `scraping_concessionari/honda/output/dealers-all.json`.  
`motolead.nome` e `ragione_sociale_scheda` vengono normalizzati da **stampatello** a formato **tipo titolo** quando la stringa è prevalentemente maiuscola.

La **regione** è calcolata dalla sigla provincia (`addressRegion` nei microdata) usando la stessa tabella di [`utils/italianProvinciaToRegione.ts`](../../utils/italianProvinciaToRegione.ts).

Script spostati in archivio (`delete/`, vedi [`delete/README.md`](../../delete/README.md)): `json_to_import_csv.py`, `apply_honda_rpc_sql.mjs` (RPC SQL in `delete/server/utils/`). `pnpm run honda:apply-rpc-sql` punta ancora allo script in archivio.

## Campi principali in output

- Dati grezzi scheda: `codice_honda`, `url`, microdata indirizzo, `nome_breve`, `mail_siti_ufficiali`, `telefono_tel_body` / `prefisso_telefono` / `telefono` / `telefono_display`, `telefono_fonte` (`tel_href` | `testo_itemprop_telephone`), `telefono_non_disponibile_motivo` se assente sul sito Honda.
- `tipo_concessionario_motolead`: `ufficiale` | `selezionato` | `officina_autorizzata` (titolo + `dealer-type` + corpo pagina; include “Concessionario principale” → ufficiale).
- **`motolead`**: stesso set di campi pronto per import (sempre presente; valori null se non disponibili).
- **Sezioni pagina Honda** (`fad_vendita_assistenza` e dentro `motolead`): lettura da `<section class="fad-dealer-services-wrapper">` con `<h2>Vendita</h2>` / `<h2>Assistenza</h2>` e relativi `ul.contact` (come GE MOTORS). Campi: `ha_sezione_vendita`, `ha_sezione_assistenza`, `vendita_e_assistenza_in_pagina`, `contatti_vendita`, `contatti_assistenza`. Numeri in forma `010/8078868` normalizzati in prefisso + resto.
- Il **telefono principale** in output usa prima la sezione **Vendita**, poi **Assistenza**, poi il resto della pagina.

### Import in Motolead (`fonti_marca_sito`)

Per salvare **un solo campo JSON** su Supabase (link Honda + mail del sito, senza colonne separate), mappa così:

`{"Honda":{"url_scheda":"<url della scheda Sxxxxx.html>","email_sito":"<mail da mailto su honda.it>"}}`

Chiave marca come in tabella marche (es. `Honda`). L’email di login del concessionario su Motolead resta il campo `email` in anagrafica.
