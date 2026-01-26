import { createClient } from '@supabase/supabase-js'
import { readBody } from 'h3'

const supabaseUrl = process.env.SUPABASE_URL || 'https://xffcrstnyfjthlaurlyx.supabase.co'
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || ''
const googleApiKey = process.env.GOOGLE_PLACES_API_KEY || ''

const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false
  }
})

// Funzione helper per recuperare le URL delle foto (prime 5 foto)
async function getPhotoUrls(photos: any[], apiKey: string, maxPhotos: number = 5): Promise<string[]> {
  if (!photos || photos.length === 0) {
    console.log(`📸 getPhotoUrls: Nessuna foto disponibile`)
    return []
  }
  
  const photoUrls: string[] = []
  const photosToFetch = photos.slice(0, maxPhotos)
  console.log(`📸 getPhotoUrls: Tentativo recupero ${photosToFetch.length} foto`)
  
  for (let i = 0; i < photosToFetch.length; i++) {
    const photo = photosToFetch[i]
    try {
      if (!photo.name) {
        console.warn(`📸 Foto ${i + 1}: nome mancante`)
        continue
      }
      
      // Chiama getMedia per ottenere l'URL della foto
      // Formato corretto: places/{placeId}/photos/{photoReference}/media
      // Richiede maxWidthPx o maxHeightPx come query parameter
      const mediaUrl = `https://places.googleapis.com/v1/${photo.name}/media?maxWidthPx=800`
      console.log(`📸 Foto ${i + 1}: Chiamata getMedia per ${photo.name.substring(0, 50)}...`)
      
      const response = await fetch(mediaUrl, {
        method: 'GET',
        headers: {
          'X-Goog-Api-Key': apiKey
        }
      })
      
      if (response.ok) {
        const contentType = response.headers.get('content-type')
        if (contentType && contentType.includes('application/json')) {
          const mediaData = await response.json()
          if (mediaData.photoUri) {
            photoUrls.push(mediaData.photoUri)
            console.log(`✅ Foto ${i + 1}: URL recuperata con successo`)
          } else {
            console.warn(`⚠️ Foto ${i + 1}: Risposta OK ma photoUri mancante`, {
              keys: Object.keys(mediaData),
              data: JSON.stringify(mediaData).substring(0, 200)
            })
          }
        } else {
          // Se la risposta non è JSON, potrebbe essere un redirect o un'immagine diretta
          const responseUrl = response.url
          if (responseUrl && responseUrl !== mediaUrl) {
            photoUrls.push(responseUrl)
            console.log(`✅ Foto ${i + 1}: URL recuperata da redirect: ${responseUrl.substring(0, 100)}...`)
          } else {
            console.warn(`⚠️ Foto ${i + 1}: Risposta non JSON, content-type: ${contentType}`)
          }
        }
      } else {
        const errorText = await response.text()
        console.error(`❌ Foto ${i + 1}: Errore ${response.status} - ${errorText.substring(0, 200)}`)
      }
      
      // Piccolo delay per evitare rate limiting
      await new Promise(resolve => setTimeout(resolve, 50))
    } catch (err: any) {
      console.error(`❌ Foto ${i + 1}: Errore nel recupero:`, err.message || err)
    }
  }
  
  console.log(`📸 getPhotoUrls: Recuperate ${photoUrls.length}/${photosToFetch.length} URL`)
  return photoUrls
}

