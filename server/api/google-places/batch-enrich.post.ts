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

// Funzione helper per recuperare le URL delle foto (prime 5 foto del profilo Google My Business)
async function getPhotoUrls(photos: any[], apiKey: string, maxPhotos: number = 5): Promise<string[]> {
  if (!photos || photos.length === 0) return []
  
  const photoUrls: string[] = []
  const photosToFetch = photos.slice(0, maxPhotos)
  
  for (const photo of photosToFetch) {
    try {
      if (!photo.name) continue
      
      // Chiama getMedia per ottenere l'URL della foto
      const mediaUrl = `https://places.googleapis.com/v1/${photo.name}`
      const response = await fetch(mediaUrl, {
        method: 'GET',
        headers: {
          'X-Goog-Api-Key': apiKey
        }
      })
      
      if (response.ok) {
        const mediaData = await response.json()
        if (mediaData.photoUri) {
          photoUrls.push(mediaData.photoUri)
        }
      }
      
      // Piccolo delay per evitare rate limiting
      await new Promise(resolve => setTimeout(resolve, 50))
    } catch (err) {
      console.warn('Errore nel recupero foto:', err)
    }
  }
  
  return photoUrls
}

interface BatchEnrichRequest {
  limit?: number
  force_refresh?: boolean
  only_expired?: boolean
}

