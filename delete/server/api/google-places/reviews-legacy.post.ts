import { readBody } from 'h3'

const googleApiKey = process.env.GOOGLE_PLACES_API_KEY || ''

export default defineEventHandler(async (event) => {
  try {
    const body = await readBody(event) || {}
    const ragioneSociale = body.ragione_sociale || body.ragioneSociale || ''
    
    if (!googleApiKey) {
      throw createError({
        statusCode: 500,
        statusMessage: 'Google Places API key non configurata'
      })
    }
    
    if (!ragioneSociale) {
      throw createError({
        statusCode: 400,
        statusMessage: 'ragione_sociale è obbligatorio'
      })
    }

    console.log(`🔍 Estrazione dati Legacy per: "${ragioneSociale}"`)

    // STEP 1: Find Place From Text (Legacy) → place_id
    const findPlaceUrl = `https://maps.googleapis.com/maps/api/place/findplacefromtext/json`
    const findPlaceParams = new URLSearchParams({
      input: ragioneSociale,
      inputtype: 'textquery',
      fields: 'place_id',
      language: 'it',
      key: googleApiKey
    })
    
    console.log(`📍 Step 1: Find Place From Text (Legacy)`)
    const findPlaceResponse = await fetch(`${findPlaceUrl}?${findPlaceParams.toString()}`)
    
    if (!findPlaceResponse.ok) {
      throw createError({
        statusCode: findPlaceResponse.status,
        statusMessage: `Errore Find Place: ${findPlaceResponse.statusText}`
      })
    }
    
    const findPlaceData = await findPlaceResponse.json()
    
    if (findPlaceData.status !== 'OK' || !findPlaceData.candidates || findPlaceData.candidates.length === 0) {
      return {
        success: false,
        ragione_sociale: ragioneSociale,
        message: `Business non trovato: ${findPlaceData.status}`,
        status: findPlaceData.status,
        ultime_5_recensioni: []
      }
    }
    
    const placeId = findPlaceData.candidates[0].place_id
    console.log(`✅ Place ID trovato: ${placeId}`)
    
    // STEP 2: Place Details (Legacy) → TUTTI i dati (senza email)
    const detailsUrl = `https://maps.googleapis.com/maps/api/place/details/json`
    const detailsParams = new URLSearchParams({
      place_id: placeId,
      fields: 'name,formatted_address,address_components,geometry,rating,user_ratings_total,international_phone_number,website,opening_hours,photos,reviews',
      reviews_sort: 'newest',
      language: 'it',
      key: googleApiKey
    })
    
    console.log(`📝 Step 2: Place Details (Legacy) con tutti i dati`)
    const detailsResponse = await fetch(`${detailsUrl}?${detailsParams.toString()}`)
    
    if (!detailsResponse.ok) {
      throw createError({
        statusCode: detailsResponse.status,
        statusMessage: `Errore Place Details: ${detailsResponse.statusText}`
      })
    }
    
    const detailsData = await detailsResponse.json()
    
    if (detailsData.status !== 'OK') {
      return {
        success: false,
        ragione_sociale: ragioneSociale,
        place_id: placeId,
        message: `Errore Place Details: ${detailsData.status}`,
        status: detailsData.status,
        ultime_5_recensioni: []
      }
    }
    
    // STEP 3: Estrai TUTTI i dati dal risultato
    const result = detailsData.result || {}
    
    // Dati base
    const nome = result.name || null
    const indirizzoCompleto = result.formatted_address || null
    const rating = result.rating ? parseFloat(result.rating.toString()) : null
    const numeroRecensioni = result.user_ratings_total || 0
    const telefono = result.international_phone_number || null
    const sitoWeb = result.website || null
    
    // Coordinate
    const location = result.geometry?.location || {}
    const coordinateLat = location.lat || null
    const coordinateLng = location.lng || null
    
    // Estrai regione, provincia, comune da address_components
    // IMPORTANTE: Invertire provincia e comune come richiesto
    // - Città (locality) diventa comune
    // - Provincia prende quello che era in città (locality)
    // - Regione ok
    const addressComponents = result.address_components || []
    let regione = null
    let provinciaGoogle = null  // Quello che Google chiama provincia (administrative_area_level_2)
    let cittaGoogle = null      // Quello che Google chiama città (locality)
    let cap = null
    
    for (const component of addressComponents) {
      const types = component.types || []
      const longName = component.long_name || ''
      
      // Regione (administrative_area_level_1) - OK, non invertire
      if (types.includes('administrative_area_level_1') && !regione) {
        regione = longName
      }
      
      // Provincia Google (administrative_area_level_2) - salva ma non usare direttamente
      if (types.includes('administrative_area_level_2') && !provinciaGoogle) {
        provinciaGoogle = longName
      }
      
      // Città Google (locality) - questo diventerà sia comune che provincia
      if (types.includes('locality') && !cittaGoogle) {
        cittaGoogle = longName
      } else if (types.includes('administrative_area_level_3') && !cittaGoogle) {
        cittaGoogle = longName
      }
      
      // CAP (postal_code)
      if (types.includes('postal_code') && !cap) {
        cap = longName
      }
    }
    
    // INVERTI come richiesto:
    // - Comune = quello che Google chiama città (locality)
    // - Provincia = quello che Google chiama città (locality) - stesso valore
    const comune = cittaGoogle  // Città diventa comune
    const provincia = cittaGoogle  // Provincia prende quello che era in città
    
    // Orari apertura
    const orariApertura = result.opening_hours || null
    
    // Foto (prime 5)
    const photos = result.photos || []
    const prime5Foto = photos.slice(0, 5).map((photo: any) => {
      // Costruisci URL foto usando photo_reference
      const maxWidth = 800
      return `https://maps.googleapis.com/maps/api/place/photo?maxwidth=${maxWidth}&photo_reference=${photo.photo_reference}&key=${googleApiKey}`
    })
    
    console.log(`📍 Dati geografici estratti:`)
    console.log(`   - Regione: ${regione || 'N/A'}`)
    console.log(`   - Provincia: ${provincia || 'N/A'}`)
    console.log(`   - Comune: ${comune || 'N/A'}`)
    console.log(`   - CAP: ${cap || 'N/A'}`)
    console.log(`📊 Dati business:`)
    console.log(`   - Nome: ${nome || 'N/A'}`)
    console.log(`   - Rating: ${rating || 'N/A'}`)
    console.log(`   - Recensioni totali: ${numeroRecensioni}`)
    console.log(`   - Telefono: ${telefono || 'N/A'}`)
    console.log(`   - Sito web: ${sitoWeb || 'N/A'}`)
    console.log(`   - Foto trovate: ${photos.length}`)
    console.log(`   - URL foto generate: ${prime5Foto.length}`)
    
    // STEP 4: Parsing recensioni (IMPORTANTE: struttura Legacy)
    // Le recensioni stanno in: result.reviews[] (Google ne torna massimo 5)
    const reviews = result.reviews || []
    console.log(`📊 Recensioni trovate: ${reviews.length}`)
    
    const ultime_5_recensioni = (reviews ?? []).slice(0, 5).map((r: any) => {
      // Parsing secondo struttura Legacy
      const autore = r.author_name ?? 'Anonimo'
      const voto = typeof r.rating === 'number' ? r.rating : null
      const testo = r.text ?? ''
      // time è in secondi Unix, converti in ISO string
      const data = r.time ? new Date(r.time * 1000).toISOString() : null
      const foto_profilo = r.profile_photo_url ?? null
      const link_profilo = r.author_url ?? null
      
      return {
        autore,
        voto,
        testo,
        data,
        foto_profilo,
        link_profilo
      }
    })
    
    console.log(`✅ Recensioni estratte: ${ultime_5_recensioni.length}`)
    if (ultime_5_recensioni.length > 0) {
      console.log(`📝 Prima recensione:`, {
        autore: ultime_5_recensioni[0].autore,
        voto: ultime_5_recensioni[0].voto,
        hasTesto: !!ultime_5_recensioni[0].testo,
        testoLength: ultime_5_recensioni[0].testo?.length || 0,
        hasFoto: !!ultime_5_recensioni[0].foto_profilo,
        hasLink: !!ultime_5_recensioni[0].link_profilo
      })
    }
    
    // Restituisci TUTTI i dati estratti (senza email)
    return {
      success: true,
      ragione_sociale: ragioneSociale,
      place_id: placeId,
      // Dati base
      nome: nome,
      indirizzo_completo: indirizzoCompleto,
      // Dati geografici
      regione: regione,
      provincia: provincia,
      comune: comune,
      cap: cap,
      coordinate: {
        lat: coordinateLat,
        lng: coordinateLng
      },
      // Rating e recensioni
      voto: rating,
      recensioni_totali: numeroRecensioni,
      ultime_5_recensioni: ultime_5_recensioni,
      // Contatti (senza email)
      telefono: telefono,
      sito_web: sitoWeb,
      // Altri dati
      orari_apertura: orariApertura,
      prime_5_foto: prime5Foto
    }

  } catch (error: any) {
    console.error('Errore API Google Places Legacy:', error)
    throw createError({
      statusCode: error.statusCode || 500,
      statusMessage: error.statusMessage || 'Errore nel recupero dati Legacy'
    })
  }
})
