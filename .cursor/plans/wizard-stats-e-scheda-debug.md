# Piano: statistiche wizard, tabella `marche` come fonte verità, scheda debug

## Fonte verità marca

- La **tabella `marche`** è il riferimento canonico: da lì si crea la marca e da lì deve partire la coerenza di tutto il sistema.
- **`moto.marca`** e le marche dichiarate dal concessionario (`marche_config`, `marche_ufficiali`, `marche_selezionate`, `ruoli_per_marca`, ecc.) devono essere **allineate** a `marche` (stesso nome normalizzato o chiave esplicita se esiste in schema), non solo confronto stringa ad hoc senza vocabolario.
- In implementazione: dove oggi si usa `normalizeText(marca)` o match su stringhe, valutare join/fetch da `marche` e filtri coerenti (come già parzialmente fatto per loghi in API lista/scheda).

## Grafo autorizzato per tutti i conteggi wizard

**Tutti** i numeri esposti da `/api/motos/stats` (categorie, cilindrate, marche, modelli, allestimenti, **province** step 4) devono derivare dallo stesso insieme base:

1. **`moto_concessionari`**: collegamento moto ↔ concessionario.
2. **`moto`**: `is_disponibile`, attributi (categoria, modello, cilindrata, …) e **`marca` coerente con `marche`**.
3. **Concessionario**: **marca della moto** deve essere tra le **marche trattate/vendute** dal dealer secondo regole già in `concessionarioIdoneoVenditaMoto` / `rowVendeMarca`, eventualmente rafforzate con vocabolario `marche`.
4. Da **solo** le triple (moto, concessionario) valide si aggregano province (dedup dealer per bucket geografico) e tutte le altre dimensioni.

**Non** usare percorsi che:

- scansionano tutti i `concessionari` senza passare da `moto_concessionari` + controllo marca moto ↔ dealer, né
- contano solo righe `moto` senza link+idoneità.

File principale: [`server/api/motos/stats.get.ts`](server/api/motos/stats.get.ts).  
Helper marca/dealer: [`server/utils/concessionariPerMarcaAttivi.ts`](server/utils/concessionariPerMarcaAttivi.ts).  
Tabella marche: query esistenti tipo [`server/api/motos.get.ts`](server/api/motos.get.ts) / [`server/api/motos/by-slug.post.ts`](server/api/motos/by-slug.post.ts) per pattern join.

## Province senza titolo (UI)

- Sanitizzare risposta `provincie` (mai `label` vuota).
- [`components/SearchWizardModal.vue`](components/SearchWizardModal.vue): fallback testo se manca etichetta.

## Lista / scheda / “non si apre”

- Con **0 modelli** in lista non c’è card cliccabile: allineare [`server/api/motos.get.ts`](server/api/motos.get.ts) allo stesso grafo (già in parte fatto con geo + link + ordinazione).
- [`pages/[categoria]/[slug].vue`](pages/[categoria]/[slug].vue): assicurarsi ricarico scheda al cambio rotta (watch già discusso in sessioni precedenti).

## Scheda debug concessionari (richiesta esplicita)

- [`server/api/motos/by-slug.post.ts`](server/api/motos/by-slug.post.ts): includere `marche_config`, fallback **telefono / email / sito / indirizzo** da tabella `concessionari` quando manca Google cache.
- [`components/SchedaPage.vue`](components/SchedaPage.vue) + [`components/DealerCard.vue`](components/DealerCard.vue): modalità debug (`?debug=1` o flag temporaneo) — niente blur nome, mostrare tutti i campi rilevanti (contatti, autorizzazioni, link sito).

## Todo implementazione

1. Refactor `stats.get.ts`: una pipeline link-based + vocabolario `marche`; rimuovere fallback scan concessionari isolato; allineare aggregazioni categorie/cilindrate/marche/modelli/province.
2. Verificare coerenza match marca con tabella `marche` dove necessario (stats + idoneo vendita se serve chiave unica).
3. Etichette provincia + copy wizard.
4. Payload `by-slug` + UI debug scheda.
