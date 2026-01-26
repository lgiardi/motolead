import { createClient } from '@supabase/supabase-js'
import { readFileSync } from 'fs'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'

// Carica variabili d'ambiente dal file .env
const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

try {
  const envFile = readFileSync(join(__dirname, '..', '.env'), 'utf-8')
  envFile.split('\n').forEach(line => {
    const trimmed = line.trim()
    if (trimmed && !trimmed.startsWith('#') && trimmed.includes('=')) {
      const [key, ...valueParts] = trimmed.split('=')
      const value = valueParts.join('=').trim()
      if (key && value && !process.env[key]) {
        process.env[key] = value
      }
    }
  })
} catch (e) {
  console.log('⚠️  Impossibile leggere .env, uso variabili d\'ambiente di sistema')
}

const supabaseUrl = process.env.SUPABASE_URL || process.env.NUXT_PUBLIC_SUPABASE_URL || 'https://xffcrstnyfjthlaurlyx.supabase.co'
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || ''
const googleApiKey = process.env.GOOGLE_PLACES_API_KEY || ''

const dealerEmail = 'luca.giardina1980@gmail.com'
const ragioneSociale = 'GE MOTORS srl'

if (!supabaseKey) {
  console.error('❌ SUPABASE_SERVICE_ROLE_KEY non configurata!')
  process.exit(1)
}

if (!googleApiKey) {
  console.error('❌ GOOGLE_PLACES_API_KEY non configurata!')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false
  }
})

// Funzione per generare password random
function generateRandomPassword() {
  const length = 16
  const charset = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*'
  let password = ''
  for (let i = 0; i < length; i++) {
    password += charset.charAt(Math.floor(Math.random() * charset.length))
  }
  return password
}

// Estrai via dall'indirizzo completo
function extractVia(indirizzoCompleto) {
  if (!indirizzoCompleto) return null
  // Rimuovi CAP, città e provincia dalla fine
  const parts = indirizzoCompleto.split(',')
  if (parts.length > 0) {
    return parts[0].trim()
  }
  return indirizzoCompleto
}

