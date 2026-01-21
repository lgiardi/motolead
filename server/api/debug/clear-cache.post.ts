import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.SUPABASE_URL || 'https://xffcrstnyfjthlaurlyx.supabase.co'
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhmZmNyc3RueWZqdGhsYXVybHl4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTgwNjA4OTgsImV4cCI6MjA3MzYzNjg5OH0.ksZs9k0fYCUZ0nKvF-s8LNL3SQQbppifIbtTVxpyQUE'

const supabase = createClient(supabaseUrl, supabaseKey)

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
