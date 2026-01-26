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
  console.log('🚀 Aggiornamento citta = provincia in concessionari')
  console.log('==================================================\n')

  const { data: rows, error: fetchError } = await supabase
    .from('concessionari')
    .select('id, provincia')

  if (fetchError) {
    console.error('❌ Errore lettura concessionari:', fetchError.message)
    process.exit(1)
  }

  let updatedCount = 0
  let errorCount = 0

  for (const row of rows || []) {
    const { error: updateError } = await supabase
      .from('concessionari')
      .update({ citta: row.provincia || null })
      .eq('id', row.id)

    if (updateError) {
      console.log(`   ❌ Errore ${row.id}: ${updateError.message}`)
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
