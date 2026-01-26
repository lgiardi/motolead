import { createClient } from '@supabase/supabase-js'
import { readFileSync } from 'fs'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'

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
  console.log('🚀 Aggiornamento provincia da legacy.citta')
  console.log('========================================\n')

  const { data: legacyRecords, error: fetchError } = await supabase
    .from('google_places_cache_legacy')
    .select('id, citta, concessionario_id')
    .not('concessionario_id', 'is', null)

  if (fetchError) {
    console.error('❌ Errore recupero record legacy:', fetchError.message)
    process.exit(1)
  }

  console.log(`   ✅ Trovati ${legacyRecords.length} record con concessionario_id\n`)

  let updatedCount = 0
  let errorCount = 0

  for (const record of legacyRecords) {
    const { error: updateError } = await supabase
      .from('concessionari')
      .update({ provincia: record.citta || null })
      .eq('id', record.concessionario_id)

    if (updateError) {
      console.log(`   ❌ Errore ${record.concessionario_id}: ${updateError.message}`)
      errorCount++
    } else {
      updatedCount++
    }
  }

  console.log('\n✅ Aggiornamento completato')
  console.log(`- Aggiornati: ${updatedCount}`)
  console.log(`- Errori: ${errorCount}`)
}

main().catch(err => {
  console.error('❌ Errore fatale:', err)
  process.exit(1)
})
