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

export default defineEventHandler(async (event) => {
  try {
    const body = await readBody(event) || {}
    const ragioneSociale = body.ragione_sociale || 'GE MOTORS srl'
    const concessionarioId = body.concessionario_id || null
    
    if (!googleApiKey) {
      throw createError({
        statusCode: 500,
        statusMessage: 'Google Places API key non configurata'
      })
    }

    console.log(`🔍 Import dati Google Places Legacy per: "${ragioneSociale}"`)

    // STEP 1: Estrai dati usando API Legacy (chiamata diretta)
    // Usa la stessa logica di reviews-legacy.post.ts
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
      return {
        success: false,
        message: `Business non trovato: ${findPlaceData.status}`,
        ragione_sociale: ragioneSociale
      }
    }
    
    const placeId = findPlaceData.candidates[0].place_id
    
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
      return {
        success: false,
        message: `Errore Place Details: ${detailsData.status}`,
        ragione_sociale: ragioneSociale
      }
    }
    
    // Estrai tutti i dati (stessa logica di reviews-legacy.post.ts)
    const placeData = detailsData.result || {}
    const nome = placeData.name || null
    const indirizzoCompleto = placeData.formatted_address || null
    const rating = placeData.rating ? parseFloat(placeData.rating.toString()) : null
    const numeroRecensioni = placeData.user_ratings_total || 0
    const telefono = placeData.international_phone_number || null
    const sitoWeb = placeData.website || null
    const location = placeData.geometry?.location || {}
    const coordinateLat = location.lat || null
    const coordinateLng = location.lng || null
    
    // Estrai regione, provincia, comune (con inversione)
    const addressComponents = placeData.address_components || []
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
    const photos = placeData.photos || []
    const prime5Foto = photos.slice(0, 5).map((photo: any) => {
      const maxWidth = 800
      return `https://maps.googleapis.com/maps/api/place/photo?maxwidth=${maxWidth}&photo_reference=${photo.photo_reference}&key=${googleApiKey}`
    })
    
    // Recensioni
    const reviews = placeData.reviews || []
    const ultime5Recensioni = (reviews ?? []).slice(0, 5).map((r: any) => ({
      autore: r.author_name ?? 'Anonimo',
      voto: typeof r.rating === 'number' ? r.rating : null,
      testo: r.text ?? '',
      data: r.time ? new Date(r.time * 1000).toISOString() : null,
      foto_profilo: r.profile_photo_url ?? null,
      link_profilo: r.author_url ?? null
    }))
    
    // Orari apertura
    const orariApertura = placeData.opening_hours || null
    
    const legacyData = {
      success: true,
      place_id: placeId,
      nome: nome,
      indirizzo_completo: indirizzoCompleto,
      regione: regione,
      provincia: provincia,
      comune: comune,
      cap: cap,
      coordinate: { lat: coordinateLat, lng: coordinateLng },
      voto: rating,
      recensioni_totali: numeroRecensioni,
      ultime_5_recensioni: ultime5Recensioni,
      telefono: telefono,
      sito_web: sitoWeb,
      orari_apertura: orariApertura,
      prime_5_foto: prime5Foto
    }

    console.log(`✅ Dati estratti con successo`)
    console.log(`   - Place ID: ${legacyData.place_id}`)
    console.log(`   - Rating: ${legacyData.voto}`)
    console.log(`   - Recensioni: ${legacyData.recensioni_totali}`)
    console.log(`   - Recensioni complete: ${legacyData.ultime_5_recensioni?.length || 0}`)
    console.log(`   - Foto: ${legacyData.prime_5_foto?.length || 0}`)

    // STEP 2: Cerca se esiste già un record in google_places_cache_legacy
    const { data: existingCache } = await supabase
      .from('google_places_cache_legacy')
      .select('id, concessionario_id')
      .eq('google_place_id', legacyData.place_id)
      .maybeSingle()

    // STEP 3: Cerca user_id dall'email in auth.users
    const dealerEmail = 'luca.giardina1980@gmail.com'
    let userId = null
    
    try {
      // Cerca utente in auth.users tramite email (richiede service role key)
      const { data: authUsers, error: authError } = await supabase
        .from('auth.users')
        .select('id')
        .eq('email', dealerEmail)
        .maybeSingle()
      
      if (!authError && authUsers) {
        userId = authUsers.id
        console.log(`✅ Utente trovato in auth.users: ${userId}`)
      } else {
        // Prova con admin API
        try {
          const { data: userData, error: adminError } = await supabase.auth.admin.getUserByEmail(dealerEmail)
          if (!adminError && userData?.user) {
            userId = userData.user.id
            console.log(`✅ Utente trovato tramite admin API: ${userId}`)
          } else {
            console.warn(`⚠️ Utente non trovato per email ${dealerEmail}, user_id sarà null`)
          }
        } catch (adminErr) {
          console.warn(`⚠️ Impossibile cercare utente tramite admin API: ${adminErr.message}`)
        }
      }
    } catch (err) {
      console.warn(`⚠️ Errore ricerca utente: ${err.message}, user_id sarà null`)
    }

    // STEP 4: Trova o crea record minimale in concessionari
    let finalConcessionarioId = concessionarioId || existingCache?.concessionario_id || null
    
    if (finalConcessionarioId) {
      // Verifica che esista in concessionari e aggiorna se necessario
      const { data: concessionario, error: checkError } = await supabase
        .from('concessionari')
        .select('id, marchi_trattati, user_id')
        .eq('id', finalConcessionarioId)
        .maybeSingle()
      
      if (checkError) {
        console.warn(`⚠️ Errore verifica concessionario: ${checkError.message}`)
        finalConcessionarioId = null
      } else if (!concessionario) {
        console.warn(`⚠️ Concessionario_id ${finalConcessionarioId} non trovato, creo nuovo record`)
        finalConcessionarioId = null
      } else {
        console.log(`✅ Concessionario esistente trovato: ${finalConcessionarioId}`)
        
        // Aggiorna sempre marchi trattati e user_id quando l'endpoint viene chiamato
        const updateData: any = {}
        const marchiAttesi = ['Benelli', 'Betamotor', 'Ducati', 'Honda', 'Yamaha']
        const marchiAttuali = concessionario.marchi_trattati || []
        
        // Aggiorna marchi se vuoti o diversi
        if (!marchiAttuali || marchiAttuali.length === 0 || JSON.stringify(marchiAttuali.sort()) !== JSON.stringify(marchiAttesi.sort())) {
          updateData.marchi_trattati = marchiAttesi
          console.log(`🔄 Aggiornamento marchi trattati: ${JSON.stringify(marchiAttuali)} -> ${JSON.stringify(marchiAttesi)}`)
        }
        
        // Aggiorna user_id se null e userId è disponibile
        if (!concessionario.user_id && userId) {
          updateData.user_id = userId
          console.log(`🔄 Aggiornamento user_id: null -> ${userId}`)
        }
        
        // Forza aggiornamento anche se i campi esistono già (per sicurezza)
        if (Object.keys(updateData).length > 0) {
          console.log(`📝 Dati da aggiornare:`, updateData)
          const { error: updateError } = await supabase
            .from('concessionari')
            .update(updateData)
            .eq('id', finalConcessionarioId)
          
          if (updateError) {
            console.error(`❌ Errore aggiornamento concessionario: ${updateError.message}`)
            console.error(`   Dettagli errore:`, updateError)
          } else {
            console.log(`✅ Concessionario aggiornato con successo`)
            // Verifica che l'aggiornamento sia andato a buon fine
            const { data: verifyData } = await supabase
              .from('concessionari')
              .select('marchi_trattati, user_id')
              .eq('id', finalConcessionarioId)
              .single()
            console.log(`   Verifica post-aggiornamento:`, verifyData)
          }
        } else {
          console.log(`ℹ️ Nessun aggiornamento necessario (dati già presenti)`)
        }
      }
    }
    
    // Se non esiste, crea un record minimale in concessionari (solo colonne essenziali)
    if (!finalConcessionarioId) {
      console.log(`➕ Creazione record minimale in concessionari per: "${ragioneSociale}"`)
      const { data: newConcessionario, error: createError } = await supabase
        .from('concessionari')
        .insert({
          email: dealerEmail,
          user_id: userId,  // ID utente trovato o null
          marchi_trattati: ['Benelli', 'Betamotor', 'Ducati', 'Honda', 'Yamaha'],
          status: 'pending',  // Default status
          is_attivo: true
        })
        .select('id')
        .single()
      
      if (createError) {
        console.error('Errore creazione concessionario:', createError)
        throw createError
      }
      
      finalConcessionarioId = newConcessionario.id
      console.log(`✅ Record minimale creato in concessionari: ${finalConcessionarioId}`)
      console.log(`   - User ID: ${userId || 'null'}`)
      console.log(`   - Marchi trattati: Benelli, Betamotor, Ducati, Honda, Yamaha`)
    }

    // STEP 5: Prepara i dati per google_places_cache_legacy
    const cacheData: any = {
      // Collegamento al concessionario
      concessionario_id: finalConcessionarioId,
      
      // Dati identificativi Google Places
      google_place_id: legacyData.place_id,
      ragione_sociale: ragioneSociale,  // Usa la ragione sociale passata come parametro
      nome_concessionario: legacyData.nome || null,  // Usa il nome estratto da Google Places
      
      // Rating e recensioni
      rating_medio: legacyData.voto,
      numero_recensioni: legacyData.recensioni_totali || 0,
      ultime_5_recensioni: legacyData.ultime_5_recensioni || [],
      
      // Contatti
      telefono: legacyData.telefono,
      sito_web: legacyData.sito_web,
      
      // Indirizzo
      indirizzo_completo: legacyData.indirizzo_completo,
      cap: legacyData.cap,
      
      // Dati geografici (con inversione)
      citta: legacyData.comune,  // Città = comune (locality)
      provincia: legacyData.comune,  // Provincia = comune (invertito come richiesto)
      comune: legacyData.comune,  // Comune (locality)
      regione: legacyData.regione,  // Regione (administrative_area_level_1)
      
      // Coordinate
      coordinate_lat: legacyData.coordinate?.lat,
      coordinate_lng: legacyData.coordinate?.lng,
      
      // Foto e orari
      foto_urls: legacyData.prime_5_foto || [],  // Array di URL foto
      orari_apertura: legacyData.orari_apertura,  // JSON orari
      
      // Metadata Google Places
      stato: 'active',
      ultimo_aggiornamento: new Date().toISOString(),
      prossimo_aggiornamento: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString() // 30 giorni
    }

    // STEP 6: Inserisci o aggiorna in google_places_cache_legacy
    let result
    
    if (existingCache) {
      // Aggiorna record esistente
      console.log(`🔄 Aggiornamento record esistente in google_places_cache_legacy`)
      const { data, error } = await supabase
        .from('google_places_cache_legacy')
        .update(cacheData)
        .eq('google_place_id', legacyData.place_id)
        .select()
        .single()

      if (error) throw error
      result = data
    } else {
      // Inserisci nuovo record
      console.log(`➕ Inserimento nuovo record in google_places_cache_legacy`)
      const { data, error } = await supabase
        .from('google_places_cache_legacy')
        .insert(cacheData)
        .select()
        .single()

      if (error) throw error
      result = data
    }

    console.log(`✅ Dati salvati in google_places_cache_legacy con successo`)
    console.log(`   - ID record cache: ${result.id}`)
    console.log(`   - Concessionario ID: ${result.concessionario_id}`)

    return {
      success: true,
      message: 'Dati importati con successo. Record minimale creato in concessionari e collegato a google_places_cache_legacy',
      ragione_sociale: ragioneSociale,
      concessionario_id: finalConcessionarioId,
      cache_id: result.id,
      dati_importati: {
        rating_medio: result.rating_medio,
        numero_recensioni: result.numero_recensioni,
        recensioni_complete: result.ultime_5_recensioni?.length || 0,
        foto_count: Array.isArray(result.foto_urls) ? result.foto_urls.length : 0,
        ha_orari: !!result.orari_apertura
      }
    }

  } catch (error: any) {
    console.error('Errore import dati Google Places:', error)
    throw createError({
      statusCode: error.statusCode || 500,
      statusMessage: error.message || 'Errore nell\'import dati'
    })
  }
})
