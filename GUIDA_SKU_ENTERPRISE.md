# Guida Completa: SKU Enterprise per Google Places API

## 📚 Cosa Sono gli SKU?

**SKU** = **Stock Keeping Unit** (Unità di Magazzino)

Nel contesto di Google Places API, gli **SKU** sono **livelli di accesso** che determinano:
- Quali dati puoi estrarre
- Quanto paghi per ogni chiamata
- Quante chiamate gratuite hai al mese

---

## 🎯 I Livelli di SKU di Google Places API

Google Places API (New) ha **3 categorie principali** di SKU:

### 1. **Essentials** (Base)
- Funzionalità base
- Gratuito fino a 5,000 chiamate/mese
- Dati limitati

### 2. **Pro** (Professionale) ⭐ **Quello che probabilmente hai ora**
- Funzionalità avanzate
- Gratuito fino a 5,000 chiamate/mese
- Dati completi **ECCEZIONE**: recensioni complete

### 3. **Enterprise** (Aziendale) 🔑 **Serve per le recensioni**
- Funzionalità enterprise
- Gratuito fino a 5,000 chiamate/mese (dipende dal contratto)
- **Include recensioni complete**

---

## 🔍 SKU Enterprise: Dettagli Tecnici

### Cosa Include SKU Enterprise?

Lo SKU **Enterprise** è diviso in sottocategorie:

#### **Enterprise Base**
- Tutto quello che include Pro
- Funzionalità aggiuntive per uso aziendale

#### **Enterprise + Atmosphere** 🌟 **QUESTO SERVE PER LE RECENSIONI**
- Tutto quello che include Enterprise Base
- **+ Campo `reviews` completo** con:
  - Testo completo della recensione
  - Nome autore
  - Foto profilo autore
  - Data recensione
  - Voto della recensione
  - Link profilo autore

---

## 📊 Confronto: Pro vs Enterprise + Atmosphere

| Funzionalità | SKU Pro | Enterprise + Atmosphere |
|--------------|---------|-------------------------|
| **Rating medio** | ✅ | ✅ |
| **Numero recensioni** | ✅ | ✅ |
| **Testo recensioni** | ❌ | ✅ |
| **Autore recensioni** | ❌ | ✅ |
| **Data recensioni** | ❌ | ✅ |
| **Foto profilo autore** | ❌ | ✅ |
| **Indirizzo completo** | ✅ | ✅ |
| **Telefono** | ✅ | ✅ |
| **Sito web** | ✅ | ✅ |
| **Orari apertura** | ✅ | ✅ |
| **Foto business** | ✅ | ✅ |
| **Coordinate GPS** | ✅ | ✅ |

---

## 💰 Costi SKU Enterprise + Atmosphere

### Prezzi (Stime basate su pricing storico)

**Place Details:**
- **SKU Pro**: ~$0.017 per chiamata
- **Enterprise + Atmosphere**: ~$0.032 per chiamata (circa il doppio)

**Text Search:**
- Stesso prezzo per entrambi: ~$0.017 per chiamata

### Chiamate Gratuite

**SKU Pro:**
- 5,000 chiamate gratuite al mese per SKU

**Enterprise + Atmosphere:**
- Dipende dal contratto con Google
- Generalmente: 5,000 chiamate gratuite al mese
- Con contratti enterprise: può essere di più

### Esempio Costo per 300 Concessionari

**Con SKU Pro:**
- 300 Place Details × $0.017 = **$5.10**
- Con 5,000 gratuite: **$0** (entro i limiti)

**Con Enterprise + Atmosphere:**
- 300 Place Details × $0.032 = **$9.60**
- Con 5,000 gratuite: **$0** (entro i limiti)

**Differenza:** ~$4.50 in più, ma hai le recensioni complete!

---

## 🔑 Come Ottenere SKU Enterprise + Atmosphere

### Opzione 1: Verifica se è Già Disponibile

1. Vai su **Google Cloud Console**: https://console.cloud.google.com/
2. Seleziona il tuo progetto
3. Vai su **"API e servizi"** → **"Dashboard"**
4. Cerca **"Places API (New)"**
5. Clicca e controlla gli **SKU disponibili**

