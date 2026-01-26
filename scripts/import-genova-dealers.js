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

// LE 4 CATEGORIE SPECIFICHE DA CERCARE
const searchQueries = [
  { query: 'Concessionario di moto Milano', categoria: 'Concessionario di moto' },
  { query: 'Negozio di motociclette Milano', categoria: 'Negozio di motociclette' },
  { query: 'Concessionario scooter Milano', categoria: 'Concessionario scooter' },
  { query: 'Rivenditore di motociclette usate Milano', categoria: 'Rivenditore di motociclette usate' }
]

// Map per tracciare place_id -> categoria (prima categoria trovata vince)
const placeIdToCategoria = new Map()
const processedPlaceIds = new Set()
const allDealers = []

// Funzione per cercare con Text Search API
async function searchPlaces(queryObj) {
  console.log(`\n🔍 Ricerca: "${queryObj.query}"`)
  console.log(`   📁 Categoria: ${queryObj.categoria}`)
  
  const results = []
  let nextPageToken = null
  let pageCount = 0
  
  do {
    const searchUrl = 'https://maps.googleapis.com/maps/api/place/textsearch/json'
    const params = new URLSearchParams({
      query: queryObj.query,
      language: 'it',
      key: googleApiKey
    })
    
    if (nextPageToken) {
      params.set('pagetoken', nextPageToken)
      await new Promise(resolve => setTimeout(resolve, 2000))
    }
    
    const response = await fetch(`${searchUrl}?${params.toString()}`)
    const data = await response.json()
    
    if (data.status !== 'OK' && data.status !== 'ZERO_RESULTS') {
      console.warn(`   ⚠️  Status: ${data.status}`)
      break
    }
    
    const places = data.results || []
    pageCount++
    console.log(`   📄 Pagina ${pageCount}: ${places.length} risultati`)
    
    for (const place of places) {
      // Se non abbiamo già questo place_id, aggiungilo con questa categoria
      if (!processedPlaceIds.has(place.place_id)) {
        processedPlaceIds.add(place.place_id)
        placeIdToCategoria.set(place.place_id, queryObj.categoria)
        results.push({
          place_id: place.place_id,
          name: place.name,
          address: place.formatted_address,
          rating: place.rating,
          user_ratings_total: place.user_ratings_total,
          categoria: queryObj.categoria
        })
      }
    }
    
    nextPageToken = data.next_page_token || null
    
  } while (nextPageToken && pageCount < 3)
  
  console.log(`   ✅ Trovati ${results.length} nuovi risultati`)
  return results
}

// Funzione per ottenere dettagli completi di un place
async function getPlaceDetails(placeId, basicInfo) {
  const detailsUrl = 'https://maps.googleapis.com/maps/api/place/details/json'
  const params = new URLSearchParams({
    place_id: placeId,
    fields: 'name,formatted_address,address_components,geometry,rating,user_ratings_total,international_phone_number,website,opening_hours,photos,reviews',
    reviews_sort: 'newest',
    language: 'it',
    key: googleApiKey
  })
  
  const response = await fetch(`${detailsUrl}?${params.toString()}`)
  const data = await response.json()
  
  if (data.status !== 'OK') {
    console.warn(`   ⚠️  Errore dettagli ${basicInfo.name}: ${data.status}`)
    return null
  }
  
  const place = data.result || {}
  
  // Estrai componenti indirizzo
  const addressComponents = place.address_components || []
  let regione = null
  let citta = null
  let provincia = null
  let cap = null
  
  for (const component of addressComponents) {
    const types = component.types || []
    if (types.includes('administrative_area_level_1')) regione = component.long_name
    if (types.includes('locality')) citta = component.long_name
    if (types.includes('administrative_area_level_2')) provincia = component.short_name
    if (types.includes('postal_code')) cap = component.long_name
  }
  
  // Foto (max 10)
  const photos = place.photos || []
  const fotoUrls = photos.slice(0, 10).map(photo => 
    `https://maps.googleapis.com/maps/api/place/photo?maxwidth=800&photo_reference=${photo.photo_reference}&key=${googleApiKey}`
  )
  
  // Recensioni (max 5)
  const reviews = place.reviews || []
  const ultime5Recensioni = reviews.slice(0, 5).map(r => ({
    autore: r.author_name || 'Anonimo',
    voto: r.rating || null,
    testo: r.text || '',
    data: r.time ? new Date(r.time * 1000).toISOString() : null,
    foto_profilo: r.profile_photo_url || null
  }))
  
  // Orari
  let orariApertura = null
  if (place.opening_hours?.periods) {
    orariApertura = place.opening_hours.periods.map(period => ({
      day: period.open?.day,
      open: period.open?.time ? `${period.open.time.slice(0,2)}:${period.open.time.slice(2)}` : null,
      close: period.close?.time ? `${period.close.time.slice(0,2)}:${period.close.time.slice(2)}` : null
    }))
  }
  
  // USA LA CATEGORIA DALLA QUERY DI RICERCA (non dai types Google)
  const categoria = basicInfo.categoria
  
  return {
    google_place_id: placeId,
    nome_concessionario: place.name || basicInfo.name,
    ragione_sociale: place.name || basicInfo.name,
    indirizzo_completo: place.formatted_address || basicInfo.address,
    citta: citta || 'Milano',
    provincia: provincia || 'MI',
    regione: regione || 'Lombardia',
    cap: cap,
    telefono: place.international_phone_number || null,
    sito_web: place.website || null,
    rating_medio: place.rating || basicInfo.rating || null,
    numero_recensioni: place.user_ratings_total || basicInfo.user_ratings_total || 0,
    coordinate_lat: place.geometry?.location?.lat || null,
    coordinate_lng: place.geometry?.location?.lng || null,
    foto_urls: fotoUrls.length > 0 ? fotoUrls : null,
    ultime_5_recensioni: ultime5Recensioni.length > 0 ? ultime5Recensioni : null,
    orari_apertura: orariApertura,
    categoria: categoria,
    stato: 'active',
    ultimo_aggiornamento: new Date().toISOString(),
    prossimo_aggiornamento: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
  }
}

