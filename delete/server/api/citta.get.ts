import { getSupabaseClient } from '~/server/utils/supabase'

const supabase = getSupabaseClient()

export default defineEventHandler(async (event) => {
  try {
    // Recupera tutte le città uniche dai concessionari
    const { data: citta, error } = await supabase
      .from('concessionari')
      .select('citta')
      .not('citta', 'is', null)
    
    if (error) {
      console.error('Errore Supabase nel recupero città:', error)
      throw createError({
        statusCode: 500,
        statusMessage: 'Errore del server durante il recupero delle città.',
        data: error.message
      })
    }
    
    // Estrai le città uniche e ordinale
    const cittaUniche = [...new Set(citta.map(c => c.citta))].sort()
    
    return cittaUniche
    
  } catch (error) {
    console.error('Errore API città:', error)
    throw createError({
      statusCode: 500,
      statusMessage: 'Errore del server durante il recupero delle città.',
      data: error.message
    })
  }
})