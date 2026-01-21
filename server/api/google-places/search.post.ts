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

interface SearchRequest {
  ragione_sociale: string
}

export default defineEventHandler(async (event) => {
  // DISABILITATO: Le chiamate API a Google Places sono state disabilitate
  // Usa solo i dati dalla cache google_places_cache
  throw createError({
    statusCode: 403,
    statusMessage: 'Chiamate API a Google Places disabilitate. Usa solo i dati dalla cache google_places_cache.'
  })
  
  /* CODICE DISABILITATO - NON FARE PIÙ CHIAMATE API
  try {
    if (!googleApiKey) {
      throw createError({
        statusCode: 500,
        statusMessage: 'Google Places API key non configurata'
      })
    }

    const body = await readBody(event) as SearchRequest
    
    if (!body.ragione_sociale) {
      throw createError({
        statusCode: 400,
        statusMessage: 'ragione_sociale è obbligatorio'
      })
    }

    // Usa SOLO ragione_sociale per la ricerca su Google Places - Places API (New)
    const searchQuery = body.ragione_sociale

    const placesUrl = `https://places.googleapis.com/v1/places:searchText`
    const fieldMask = 'places.id,places.displayName,places.formattedAddress,places.rating,places.userRatingCount,places.internationalPhoneNumber,places.nationalPhoneNumber,places.websiteUri,places.location,places.photos,places.regularOpeningHours'
    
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

    if (!response.ok) {
      const errorData = await response.text()
      console.error('Errore Google Places API:', response.status, errorData)
      throw createError({
        statusCode: response.status,
        statusMessage: `Errore Google Places API: ${response.statusText}`
      })
    }

    const data = await response.json()
    
    if (!data.places || data.places.length === 0) {
      return {
        found: false,
        message: 'Business non trovato su Google Places',
        status: 'NOT_FOUND'
      }
    }

    const place = data.places[0]
    const placeId = place.id
    
    // Chiama Place Details per ottenere più informazioni (email, foto, orari, etc.)
    const detailsUrl = `https://places.googleapis.com/v1/places/${placeId}`
    const detailsFieldMask = 'id,displayName,formattedAddress,rating,userRatingCount,internationalPhoneNumber,nationalPhoneNumber,websiteUri,emailAddress,location,photos,regularOpeningHours'
    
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
    
    // Estrai dati dal risultato
    const placeData = detailsData || place
    
    // Recupera le URL delle foto (incluse foto esterne)
    const photos = placeData.photos || place.photos || []
    const fotoUrls = await getPhotoUrls(photos, googleApiKey, 10) // Max 10 foto (include foto esterne)
    
    const result = {
      found: true,
      google_place_id: placeId,
      nome: placeData.displayName?.text || null,
      rating_medio: placeData.rating ? parseFloat(placeData.rating.toString()) : null,
      numero_recensioni: placeData.userRatingCount || 0,
      telefono: placeData.nationalPhoneNumber || placeData.internationalPhoneNumber || null,
      email: placeData.emailAddress || null,
      sito_web: placeData.websiteUri || null,
      indirizzo_completo: placeData.formattedAddress || null,
      foto_urls: fotoUrls, // Array di URL delle foto
      orari_apertura: placeData.regularOpeningHours || null, // Orari del negozio
      coordinate_lat: placeData.location?.latitude || null,
      coordinate_lng: placeData.location?.longitude || null
    }

    return result

  } catch (error: any) {
    console.error('Errore API Google Places search:', error)
    throw createError({
      statusCode: error.statusCode || 500,
      statusMessage: error.statusMessage || 'Errore nel recupero dati Google Places'
    })
  }
  */
})
