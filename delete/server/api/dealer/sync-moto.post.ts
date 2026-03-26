import { syncMotoConcessionarioByMarche } from '../../utils/syncMotoByMarche'
import { getSupabaseServiceClient } from '~/server/utils/supabase'

const supabaseAdmin = getSupabaseServiceClient()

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
      .select('id, marche_ufficiali')
      .eq('user_id', user_id)
      .single()

    if (dealerError || !concessionario) {
      console.error('❌ Concessionario non trovato:', dealerError)
      return { 
        success: false, 
        error: 'Concessionario non trovato' 
      }
    }

    const marcheAttuali = Array.isArray(concessionario.marche_ufficiali)
      ? concessionario.marche_ufficiali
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