**Se vedi "Enterprise + Atmosphere"** → È già disponibile! ✅

**Se NON lo vedi** → Serve contattare Google

---

### Opzione 2: Contattare Google Sales

**Quando serve:**
- Non vedi Enterprise SKU nel dashboard
- Hai bisogno di un volume elevato di chiamate
- Vuoi un contratto enterprise personalizzato

**Come fare:**

1. **Vai su**: https://mapsplatform.google.com/contact/
2. **Compila il form** con:
   - Nome azienda
   - Email
   - Telefono
   - Volume previsto di chiamate
   - Caso d'uso (es: "Estrarre recensioni complete da Google Places per concessionari moto")

3. **Aspetta risposta** (generalmente 1-3 giorni lavorativi)

4. **Google ti contatterà** per:
   - Verificare il tuo caso d'uso
   - Spiegare i costi
   - Abilitare Enterprise SKU se approvato

**Tempi di approvazione:**
- Se approvato: 1-3 giorni per abilitazione
- Se serve verifica business: 1-2 settimane
- Contratti enterprise complessi: 2-4 settimane

---

### Opzione 3: Richiesta Diretta via Google Cloud Console

Alcuni account hanno un'opzione per richiedere Enterprise SKU direttamente:

1. Vai su **Google Cloud Console**
2. **"API e servizi"** → **"Credenziali"**
3. Cerca **"Places API (New)"**
4. Cerca un pulsante **"Upgrade to Enterprise"** o simile
5. Compila il form di richiesta

**Nota:** Questa opzione non è sempre disponibile per tutti gli account.

---

## ✅ Come Verificare se Hai Enterprise SKU

### Metodo 1: Test API

1. Vai su: `http://localhost:3002/test-gemotors`
2. Clicca **"Estrai Dati"** per un business con recensioni
3. Controlla la sezione **"Info Debug"**:
   - **Se "Recensioni trovate: > 0"** → Hai Enterprise SKU ✅
   - **Se "Recensioni trovate: 0"** → Non hai Enterprise SKU ❌

### Metodo 2: Google Cloud Console

1. Vai su: https://console.cloud.google.com/
2. **"API e servizi"** → **"Dashboard"**
3. Cerca **"Places API (New)"**
4. Controlla gli SKU elencati

### Metodo 3: Log del Server

Quando esegui il test, controlla i log del server:

**Se hai Enterprise SKU:**
```
✅ Recensioni trovate: 13
📝 Prima recensione sample: { autore: "Mario Rossi", testo: "..." }
```

**Se NON hai Enterprise SKU:**
```
⚠️ Nessuna recensione trovata nel campo 'reviews'
⚠️ Serve Enterprise + Atmosphere SKU per il campo 'reviews'
```

---

## 🎯 FieldMask e SKU

### Come Funziona il FieldMask

Il **FieldMask** è una stringa che dice a Google quali campi vuoi nella risposta:

```typescript
// FieldMask per SKU Pro (senza recensioni)
const fieldMask = 'id,displayName,formattedAddress,rating,userRatingCount,photos'

// FieldMask per Enterprise + Atmosphere (con recensioni)
const fieldMask = 'id,displayName,formattedAddress,rating,userRatingCount,photos,reviews'
```

### Cosa Succede se Richiedi 'reviews' senza Enterprise SKU?

**Scenario 1: Google restituisce array vuoto**
```json
{
  "reviews": []
}
```

**Scenario 2: Google restituisce errore 400/403**
```json
{
  "error": {
    "code": 403,
    "message": "Field 'reviews' requires Enterprise + Atmosphere SKU"
  }
}
```

**Scenario 3: Google ignora il campo**
```json
{
  // reviews non presente nella risposta
}
```

---

## 📋 Requisiti per Ottenere Enterprise SKU

### Requisiti Base

1. **Account Google Cloud attivo**
2. **Billing account configurato** (anche se hai crediti gratuiti)
3. **Places API (New) abilitata**

### Requisiti Aggiuntivi (dipende da Google)

1. **Caso d'uso valido**
   - Deve essere un uso legittimo
   - Non può essere per scraping massivo
   - Deve rispettare i Terms of Service

