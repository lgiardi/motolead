# Costi API Google Places per Concessionari

## Modifiche Implementate

Il codice è stato modificato per cercare i concessionari usando queste query:
1. `{ragione_sociale} Negozio di motociclette`
2. `{ragione_sociale} concessionario moto`
3. `{ragione_sociale} concessionario scooter`
4. `{ragione_sociale}` (fallback)

Il codice prova ogni query in sequenza e si ferma al primo risultato trovato.

## Calcolo Costi per 300 Concessionari

### Chiamate API Necessarie

**Per ogni concessionario:**
- **Text Search**: 1-4 chiamate (si ferma al primo successo)
  - Nel **migliore caso**: 1 chiamata (prima query funziona)
  - Nel **peggiore caso**: 4 chiamate (nessuna query funziona, prova tutte)
- **Place Details**: 1 chiamata (solo se Text Search trova un risultato)

### Scenario Realistico

Assumendo che:
- 70% dei concessionari vengano trovati con la prima query
- 20% con la seconda o terza query
- 10% non vengano trovati

**Calcolo:**
- Text Search: (210 × 1) + (60 × 2.5) + (30 × 4) = 210 + 150 + 120 = **~480 chiamate**
- Place Details: 270 chiamate (90% trovati)
- **Totale: ~750 chiamate**

### Costi (Stima basata su pricing storico)

**IMPORTANTE**: Per estrarre le **recensioni** (`reviews`) serve **Place Details Enterprise + Atmosphere SKU**, che ha un costo superiore rispetto a Pro.

**Nota**: I prezzi esatti non sono pubblicati nella documentazione. Stima basata su pricing storico:

- **Text Search Pro**: ~$0.017 per richiesta
- **Place Details Enterprise + Atmosphere** (per recensioni): ~$0.032 per richiesta (stima, più costoso di Pro)

**Costo stimato per 300 concessionari:**
- 480 Text Search Pro × $0.017 = **$8.16**
- 270 Place Details Enterprise + Atmosphere × $0.032 = **$8.64**
- **Totale stimato: ~$16.80**

**Nota**: Se non hai bisogno delle recensioni, puoi usare Place Details Pro (~$0.017) e risparmiare:
- 270 Place Details Pro × $0.017 = **$4.59**
- **Totale senza recensioni: ~$12.75**

### Free Calls Disponibili (Dopo Marzo 2025)

- **Pro SKU**: 5,000 chiamate gratuite al mese per SKU
- Con 750 chiamate totali, rientri nei limiti gratuiti mensili
- **Costo effettivo: $0** (entro i limiti gratuiti)

### Ottimizzazioni Possibili

1. **Filtro per città**: Se filtri solo per Genova, riduci il numero di concessionari
2. **Cache**: I dati vengono salvati per 30 giorni, quindi richieste successive sono gratuite
3. **Batch processing**: Processa in batch per monitorare meglio i costi

## Stato Attuale

✅ **Codice modificato** per usare le query richieste  
✅ **Chiamate API disabilitate** (come richiesto)  
⚠️ **Pronto per l'esecuzione** quando decidi di procedere

## Come Abilitare

Per abilitare le chiamate API, rimuovi il blocco all'inizio di `batch-enrich.post.ts`:

```typescript
// Rimuovi queste righe:
throw createError({
  statusCode: 403,
  statusMessage: 'Chiamate API a Google Places temporaneamente disabilitate.'
})

// E decommenta il codice seguente
```

## Raccomandazione

Con 5,000 chiamate gratuite mensili per Pro SKU, puoi processare tutti i 300 concessionari **senza costi aggiuntivi** se rimani entro i limiti.
