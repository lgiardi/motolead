# Guida Attivazione API Google Places

## 📋 Cosa Devi Fare

Per vedere **recensioni** e **immagini** devi configurare correttamente l'API Google Places nel tuo progetto Google Cloud.

---

## 🚀 Passo 1: Accedi a Google Cloud Console

1. Vai su: **https://console.cloud.google.com/**
2. Accedi con il tuo account Google
3. Seleziona il **progetto** dove vuoi abilitare l'API

---

## 🔑 Passo 2: Abilita Places API (New)

1. Nel menu laterale, vai su **"API e servizi"** → **"Libreria"**
2. Cerca **"Places API (New)"**
3. Clicca sul risultato
4. Clicca **"ABILITA"** o **"ENABLE"**

⚠️ **IMPORTANTE**: Assicurati di abilitare **"Places API (New)"** e non la vecchia "Places API"

---

## 🔐 Passo 3: Crea o Verifica la tua API Key

### Se non hai ancora un'API Key:

1. Vai su **"API e servizi"** → **"Credenziali"**
2. Clicca **"+ CREA CREDENZIALI"** → **"Chiave API"**
3. Copia la chiave generata

### Se hai già un'API Key:

1. Vai su **"API e servizi"** → **"Credenziali"**
2. Trova la tua API Key e cliccaci sopra
3. Verifica che sia abilitata per **"Places API (New)"**

---

## ⚙️ Passo 4: Configura i Restrizioni dell'API Key (Consigliato)

1. Nella pagina della tua API Key, vai su **"Restrizioni applicazioni"**
2. Seleziona **"Riferimenti HTTP (siti web)"**
3. Aggiungi:
   - `http://localhost:3002/*` (per sviluppo)
   - Il tuo dominio di produzione (es: `https://tuodominio.com/*`)

4. Vai su **"Restrizioni API"**
5. Seleziona **"Limita chiave"**
6. Seleziona solo **"Places API (New)"**

---

## 💰 Passo 5: Abilita Billing (Se Non Già Attivo)

⚠️ **IMPORTANTE**: Per usare l'API serve un account di fatturazione attivo, anche se hai crediti gratuiti.

1. Vai su **"Fatturazione"** nel menu laterale
2. Se non hai un account di fatturazione:
   - Clicca **"Collega un account di fatturazione"**
   - Segui le istruzioni per aggiungere un metodo di pagamento
3. Google offre **$200 di credito mensile** per Maps Platform

---

## 📊 Passo 6: Verifica SKU Disponibili

### Per le RECENSIONI serve Enterprise + Atmosphere SKU:

1. Vai su **"API e servizi"** → **"Dashboard"**
2. Cerca **"Places API (New)"**
3. Controlla i **SKU disponibili**:
   - **Essentials**: Base (gratuito fino a 5,000 chiamate/mese)
   - **Pro**: Funzionalità avanzate (gratuito fino a 5,000 chiamate/mese)
   - **Enterprise + Atmosphere**: **Serve per le recensioni** ⚠️

### Se non vedi Enterprise + Atmosphere SKU:

Potrebbe essere necessario:
1. Contattare Google Sales per abilitare Enterprise SKU
2. Oppure usare solo le funzionalità Pro (senza recensioni)

**Link per contattare Google**: https://mapsplatform.google.com/contact/

---

## 🔧 Passo 7: Configura la Variabile d'Ambiente

Nel tuo progetto, assicurati di avere la variabile d'ambiente configurata:

### File `.env` (o `.env.local`):

```env
GOOGLE_PLACES_API_KEY=la_tua_api_key_qui
```

### Oppure in Supabase (se usi variabili d'ambiente lì):

1. Vai su **Supabase Dashboard** → **Project Settings** → **Environment Variables**
2. Aggiungi:
   - **Name**: `GOOGLE_PLACES_API_KEY`
   - **Value**: La tua API key

---

## ✅ Passo 8: Testa l'API

1. Avvia il server: `pnpm dev --port 3002`
2. Vai su: `http://localhost:3002/test-gemotors`
3. Clicca **"Estrai Dati"** per GE MOTORS srl
4. Controlla:
   - **Info Debug** → Dovrebbe mostrare foto e recensioni trovate
   - **Console del server** → Dovrebbe mostrare log dettagliati

---

## 🐛 Risoluzione Problemi

### ❌ "Place Details: not_available"

**Possibili cause:**
- API Key non configurata correttamente
- Places API (New) non abilitata
- Restrizioni API Key troppo restrittive

**Soluzione:**
1. Verifica che l'API Key sia corretta nel file `.env`
2. Verifica che Places API (New) sia abilitata
3. Rimuovi temporaneamente le restrizioni API per testare

---

### ❌ "URL foto recuperate: 0"

**Possibili cause:**
- Endpoint getMedia non funziona correttamente
- API Key non ha permessi per Place Photos

**Soluzione:**
1. Controlla i log del server per errori specifici
2. Verifica che l'API Key abbia accesso a Place Photos

---

### ❌ "Recensioni trovate: 0"

**Possibili cause:**
- Serve **Enterprise + Atmosphere SKU** per le recensioni
- Il business non ha recensioni pubbliche
- FieldMask non include 'reviews'

**Soluzione:**
1. Se hai solo SKU Pro, le recensioni non sono disponibili
2. Contatta Google per abilitare Enterprise SKU
3. Oppure rimuovi 'reviews' dal fieldMask se non ti servono

---

## 📝 Note Importanti

1. **Costi**: Con 5,000 chiamate gratuite mensili, puoi testare senza costi
2. **Recensioni**: Richiedono Enterprise + Atmosphere SKU (potrebbe richiedere contatto con Google Sales)
3. **Foto**: Dovrebbero funzionare con SKU Pro
4. **Cache**: I dati vengono salvati per 30 giorni, quindi richieste successive sono gratuite

---

## 🔗 Link Utili

- **Google Cloud Console**: https://console.cloud.google.com/
- **Places API (New) Docs**: https://developers.google.com/maps/documentation/places/web-service
- **Pricing**: https://developers.google.com/maps/billing-and-pricing/sku-details
- **Contatta Google Sales**: https://mapsplatform.google.com/contact/

---

## ✅ Checklist Finale

- [ ] Places API (New) abilitata
- [ ] API Key creata e configurata
- [ ] Variabile d'ambiente `GOOGLE_PLACES_API_KEY` impostata
- [ ] Billing account attivo
- [ ] Test eseguito su `http://localhost:3002/test-gemotors`
- [ ] Foto recuperate correttamente
- [ ] (Opzionale) Enterprise SKU abilitato per recensioni

---

**Se hai problemi, controlla i log del server per dettagli specifici!**