2. **Volume di chiamate**
   - Google potrebbe richiedere un volume minimo
   - O un volume massimo previsto

3. **Business verificato** (a volte)
   - Per alcuni casi d'uso, Google richiede business verificato
   - Specialmente per Google My Business API

---

## 🔄 Processo di Abilitazione Step-by-Step

### Step 1: Verifica Stato Attuale
- [ ] Controlla Google Cloud Console per SKU disponibili
- [ ] Esegui test API per verificare se recensioni funzionano
- [ ] Controlla log del server

### Step 2: Se Non Disponibile, Contatta Google
- [ ] Vai su https://mapsplatform.google.com/contact/
- [ ] Compila il form con dettagli del progetto
- [ ] Spiega il caso d'uso (recensioni per concessionari)
- [ ] Indica volume previsto di chiamate

### Step 3: Attendi Risposta Google
- [ ] Controlla email per risposta (1-3 giorni)
- [ ] Rispondi a eventuali domande di Google
- [ ] Fornisci informazioni aggiuntive se richieste

### Step 4: Abilitazione
- [ ] Google abilita Enterprise SKU nel tuo account
- [ ] Ricevi conferma via email
- [ ] Verifica nel dashboard Google Cloud

### Step 5: Test
- [ ] Esegui test API
- [ ] Verifica che recensioni vengano estratte
- [ ] Controlla costi nel dashboard

---

## 💡 Alternative se Non Puoi Ottenere Enterprise SKU

### 1. Usa Rating e Numero Recensioni
- Mostra rating medio (es: 4.4 ⭐)
- Mostra numero recensioni (es: "13 recensioni")
- Link a Google Maps per recensioni complete

### 2. Google My Business API
- Per business verificati
- Richiede approvazione Google
- Fino a 50 recensioni per pagina

### 3. Servizi di Terze Parti
- Outscraper API
- Featurable API
- Altri servizi di aggregazione

---

## 🚨 Domande Frequenti

### Q: Enterprise SKU costa molto di più?
**A:** Sì, circa il doppio per Place Details (~$0.032 vs ~$0.017), ma hai comunque 5,000 chiamate gratuite mensili.

### Q: Posso usare Enterprise SKU solo per le recensioni?
**A:** Sì! Puoi usare SKU Pro per tutto e Enterprise solo quando serve il campo `reviews`.

### Q: Quanto tempo serve per ottenere Enterprise SKU?
**A:** Se già disponibile: immediato. Se serve approvazione: 1-3 giorni. Se serve verifica business: 1-2 settimane.

### Q: Enterprise SKU è disponibile per tutti?
**A:** Non sempre. Dipende dal tipo di account, volume previsto, e caso d'uso. Google valuta ogni richiesta.

### Q: Posso testare Enterprise SKU prima di pagare?
**A:** Sì, con le 5,000 chiamate gratuite mensili puoi testare senza costi aggiuntivi.

### Q: Cosa succede se richiedo 'reviews' senza Enterprise SKU?
**A:** Google restituisce un array vuoto `[]` o un errore, ma non blocca la chiamata.

---

## 📞 Contatti Utili

- **Google Maps Platform Contact**: https://mapsplatform.google.com/contact/
- **Google Cloud Support**: https://cloud.google.com/support
- **Places API Documentation**: https://developers.google.com/maps/documentation/places/web-service
- **Pricing Details**: https://developers.google.com/maps/billing-and-pricing/sku-details

---

## ✅ Checklist Finale

- [ ] Ho verificato se Enterprise SKU è già disponibile nel mio account
- [ ] Ho eseguito un test API per verificare lo stato attuale
- [ ] Ho letto i requisiti per ottenere Enterprise SKU
- [ ] Ho compilato il form di contatto Google (se necessario)
- [ ] Ho un piano alternativo se Enterprise SKU non è disponibile
- [ ] Ho capito i costi aggiuntivi
- [ ] Ho verificato che il mio caso d'uso sia valido

---

**In sintesi:** SKU Enterprise + Atmosphere è necessario per ottenere le recensioni complete (testo, autore, data). Se non lo hai già, contatta Google Sales per abilitarlo. Il codice è già pronto e funzionerà automaticamente quando Enterprise SKU sarà abilitato! 🚀
