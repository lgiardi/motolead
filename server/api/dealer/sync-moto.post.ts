import { createClient } from '@supabase/supabase-js'
import { syncMotoConcessionarioByMarche } from '../../utils/syncMotoByMarche'

const supabaseUrl = process.env.SUPABASE_URL || 'https://xffcrstnyfjthlaurlyx.supabase.co'
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhmZmNyc3RueWZqdGhsYXVybHl4Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1ODA2MDg5OCwiZXhwIjoyMDczNjM2ODk4fQ.Kij1kL_Ja1i0zEAguZ0gooRv-YCic-THL-DDfLVubBY'

const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey)

/**
 * Endpoint per forzare la sincronizzazione manuale delle moto per un concessionario
 * Utile per test e per risolvere problemi di sincronizzazione
 */
export default defineEventHandler(async (event) => {
  try {
    const body = await readBody(event)
    const { user_id } = body

    if (!user_id) {
      return { 
        success: false, 
        error: 'user_id richiesto' 
      }
    }

    console.log('🔄 Sincronizzazione manuale richiesta per user:', user_id)

    // Recupera il concessionario
    const { data: concessionario, error: dealerError } = await supabaseAdmin
      .from('concessionari')
      .select('id, marchi_trattati')
      .eq('user_id', user_id)
      .single()

    if (dealerError || !concessionario) {
      console.error('❌ Concessionario non trovato:', dealerError)
      return { 
        success: false, 
        error: 'Concessionario non trovato' 
      }
    }

    const marcheAttuali = Array.isArray(concessionario.marchi_trattati) 
      ? concessionario.marchi_trattati 
      : []

    console.log('📊 Marche attuali del concessionario:', marcheAttuali)

    // Esegui sincronizzazione (marche vecchie = [], marche nuove = marche attuali)
    // Questo creerà collegamenti per tutte le marche attuali
    const result = await syncMotoConcessionarioByMarche(
      concessionario.id,
      [], // Nessuna marca vecchia (forza creazione per tutte)
      marcheAttuali
    )

    return {
      success: result.success,
      added: result.added,
      removed: result.removed,
      error: result.error,
      marche: marcheAttuali,
      concessionarioId: concessionario.id
    }

  } catch (error: any) {
    console.error('❌ Errore nella sincronizzazione manuale:', error)
    return {
      success: false,
      added: 0,
      removed: 0,
      error: error.message
    }
  }
})
