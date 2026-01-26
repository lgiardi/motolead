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

async function deleteAllUsersSQL() {
  try {
    console.log('🗑️ Tentativo eliminazione diretta tramite SQL...')
    console.log('⚠️  Nota: La tabella auth.users è protetta, questo potrebbe non funzionare\n')

    // Prova a eliminare tutti gli utenti usando SQL diretto
    // NOTA: Questo probabilmente non funzionerà perché auth.users è protetta
    try {
      // Metodo 1: Prova con RPC se esiste una funzione
      console.log('📋 Metodo 1: Tentativo con RPC...')
      const { data: rpcData, error: rpcError } = await supabase.rpc('exec_sql', {
        sql: `DELETE FROM auth.users WHERE id IS NOT NULL;`
      })
      
      if (rpcError) {
        console.log(`   ⚠️  RPC non disponibile: ${rpcError.message}`)
      } else {
        console.log('   ✅ RPC eseguito (verifica il risultato)')
        console.log('   Data:', rpcData)
      }
    } catch (rpcErr) {
      console.log(`   ⚠️  Errore RPC: ${rpcErr.message}`)
    }

    // Metodo 2: Prova con API REST diretta
    console.log('\n📋 Metodo 2: Tentativo con API REST diretta...')
    try {
      const response = await fetch(`${supabaseUrl}/rest/v1/rpc/exec_sql`, {
        method: 'POST',
        headers: {
          'apikey': supabaseKey,
          'Authorization': `Bearer ${supabaseKey}`,
          'Content-Type': 'application/json',
          'Prefer': 'return=representation'
        },
        body: JSON.stringify({
          sql: `DELETE FROM auth.users WHERE id IS NOT NULL;`
        })
      })

      if (response.ok) {
        const result = await response.json()
        console.log('   ✅ Query eseguita tramite REST API')
        console.log('   Risultato:', result)
      } else {
        const errorText = await response.text()
        console.log(`   ⚠️  Errore REST API: ${response.status} ${errorText.substring(0, 200)}`)
      }
    } catch (restErr) {
      console.log(`   ⚠️  Errore REST API: ${restErr.message}`)
    }

    // Metodo 3: Usa Admin API per eliminare tutti gli utenti trovati
    console.log('\n📋 Metodo 3: Recupero e eliminazione tramite Admin API...')
    let allUsers = []
    let page = 1
    const pageSize = 1000
    
    while (true) {
      const { data: usersData, error: listError } = await supabase.auth.admin.listUsers({
        page: page,
        perPage: pageSize
      })
      
      if (listError) {
        console.log(`   ⚠️  Errore recupero pagina ${page}: ${listError.message}`)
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
    
    console.log(`\n📊 Totale utenti trovati: ${allUsers.length}`)
    
    if (allUsers.length > 0) {
      console.log(`\n🗑️  Eliminazione di ${allUsers.length} utenti...\n`)
      let deleted = 0
      let failed = 0
      
      for (const user of allUsers) {
        try {
          const { error: deleteError } = await supabase.auth.admin.deleteUser(user.id)
          
          if (deleteError) {
            failed++
            console.error(`   ❌ ${user.email || user.id}: ${deleteError.message}`)
          } else {
            deleted++
            console.log(`   ✅ ${user.email || user.id}`)
          }
        } catch (err) {
          failed++
          console.error(`   ❌ ${user.email || user.id}: ${err.message}`)
        }
      }
      
      console.log(`\n✅ Risultato:`)
      console.log(`   - Eliminati: ${deleted}`)
      console.log(`   - Falliti: ${failed}`)
    } else {
      console.log('✅ Nessun utente trovato tramite Admin API')
    }

    console.log('\n📝 NOTA IMPORTANTE:')
    console.log('═══════════════════════════════════════════════════════════════')
    console.log('Se ci sono ancora record nella tabella auth.users visibili nel')
    console.log('dashboard di Supabase, potrebbero essere:')
    console.log('1. Entry di sistema gestite da Supabase (non eliminabili)')
    console.log('2. Record orfani che non vengono restituiti dall\'API')
    console.log('3. Utenti con stati particolari')
    console.log('')
    console.log('Per eliminarli completamente, potresti dover:')
    console.log('- Usare il SQL Editor di Supabase (se hai i permessi)')
    console.log('- Contattare il supporto Supabase')
    console.log('═══════════════════════════════════════════════════════════════\n')
    
  } catch (error) {
    console.error('❌ Errore:', error.message)
    process.exit(1)
  }
}

deleteAllUsersSQL()
