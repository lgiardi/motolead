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

if (!supabaseKey) {
  console.error('❌ SUPABASE_SERVICE_ROLE_KEY non configurata!')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false
  }
})

async function main() {
  console.log('🚀 Copia categoria da google_places_cache_legacy a concessionari')
  console.log('================================================================\n')
  
  // STEP 1: Recupera tutti i record legacy con categoria e concessionario_id
  console.log('📥 STEP 1: Recupero record da google_places_cache_legacy...')
  
  const { data: legacyRecords, error: fetchError } = await supabase
    .from('google_places_cache_legacy')
    .select('id, nome_concessionario, categoria, concessionario_id')
    .not('categoria', 'is', null)
    .not('concessionario_id', 'is', null)
  
  if (fetchError) {
    console.error('❌ Errore recupero record:', fetchError.message)
    process.exit(1)
  }
  
  console.log(`   ✅ Trovati ${legacyRecords.length} record con categoria e concessionario_id\n`)
  
  if (legacyRecords.length === 0) {
    console.log('✅ Nessun record da aggiornare!')
    process.exit(0)
  }
  
  // Mostra distribuzione categorie
  const categorieCount = {}
  legacyRecords.forEach(r => {
    categorieCount[r.categoria] = (categorieCount[r.categoria] || 0) + 1
  })
  console.log('📊 Distribuzione categorie:')
  Object.entries(categorieCount).forEach(([cat, count]) => {
    console.log(`   - ${cat}: ${count}`)
  })
  console.log('')
  
  // STEP 2: Aggiorna concessionari con la categoria
  console.log('📥 STEP 2: Aggiornamento campo categoria in concessionari...\n')
  
  let updatedCount = 0
  let errorCount = 0
  
  for (let i = 0; i < legacyRecords.length; i++) {
    const record = legacyRecords[i]
    
    const { error: updateError } = await supabase
      .from('concessionari')
      .update({ categoria: record.categoria })
      .eq('id', record.concessionario_id)
    
    if (updateError) {
      console.log(`   ❌ Errore ${record.nome_concessionario}: ${updateError.message}`)
      errorCount++
    } else {
      console.log(`   ✅ ${record.nome_concessionario} -> ${record.categoria}`)
      updatedCount++
    }
  }
  
  // STEP 3: Riepilogo
  console.log('\n================================================================')
  console.log('✅ AGGIORNAMENTO COMPLETATO!\n')
  console.log('📋 Riepilogo:')
  console.log(`   - Record processati: ${legacyRecords.length}`)
  console.log(`   - Aggiornati con successo: ${updatedCount}`)
  console.log(`   - Errori: ${errorCount}`)
  console.log('')
  
  // Verifica finale
  console.log('📊 Verifica distribuzione categorie in concessionari:')
  const { data: concessionari } = await supabase
    .from('concessionari')
    .select('categoria')
    .not('categoria', 'is', null)
  
  const finalCount = {}
  ;(concessionari || []).forEach(c => {
    finalCount[c.categoria] = (finalCount[c.categoria] || 0) + 1
  })
  Object.entries(finalCount).forEach(([cat, count]) => {
    console.log(`   - ${cat}: ${count}`)
  })
}

main().catch(err => {
  console.error('❌ Errore fatale:', err)
  process.exit(1)
})
