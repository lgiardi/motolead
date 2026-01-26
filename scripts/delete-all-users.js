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
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || ''

console.log('🔧 Configurazione:')
console.log(`   URL: ${supabaseUrl}`)
console.log(`   Key presente: ${supabaseKey ? 'Sì' : 'No'}`)

if (!supabaseKey) {
  console.error('❌ SUPABASE_SERVICE_ROLE_KEY non configurata!')
  console.error('   Verifica che il file .env contenga SUPABASE_SERVICE_ROLE_KEY=...')
  process.exit(1)
}

const supabase = createClient(supabaseUrl, supabaseKey, {
  auth: {
    persistSession: false,
    autoRefreshToken: false
  }
})

async function deleteAllUsers() {
  try {
    console.log('🗑️ Inizio eliminazione di tutti gli utenti...')

    // STEP 1: Prova a recuperare tutti gli utenti usando admin API (metodo standard)
    let allUsers = []
    let page = 1
    const pageSize = 1000
    
    console.log('📋 Metodo 1: Recupero utenti tramite Admin API...')
    while (true) {
      const { data: usersData, error: listError } = await supabase.auth.admin.listUsers({
        page: page,
        perPage: pageSize
      })
      
      if (listError) {
        console.warn(`⚠️  Errore nel recupero utenti (pagina ${page}): ${listError.message}`)
        break
      }
      
      if (!usersData?.users || usersData.users.length === 0) {
        break
      }
      
      allUsers = allUsers.concat(usersData.users)
      console.log(`   📋 Pagina ${page}: trovati ${usersData.users.length} utenti`)
      
      if (usersData.users.length < pageSize) {
        break
      }
      
      page++
    }
    
    // STEP 2: Prova anche con API REST diretta per trovare altri utenti
    console.log('\n📋 Metodo 2: Tentativo recupero tramite API REST diretta...')
    try {
      const restUrl = `${supabaseUrl}/auth/v1/admin/users`
      let restPage = 1
      const restPageSize = 1000
      
      while (true) {
        const response = await fetch(`${restUrl}?page=${restPage}&per_page=${restPageSize}`, {
          method: 'GET',
          headers: {
            'apikey': supabaseKey,
            'Authorization': `Bearer ${supabaseKey}`,
            'Content-Type': 'application/json'
          }
        })
        
        if (!response.ok) {
          const errorText = await response.text()
          console.log(`   ⚠️  API REST non disponibile o errore: ${response.status} ${errorText.substring(0, 100)}`)
          break
        }
        
        const restData = await response.json()
        
        if (!restData?.users || restData.users.length === 0) {
          break
        }
        
        // Aggiungi solo utenti non già presenti
        const existingIds = new Set(allUsers.map(u => u.id))
        const newUsers = restData.users.filter(u => !existingIds.has(u.id))
        
        if (newUsers.length > 0) {
          allUsers = allUsers.concat(newUsers)
          console.log(`   📋 Pagina REST ${restPage}: trovati ${newUsers.length} nuovi utenti`)
        }
        
        if (restData.users.length < restPageSize) {
          break
        }
        
        restPage++
      }
    } catch (restError) {
      console.log(`   ⚠️  Errore API REST: ${restError.message}`)
    }
    
    const totalUsers = allUsers.length
    console.log(`\n📊 Totale utenti trovati: ${totalUsers}`)
    
    if (totalUsers === 0) {
      console.log('✅ Nessun utente da eliminare')
      return
    }
    
    // STEP 3: Elimina ogni utente
    console.log(`\n🗑️  Inizio eliminazione di ${totalUsers} utenti...\n`)
    let deleted = 0
    let failed = 0
    const errors = []
    
    for (const user of allUsers) {
      try {
        const { error: deleteError } = await supabase.auth.admin.deleteUser(user.id)
        
        if (deleteError) {
          failed++
          errors.push({
            userId: user.id,
            email: user.email || 'N/A',
            error: deleteError.message
          })
          console.error(`❌ Errore eliminazione utente ${user.email || user.id}: ${deleteError.message}`)
        } else {
          deleted++
          console.log(`✅ Utente eliminato: ${user.email || user.id}`)
        }
      } catch (err) {
        failed++
        errors.push({
          userId: user.id,
          email: user.email || 'N/A',
          error: err.message || 'Errore sconosciuto'
        })
        console.error(`❌ Errore eliminazione utente ${user.email || user.id}: ${err.message}`)
      }
    }
    
    console.log(`\n✅ Eliminazione completata:`)
    console.log(`   - Totale: ${totalUsers}`)
    console.log(`   - Eliminati: ${deleted}`)
    console.log(`   - Falliti: ${failed}`)
    
    if (errors.length > 0) {
      console.log(`\n❌ Errori:`)
      errors.forEach(err => {
        console.log(`   - ${err.email}: ${err.error}`)
      })
    }
    
  } catch (error) {
    console.error('❌ Errore eliminazione utenti:', error.message)
    process.exit(1)
  }
}

deleteAllUsers()
