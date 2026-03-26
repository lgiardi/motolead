import { requireSuperadmin } from '~/server/utils/adminAuth'
import { getSupabaseServiceClient } from '~/server/utils/supabase'

export default defineEventHandler(async (event) => {
  await requireSuperadmin(event)
  const supabase = getSupabaseServiceClient()
  const { data, error } = await supabase
    .from('categorie_moto')
    .select('*')
    .order('ordine', { ascending: true })
    .order('nome', { ascending: true })
  if (error) {
    console.error('[admin categorie-moto.get]', error)
    throw createError({ statusCode: 500, statusMessage: error.message })
  }
  return Array.isArray(data) ? data : []
})
