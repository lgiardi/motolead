import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://xffcrstnyfjthlaurlyx.supabase.co'
const supabaseServiceKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhmZmNyc3RueWZqdGhsYXVybHl4Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1ODA2MDg5OCwiZXhwIjoyMDczNjM2ODk4fQ.Kij1kL_Ja1i0zEAguZ0gooRv-YCic-THL-DDfLVubBY'

const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey)

async function checkUserMotos(email) {
  try {
    console.log('🔍 Ricerca utente con email:', email)

    // 1. Trova l'utente in auth.users tramite email
    const { data: { users }, error: authError } = await supabaseAdmin.auth.admin.listUsers()
    
    if (authError) {
      console.error('❌ Errore nel recupero utenti:', authError)
      return
    }

    const user = users.find(u => u.email === email || u.email?.includes(email))
    
    if (!user) {
      console.log(`❌ Utente con email "${email}" non trovato`)
      console.log('📋 Email trovate nel sistema (prime 10):')
      users.slice(0, 10).forEach(u => console.log(`   - ${u.email}`))
      return
    }

    console.log('✅ Utente trovato:', { id: user.id, email: user.email })

    // 2. Trova il concessionario associato a questo user_id
    const { data: concessionario, error: concError } = await supabaseAdmin
      .from('concessionari')
      .select('id, nome, status, user_id')
      .eq('user_id', user.id)
      .single()

    if (concError || !concessionario) {
      console.log(`❌ Concessionario non trovato per utente ${email}`)
      console.log('   User ID:', user.id)
      return
    }

    console.log('✅ Concessionario trovato:', { 
      id: concessionario.id, 
      nome: concessionario.nome,
      status: concessionario.status 
    })

    // 3. Conta tutte le moto associate
    const { data: allMotos, error: allMotosError } = await supabaseAdmin
      .from('moto_concessionari')
      .select('*')
      .eq('concessionario_id', concessionario.id)

    if (allMotosError) {
      console.error('❌ Errore nel recupero moto:', allMotosError)
      return
    }

    // 4. Conta le moto disponibili
    const { data: disponibiliMotos } = await supabaseAdmin
      .from('moto_concessionari')
      .select('*')
      .eq('concessionario_id', concessionario.id)
      .eq('disponibile', true)

    // 5. Conta le moto selezionate manualmente
    const { data: manualiMotos } = await supabaseAdmin
      .from('moto_concessionari')
      .select('*')
      .eq('concessionario_id', concessionario.id)
      .eq('selezionata_manualmente', true)

    // 6. Conta le moto selezionate manualmente E disponibili
    const { data: manualiDisponibiliMotos } = await supabaseAdmin
      .from('moto_concessionari')
      .select('*')
      .eq('concessionario_id', concessionario.id)
      .eq('selezionata_manualmente', true)
      .eq('disponibile', true)

    console.log('\n📊 RISULTATI:')
    console.log('═══════════════════════════════════════')
    console.log(`Utente: ${user.email}`)
    console.log(`Concessionario: ${concessionario.nome} (${concessionario.status})`)
    console.log('\nConteggio Moto:')
    console.log(`  • Totale nel database: ${allMotos?.length || 0}`)
    console.log(`  • Disponibili: ${disponibiliMotos?.length || 0}`)
    console.log(`  • Selezionate manualmente: ${manualiMotos?.length || 0}`)
    console.log(`  • Selezionate manualmente E disponibili: ${manualiDisponibiliMotos?.length || 0}`)
    console.log('\n💡 Nota: Le moto visibili in "gestisci-moto" sono quelle con')
    console.log('   selezionata_manualmente=true E disponibile=true')
    console.log('═══════════════════════════════════════\n')

    // Mostra alcuni dettagli delle moto
    if (allMotos && allMotos.length > 0) {
      console.log('\n📋 Dettagli moto (prime 10):')
      allMotos.slice(0, 10).forEach((moto, index) => {
        console.log(`  ${index + 1}. Moto ID: ${moto.moto_id}`)
        console.log(`     - Disponibile: ${moto.disponibile}`)
        console.log(`     - Selezionata manualmente: ${moto.selezionata_manualmente}`)
        console.log(`     - Quantità: ${moto.quantita || 'N/A'}`)
        console.log(`     - Colore: ${moto.colore || 'N/A'}`)
        console.log('')
      })
      if (allMotos.length > 10) {
        console.log(`  ... e altre ${allMotos.length - 10} moto\n`)
      }
    }

  } catch (error) {
    console.error('❌ Errore:', error)
  }
}

// Esegui il controllo con l'email corretta
checkUserMotos('luca.giardina1980@gmail.com')
