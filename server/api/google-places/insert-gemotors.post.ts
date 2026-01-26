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
    const ragioneSociale = 'GE MOTORS srl'
    
    if (!googleApiKey) {
      throw createError({
        statusCode: 500,
        statusMessage: 'Google Places API key non configurata'
      })
    }

    console.log(`🔍 Estrazione e inserimento dati GE MOTORS in Supabase...`)

    // STEP 1: Estrai dati usando API Legacy
    const findPlaceUrl = `https://maps.googleapis.com/maps/api/place/findplacefromtext/json`
    const findPlaceParams = new URLSearchParams({
      input: ragioneSociale,
      inputtype: 'textquery',
      fields: 'place_id',
      language: 'it',
      key: googleApiKey
    })
    
    const findPlaceResponse = await fetch(`${findPlaceUrl}?${findPlaceParams.toString()}`)
    if (!findPlaceResponse.ok || findPlaceResponse.status !== 200) {
      throw createError({
        statusCode: findPlaceResponse.status,
        statusMessage: `Errore Find Place: ${findPlaceResponse.statusText}`
      })
    }
    
    const findPlaceData = await findPlaceResponse.json()
    if (findPlaceData.status !== 'OK' || !findPlaceData.candidates || findPlaceData.candidates.length === 0) {
      throw createError({
        statusCode: 404,
        statusMessage: `Business non trovato: ${findPlaceData.status}`
      })
    }
    
    const placeId = findPlaceData.candidates[0].place_id
    console.log(`✅ Place ID trovato: ${placeId}`)
    
    // Place Details
    const detailsUrl = `https://maps.googleapis.com/maps/api/place/details/json`
    const detailsParams = new URLSearchParams({
      place_id: placeId,
      fields: 'name,formatted_address,address_components,geometry,rating,user_ratings_total,international_phone_number,website,opening_hours,photos,reviews',
      reviews_sort: 'newest',
      language: 'it',
      key: googleApiKey
    })
    
    const detailsResponse = await fetch(`${detailsUrl}?${detailsParams.toString()}`)
    if (!detailsResponse.ok) {
      throw createError({
        statusCode: detailsResponse.status,
        statusMessage: `Errore Place Details: ${detailsResponse.statusText}`
      })
    }
    
    const detailsData = await detailsResponse.json()
    if (detailsData.status !== 'OK') {
      throw createError({
        statusCode: 400,
        statusMessage: `Errore Place Details: ${detailsData.status}`
      })
    }
    
    // Estrai tutti i dati
    const result = detailsData.result || {}
    const nome = result.name || null
    const indirizzoCompleto = result.formatted_address || null
    const rating = result.rating ? parseFloat(result.rating.toString()) : null
    const numeroRecensioni = result.user_ratings_total || 0
    const telefono = result.international_phone_number || null
    const sitoWeb = result.website || null
    const location = result.geometry?.location || {}
    const coordinateLat = location.lat || null
    const coordinateLng = location.lng || null
    
    // Estrai regione, provincia, comune (con inversione)
    const addressComponents = result.address_components || []
    let regione = null
    let cittaGoogle = null
    
    for (const component of addressComponents) {
      const types = component.types || []
      const longName = component.long_name || ''
      if (types.includes('administrative_area_level_1') && !regione) {
        regione = longName
      }
      if (types.includes('locality') && !cittaGoogle) {
        cittaGoogle = longName
      } else if (types.includes('administrative_area_level_3') && !cittaGoogle) {
        cittaGoogle = longName
      }
    }
    
    const comune = cittaGoogle
    const provincia = cittaGoogle  // Invertito come richiesto
    const cap = addressComponents.find(c => c.types?.includes('postal_code'))?.long_name || null
    
    // Foto
    const photos = result.photos || []
    const prime5Foto = photos.slice(0, 5).map((photo: any) => {
      const maxWidth = 800
      return `https://maps.googleapis.com/maps/api/place/photo?maxwidth=${maxWidth}&photo_reference=${photo.photo_reference}&key=${googleApiKey}`
    })
    
    // Recensioni
    const reviews = result.reviews || []
    const ultime5Recensioni = (reviews ?? []).slice(0, 5).map((r: any) => ({
      autore: r.author_name ?? 'Anonimo',
      voto: typeof r.rating === 'number' ? r.rating : null,
      testo: r.text ?? '',
      data: r.time ? new Date(r.time * 1000).toISOString() : null,
      foto_profilo: r.profile_photo_url ?? null,
      link_profilo: r.author_url ?? null
    }))
    
    console.log(`✅ Dati estratti:`)
    console.log(`   - Nome: ${nome}`)
    console.log(`   - Rating: ${rating}`)
    console.log(`   - Recensioni: ${numeroRecensioni}`)
    console.log(`   - Recensioni complete: ${ultime5Recensioni.length}`)
    console.log(`   - Foto: ${prime5Foto.length}`)
    console.log(`   - Regione: ${regione}, Provincia: ${provincia}, Comune: ${comune}`)
    
    // STEP 2: Trova concessionario_id se esiste
    let finalConcessionarioId = null
    const { data: concessionari } = await supabase
      .from('concessionari')
      .select('id')
      .ilike('ragione_sociale', `%${ragioneSociale}%`)
      .limit(1)
    
    if (concessionari && concessionari.length > 0) {
      finalConcessionarioId = concessionari[0].id
      console.log(`✅ Concessionario trovato: ${finalConcessionarioId}`)
    }
    
    // STEP 3: Prepara i dati per l'inserimento
    const cacheData: any = {
      google_place_id: placeId,
      ragione_sociale: nome || ragioneSociale,
      nome_concessionario: nome || ragioneSociale,
      rating_medio: rating,
      numero_recensioni: numeroRecensioni,
      ultime_5_recensioni: ultime5Recensioni,
      telefono: telefono,
      sito_web: sitoWeb,
      indirizzo_completo: indirizzoCompleto,
      cap: cap,
      citta: comune,
      provincia: provincia,
      comune: comune,
      regione: regione,
      coordinate_lat: coordinateLat,
      coordinate_lng: coordinateLng,
      foto_urls: prime5Foto,
      orari_apertura: result.opening_hours || null,
      stato: 'active',
      ultimo_aggiornamento: new Date().toISOString(),
      prossimo_aggiornamento: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
    }
    
    if (finalConcessionarioId) {
      cacheData.concessionario_id = finalConcessionarioId
    }
    
    // STEP 4: Inserisci o aggiorna nella cache
    let resultData
    const { data: existing } = await supabase
      .from('google_places_cache_legacy')
      .select('id')
      .eq('google_place_id', placeId)
      .single()
    
    if (existing) {
      console.log(`🔄 Aggiornamento record esistente`)
      const { data, error } = await supabase
        .from('google_places_cache_legacy')
        .update(cacheData)
        .eq('google_place_id', placeId)
        .select()
        .single()
      
      if (error) throw error
      resultData = data
    } else {
      console.log(`➕ Inserimento nuovo record`)
      const { data, error } = await supabase
        .from('google_places_cache_legacy')
        .insert(cacheData)
        .select()
        .single()
      
      if (error) throw error
      resultData = data
    }
    
    console.log(`✅ Dati inseriti/aggiornati con successo!`)
    console.log(`   - ID record: ${resultData.id}`)
    
    return {
      success: true,
      message: 'Dati GE MOTORS inseriti con successo nella tabella google_places_cache_legacy',
      ragione_sociale: ragioneSociale,
      cache_id: resultData.id,
      concessionario_id: finalConcessionarioId,
      dati_inseriti: {
        rating_medio: resultData.rating_medio,
        numero_recensioni: resultData.numero_recensioni,
        recensioni_complete: resultData.ultime_5_recensioni?.length || 0,
        foto_count: Array.isArray(resultData.foto_urls) ? resultData.foto_urls.length : 0,
        regione: resultData.regione,
        provincia: resultData.provincia,
        comune: resultData.comune
      }
    }

  } catch (error: any) {
    console.error('Errore inserimento dati GE MOTORS:', error)
    throw createError({
      statusCode: error.statusCode || 500,
      statusMessage: error.message || 'Errore nell\'inserimento dati'
    })
  }
})