// Funzione per salvare in Supabase
async function saveToSupabase(dealer) {
  const { data: existing } = await supabase
    .from('google_places_cache_legacy')
    .select('id')
    .eq('google_place_id', dealer.google_place_id)
    .maybeSingle()
  
  if (existing) {
    const { error } = await supabase
      .from('google_places_cache_legacy')
      .update(dealer)
      .eq('id', existing.id)
    
    if (error) {
      console.error(`   ❌ Errore aggiornamento ${dealer.nome_concessionario}: ${error.message}`)
      return false
    }
    console.log(`   🔄 Aggiornato: ${dealer.nome_concessionario} [${dealer.categoria}]`)
  } else {
    const { error } = await supabase
      .from('google_places_cache_legacy')
      .insert(dealer)
    
    if (error) {
      console.error(`   ❌ Errore inserimento ${dealer.nome_concessionario}: ${error.message}`)
      return false
    }
    console.log(`   ✅ Inserito: ${dealer.nome_concessionario} [${dealer.categoria}]`)
  }
  
  return true
}


// Main
async function main() {
  console.log('🚀 Import concessionari moto Milano (FILTRATO)')
  console.log('==============================================')
  console.log('\n📋 Categorie cercate:')
  searchQueries.forEach((q, i) => console.log(`   ${i + 1}. ${q.categoria}`))
  console.log('')
  
  // STEP 1: Cerca concessionari per ogni categoria
  console.log('📥 STEP 1: Ricerca concessionari su Google Places API...')
  
  for (const queryObj of searchQueries) {
    const results = await searchPlaces(queryObj)
    allDealers.push(...results)
    await new Promise(resolve => setTimeout(resolve, 1000))
  }
  
  console.log(`\n📊 Totale concessionari unici trovati: ${allDealers.length}`)
  
  // Mostra distribuzione per categoria
  const categorieCount = {}
  allDealers.forEach(d => {
    categorieCount[d.categoria] = (categorieCount[d.categoria] || 0) + 1
  })
  console.log('\n📊 Distribuzione per categoria:')
  Object.entries(categorieCount).forEach(([cat, count]) => {
    console.log(`   - ${cat}: ${count}`)
  })
  
  if (allDealers.length === 0) {
    console.log('❌ Nessun concessionario trovato!')
    process.exit(1)
  }
  
  // STEP 2: Ottieni dettagli per ogni concessionario
  console.log('\n📥 STEP 2: Scaricamento dettagli per ogni concessionario...\n')
  
  const dealersWithDetails = []
  
  for (let i = 0; i < allDealers.length; i++) {
    const dealer = allDealers[i]
    console.log(`[${i + 1}/${allDealers.length}] ${dealer.name}`)
    
    const details = await getPlaceDetails(dealer.place_id, dealer)
    
    if (details) {
      dealersWithDetails.push(details)
    }
    
    await new Promise(resolve => setTimeout(resolve, 200))
  }
  
  console.log(`\n📊 Dettagli scaricati per ${dealersWithDetails.length} concessionari`)
  
  // STEP 3: Salva in Supabase (senza rimozione record esistenti)
  console.log('\n💾 STEP 3: Salvataggio in google_places_cache_legacy...\n')
  
  let savedCount = 0
  let errorCount = 0
  
  for (const dealer of dealersWithDetails) {
    const success = await saveToSupabase(dealer)
    if (success) {
      savedCount++
    } else {
      errorCount++
    }
  }
  
  // STEP 5: Riepilogo
  console.log('\n==============================================')
  console.log('✅ IMPORT COMPLETATO!\n')
  console.log('📋 Riepilogo:')
  console.log(`   - Concessionari trovati: ${allDealers.length}`)
  console.log(`   - Dettagli scaricati: ${dealersWithDetails.length}`)
  console.log(`   - Salvati con successo: ${savedCount}`)
  console.log(`   - Errori: ${errorCount}`)
  console.log('')
  
  // Distribuzione finale per categoria
  console.log('📊 Distribuzione finale per categoria:')
  const finalCategories = {}
  dealersWithDetails.forEach(d => {
    finalCategories[d.categoria] = (finalCategories[d.categoria] || 0) + 1
  })
  Object.entries(finalCategories).forEach(([cat, count]) => {
    console.log(`   - ${cat}: ${count}`)
  })
  console.log('')
  
  // Lista concessionari salvati per categoria
  console.log('📍 Concessionari importati per categoria:\n')
  
  for (const queryObj of searchQueries) {
    const inCategory = dealersWithDetails.filter(d => d.categoria === queryObj.categoria)
    if (inCategory.length > 0) {
      console.log(`\n=== ${queryObj.categoria.toUpperCase()} (${inCategory.length}) ===`)
      inCategory.forEach((d, i) => {
        console.log(`   ${i + 1}. ${d.nome_concessionario}`)
        console.log(`      📍 ${d.indirizzo_completo}`)
        if (d.rating_medio) console.log(`      ⭐ ${d.rating_medio}/5 (${d.numero_recensioni} recensioni)`)
        if (d.telefono) console.log(`      📞 ${d.telefono}`)
      })
    }
  }
}

main().catch(err => {
  console.error('❌ Errore fatale:', err)
  process.exit(1)
})
