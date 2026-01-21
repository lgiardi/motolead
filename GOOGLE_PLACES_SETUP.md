# Setup Google Places API

## 1. Aggiungi la chiave API al file .env

Aggiungi questa riga al tuo file `.env`:

```
GOOGLE_PLACES_API_KEY=AIzaSyDsmrYSlx1HTojq510ugMrw8uSB0DI2aBs
```

## 2. Crea la tabella cache nel database

Esegui lo script SQL per creare la tabella di cache:

```sql
-- Esegui il file: scripts/create_google_places_cache.sql
```

Oppure esegui direttamente nel Supabase SQL Editor.

## 3. Endpoint API disponibili

### POST /api/google-places/search
Cerca un business su Google Places.

**Body:**
```json
{
  "ragione_sociale": "AURELI MOTO S.R.L.",
  "via": "Via Roma 123",
  "cap": "00100",
  "citta": "Roma",
  "provincia": "RM",
  "telefono": "06 1234567" // opzionale
}
```

**Response:**
```json
{
  "found": true,
  "google_place_id": "ChIJ...",
  "nome": "AURELI MOTO S.R.L.",
  "rating_medio": 4.5,
  "numero_recensioni": 127,
  "telefono": "+39 06 1234567",
  "email": "info@aurelimoto.it",
  "sito_web": "https://www.aurelimoto.it",
  "indirizzo_completo": "Via Roma 123, 00100 Roma RM, Italia",
  "coordinate_lat": 41.9028,
  "coordinate_lng": 12.4964
}
```

### POST /api/google-places/enrich
Arricchisce i dati di un concessionario da Google Places.

**Body:**
```json
{
  "concessionario_id": "uuid-del-concessionario",
  "force_refresh": false // opzionale, forza aggiornamento anche se cache valida
}
```

**Response:**
```json
{
  "cached": false,
  "data": {
    "google_place_id": "ChIJ...",
    "rating_medio": 4.5,
    "numero_recensioni": 127,
    // ... altri dati
  },
  "message": "Dati aggiornati da Google Places"
}
```

### POST /api/google-places/batch-enrich
Arricchisce più concessionari in batch (utile per caricamento iniziale).

**Body:**
```json
{
  "limit": 10, // numero di concessionari da processare (default 10)
  "force_refresh": false, // forza aggiornamento anche se cache valida
  "only_expired": true // solo concessionari con cache scaduta (default true)
}
```

**Response:**
```json
{
  "processed": 10,
  "success": 8,
  "failed": 2,
  "results": [
    {
      "concessionario_id": "uuid",
      "nome": "AURELI MOTO S.R.L.",
      "stato": "active",
      "found": true
    }
  ]
}
```

## 4. Utilizzo

### Caricamento iniziale (1000 concessionari)

```bash
# Esegui più volte con limit=10 per evitare rate limiting
# Ogni chiamata processa 10 concessionari con delay automatico
curl -X POST http://localhost:3002/api/google-places/batch-enrich \
  -H "Content-Type: application/json" \
  -d '{"limit": 10, "force_refresh": true}'
```

### Aggiornamento automatico

La cache ha un campo `prossimo_aggiornamento` che indica quando aggiornare.
Usa `only_expired: true` per aggiornare solo quelli scaduti.

### Integrazione nel frontend

I dati cached sono disponibili nella tabella `google_places_cache`.
Puoi fare join con `concessionari` per mostrare rating e recensioni.

## 5. Costi

- **Text Search**: ~$0.017 per richiesta
- **Place Details**: ~$0.017 per richiesta
- **Totale per concessionario**: ~$0.034 (2 richieste)

Con 1000 concessionari:
- Caricamento iniziale: ~$34
- Aggiornamento mensile (cache 30 giorni): ~$34/mese
- Entro i $200 gratuiti mensili ✅

## 6. Note importanti

- La cache dura 30 giorni (configurabile)
- Delay automatico tra richieste per evitare rate limiting
- I dati vengono salvati automaticamente in `google_places_cache`
- Se un business non viene trovato, viene salvato con `stato: 'not_found'`
