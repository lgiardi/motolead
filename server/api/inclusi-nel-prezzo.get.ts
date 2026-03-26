import { getSupabaseServiceClient } from '~/server/utils/supabase'

/** API pubblica: lista voci attive ordinate per scheda, DealerCard, form dealer */
export default defineEventHandler(async () => {
  const supabase = getSupabaseServiceClient()
  const { data, error } = await supabase
    .from('inclusi_nel_prezzo')
    .select('id, chiave, label, ordine')
    .eq('attivo', true)
    .order('ordine', { ascending: true })
  if (error) {
    console.error('[inclusi-nel-prezzo.get]', error)
    // Tabella non esistente (42P01): restituisci [] così l'app non si blocca prima della migration
    if (error.code === '42P01') return []
    throw createError({ statusCode: 500, statusMessage: error.message })
  }
  return Array.isArray(data) ? data : []
})
