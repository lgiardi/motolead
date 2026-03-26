import { getSupabaseServiceClient } from '~/server/utils/supabase'

/** Pubblica: tipologie attive per select sito / form (ordine da DB) */
export default defineEventHandler(async () => {
  const supabase = getSupabaseServiceClient()
  const { data, error } = await supabase
    .from('categorie_moto')
    .select('id, slug, nome, ordine')
    .eq('attivo', true)
    .order('ordine', { ascending: true })
    .order('nome', { ascending: true })
  if (error) {
    if (error.code === '42P01') return []
    console.error('[categorie-moto.get]', error)
    throw createError({ statusCode: 500, statusMessage: error.message })
  }
  return Array.isArray(data) ? data : []
})
