import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.SUPABASE_URL || 'https://xffcrstnyfjthlaurlyx.supabase.co'
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || ''
const googleApiKey = process.env.GOOGLE_PLACES_API_KEY || ''

const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false
  }
})

export default defineEventHandler(async (event) => {
  try {
    if (!googleApiKey) {
      throw createError({
        statusCode: 500,
        statusMessage: 'Google Places API key non configurata'
      })
    }

    // Cerca VELMOTOR 2000 S.R.L.
    const searchQuery = 'VELMOTOR 2000 S.R.L.'
    
    const placesUrl = `https://places.googleapis.com/v1/places:searchText`
    const fieldMask = 'places.id,places.displayName,places.formattedAddress,places.addressComponents,places.rating,places.userRatingCount,places.internationalPhoneNumber,places.nationalPhoneNumber,places.websiteUri,places.location,places.photos,places.regularOpeningHours'
    
    console.log(`🔍 Chiamata API Google Places per: "${searchQuery}"`)
    console.log(`📡 URL: ${placesUrl}`)
    console.log(`🔑 API Key: ${googleApiKey.substring(0, 10)}...`)
    console.log(`📋 Field Mask: ${fieldMask}`)
    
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

    const responseText = await response.text()
    
    if (!response.ok) {
      return {
        success: false,
        error: `HTTP ${response.status}: ${response.statusText}`,
        response: responseText,
        url: placesUrl,
        headers: {
          'Content-Type': 'application/json',
          'X-Goog-Api-Key': googleApiKey.substring(0, 10) + '...',
          'X-Goog-FieldMask': fieldMask
        },
        body: {
          textQuery: searchQuery,
          languageCode: 'it',
          regionCode: 'IT',
          pageSize: 1
        }
      }
    }

    const data = JSON.parse(responseText)
    
    if (data.places && data.places.length > 0) {
      const place = data.places[0]
      const placeId = place.id
      
      // Chiama Place Details per ottenere più informazioni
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
        console.warn('Errore dettagli:', err)
      }
      
      const placeData = detailsData || place
      
      return {
        success: true,
        searchQuery: searchQuery,
        url: placesUrl,
        placeId: placeId,
        placeDetailsUrl: `https://places.googleapis.com/v1/places/${placeId}`,
        data: {
          displayName: placeData.displayName?.text || null,
          formattedAddress: placeData.formattedAddress || null,
          rating: placeData.rating || null,
          userRatingCount: placeData.userRatingCount || null,
          phoneNumber: placeData.nationalPhoneNumber || placeData.internationalPhoneNumber || null,
          websiteUri: placeData.websiteUri || null,
          emailAddress: placeData.emailAddress || null,
          location: placeData.location || null,
          photos: placeData.photos ? placeData.photos.length : 0,
          addressComponents: placeData.addressComponents || []
        },
        fullResponse: placeData
      }
    } else {
      return {
        success: false,
        message: 'Nessun risultato trovato',
        searchQuery: searchQuery,
        url: placesUrl,
        response: data
      }
    }

  } catch (error: any) {
    console.error('Errore API Google Places test:', error)
    return {
      success: false,
      error: error.message,
      stack: error.stack
    }
  }
})
