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
  console.log('🔧 Fix categoria legacy per BiemmeMoto')
  console.log('=====================================\n')

  const { data, error } = await supabase
    .from('google_places_cache_legacy')
    .update({ categoria: 'Concessionario di moto' })
    .eq('nome_concessionario', 'BiemmeMoto')
    .select('id, nome_concessionario, categoria')
    .maybeSingle()

  if (error) {
    console.error('❌ Errore update:', error.message)
    process.exit(1)
  }

  if (!data) {
    console.log('⚠️  Record non trovato')
    return
  }

  console.log(`✅ Aggiornato: ${data.nome_concessionario} -> ${data.categoria}`)
}

main().catch(err => {
  console.error('❌ Errore fatale:', err)
  process.exit(1)
})
