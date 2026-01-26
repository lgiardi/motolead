# Recensioni Complete Google Places - Guida

## 📊 Situazione Attuale

✅ **Funziona:**
- Rating medio (es: 4.4 stelle)
- Numero totale di recensioni (es: 13 recensioni)
- Foto del profilo Google
- Tutti gli altri dati (indirizzo, telefono, sito web, ecc.)

❌ **Non Funziona:**
- Testo completo delle recensioni
- Nome dell'autore della recensione
- Data della recensione
- Foto profilo dell'autore

---

## 🔑 Perché Non Funziona?

Google Places API (New) ha **due livelli di SKU** (Stock Keeping Unit):

### 1. **SKU Pro** (quello che probabilmente hai ora)
- ✅ Rating medio
- ✅ Numero recensioni
- ✅ Tutti gli altri dati base
- ❌ **NON include il testo delle recensioni**

### 2. **SKU Enterprise + Atmosphere** (serve per le recensioni complete)
- ✅ Rating medio
- ✅ Numero recensioni
- ✅ **Testo completo delle recensioni** ⭐
- ✅ **Autore delle recensioni** ⭐
- ✅ **Data delle recensioni** ⭐
- ✅ Tutti gli altri dati

**Il campo `reviews` nella risposta API è disponibile SOLO con Enterprise + Atmosphere SKU.**

---

## 💡 Opzioni Disponibili

### Opzione 1: Abilitare Enterprise + Atmosphere SKU (Consigliato)

**Cosa fare:**
1. Vai su **Google Cloud Console**: https://console.cloud.google.com/
2. Verifica se hai già accesso a **Enterprise SKU**:
   - Vai su **"API e servizi"** → **"Dashboard"**
   - Cerca **"Places API (New)"**
   - Controlla se vedi **"Enterprise + Atmosphere"** tra gli SKU disponibili

3. **Se NON vedi Enterprise SKU:**
   - Contatta Google Sales: https://mapsplatform.google.com/contact/
   - Spiega che hai bisogno di **Enterprise + Atmosphere SKU** per le recensioni
   - Potrebbero richiedere:
     - Informazioni sul tuo business
     - Volume di chiamate previsto
     - Caso d'uso specifico

**Costi:**
- Enterprise + Atmosphere SKU è più costoso di Pro
- Stima: ~$0.032 per chiamata Place Details (vs ~$0.017 per Pro)
- Hai comunque 5,000 chiamate gratuite mensili per SKU

**Tempi:**
- Se Enterprise SKU è già disponibile: immediato
- Se serve approvazione Google: 2-4 settimane

---

### Opzione 2: Google My Business API (Alternativa Ufficiale)

**Cosa è:**
- API ufficiale di Google per gestire recensioni di business verificati
- Permette di ottenere fino a 50 recensioni per pagina con paginazione completa

**Requisiti:**
- Business verificato su Google My Business
- Richiesta di accesso a Google (2-4 settimane per approvazione)
- Business registrato e verificato

**Vantaggi:**
- Recensioni complete senza Enterprise SKU
- Fino a 50 recensioni per pagina
- Paginazione completa
- Filtri per rating, data, ecc.

**Svantaggi:**
- Richiede approvazione Google
- Solo per business verificati
- Processo di setup più complesso

**Link:** https://developers.google.com/my-business/content/review-data

---

### Opzione 3: Servizi di Terze Parti

**Servizi disponibili:**
- **Outscraper API**: Recensioni illimitate con filtri avanzati
- **Featurable API**: Alternativa gratuita per più di 5 recensioni
- Altri servizi di scraping/aggregazione

**Vantaggi:**
- Nessuna limitazione SKU
- Recensioni illimitate
- Funzionalità avanzate (ordinamento, filtri)

**Svantaggi:**
- Costi aggiuntivi
- Dipendenza da servizi esterni
- Potrebbero violare i Terms of Service di Google

---

### Opzione 4: Usare Solo Rating e Numero Recensioni (Attuale)

**Cosa puoi fare ora:**
- Mostrare il rating medio (es: ⭐⭐⭐⭐ 4.4)
- Mostrare il numero di recensioni (es: "13 recensioni")
- Linkare alla pagina Google Maps del business per vedere le recensioni complete

**Esempio implementazione:**
```vue
<div class="rating-section">
  <div class="stars">⭐⭐⭐⭐⭐</div>
  <span class="rating">4.4</span>
  <span class="reviews-count">(13 recensioni)</span>
  <a :href="googleMapsUrl" target="_blank" class="view-reviews">
    Vedi tutte le recensioni su Google Maps →
  </a>
</div>
```

**Vantaggi:**
- Funziona subito senza configurazione aggiuntiva
- Gratuito (entro i limiti)
- Link diretto a Google Maps per recensioni complete

**Svantaggi:**
- Non puoi mostrare le recensioni direttamente nel tuo sito
- Gli utenti devono andare su Google Maps

---

## 🔍 Verifica Stato Attuale

Per verificare se hai già Enterprise SKU:

1. **Test API:**
   - Vai su: `http://localhost:3002/test-gemotors`
   - Clicca "Estrai Dati"
   - Controlla la sezione "Info Debug"
   - Se vedi "Recensioni trovate: 0", non hai Enterprise SKU

2. **Google Cloud Console:**
   - Vai su: https://console.cloud.google.com/
   - **"API e servizi"** → **"Dashboard"**
   - Cerca **"Places API (New)"**
   - Controlla gli SKU disponibili

3. **Log del Server:**
   - Controlla i log quando esegui il test
   - Cerca messaggi come "Serve Enterprise + Atmosphere SKU"
   - Verifica se la risposta API contiene il campo `reviews`

---

## 📝 Prossimi Passi Consigliati

1. **Immediato:**
   - Usa rating e numero recensioni (già funzionante)
   - Aggiungi link a Google Maps per recensioni complete

2. **Breve termine:**
   - Contatta Google per abilitare Enterprise SKU
   - Valuta Google My Business API se hai business verificati

3. **Lungo termine:**
   - Implementa recensioni complete quando Enterprise SKU è disponibile
   - Considera servizi alternativi se necessario

---

## 🔗 Link Utili

- **Google Cloud Console**: https://console.cloud.google.com/
- **Contatta Google Sales**: https://mapsplatform.google.com/contact/
- **Places API Docs**: https://developers.google.com/maps/documentation/places/web-service
- **Google My Business API**: https://developers.google.com/my-business
- **Pricing SKU**: https://developers.google.com/maps/billing-and-pricing/sku-details

---

## ❓ FAQ

**Q: Perché Google limita le recensioni a Enterprise SKU?**
A: Le recensioni sono considerate dati sensibili e richiedono un livello di accesso più elevato per proteggere la privacy degli utenti.

**Q: Posso usare la vecchia Places API per le recensioni?**
A: La vecchia API ha lo stesso limite (5 recensioni) e non è più raccomandata da Google.

**Q: Quanto costa Enterprise SKU?**
A: Stima ~$0.032 per chiamata Place Details, ma hai 5,000 chiamate gratuite mensili.

**Q: Quanto tempo serve per ottenere Enterprise SKU?**
A: Se già disponibile, immediato. Se serve approvazione, 2-4 settimane.

---

**Nota:** Il codice è già pronto per estrarre le recensioni complete. Basta abilitare Enterprise SKU e funzionerà automaticamente! 🚀
