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

interface EnrichRequest {
  concessionario_id: string
  force_refresh?: boolean
}

// Funzione helper per recuperare le URL delle foto (fino a 10 foto disponibili da Google Places)
async function getPhotoUrls(photos: any[], apiKey: string, maxPhotos: number = 10): Promise<string[]> {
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

export default defineEventHandler(async (event) => {
  // DISABILITATO: Le chiamate API a Google Places sono state disabilitate
  // Usa solo i dati dalla cache google_places_cache
  throw createError({
    statusCode: 403,
    statusMessage: 'Chiamate API a Google Places disabilitate. Usa solo i dati dalla cache google_places_cache. Per popolare la cache, usa batch-enrich manualmente.'
  })
  
  /* CODICE DISABILITATO - NON FARE PIÙ CHIAMATE API
  try {
    if (!googleApiKey) {
      throw createError({
        statusCode: 500,
        statusMessage: 'Google Places API key non configurata'
      })
    }

    const body = await readBody(event) as EnrichRequest
    
    if (!body.concessionario_id) {
      throw createError({
        statusCode: 400,
        statusMessage: 'concessionario_id è obbligatorio'
      })
    }

    // Recupera SOLO ragione_sociale da Supabase per il match
    const { data: concessionario, error: concError } = await supabase
      .from('concessionari')
      .select('id, ragione_sociale')
      .eq('id', body.concessionario_id)
      .single()

    if (concError || !concessionario) {
      throw createError({
        statusCode: 404,
        statusMessage: 'Concessionario non trovato'
      })
    }

    if (!concessionario.ragione_sociale) {
      throw createError({
        statusCode: 400,
        statusMessage: 'Ragione sociale non presente per questo concessionario'
      })
    }

    // Controlla cache esistente
    if (!body.force_refresh) {
      const { data: cache } = await supabase
        .from('google_places_cache')
        .select('*')
        .eq('concessionario_id', body.concessionario_id)
        .eq('stato', 'active')
        .single()

      // Se la cache è valida (non scaduta), restituiscila
      if (cache && cache.prossimo_aggiornamento && new Date(cache.prossimo_aggiornamento) > new Date()) {
        return {
          cached: true,
          data: cache,
          message: 'Dati dalla cache (ancora validi)'
        }
      }
    }

    // Usa SOLO ragione_sociale per la ricerca su Google Places - Places API (New)
    const searchQuery = concessionario.ragione_sociale

    const placesUrl = `https://places.googleapis.com/v1/places:searchText`
    const fieldMask = 'places.id,places.displayName,places.formattedAddress,places.addressComponents,places.rating,places.userRatingCount,places.internationalPhoneNumber,places.nationalPhoneNumber,places.websiteUri,places.location,places.photos,places.regularOpeningHours'
    
    const response = await fetch(placesUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Goog-Api-Key': googleApiKey,
        'X-Goog-FieldMask': fieldMask
      },
      body: JSON.stringify({
        textQuery: searchQuery,
        languageCode: 'it',
        regionCode: 'IT',
        pageSize: 1
      })
    })

    let googleData = null
    let stato = 'not_found'
    let errore = null

    if (response.ok) {
      const data = await response.json()
      
      if (data.places && data.places.length > 0) {
        const place = data.places[0]
        const placeId = place.id
        stato = 'active'
        
        // Chiama Place Details per ottenere più informazioni (email, foto, orari, etc.)
        const detailsUrl = `https://places.googleapis.com/v1/places/${placeId}`
        const detailsFieldMask = 'id,displayName,formattedAddress,addressComponents,rating,userRatingCount,internationalPhoneNumber,nationalPhoneNumber,websiteUri,emailAddress,location,photos,regularOpeningHours'
        
        let detailsData = null
        try {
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
          console.warn('Errore nel recupero dettagli:', err)
        }
        
        // Estrai tutti i dati dall'indirizzo Google Places
        const placeData = detailsData || place
        
        // Recupera le URL delle foto (incluse foto esterne)
        const photos = placeData.photos || place.photos || []
        const fotoUrls = await getPhotoUrls(photos, googleApiKey, 10) // Max 10 foto (include foto esterne)
        const formattedAddress = placeData.formattedAddress || ''
        const capMatch = formattedAddress.match(/\b\d{5}\b/)
        const cap = capMatch ? capMatch[0] : null
        
        // Estrai città e provincia dai componenti dell'indirizzo Google Places (più affidabile)
        let citta = null
        let provincia = null
        const addressComponents = placeData.addressComponents || []
        
        // Cerca nei componenti dell'indirizzo
        for (const component of addressComponents) {
          const types = component.types || []
          const longText = component.longText || component.text || ''
          
          // Provincia/Regione amministrativa (administrative_area_level_1)
          if (types.includes('administrative_area_level_1') && !provincia) {
            provincia = longText
          }
          // Città (locality o administrative_area_level_2)
          if ((types.includes('locality') || types.includes('administrative_area_level_2')) && !citta) {
            citta = longText
          }
        }
        
        // Fallback: se non trovato nei componenti, prova a estrarre dall'indirizzo formattato
        if (!citta || !provincia) {
          const parts = formattedAddress.split(',')
          if (parts.length >= 2) {
            const cittaProvincia = parts[parts.length - 2].trim()
            // Prova pattern più flessibile: "CAP Città" o "Città Provincia"
            const match = cittaProvincia.match(/^(\d{5}\s+)?(.+?)(\s+([A-Z]{2}|[A-Z][a-z]+))?$/)
            if (match) {
              if (!citta) citta = match[2]?.trim() || null
              if (!provincia && match[4]) provincia = match[4].trim()
            }
          }
        }
        
        googleData = {
          google_place_id: placeId,
          rating_medio: placeData.rating ? parseFloat(placeData.rating.toString()) : null,
          numero_recensioni: placeData.userRatingCount || 0,
          telefono: placeData.nationalPhoneNumber || placeData.internationalPhoneNumber || null,
          email: placeData.emailAddress || null,
          sito_web: placeData.websiteUri || null,
          indirizzo_completo: formattedAddress,
          cap: cap,
          citta: citta,
          provincia: provincia,
          coordinate_lat: placeData.location?.latitude || null,
          coordinate_lng: placeData.location?.longitude || null,
          foto_urls: fotoUrls, // Array di URL delle foto
          orari_apertura: placeData.regularOpeningHours || null, // Orari del negozio
          ultimo_aggiornamento: new Date().toISOString(),
          prossimo_aggiornamento: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(), // 30 giorni
          stato: 'active'
        }
      } else {
        stato = 'not_found'
        errore = 'Business non trovato su Google Places'
      }
    } else {
      const errorText = await response.text()
      console.error('Errore Google Places API:', response.status, errorText)
      stato = 'error'
      errore = `HTTP ${response.status}: ${response.statusText}`
    }

    // Salva/aggiorna in cache
    // Supabase JSONB accetta direttamente oggetti/array, non stringhe JSON
    const cacheData: any = {
      concessionario_id: body.concessionario_id,
      nome_concessionario: concessionario.ragione_sociale || null, // Nome dalla ragione_sociale
      stato,
      errore
    }
    
    // Aggiungi dati Google se disponibili
    if (googleData) {
      // Copia tutti i campi da googleData tranne 'stato'
      // IMPORTANTE: salva sempre provincia e citta anche se null
      Object.keys(googleData).forEach(key => {
        if (key !== 'stato') {
          // Salva sempre provincia e citta, anche se null
          if (key === 'provincia' || key === 'citta') {
            cacheData[key] = googleData[key] // Può essere null
          } else if (googleData[key] !== null && googleData[key] !== undefined) {
            cacheData[key] = googleData[key]
          }
        }
      })
    }

    // Upsert nella cache
    const { data: savedCache, error: cacheError } = await supabase
      .from('google_places_cache')
      .upsert(cacheData, {
        onConflict: 'concessionario_id',
        ignoreDuplicates: false
      })
      .select()
      .single()

    if (cacheError) {
      console.error('Errore salvataggio cache:', cacheError)
    }

    return {
      cached: false,
      data: savedCache || cacheData,
      message: stato === 'active' ? 'Dati aggiornati da Google Places' : 'Business non trovato su Google Places'
    }

  } catch (error: any) {
    console.error('Errore API Google Places enrich:', error)
    throw createError({
      statusCode: error.statusCode || 500,
      statusMessage: error.statusMessage || 'Errore nell\'arricchimento dati Google Places'
    })
  }
  */
})
