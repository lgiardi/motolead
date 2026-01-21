import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.SUPABASE_URL || 'https://xffcrstnyfjthlaurlyx.supabase.co'
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhmZmNyc3RueWZqdGhsYXVybHl4Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1ODA2MDg5OCwiZXhwIjoyMDczNjM2ODk4fQ.Kij1kL_Ja1i0zEAguZ0gooRv-YCic-THL-DDfLVubBY'

const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey)

export default defineEventHandler(async (event) => {
  try {
    const body = await readBody(event)
    const { email } = body

    if (!email) {
      return { 
        success: false, 
        error: 'Email richiesta. Fornisci { "email": "luca.giardina1983" }' 
      }
    }

    console.log('🔍 Ricerca utente con email:', email)

    // 1. Trova l'utente in auth.users tramite email
    const { data: { users }, error: authError } = await supabaseAdmin.auth.admin.listUsers()
    
    if (authError) {
      console.error('❌ Errore nel recupero utenti:', authError)
      return { success: false, error: 'Errore nel recupero utenti' }
    }

    const user = users.find(u => u.email === email || u.email?.includes(email))
    
    if (!user) {
      return { 
        success: false, 
        error: `Utente con email "${email}" non trovato` 
      }
    }

    console.log('✅ Utente trovato:', { id: user.id, email: user.email })

    // 2. Trova il concessionario associato a questo user_id
    const { data: concessionario, error: concError } = await supabaseAdmin
      .from('concessionari')
      .select('id, nome, status, user_id')
      .eq('user_id', user.id)
      .single()

    if (concError || !concessionario) {
      return { 
        success: false, 
        error: `Concessionario non trovato per utente ${email}`,
        user_id: user.id
      }
    }

    console.log('✅ Concessionario trovato:', { 
      id: concessionario.id, 
      nome: concessionario.nome,
      status: concessionario.status 
    })

    // 3. Conta tutte le moto associate (incluso quelle con disponibile=false)
    const { data: allMotos, error: allMotosError } = await supabaseAdmin
      .from('moto_concessionari')
      .select('*', { count: 'exact' })
      .eq('concessionario_id', concessionario.id)

    if (allMotosError) {
      console.error('❌ Errore nel conteggio moto:', allMotosError)
      return { success: false, error: 'Errore nel conteggio moto' }
    }

    // 4. Conta le moto disponibili
    const { data: disponibiliMotos, error: dispError } = await supabaseAdmin
      .from('moto_concessionari')
      .select('*', { count: 'exact' })
      .eq('concessionario_id', concessionario.id)
      .eq('disponibile', true)

    // 5. Conta le moto selezionate manualmente
    const { data: manualiMotos, error: manualiError } = await supabaseAdmin
      .from('moto_concessionari')
      .select('*', { count: 'exact' })
      .eq('concessionario_id', concessionario.id)
      .eq('selezionata_manualmente', true)

    // 6. Conta le moto selezionate manualmente E disponibili
    const { data: manualiDisponibiliMotos, error: manualiDispError } = await supabaseAdmin
      .from('moto_concessionari')
      .select('*', { count: 'exact' })
      .eq('concessionario_id', concessionario.id)
      .eq('selezionata_manualmente', true)
      .eq('disponibile', true)

    const result = {
      success: true,
      utente: {
        id: user.id,
        email: user.email
      },
      concessionario: {
        id: concessionario.id,
        nome: concessionario.nome,
        status: concessionario.status
      },
      conteggio_moto: {
        totale: allMotos?.length || 0,
        disponibili: disponibiliMotos?.length || 0,
        selezionate_manualmente: manualiMotos?.length || 0,
        selezionate_manualmente_e_disponibili: manualiDisponibiliMotos?.length || 0
      },
      dettagli: {
        totale_nel_database: allMotos?.length || 0,
        visibili_in_gestisci_moto: manualiDisponibiliMotos?.length || 0,
        note: 'Le moto visibili in "gestisci-moto" sono quelle con selezionata_manualmente=true E disponibile=true'
      }
    }

    console.log('📊 Risultato:', JSON.stringify(result, null, 2))
    return result

  } catch (error: any) {
    console.error('❌ Errore:', error)
    return { success: false, error: error.message || 'Errore sconosciuto' }
  }
})
