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
  console.log('🔎 Verifica record legacy mancanti')
  console.log('=================================\n')

  const { data: legacyRecords, error } = await supabase
    .from('google_places_cache_legacy')
    .select('id, nome_concessionario, ragione_sociale, categoria, concessionario_id')

  if (error) {
    console.error('❌ Errore:', error.message)
    process.exit(1)
  }

  const missing = (legacyRecords || []).filter(r => !r.categoria || !r.concessionario_id)
  console.log(`Totale legacy: ${legacyRecords.length}`)
  console.log(`Mancanti (categoria o concessionario_id): ${missing.length}\n`)

  missing.forEach((r, i) => {
    console.log(`${i + 1}. ${r.nome_concessionario || r.ragione_sociale}`)
    console.log(`   categoria: ${r.categoria || 'NULL'}`)
    console.log(`   concessionario_id: ${r.concessionario_id || 'NULL'}`)
  })
}

main().catch(err => {
  console.error('❌ Errore fatale:', err)
  process.exit(1)
})