export default defineEventHandler(async (event) => {
  // DISABILITATO: Non fare chiamate API per ora
  throw createError({
    statusCode: 403,
    statusMessage: 'Chiamate API a Google Places temporaneamente disabilitate. Il codice è pronto ma non eseguire ancora.'
  })
  
  /* CODICE PRONTO MA DISABILITATO
  try {
    if (!googleApiKey) {
      throw createError({
        statusCode: 500,
        statusMessage: 'Google Places API key non configurata'
      })
    }

    const body = (await readBody(event)) as BatchEnrichRequest || {}
    const forceRefresh = body.force_refresh || false
    const onlyExpired = body.only_expired !== false // Default true
    // Se force_refresh è true, non usare limite (processa tutti). Altrimenti usa il limite specificato o default 10
    const limit = forceRefresh ? undefined : (body.limit || 10)

    // Recupera ragione_sociale e nome da Supabase per il match
    // TEMPORANEO: Filtra solo Genova per ora
    let query = supabase
      .from('concessionari')
      .select('id, ragione_sociale, nome')
      .eq('status', 'active')
      .eq('citta', 'Genova') // Filtra solo Genova
      .not('ragione_sociale', 'is', null) // Solo quelli con ragione_sociale
    
    // Applica limite solo se non è force_refresh
    if (limit !== undefined) {
      query = query.limit(limit)
    }

    // Se solo scaduti, filtra per quelli con cache scaduta o senza cache
    if (onlyExpired && !forceRefresh) {
      const { data: expiredCache } = await supabase
        .from('google_places_cache')
        .select('concessionario_id')
        .or(`prossimo_aggiornamento.lt.${new Date().toISOString()},stato.eq.not_found`)

      const expiredIds = expiredCache?.map(c => c.concessionario_id) || []
      
      if (expiredIds.length > 0) {
        query = query.in('id', expiredIds)
      } else {
        // Nessun concessionario scaduto, restituisci vuoto
        return {
          processed: 0,
          success: 0,
          failed: 0,
          message: 'Nessun concessionario da aggiornare'
        }
      }
    }

    const { data: concessionari, error: concError } = await query

    if (concError) {
      throw createError({
        statusCode: 500,
        statusMessage: `Errore nel recupero concessionari: ${concError.message}`
      })
    }

    if (!concessionari || concessionari.length === 0) {
      return {
        processed: 0,
        success: 0,
        failed: 0,
        message: 'Nessun concessionario trovato'
      }
    }

    let success = 0
    let failed = 0
    const results = []
    const totalConcessionari = concessionari.length
    const notFoundList: string[] = []
    const errorList: Array<{ id: string; nome: string; errore: string }> = []

    console.log(`🚀 Inizio batch enrich: ${totalConcessionari} concessionari da processare`)
    if (forceRefresh) {
      console.log(`🔄 Force refresh attivo: processerò TUTTI i concessionari`)
    }

    // Processa ogni concessionario con delay per evitare rate limiting
    for (let i = 0; i < concessionari.length; i++) {
      const concessionario = concessionari[i]
      
      // Log di progresso ogni 10 concessionari
      if ((i + 1) % 10 === 0 || i === 0) {
        const progress = ((i + 1) / totalConcessionari * 100).toFixed(1)
        const tempoStimato = totalConcessionari > i + 1 ? Math.round((totalConcessionari - (i + 1)) * 0.2) : 0
        console.log(`📊 Progresso: ${i + 1}/${totalConcessionari} (${progress}%) - Successi: ${success}, Falliti: ${failed}${tempoStimato > 0 ? ` - Tempo stimato rimanente: ~${tempoStimato}s` : ''}`)
      }
      try {
        // Delay tra richieste (200ms)
        if (results.length > 0) {
          await new Promise(resolve => setTimeout(resolve, 200))
        }

        // Costruisci query di ricerca con ragione_sociale + categorie moto
        // Prova con diverse combinazioni per trovare il concessionario
        const categorieMoto = [
          'Negozio di motociclette',
          'concessionario moto',
          'concessionario scooter'
        ]
        
        // Crea query combinando ragione_sociale con ogni categoria
        const searchQueries = [
          `${concessionario.ragione_sociale} ${categorieMoto[0]}`,
          `${concessionario.ragione_sociale} ${categorieMoto[1]}`,
          `${concessionario.ragione_sociale} ${categorieMoto[2]}`,
          concessionario.ragione_sociale // Fallback: solo ragione_sociale
        ]

        const placesUrl = `https://places.googleapis.com/v1/places:searchText`
        const fieldMask = 'places.id,places.displayName,places.formattedAddress,places.addressComponents,places.rating,places.userRatingCount,places.internationalPhoneNumber,places.nationalPhoneNumber,places.websiteUri,places.location,places.photos,places.regularOpeningHours'
        
        // Prova ogni query finché non trova un risultato
        let response = null
        let searchQuery = searchQueries[0] // Default alla prima query
        
        for (const query of searchQueries) {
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
              searchQuery = query
              break // Trovato, esci dal loop
            }
          }
          
          // Piccolo delay tra tentativi
          await new Promise(resolve => setTimeout(resolve, 100))
        }
        
        // Se nessuna query ha funzionato, usa l'ultima risposta (o crea una risposta vuota)
        if (!response) {
          // Prova una chiamata finale con solo ragione_sociale
          response = await fetch(placesUrl, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-Goog-Api-Key': googleApiKey,
              'X-Goog-FieldMask': fieldMask
            },
            body: JSON.stringify({
              textQuery: concessionario.ragione_sociale,
              languageCode: 'it',
              regionCode: 'IT',
              pageSize: 1
            })
          })
        }

        let googleData = null
        let stato = 'not_found'
        let errore = null
        let nomeConcessionarioGoogle = null // Nome da Google Places (displayName)

        if (response.ok) {
          const data = await response.json()
          
          if (data.places && data.places.length > 0) {
            const place = data.places[0]
            const placeId = place.id
            stato = 'active'
            
            // Chiama Place Details per ottenere più informazioni (email, foto, orari, recensioni, etc.)
            // IMPORTANTE: Per ottenere reviews serve Enterprise + Atmosphere SKU
            // IMPORTANTE: Il FieldMask deve includere i campi specifici delle recensioni
            const detailsUrl = `https://places.googleapis.com/v1/places/${placeId}`
            const detailsFieldMask = 'id,displayName,formattedAddress,addressComponents,rating,userRatingCount,internationalPhoneNumber,nationalPhoneNumber,websiteUri,emailAddress,location,photos,regularOpeningHours,reviews.text,reviews.rating,reviews.authorAttribution,reviews.publishTime'
            
            let detailsData = null
            try {
              await new Promise(resolve => setTimeout(resolve, 100)) // Delay tra Text Search e Details
              const detailsResponse = await fetch(detailsUrl, {
                method: 'GET',
                headers: {
                  'X-Goog-Api-Key': googleApiKey,
                  'X-Goog-FieldMask': detailsFieldMask
                }
              })
              
              if (detailsResponse.ok) {
                detailsData = await detailsResponse.json()
              }
            } catch (err) {
              console.warn(`Errore dettagli per ${concessionario.id}:`, err)
            }
            
            // Estrai tutti i dati dall'indirizzo Google Places
            const placeData = detailsData || place
            
            // Nome del concessionario da Google Places (displayName) - es. "Velmotor 2000 Honda Firenze"
            nomeConcessionarioGoogle = placeData?.displayName?.text || place?.displayName?.text || null
            
            // Recupera le URL delle prime 5 foto del profilo Google My Business
            const photos = placeData.photos || place.photos || []
            const fotoUrls = await getPhotoUrls(photos, googleApiKey, 5) // Prime 5 foto
            
            const formattedAddress = placeData.formattedAddress || ''
            console.log(`📍 Indirizzo completo da Google Places per ${concessionario.ragione_sociale}: "${formattedAddress}"`)
            const capMatch = formattedAddress.match(/\b\d{5}\b/)
            const cap = capMatch ? capMatch[0] : null
            
            // Estrai regione, città e provincia dai componenti dell'indirizzo Google Places
            let regione = null
            let citta = null
            let provincia = null
            const addressComponents = placeData.addressComponents || []
            
            // Cerca nei componenti dell'indirizzo
            for (const component of addressComponents) {
              const types = component.types || []
              const longText = component.longText || component.text || ''
              const shortText = component.shortText || ''
              
              // IMPORTANTE: administrative_area_level_1 è la REGIONE, non la provincia!
              // La provincia può essere:
              // - administrative_area_level_2 con longText (es. "Città Metropolitana di Firenze")
              // - administrative_area_level_3 in alcuni casi
              
              // Regione (administrative_area_level_1)
              if (types.includes('administrative_area_level_1') && !regione) {
                regione = longText
              }
              
              // Città (locality)
              if (types.includes('locality') && !citta) {
                citta = longText
              }
              
              // Provincia: cerca administrative_area_level_2 (può essere "Città Metropolitana di..." o nome provincia)
              // Preferisci longText che contiene il nome completo (es. "Città Metropolitana di Firenze")
              if (types.includes('administrative_area_level_2') && !provincia) {
                // Se longText contiene "Città Metropolitana" o "Provincia", usalo
                if (longText && (longText.includes('Città Metropolitana') || longText.includes('Provincia'))) {
                  provincia = longText
                } else if (longText) {
                  provincia = longText // Altrimenti usa comunque longText
                }
              }
              
              // Fallback: se administrative_area_level_2 non ha dato risultati, prova administrative_area_level_3
              if (!provincia && types.includes('administrative_area_level_3') && longText) {
                provincia = longText
              }
            }
            
            // Se ancora non abbiamo la provincia, prova a estrarre dall'indirizzo formattato
            // Cerca pattern come "Città Metropolitana di..." o "Provincia di..."
            if (!provincia) {
              const provinciaMatch = formattedAddress.match(/(Città Metropolitana di [^,]+|Provincia di [^,]+)/i)
              if (provinciaMatch) {
                provincia = provinciaMatch[1]
              }
            }
            
            // IMPORTANTE: Il testo completo è in review.text.text (non review.text)
            // Parsing corretto delle recensioni seguendo la struttura Places API New v1
            const reviews = placeData.reviews || []
            const ultime5Recensioni = (reviews ?? []).slice(0, 5).map((r: any) => {
              // Il testo completo è in r.text.text
              const testoCompleto = r.text?.text ?? ''
              const autore = r.authorAttribution?.displayName ?? 'Anonimo'
              
              return {
                autore: autore,
                voto: r.rating ?? null,
                testo: testoCompleto, // <-- QUI è il testo completo da r.text.text
                data: r.publishTime ?? null,
                lingua: r.text?.languageCode ?? null
              }
            })
            
            googleData = {
              google_place_id: placeId,
              rating_medio: placeData.rating ? parseFloat(placeData.rating.toString()) : null,
              numero_recensioni: placeData.userRatingCount || 0,
              telefono: placeData.nationalPhoneNumber || placeData.internationalPhoneNumber || null,
              email: placeData.emailAddress || null,
              sito_web: placeData.websiteUri || null,
              indirizzo_completo: formattedAddress,
              cap: cap,
              regione: regione, // Aggiunta regione
              citta: citta,
              provincia: provincia,
              coordinate_lat: placeData.location?.latitude || null,
              coordinate_lng: placeData.location?.longitude || null,
              foto_urls: fotoUrls.length > 0 ? fotoUrls : null, // Prime 5 foto del profilo
              orari_apertura: placeData.regularOpeningHours || null, // Orari del negozio
              ultime_5_recensioni: ultime5Recensioni.length > 0 ? ultime5Recensioni : null, // Ultime 5 recensioni
              ultimo_aggiornamento: new Date().toISOString(),
              prossimo_aggiornamento: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
              // NON includere 'stato' qui, viene aggiunto dopo in cacheData
            }
          } else {
            stato = 'not_found'
            errore = 'Business non trovato su Google Places'
          }
        } else {
          const errorText = await response.text()
          console.error(`Errore Google Places API per ${concessionario.id}:`, response.status, errorText)
          stato = 'error'
          errore = `HTTP ${response.status}: ${response.statusText}`
        }

        // Salva in cache - prepara i dati in modo pulito
        // Nome del concessionario: preferisci displayName da Google Places, altrimenti ragione_sociale
        const nomeConcessionario = nomeConcessionarioGoogle || concessionario.ragione_sociale || concessionario.nome || null
        
        const finalCacheData: any = {
          concessionario_id: concessionario.id,
          nome_concessionario: nomeConcessionario, // Nome da Google Places (displayName) o ragione_sociale
          stato: stato
        }
        
        // Aggiungi errore solo se presente
        if (errore) {
          finalCacheData.errore = errore
        }
        
        // Aggiungi dati Google solo se disponibili
        if (googleData) {
          // Copia tutti i campi da googleData tranne 'stato'
          // IMPORTANTE: salva anche provincia e citta anche se null (per tracciare che sono stati processati)
          Object.keys(googleData).forEach(key => {
            if (key !== 'stato') {
              // Salva sempre provincia e citta, anche se null
              if (key === 'provincia' || key === 'citta') {
                finalCacheData[key] = googleData[key] // Può essere null
              } else if (googleData[key] !== null && googleData[key] !== undefined) {
                finalCacheData[key] = googleData[key]
              }
            }
          })
        }
        
        // Gestisci foto_urls: solo se è un array non vuoto
        if (finalCacheData.foto_urls) {
          if (!Array.isArray(finalCacheData.foto_urls) || finalCacheData.foto_urls.length === 0) {
            delete finalCacheData.foto_urls
          }
        }
        
        // Gestisci orari_apertura: solo se è un oggetto valido
        if (finalCacheData.orari_apertura) {
          if (typeof finalCacheData.orari_apertura !== 'object' || Array.isArray(finalCacheData.orari_apertura)) {
            delete finalCacheData.orari_apertura
          }
        }
        
        console.log(`💾 Salvataggio cache per ${concessionario.id} (${concessionario.ragione_sociale}) - stato: ${stato}`)
        console.log(`📍 Dati indirizzo: citta="${finalCacheData.citta || 'NULL'}", provincia="${finalCacheData.provincia || 'NULL'}", cap="${finalCacheData.cap || 'NULL'}"`)
        console.log(`📍 Indirizzo completo che verrà salvato: "${finalCacheData.indirizzo_completo || 'NULL'}"`)
        console.log(`📍 Tipo indirizzo_completo: ${typeof finalCacheData.indirizzo_completo}, Lunghezza: ${finalCacheData.indirizzo_completo?.length || 0}`)
        
        try {
          // Prova prima senza .single() per vedere se funziona
          const { data: savedData, error: cacheError } = await supabase
            .from('google_places_cache')
            .upsert(finalCacheData, {
              onConflict: 'concessionario_id'
            })
            .select()
            
          if (cacheError) {
            console.error(`❌ Errore cache per ${concessionario.id}:`, JSON.stringify(cacheError, null, 2))
            failed++
          } else {
            // Se non c'è errore, considera successo anche se savedData è null o vuoto
            console.log(`✅ Cache salvata per ${concessionario.id} - stato: ${stato}`)
            if (savedData && savedData.length > 0) {
              console.log(`   ID salvato: ${savedData[0].id}`)
            }
            success++
          }
        } catch (upsertError: any) {
          console.error(`❌ Eccezione upsert per ${concessionario.id}:`, upsertError)
          console.error(`   Stack:`, upsertError.stack)
          failed++
        }

        // Traccia i risultati per statistiche finali
        if (stato === 'not_found') {
          notFoundList.push(concessionario.ragione_sociale || concessionario.nome || 'N/A')
        } else if (stato === 'error') {
          errorList.push({
            id: concessionario.id,
            nome: concessionario.ragione_sociale || concessionario.nome || 'N/A',
            errore: errore || 'Errore sconosciuto'
          })
        }

        results.push({
          concessionario_id: concessionario.id,
          nome: concessionario.nome,
          ragione_sociale: concessionario.ragione_sociale,
          stato,
          found: stato === 'active'
        })

      } catch (error: any) {
        console.error(`❌ Errore per concessionario ${concessionario.id}:`, error)
        failed++
        const errorMsg = error.message || 'Errore sconosciuto'
        errorList.push({
          id: concessionario.id,
          nome: concessionario.ragione_sociale || concessionario.nome || 'N/A',
          errore: errorMsg
        })
        results.push({
          concessionario_id: concessionario.id,
          nome: concessionario.nome,
          ragione_sociale: concessionario.ragione_sociale,
          stato: 'error',
          found: false,
          errore: errorMsg
        })
      }
    }

    // Log finale con statistiche
    console.log(`\n✅ Batch enrich completato!`)
    console.log(`📊 Statistiche finali:`)
    console.log(`   - Totali processati: ${totalConcessionari}`)
    console.log(`   - Successi: ${success} (${((success / totalConcessionari) * 100).toFixed(1)}%)`)
    console.log(`   - Falliti: ${failed} (${((failed / totalConcessionari) * 100).toFixed(1)}%)`)
    console.log(`   - Non trovati su Google: ${notFoundList.length}`)
    console.log(`   - Errori: ${errorList.length}`)

    return {
      processed: totalConcessionari,
      success,
      failed,
      not_found_count: notFoundList.length,
      error_count: errorList.length,
      not_found_list: notFoundList.slice(0, 20), // Primi 20 per non appesantire la risposta
      error_list: errorList.slice(0, 20), // Primi 20 per non appesantire la risposta
      results: results.slice(0, 100) // Primi 100 risultati per non appesantire la risposta
    }

  } catch (error: any) {
    console.error('Errore API Google Places batch-enrich:', error)
    throw createError({
      statusCode: error.statusCode || 500,
      statusMessage: error.statusMessage || 'Errore nel batch enrich Google Places'
    })
  }
  */
})
