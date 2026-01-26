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

const supabaseUrl = process.env.SUPABASE_URL || 'https://xffcrstnyfjthlaurlyx.supabase.co'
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

// Mappatura types Google -> categorie italiane
function mapGoogleTypeToCategoria(types) {
  if (!types || !Array.isArray(types)) return 'Concessionario moto'
  
  if (types.includes('motorcycle_dealer')) return 'Concessionario moto'
  if (types.includes('motorcycle_repair')) return 'Officina moto'
  if (types.includes('car_dealer')) return 'Concessionario moto'
  if (types.includes('bicycle_store')) return 'Negozio scooter'
  if (types.includes('car_repair')) return 'Officina moto'
  if (types.includes('store')) return 'Negozio di motociclette'
  
  return 'Concessionario moto'
}

async function main() {
  console.log('🚀 Aggiornamento categorie concessionari Genova')
  console.log('================================================\n')
  
  // STEP 1: Recupera tutti i record senza categoria
  console.log('📥 STEP 1: Recupero record esistenti...')
  
  const { data: records, error: fetchError } = await supabase
    .from('google_places_cache_legacy')
    .select('id, google_place_id, nome_concessionario')
    .eq('citta', 'Genova')
  
  if (fetchError) {
    console.error('❌ Errore recupero record:', fetchError.message)
    process.exit(1)
  }
  
  console.log(`   ✅ Trovati ${records.length} record di Genova\n`)
  
  // STEP 2: Per ogni record, recupera i types da Google e aggiorna
  console.log('📥 STEP 2: Aggiornamento categorie da Google Places API...\n')
  
  let updatedCount = 0
  let errorCount = 0
  
  for (let i = 0; i < records.length; i++) {
    const record = records[i]
    console.log(`[${i + 1}/${records.length}] ${record.nome_concessionario}`)
    
    try {
      // Recupera dettagli da Google per ottenere i types
      const detailsUrl = 'https://maps.googleapis.com/maps/api/place/details/json'
      const params = new URLSearchParams({
        place_id: record.google_place_id,
        fields: 'types',
        language: 'it',
        key: googleApiKey
      })
      
      const response = await fetch(`${detailsUrl}?${params.toString()}`)
      const data = await response.json()
      
      if (data.status !== 'OK') {
        console.log(`   ⚠️  Errore Google API: ${data.status}`)
        errorCount++
        continue
      }
      
      const types = data.result?.types || []
      const categoria = mapGoogleTypeToCategoria(types)
      
      // Aggiorna il record con la categoria
      const { error: updateError } = await supabase
        .from('google_places_cache_legacy')
        .update({ categoria })
        .eq('id', record.id)
      
      if (updateError) {
        console.log(`   ❌ Errore aggiornamento: ${updateError.message}`)
        errorCount++
      } else {
        console.log(`   ✅ Categoria: ${categoria}`)
        updatedCount++
      }
      
      // Delay per evitare rate limiting
      await new Promise(resolve => setTimeout(resolve, 100))
      
    } catch (err) {
      console.log(`   ❌ Errore: ${err.message}`)
      errorCount++
    }
  }
  
  console.log('\n================================================')
  console.log('✅ AGGIORNAMENTO COMPLETATO!\n')
  console.log('📋 Riepilogo:')
  console.log(`   - Record processati: ${records.length}`)
  console.log(`   - Aggiornati con successo: ${updatedCount}`)
  console.log(`   - Errori: ${errorCount}`)
}

main().catch(err => {
  console.error('❌ Errore fatale:', err)
  process.exit(1)
})
