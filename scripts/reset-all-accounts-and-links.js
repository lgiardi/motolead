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

async function deleteAllAuthUsers() {
  console.log('🧹 STEP 1: Eliminazione di TUTTI gli utenti auth.users...')
  let deletedCount = 0
  let page = 1
  const perPage = 1000

  while (true) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage })
    if (error) {
      console.error(`❌ Errore listUsers: ${error.message}`)
      break
    }
    const users = data?.users || []
    if (users.length === 0) {
      break
    }

    for (const user of users) {
      const { error: deleteError } = await supabase.auth.admin.deleteUser(user.id)
      if (deleteError) {
        console.error(`   ❌ Errore eliminazione user ${user.id}: ${deleteError.message}`)
      } else {
        deletedCount++
      }
    }

    if (users.length < perPage) {
      break
    }
    page++
  }

  console.log(`   ✅ Utenti eliminati: ${deletedCount}`)
  return deletedCount
}

async function deleteAllConcessionari() {
  console.log('🧹 STEP 2: Eliminazione di TUTTI i record in concessionari...')
  const { error } = await supabase
    .from('concessionari')
    .delete()
    .not('id', 'is', null)

  if (error) {
    console.error(`❌ Errore eliminazione concessionari: ${error.message}`)
    return false
  }

  console.log('   ✅ Concessionari eliminati')
  return true
}

async function resetLegacyLinks() {
  console.log('🧹 STEP 3: Reset concessionario_id in google_places_cache_legacy...')
  const { error } = await supabase
    .from('google_places_cache_legacy')
    .update({ concessionario_id: null })
    .not('concessionario_id', 'is', null)

  if (error) {
    console.error(`❌ Errore reset legacy: ${error.message}`)
    return false
  }

  console.log('   ✅ Link legacy resettati')
  return true
}

async function main() {
  console.log('🚨 RESET TOTALE ACCOUNT E LINK LEGACY')
  console.log('====================================\n')

  const deletedUsers = await deleteAllAuthUsers()
  const deletedConcessionari = await deleteAllConcessionari()
  const resetLegacy = await resetLegacyLinks()

  console.log('\n✅ RESET COMPLETATO')
  console.log(`- Utenti auth eliminati: ${deletedUsers}`)
  console.log(`- Concessionari eliminati: ${deletedConcessionari ? 'OK' : 'ERRORE'}`)
  console.log(`- Legacy reset: ${resetLegacy ? 'OK' : 'ERRORE'}`)
}

main().catch(err => {
  console.error('❌ Errore fatale:', err)
  process.exit(1)
})
