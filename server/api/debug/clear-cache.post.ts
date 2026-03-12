import { getSupabaseServiceClient } from '~/server/utils/supabase'

const supabase = getSupabaseServiceClient()

export default async (event) => {
  try {
    // Svuota la tabella google_places_cache
    const { error } = await supabase
      .from('google_places_cache')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000') // Delete all (trick per eliminare tutto)
    
    if (error) {
      return {
        error: 'Errore nello svuotamento cache',
        details: error
      }
    }
    
    // Conta i record rimasti
    const { count } = await supabase
      .from('google_places_cache')
      .select('*', { count: 'exact', head: true })
    
    return {
      success: true,
      message: 'Cache svuotata con successo',
      records_rimasti: count || 0
    }
    
  } catch (error: any) {
    return {
      error: 'Errore generico',
      details: error.message
    }
  }
}
