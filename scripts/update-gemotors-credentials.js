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
  const newEmail = 'luca.giardina1980@gmail.com'
  const newPassword = 'Judin6lt#123'

  console.log('🚀 Aggiornamento credenziali GE MOTORS SRL')
  console.log('==========================================\n')

  const { data: concessionario, error: concError } = await supabase
    .from('concessionari')
    .select('id, user_id, email, ragione_sociale, nome')
    .ilike('ragione_sociale', '%GE MOTORS%')
    .maybeSingle()

  if (concError) {
    console.error('❌ Errore ricerca concessionario:', concError.message)
    process.exit(1)
  }

  if (!concessionario || !concessionario.user_id) {
    console.error('❌ Concessionario GE MOTORS SRL non trovato o senza user_id')
    process.exit(1)
  }

  const { error: authError } = await supabase.auth.admin.updateUserById(
    concessionario.user_id,
    {
      email: newEmail,
      password: newPassword,
      email_confirm: true
    }
  )

  if (authError) {
    console.error('❌ Errore aggiornamento auth:', authError.message)
    process.exit(1)
  }

  const { error: updateConcError } = await supabase
    .from('concessionari')
    .update({ email: newEmail })
    .eq('id', concessionario.id)

  if (updateConcError) {
    console.error('❌ Errore aggiornamento email concessionario:', updateConcError.message)
    process.exit(1)
  }

  console.log('✅ Credenziali aggiornate')
  console.log(`- Concessionario: ${concessionario.ragione_sociale || concessionario.nome}`)
  console.log(`- Email: ${newEmail}`)
}

main().catch(err => {
  console.error('❌ Errore fatale:', err)
  process.exit(1)
})