async function createGemotorsAccount() {
  try {
    console.log('🚀 Inizio creazione account GE MOTORS...\n')

    // STEP 1: Scarica dati da Google Places API
    console.log('📥 STEP 1: Scaricamento dati da Google Places API...')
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
      throw new Error(`Errore Find Place: ${findPlaceResponse.statusText}`)
    }
    
    const findPlaceData = await findPlaceResponse.json()
    if (findPlaceData.status !== 'OK' || !findPlaceData.candidates || findPlaceData.candidates.length === 0) {
      throw new Error(`Business non trovato: ${findPlaceData.status}`)
    }
    
    const placeId = findPlaceData.candidates[0].place_id
    console.log(`   ✅ Place ID trovato: ${placeId}`)
    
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
      throw new Error(`Errore Place Details: ${detailsResponse.statusText}`)
    }
    
    const detailsData = await detailsResponse.json()
    if (detailsData.status !== 'OK') {
      throw new Error(`Errore Place Details: ${detailsData.status}`)
    }
    
    // Estrai tutti i dati
    const placeData = detailsData.result || {}
    const nome = placeData.name || ragioneSociale
    const indirizzoCompleto = placeData.formatted_address || null
    const rating = placeData.rating ? parseFloat(placeData.rating.toString()) : null
    const numeroRecensioni = placeData.user_ratings_total || 0
    const telefono = placeData.international_phone_number || null
    const sitoWeb = placeData.website || null
    const location = placeData.geometry?.location || {}
    const coordinateLat = location.lat || null
    const coordinateLng = location.lng || null
    
    // Estrai regione, provincia, comune
    const addressComponents = placeData.address_components || []
    let regione = null
    let cittaGoogle = null
    let provinciaGoogle = null
    
    for (const component of addressComponents) {
      const types = component.types || []
      const longName = component.long_name || ''
      const shortName = component.short_name || ''
      
      if (types.includes('administrative_area_level_1') && !regione) {
        regione = longName
      }
      if (types.includes('locality') && !cittaGoogle) {
        cittaGoogle = longName
      }
      if (types.includes('administrative_area_level_2') && !provinciaGoogle) {
        provinciaGoogle = longName
      } else if (types.includes('administrative_area_level_3') && !provinciaGoogle) {
        provinciaGoogle = longName
      }
    }
    
    const comune = cittaGoogle
    const provincia = provinciaGoogle || cittaGoogle // Usa provincia se disponibile, altrimenti comune
    const cap = addressComponents.find(c => c.types?.includes('postal_code'))?.long_name || null
    
    // Foto
    const photos = placeData.photos || []
    const prime5Foto = photos.slice(0, 5).map((photo) => {
      const maxWidth = 800
      return `https://maps.googleapis.com/maps/api/place/photo?maxwidth=${maxWidth}&photo_reference=${photo.photo_reference}&key=${googleApiKey}`
    })
    
    // Recensioni
    const reviews = placeData.reviews || []
    const ultime5Recensioni = reviews.slice(0, 5).map((r) => ({
      autore: r.author_name ?? 'Anonimo',
      voto: typeof r.rating === 'number' ? r.rating : null,
      testo: r.text ?? '',
      data: r.time ? new Date(r.time * 1000).toISOString() : null,
      foto_profilo: r.profile_photo_url ?? null,
      link_profilo: r.author_url ?? null
    }))
    
    // Orari apertura
    const orariApertura = placeData.opening_hours || null
    
    console.log(`   ✅ Dati estratti:`)
    console.log(`      - Nome: ${nome}`)
    console.log(`      - Città: ${comune}`)
    console.log(`      - Provincia: ${provincia}`)
    console.log(`      - Regione: ${regione}`)
    console.log(`      - Telefono: ${telefono || 'N/A'}`)
    console.log(`      - Rating: ${rating || 'N/A'}`)
    console.log(`      - Recensioni: ${numeroRecensioni}`)
    console.log(`      - Foto: ${prime5Foto.length}`)
    console.log('')

    // STEP 2: Crea o recupera account auth.users
    console.log('👤 STEP 2: Creazione/recupero account auth...')
    let userId = null
    let passwordGenerata = null
    
    try {
      // Prova a recuperare utente esistente usando listUsers
      let userFound = false
      let page = 1
      const pageSize = 1000
      
      while (!userFound) {
        const { data: usersData, error: listError } = await supabase.auth.admin.listUsers({
          page: page,
          perPage: pageSize
        })
        
        if (listError) {
          console.warn(`   ⚠️  Errore nel recupero utenti: ${listError.message}`)
          break
        }
        
        if (!usersData?.users || usersData.users.length === 0) {
          break
        }
        
        const existingUser = usersData.users.find(u => u.email === dealerEmail)
        if (existingUser) {
          userId = existingUser.id
          userFound = true
          console.log(`   ✅ Utente esistente trovato: ${userId}`)
          break
        }
        
        if (usersData.users.length < pageSize) {
          break
        }
        
        page++
      }
      
      if (!userFound) {
        // Crea nuovo utente
        passwordGenerata = generateRandomPassword()
        const { data: authData, error: createError } = await supabase.auth.admin.createUser({
          email: dealerEmail,
          password: passwordGenerata,
          email_confirm: true,
          user_metadata: {
            nome: nome,
            tipo: 'concessionario'
          }
        })
        
        if (createError) {
          if (createError.message?.includes('already') || createError.message?.includes('exists')) {
            // Utente esiste già, prova a recuperarlo di nuovo
            console.log(`   ⚠️  Utente sembra esistere, riprovo a cercarlo...`)
            // Riprova la ricerca
            const { data: retryUsersData } = await supabase.auth.admin.listUsers({
              page: 1,
              perPage: 1000
            })
            const retryUser = retryUsersData?.users?.find(u => u.email === dealerEmail)
            if (retryUser) {
              userId = retryUser.id
              console.log(`   ✅ Utente esistente recuperato: ${userId}`)
            } else {
              throw new Error(`Errore creazione utente: ${createError.message}`)
            }
          } else {
            throw createError
          }
        } else if (authData?.user) {
          userId = authData.user.id
          console.log(`   ✅ Nuovo utente creato: ${userId}`)
          console.log(`   🔑 Password generata: ${passwordGenerata}`)
        }
      }
    } catch (err) {
      console.error(`   ❌ Errore gestione account auth: ${err.message}`)
      throw err
    }
    
    if (!userId) {
      throw new Error('Impossibile creare o recuperare account auth')
    }
    console.log('')

    // STEP 3: Crea o aggiorna record in concessionari
    console.log('🏢 STEP 3: Creazione/aggiornamento record in concessionari...')
    
    // Verifica se esiste già un record con questa email
    const { data: existingDealer } = await supabase
      .from('concessionari')
      .select('id, user_id')
      .eq('email', dealerEmail)
      .maybeSingle()
    
    let concessionarioId = null
    
    if (existingDealer) {
      concessionarioId = existingDealer.id
      console.log(`   ✅ Record esistente trovato: ${concessionarioId}`)
      
      // Aggiorna solo i campi base (evita problemi di cache)
      const updateDataBase = {
        user_id: userId,
        nome: nome,
        ragione_sociale: ragioneSociale,
        telefono: telefono,
        citta: comune || 'Da completare',
        marchi_trattati: ['Benelli', 'Betamotor', 'Ducati', 'Honda', 'Yamaha'],
        status: 'active',
        is_attivo: true
      }
      
      const { error: updateError } = await supabase
        .from('concessionari')
        .update(updateDataBase)
        .eq('id', concessionarioId)
      
      if (updateError) {
        console.warn(`   ⚠️  Errore aggiornamento base: ${updateError.message}`)
        // Continua comunque
      } else {
        console.log(`   ✅ Record base aggiornato`)
        
        // Prova ad aggiornare altri campi uno alla volta
        if (provincia && provincia !== 'DA') {
          try {
            await supabase
              .from('concessionari')
              .update({ provincia: provincia })
              .eq('id', concessionarioId)
          } catch (e) {
            console.warn(`   ⚠️  Impossibile aggiornare provincia: ${e.message}`)
          }
        }
        
        if (regione) {
          try {
            await supabase
              .from('concessionari')
              .update({ regione: regione })
              .eq('id', concessionarioId)
          } catch (e) {
            console.warn(`   ⚠️  Impossibile aggiornare regione: ${e.message}`)
          }
        }
        
        if (sitoWeb) {
          try {
            await supabase
              .from('concessionari')
              .update({ sito: sitoWeb })
              .eq('id', concessionarioId)
          } catch (e) {
            console.warn(`   ⚠️  Impossibile aggiornare sito: ${e.message}`)
          }
        }
        
        if (extractVia(indirizzoCompleto)) {
          try {
            await supabase
              .from('concessionari')
              .update({ via: extractVia(indirizzoCompleto) })
              .eq('id', concessionarioId)
          } catch (e) {
            console.warn(`   ⚠️  Impossibile aggiornare via: ${e.message}`)
          }
        }
        
        if (ultime5Recensioni.length > 0) {
          try {
            await supabase
              .from('concessionari')
              .update({ recensioni: ultime5Recensioni })
              .eq('id', concessionarioId)
          } catch (e) {
            console.warn(`   ⚠️  Impossibile aggiornare recensioni: ${e.message}`)
          }
        }
      }
    } else {
      // Crea nuovo record con solo campi obbligatori
      const insertDataBase = {
        id: userId, // Usa user_id come id del concessionario
        user_id: userId,
        nome: nome,
        email: dealerEmail,
        citta: comune || 'Da completare',
        marchi_trattati: ['Benelli', 'Betamotor', 'Ducati', 'Honda', 'Yamaha'],
        status: 'pending' // Usa pending invece di active per evitare problemi
      }
      
      const { data: newDealer, error: insertError } = await supabase
        .from('concessionari')
        .insert(insertDataBase)
        .select()
        .single()
      
      if (insertError) {
        throw new Error(`Errore creazione concessionario: ${insertError.message}`)
      }
      
      concessionarioId = newDealer.id
      console.log(`   ✅ Nuovo record creato: ${concessionarioId}`)
      
      // Prova ad aggiornare altri campi dopo la creazione
      const additionalUpdates = {}
      if (ragioneSociale) additionalUpdates.ragione_sociale = ragioneSociale
      if (telefono) additionalUpdates.telefono = telefono
      if (provincia && provincia !== 'DA') additionalUpdates.provincia = provincia
      if (regione) additionalUpdates.regione = regione
      if (sitoWeb) additionalUpdates.sito = sitoWeb
      if (extractVia(indirizzoCompleto)) additionalUpdates.via = extractVia(indirizzoCompleto)
      if (ultime5Recensioni.length > 0) additionalUpdates.recensioni = ultime5Recensioni
      additionalUpdates.marchi_trattati = ['Benelli', 'Betamotor', 'Ducati', 'Honda', 'Yamaha']
      additionalUpdates.status = 'active'
      additionalUpdates.is_attivo = true
      
      if (Object.keys(additionalUpdates).length > 0) {
        try {
          await supabase
            .from('concessionari')
            .update(additionalUpdates)
            .eq('id', concessionarioId)
          console.log(`   ✅ Campi aggiuntivi aggiornati`)
        } catch (e) {
          console.warn(`   ⚠️  Alcuni campi aggiuntivi non sono stati aggiornati: ${e.message}`)
        }
      }
    }
    console.log('')

    // STEP 4: Salva in google_places_cache_legacy
    console.log('💾 STEP 4: Salvataggio in google_places_cache_legacy...')
    
    const cacheData = {
      concessionario_id: concessionarioId,
      google_place_id: placeId,
      ragione_sociale: ragioneSociale,
      nome_concessionario: nome,
      rating_medio: rating,
      numero_recensioni: numeroRecensioni,
      ultime_5_recensioni: ultime5Recensioni.length > 0 ? ultime5Recensioni : null,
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
      foto_urls: prime5Foto.length > 0 ? prime5Foto : null,
      orari_apertura: orariApertura,
      stato: 'active',
      ultimo_aggiornamento: new Date().toISOString(),
      prossimo_aggiornamento: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
    }
    
    // Verifica se esiste già
    const { data: existingCache } = await supabase
      .from('google_places_cache_legacy')
      .select('id')
      .eq('google_place_id', placeId)
      .maybeSingle()
    
    let cacheResult = null
    
    if (existingCache) {
      const { data, error } = await supabase
        .from('google_places_cache_legacy')
        .update(cacheData)
        .eq('id', existingCache.id)
        .select()
        .single()
      
      if (error) throw error
      cacheResult = data
      console.log(`   ✅ Record cache aggiornato: ${cacheResult.id}`)
    } else {
      const { data, error } = await supabase
        .from('google_places_cache_legacy')
        .insert(cacheData)
        .select()
        .single()
      
      if (error) throw error
      cacheResult = data
      console.log(`   ✅ Nuovo record cache creato: ${cacheResult.id}`)
    }
    console.log('')

    // STEP 5: Riepilogo
    console.log('✅ COMPLETATO CON SUCCESSO!\n')
    console.log('📋 Riepilogo:')
    console.log(`   - Account Auth ID: ${userId}`)
    console.log(`   - Email: ${dealerEmail}`)
    if (passwordGenerata) {
      console.log(`   - Password: ${passwordGenerata}`)
    }
    console.log(`   - Concessionario ID: ${concessionarioId}`)
    console.log(`   - Cache ID: ${cacheResult.id}`)
    console.log(`   - Nome: ${nome}`)
    console.log(`   - Città: ${comune}`)
    console.log(`   - Provincia: ${provincia}`)
    console.log(`   - Status: active`)
    console.log('')
    console.log('🔗 Collegamenti:')
    console.log(`   - concessionari.user_id → auth.users.id: ${userId}`)
    console.log(`   - google_places_cache_legacy.concessionario_id → concessionari.id: ${concessionarioId}`)
    console.log('')

  } catch (error) {
    console.error('❌ Errore:', error.message)
    console.error('Stack:', error.stack)
    process.exit(1)
  }
}

createGemotorsAccount()