export default defineEventHandler(async (event) => {
  try {
    const body = await readBody(event) || {}
    const ragioneSociale = body.ragione_sociale || 'GE MOTORS srl'
    
    if (!googleApiKey) {
      throw createError({
        statusCode: 500,
        statusMessage: 'Google Places API key non configurata'
      })
    }

    console.log(`🔍 Test estrazione dati per: "${ragioneSociale}"`)

    // Costruisci query di ricerca con categorie moto
    const categorieMoto = [
      'Negozio di motociclette',
      'concessionario moto',
      'concessionario scooter'
    ]
    
    // Crea query combinando ragione_sociale con ogni categoria
    const searchQueries = [
      `${ragioneSociale} ${categorieMoto[0]}`,
      `${ragioneSociale} ${categorieMoto[1]}`,
      `${ragioneSociale} ${categorieMoto[2]}`,
      ragioneSociale // Fallback: solo ragione_sociale
    ]

    const placesUrl = `https://places.googleapis.com/v1/places:searchText`
    // FieldMask per Text Search Pro (include addressComponents per regione/provincia/città)
    const fieldMask = 'places.id,places.displayName,places.formattedAddress,places.addressComponents,places.rating,places.userRatingCount,places.internationalPhoneNumber,places.nationalPhoneNumber,places.websiteUri,places.location,places.photos,places.regularOpeningHours'
    
    // Prova ogni query finché non trova un risultato
    let response = null
    let searchQuery = searchQueries[0]
    let place = null
    
    for (const query of searchQueries) {
      console.log(`🔍 Tentativo ricerca con: "${query}"`)
      const searchResponse = await fetch(placesUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': googleApiKey,
          'X-Goog-FieldMask': fieldMask
        },
        body: JSON.stringify({
          textQuery: query,
          languageCode: 'it',
          regionCode: 'IT',
          pageSize: 1
        })
      })
      
      if (searchResponse.ok) {
        const data = await searchResponse.json()
        if (data.places && data.places.length > 0) {
          response = searchResponse
          place = data.places[0]
          searchQuery = query
          console.log(`✅ Trovato con query: "${query}"`)
          break
        }
      }
      
      // Piccolo delay tra tentativi
      await new Promise(resolve => setTimeout(resolve, 100))
    }
    
    if (!place) {
      return {
        success: false,
        ragione_sociale: ragioneSociale,
        message: 'Business non trovato su Google Places con nessuna delle query provate',
        queries_tentate: searchQueries,
        status: 'NOT_FOUND'
      }
    }

    const placeId = place.id
    console.log(`📍 Place ID trovato: ${placeId}`)
    
    // Chiama Place Details per ottenere TUTTI i dati inclusi reviews
    // IMPORTANTE: Per ottenere reviews serve Enterprise + Atmosphere SKU
    // IMPORTANTE: Il FieldMask deve includere i campi specifici delle recensioni
    const detailsUrl = `https://places.googleapis.com/v1/places/${placeId}`
    const detailsFieldMask = 'id,displayName,formattedAddress,addressComponents,rating,userRatingCount,internationalPhoneNumber,nationalPhoneNumber,websiteUri,emailAddress,location,photos,regularOpeningHours,reviews.text,reviews.rating,reviews.authorAttribution,reviews.publishTime'
    
    let detailsData = null
    try {
      await new Promise(resolve => setTimeout(resolve, 100)) // Delay tra Text Search e Details
      console.log(`🔍 Chiamata Place Details con reviews...`)
      const detailsResponse = await fetch(detailsUrl, {
        method: 'GET',
        headers: {
          'X-Goog-Api-Key': googleApiKey,
          'X-Goog-FieldMask': detailsFieldMask
        }
      })
      
      if (detailsResponse.ok) {
        detailsData = await detailsResponse.json()
        console.log(`✅ Place Details ricevuto con successo`)
        
        // Log dettagliato per capire cosa contiene la risposta
        console.log(`📊 Struttura completa della risposta Place Details:`)
        console.log(`   - Keys disponibili:`, Object.keys(detailsData))
        console.log(`   - Ha campo 'reviews'?:`, 'reviews' in detailsData)
        console.log(`   - Tipo di 'reviews':`, typeof detailsData.reviews)
        console.log(`   - 'reviews' è array?:`, Array.isArray(detailsData.reviews))
        console.log(`   - 'reviews' è null?:`, detailsData.reviews === null)
        console.log(`   - 'reviews' è undefined?:`, detailsData.reviews === undefined)
        
        if (detailsData.reviews) {
          console.log(`   - Numero recensioni:`, detailsData.reviews.length)
          if (detailsData.reviews.length > 0) {
            const firstReview = detailsData.reviews[0]
            console.log(`   - Prima recensione struttura:`, {
              hasText: !!firstReview.text,
              textType: typeof firstReview.text,
              hasTextText: !!firstReview.text?.text,
              textTextType: typeof firstReview.text?.text,
              textTextLength: firstReview.text?.text?.length || 0,
              textTextPreview: firstReview.text?.text?.substring(0, 100) || 'N/A',
              rating: firstReview.rating,
              hasAuthor: !!firstReview.authorAttribution,
              authorName: firstReview.authorAttribution?.displayName
            })
            console.log(`   - Prima recensione completa:`, JSON.stringify(firstReview, null, 2).substring(0, 800))
          }
        } else {
          console.log(`   ⚠️ Campo 'reviews' non presente o vuoto nella risposta`)
          console.log(`   📋 Contenuto completo (primi 1000 caratteri):`, JSON.stringify(detailsData, null, 2).substring(0, 1000))
        }
        
        console.log(`📊 Dati disponibili in detailsData:`, {
          hasPhotos: !!(detailsData.photos && detailsData.photos.length > 0),
          photosCount: detailsData.photos?.length || 0,
          hasReviews: !!(detailsData.reviews && detailsData.reviews.length > 0),
          reviewsCount: detailsData.reviews?.length || 0,
          reviewsType: typeof detailsData.reviews,
          reviewsIsArray: Array.isArray(detailsData.reviews),
          firstReview: detailsData.reviews?.[0] ? {
            hasAuthor: !!detailsData.reviews[0].authorAttribution,
            authorName: detailsData.reviews[0].authorAttribution?.displayName,
            hasText: !!detailsData.reviews[0].text,
            rating: detailsData.reviews[0].rating
          } : null
        })
      } else {
        const errorText = await detailsResponse.text()
        console.error(`❌ Errore Place Details: ${detailsResponse.status}`)
        console.error(`❌ Dettagli errore: ${errorText.substring(0, 500)}`)
        
        // Prova a fare una chiamata senza 'reviews' nel fieldMask per vedere se funziona
        if (detailsResponse.status === 400 || detailsResponse.status === 403) {
          console.log(`🔄 Tentativo chiamata Place Details SENZA 'reviews' nel fieldMask...`)
          const detailsFieldMaskWithoutReviews = 'id,displayName,formattedAddress,addressComponents,rating,userRatingCount,internationalPhoneNumber,nationalPhoneNumber,websiteUri,emailAddress,location,photos,regularOpeningHours'
          
          try {
            const testResponse = await fetch(detailsUrl, {
              method: 'GET',
              headers: {
                'X-Goog-Api-Key': googleApiKey,
                'X-Goog-FieldMask': detailsFieldMaskWithoutReviews
              }
            })
            
            if (testResponse.ok) {
              const testData = await testResponse.json()
              console.log(`✅ Place Details SENZA reviews funziona!`)
              console.log(`   Questo conferma che il problema è con il campo 'reviews'`)
              console.log(`   Serve Enterprise + Atmosphere SKU per le recensioni`)
              detailsData = testData // Usa questi dati senza recensioni
            } else {
              const testErrorText = await testResponse.text()
              console.error(`❌ Anche senza reviews fallisce: ${testResponse.status} - ${testErrorText.substring(0, 200)}`)
            }
          } catch (testErr: any) {
            console.error(`❌ Errore nel test senza reviews:`, testErr.message)
          }
        }
        
        if (detailsResponse.status === 403) {
          console.error(`⚠️ Errore 403: Verifica che l'API key abbia i permessi corretti`)
          console.error(`⚠️ Potrebbe essere necessario abilitare Enterprise + Atmosphere SKU per le recensioni`)
        } else if (detailsResponse.status === 400) {
          console.error(`⚠️ Errore 400: Verifica il fieldMask - potrebbe contenere campi non supportati`)
          console.error(`⚠️ Il campo 'reviews' richiede Enterprise + Atmosphere SKU`)
        }
        
        // Continua comunque usando i dati da Text Search o da test senza reviews
        if (!detailsData) {
          console.log(`⚠️ Continuo con i dati da Text Search (potrebbero mancare recensioni e alcuni dettagli)`)
        }
      }
    } catch (err) {
      console.warn('Errore nel recupero dettagli:', err)
    }
    
    // Estrai tutti i dati
    // Usa detailsData se disponibile (più completo), altrimenti usa place da Text Search
    const placeData = detailsData || place
    console.log(`📋 Usando dati da: ${detailsData ? 'Place Details ✅' : 'Text Search ⚠️ (mancano recensioni e alcuni dettagli)'}`)
    
    // Ragione sociale (displayName)
    const ragioneSocialeGoogle = placeData.displayName?.text || null
    
    // Indirizzo completo
    const formattedAddress = placeData.formattedAddress || ''
    
    // Estrai CAP dall'indirizzo
    const capMatch = formattedAddress.match(/\b\d{5}\b/)
    const cap = capMatch ? capMatch[0] : null
    
    // Estrai regione, provincia e città dai componenti dell'indirizzo
    let regione = null
    let provincia = null
    let citta = null
    const addressComponents = placeData.addressComponents || []
    
    for (const component of addressComponents) {
      const types = component.types || []
      const longText = component.longText || component.text || ''
      
      // Regione (administrative_area_level_1)
      if (types.includes('administrative_area_level_1') && !regione) {
        regione = longText
      }
      
      // Provincia (administrative_area_level_2)
      if (types.includes('administrative_area_level_2') && !provincia) {
        provincia = longText
      }
      
      // Città (locality)
      if (types.includes('locality') && !citta) {
        citta = longText
      }
    }
    
    // Recupera prime 5 foto del profilo Google My Business
    const photos = placeData.photos || place.photos || []
    console.log(`📸 Foto disponibili: ${photos.length}`)
    if (photos.length > 0) {
      console.log(`📸 Prima foto sample:`, {
        name: photos[0].name,
        widthPx: photos[0].widthPx,
        heightPx: photos[0].heightPx
      })
    }
    const fotoUrls = await getPhotoUrls(photos, googleApiKey, 5) // Prime 5 foto
    console.log(`✅ URL foto recuperate: ${fotoUrls.length}`)
    if (fotoUrls.length > 0) {
      console.log(`✅ Prima URL foto: ${fotoUrls[0]?.substring(0, 100)}...`)
    } else if (photos.length > 0) {
      console.warn(`⚠️ Foto disponibili ma URL non recuperate - verifica getPhotoUrls`)
    }
    
    // Estrai ultime 5 recensioni
    // IMPORTANTE: Il campo 'reviews' richiede Enterprise + Atmosphere SKU
    // Se non disponibile, Google potrebbe restituire un array vuoto o null
    const reviews = placeData.reviews || []
    console.log(`📝 Analisi recensioni:`)
    console.log(`   - Tipo: ${typeof reviews}`)
    console.log(`   - È array: ${Array.isArray(reviews)}`)
    console.log(`   - Valore: ${reviews === null ? 'null' : reviews === undefined ? 'undefined' : JSON.stringify(reviews).substring(0, 200)}`)
    console.log(`   - Lunghezza: ${reviews.length || 0}`)
    
    if (reviews.length === 0) {
      console.warn(`⚠️ Nessuna recensione trovata nel campo 'reviews'`)
      console.warn(`   Possibili cause:`)
      console.warn(`   1. Serve Enterprise + Atmosphere SKU per il campo 'reviews'`)
      console.warn(`   2. Il business potrebbe non avere recensioni pubbliche`)
      console.warn(`   3. Google filtra le recensioni se non hai lo SKU corretto`)
      console.warn(`   4. Verifica che il fieldMask includa 'reviews'`)
      
      // Verifica se almeno rating e numero recensioni sono disponibili
      const hasRating = placeData.rating !== null && placeData.rating !== undefined
      const hasRatingCount = placeData.userRatingCount !== null && placeData.userRatingCount !== undefined
      console.log(`   📊 Dati alternativi disponibili:`)
      console.log(`      - Rating: ${hasRating ? placeData.rating : 'N/A'}`)
      console.log(`      - Numero recensioni: ${hasRatingCount ? placeData.userRatingCount : 'N/A'}`)
      
      if (hasRatingCount && placeData.userRatingCount > 0) {
        console.warn(`   ⚠️ Il business ha ${placeData.userRatingCount} recensioni, ma il testo non è disponibile senza Enterprise SKU`)
      }
    } else {
      console.log(`✅ Recensioni trovate: ${reviews.length}`)
      console.log(`📝 Prima recensione sample:`, {
        hasAuthorAttribution: !!reviews[0].authorAttribution,
        authorName: reviews[0].authorAttribution?.displayName,
        hasText: !!reviews[0].text,
        hasTextText: !!reviews[0].text?.text,
        textType: typeof reviews[0].text,
        textTextType: typeof reviews[0].text?.text,
        textLength: reviews[0].text?.text?.length || 0,
        textPreview: reviews[0].text?.text?.substring(0, 150) || 'N/A',
        rating: reviews[0].rating,
        fullReview: JSON.stringify(reviews[0], null, 2).substring(0, 500)
      })
    }
    // IMPORTANTE: Il testo completo è in review.text.text (non review.text)
    // Parsing corretto delle recensioni seguendo la struttura Places API New v1
    const ultime5Recensioni = (reviews ?? []).slice(0, 5).map((r: any) => {
      // Il testo completo è in r.text.text
      const testoCompleto = r.text?.text ?? ''
      const autore = r.authorAttribution?.displayName ?? 'Anonimo'
      
      return {
        autore: autore,
        foto_profilo: r.authorAttribution?.photoUri ?? null,
        link_profilo: r.authorAttribution?.uri ?? null,
        voto: r.rating ?? null,
        testo: testoCompleto, // <-- QUI è il testo completo da r.text.text
        data: r.publishTime ?? null,
        lingua: r.text?.languageCode ?? null
      }
    })
    console.log(`✅ Recensioni estratte: ${ultime5Recensioni.length}`)
    if (ultime5Recensioni.length > 0) {
      console.log(`✅ Prima recensione estratta:`, {
        autore: ultime5Recensioni[0].autore,
        voto: ultime5Recensioni[0].voto,
        hasTesto: !!ultime5Recensioni[0].testo,
        testoLength: ultime5Recensioni[0].testo?.length || 0
      })
    }
    
    // Orari apertura
    const orariApertura = placeData.regularOpeningHours || null
    
    // Prepara i dati estratti
    const datiEstratti = {
      ragione_sociale: ragioneSocialeGoogle,
      indirizzo_completo: formattedAddress,
      sito_web: placeData.websiteUri || null,
      telefono: placeData.nationalPhoneNumber || placeData.internationalPhoneNumber || null,
      orari: orariApertura,
      voto: placeData.rating ? parseFloat(placeData.rating.toString()) : null,
      recensioni: placeData.userRatingCount || 0,
      ultime_5_recensioni: ultime5Recensioni,
      regione: regione,
      provincia: provincia,
      citta: citta,
      cap: cap,
      prime_5_immagini: fotoUrls,
      coordinate: {
        lat: placeData.location?.latitude || null,
        lng: placeData.location?.longitude || null
      },
      google_place_id: placeId,
      email: placeData.emailAddress || null
    }
    
    console.log(`✅ Dati estratti completi per ${ragioneSociale}`)
    console.log(`   - Ragione sociale: ${ragioneSocialeGoogle}`)
    console.log(`   - Indirizzo: ${formattedAddress}`)
    console.log(`   - Città: ${citta}, Provincia: ${provincia}, Regione: ${regione}`)
    console.log(`   - Voto: ${datiEstratti.voto}, Recensioni: ${datiEstratti.recensioni}`)
    console.log(`   - Foto trovate: ${fotoUrls.length}`)
    console.log(`   - Recensioni trovate: ${ultime5Recensioni.length}`)
    
    // Salva nella cache Google Places (se hai un concessionario_id, altrimenti solo mostra i dati)
    // Per ora restituiamo solo i dati estratti senza salvare (per test)
    
    // Log finale per debug
    console.log(`\n📋 RIEPILOGO FINALE:`)
    console.log(`   ✅ Rating: ${datiEstratti.voto || 'N/A'}`)
    console.log(`   ✅ Numero recensioni: ${datiEstratti.recensioni || 0}`)
    console.log(`   ${reviews.length > 0 ? '✅' : '❌'} Recensioni complete trovate: ${reviews.length}`)
    console.log(`   ${ultime5Recensioni.length > 0 ? '✅' : '❌'} Recensioni estratte: ${ultime5Recensioni.length}`)
    if (ultime5Recensioni.length > 0) {
      console.log(`   📝 Prima recensione estratta:`, {
        autore: ultime5Recensioni[0].autore,
        voto: ultime5Recensioni[0].voto,
        hasTesto: !!ultime5Recensioni[0].testo,
        testoPreview: ultime5Recensioni[0].testo?.substring(0, 100) || 'N/A'
      })
    }
    console.log(`   ✅ Foto trovate: ${photos.length}`)
    console.log(`   ✅ URL foto recuperate: ${fotoUrls.length}`)
    
    return {
      success: true,
      ragione_sociale_ricercata: ragioneSociale,
      query_usata: searchQuery,
      dati_estratti: datiEstratti,
      debug_info: {
        photos_found: photos.length,
        photos_urls_retrieved: fotoUrls.length,
        reviews_found: reviews.length,
        reviews_extracted: ultime5Recensioni.length,
        has_place_details: !!detailsData,
        place_details_status: detailsData ? 'ok' : 'not_available',
        reviews_available: reviews.length > 0,
        reviews_with_text: ultime5Recensioni.filter(r => r.testo).length
      },
      raw_data: {
        text_search: place,
        place_details: detailsData
      }
    }

  } catch (error: any) {
    console.error('Errore API Google Places test GE MOTORS:', error)
    throw createError({
      statusCode: error.statusCode || 500,
      statusMessage: error.statusMessage || 'Errore nel test Google Places API'
    })
  }
})
